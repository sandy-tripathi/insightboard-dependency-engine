import { NextRequest, NextResponse } from 'next/server'
import { TaskUpdateSchema } from '@/lib/validation'
import db from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * PATCH /api/tasks/[taskId]
 * Update a task's status (e.g., mark as completed)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const { taskId } = params

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validation = TaskUpdateSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { status } = validation.data

    // Update task status
    const updatedTask = await db.task.update({
      where: { id: taskId },
      data: {
        status: status.toUpperCase() as 'READY' | 'BLOCKED' | 'COMPLETED' | 'ERROR',
      },
    })

    // If marking as completed, check if any dependent tasks can now be unblocked
    if (status === 'completed') {
      // Find all tasks in the same job
      const allTasks = await db.task.findMany({
        where: { jobId: updatedTask.jobId },
      })

      // Find tasks that depend on this completed task
      const dependentTasks = allTasks.filter(task =>
        task.dependencies.includes(taskId) && task.status === 'BLOCKED'
      )

      // Check if each dependent task's dependencies are now all completed
      const completedTaskIds = new Set(
        allTasks.filter(t => t.status === 'COMPLETED').map(t => t.id)
      )

      const tasksToUnblock = dependentTasks.filter(task => {
        return task.dependencies.every(depId => completedTaskIds.has(depId))
      })

      // Unblock tasks
      if (tasksToUnblock.length > 0) {
        await Promise.all(
          tasksToUnblock.map(task =>
            db.task.update({
              where: { id: task.id },
              data: { status: 'READY' },
            })
          )
        )
      }
    }

    return NextResponse.json({
      success: true,
      task: {
        id: updatedTask.id,
        status: updatedTask.status.toLowerCase(),
      },
    })
  } catch (error) {
    console.error('Task Update API Error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
