import { NextRequest, NextResponse } from 'next/server'
import { AnalyzeRequestSchema, generateHash } from '@/lib/validation'
import { jobQueue } from '@/lib/queue'
import db from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/analyze
 * Submit a transcript for analysis
 * 
 * Implements idempotency: same transcript returns cached result or existing job ID
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request
    const validation = AnalyzeRequestSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { transcript } = validation.data

    // Generate content hash for idempotency
    const contentHash = await generateHash(transcript)

    // Check if we've already processed this exact transcript
    const existingTranscript = await db.transcript.findUnique({
      where: { contentHash },
      include: {
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    })

    if (existingTranscript && existingTranscript.jobs.length > 0) {
      const existingJob = existingTranscript.jobs[0]

      // If job is completed, return result immediately
      if (existingJob.status === 'COMPLETED') {
        return NextResponse.json({
          jobId: existingJob.id,
          status: existingJob.status,
          message: 'Transcript already processed (idempotent response)',
          cached: true,
        })
      }

      // If job is still processing, return job ID for polling
      if (existingJob.status === 'PROCESSING' || existingJob.status === 'PENDING') {
        return NextResponse.json({
          jobId: existingJob.id,
          status: existingJob.status,
          message: 'Job already in progress',
        })
      }
    }

    // Create new transcript and job
    const transcriptRecord = existingTranscript || await db.transcript.create({
      data: {
        content: transcript,
        contentHash,
      },
    })

    const job = await db.job.create({
      data: {
        transcriptId: transcriptRecord.id,
        status: 'PENDING',
      },
    })

    // Add to job queue for async processing
    await jobQueue.addJob(job.id, transcriptRecord.id, transcript)

    return NextResponse.json({
      jobId: job.id,
      status: 'PENDING',
      message: 'Job created and queued for processing',
    })
  } catch (error) {
    console.error('Analyze API Error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
