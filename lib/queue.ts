import { analyzeTranscript } from './llm'
import { validateAndSanitizeTasks } from './validation'
import { detectCycles } from './graph'
import db from './db'

export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

interface JobQueueItem {
  jobId: string
  transcriptId: string
  transcript: string
  status: JobStatus
  startedAt?: Date
  completedAt?: Date
  error?: string
}

/**
 * Simple in-memory job queue
 * In production, replace with Redis Queue (Bull/BullMQ) or similar
 */
class JobQueue {
  private queue: Map<string, JobQueueItem> = new Map()
  private processing = false

  async addJob(
    jobId: string,
    transcriptId: string,
    transcript: string
  ): Promise<void> {
    this.queue.set(jobId, {
      jobId,
      transcriptId,
      transcript,
      status: 'PENDING',
    })

    // Start processing if not already running
    if (!this.processing) {
      this.processQueue()
    }
  }

  getJobStatus(jobId: string): JobQueueItem | undefined {
    return this.queue.get(jobId)
  }

  private async processQueue(): Promise<void> {
    this.processing = true

    while (this.queue.size > 0) {
      // Find next pending job
      const pendingJob = Array.from(this.queue.values()).find(
        job => job.status === 'PENDING'
      )

      if (!pendingJob) {
        break // No more pending jobs
      }

      await this.processJob(pendingJob)
    }

    this.processing = false
  }

  private async processJob(job: JobQueueItem): Promise<void> {
    const { jobId, transcriptId, transcript } = job

    try {
      // Update status to processing
      job.status = 'PROCESSING'
      job.startedAt = new Date()
      
      await db.job.update({
        where: { id: jobId },
        data: { status: 'PROCESSING' },
      })

      // Step 1: Call LLM to analyze transcript
      console.log(`[Job ${jobId}] Analyzing transcript...`)
      const rawTasks = await analyzeTranscript(transcript)

      // Step 2: Validate and sanitize tasks
      console.log(`[Job ${jobId}] Validating tasks...`)
      const validation = validateAndSanitizeTasks(rawTasks)

      if (!validation.valid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`)
      }

      // Step 3: Detect cycles
      console.log(`[Job ${jobId}] Detecting cycles...`)
      const cycleResult = detectCycles(validation.tasks)

      // Step 4: Create tasks in database
      console.log(`[Job ${jobId}] Saving ${validation.tasks.length} tasks...`)
      const taskPromises = validation.tasks.map(task => {
        const isBlocked = cycleResult.blockedTasks.has(task.id)
        const status = isBlocked
          ? 'ERROR'
          : task.dependencies.length === 0
          ? 'READY'
          : 'BLOCKED'

        return db.task.create({
          data: {
            id: task.id,
            jobId,
            description: task.description,
            priority: task.priority.toUpperCase() as 'LOW' | 'MEDIUM' | 'HIGH',
            dependencies: task.dependencies,
            status,
            cycleDetected: isBlocked,
          },
        })
      })

      await Promise.all(taskPromises)

      // Step 5: Update job as completed
      const result = {
        tasks: validation.tasks,
        cycles: cycleResult.cycles,
        sanitized: validation.sanitized,
        warnings: validation.errors,
      }

      await db.job.update({
        where: { id: jobId },
        data: {
          status: 'COMPLETED',
          result: result as any,
        },
      })

      job.status = 'COMPLETED'
      job.completedAt = new Date()

      console.log(`[Job ${jobId}] Completed successfully`)
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error'

      console.error(`[Job ${jobId}] Failed:`, errorMessage)

      job.status = 'FAILED'
      job.error = errorMessage
      job.completedAt = new Date()

      await db.job.update({
        where: { id: jobId },
        data: {
          status: 'FAILED',
          error: errorMessage,
        },
      })
    } finally {
      // Remove from queue after a delay (keep for status checks)
      setTimeout(() => {
        this.queue.delete(jobId)
      }, 300000) // 5 minutes
    }
  }
}

// Singleton instance
export const jobQueue = new JobQueue()
