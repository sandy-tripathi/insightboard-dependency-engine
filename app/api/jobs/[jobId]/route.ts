import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/jobs/[jobId]
 * Check the status of a job and get results if completed
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    const { jobId } = params

    if (!jobId) {
      return NextResponse.json(
        { error: 'Job ID is required' },
        { status: 400 }
      )
    }

    // Fetch job with tasks
    const job = await db.job.findUnique({
      where: { id: jobId },
      include: {
        tasks: {
          orderBy: { createdAt: 'asc' },
        },
        transcript: {
          select: {
            content: true,
          },
        },
      },
    })

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      )
    }

    // Return job status and tasks
    return NextResponse.json({
      id: job.id,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      transcript: job.transcript.content,
      tasks: job.tasks.map(task => ({
        id: task.id,
        description: task.description,
        priority: task.priority.toLowerCase(),
        dependencies: task.dependencies,
        status: task.status.toLowerCase(),
        cycleDetected: task.cycleDetected,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      })),
      result: job.result,
      error: job.error,
    })
  } catch (error) {
    console.error('Job Status API Error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
