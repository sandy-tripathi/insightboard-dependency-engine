'use client'

import { motion } from 'framer-motion'
import { Task } from '@/app/page'

interface TaskListProps {
  tasks: Task[]
  onTaskComplete: (taskId: string) => void
}

export default function TaskList({ tasks, onTaskComplete }: TaskListProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-green-400 border-green-600'
      case 'blocked':
        return 'bg-yellow-400 border-yellow-600'
      case 'completed':
        return 'bg-blue-400 border-blue-600'
      case 'error':
        return 'bg-red-500 border-red-700'
      default:
        return 'bg-gray-400 border-gray-600'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-400'
      case 'medium':
        return 'text-yellow-400'
      case 'low':
        return 'text-green-400'
      default:
        return 'text-gray-400'
    }
  }

  const getStatusLabel = (status: string) => {
    return status.toUpperCase().replace('_', ' ')
  }

  // Group tasks by status
  const readyTasks = tasks.filter(t => t.status === 'ready')
  const blockedTasks = tasks.filter(t => t.status === 'blocked')
  const completedTasks = tasks.filter(t => t.status === 'completed')
  const errorTasks = tasks.filter(t => t.status === 'error')

  const renderTaskGroup = (title: string, taskList: Task[], color: string) => {
    if (taskList.length === 0) return null

    return (
      <div className="mb-8">
        <h3 className={`text-xl font-bold ${color} mb-4 font-mono flex items-center gap-2`}>
          <span className={`inline-block w-4 h-4 ${getStatusColor(taskList[0].status)}`}></span>
          {title} ({taskList.length})
        </h3>
        <div className="space-y-4">
          {taskList.map((task, index) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-gray-900 border-4 border-black shadow-[6px_6px_0_#000] p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {/* Task ID and Priority */}
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-cyan-400 font-bold font-mono">
                      [{task.id}]
                    </span>
                    <span className={`${getPriorityColor(task.priority)} font-bold font-mono text-sm`}>
                      PRIORITY:{task.priority.toUpperCase()}
                    </span>
                    {task.cycleDetected && (
                      <span className="bg-red-500 text-white px-2 py-1 text-xs font-bold border-2 border-black">
                        CYCLE_DETECTED
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-gray-300 mb-4 font-mono">
                    {task.description}
                  </p>

                  {/* Dependencies */}
                  {task.dependencies.length > 0 && (
                    <div className="mb-4">
                      <span className="text-purple-400 font-bold font-mono text-sm">
                        DEPENDS_ON:
                      </span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {task.dependencies.map((depId) => {
                          const depTask = tasks.find(t => t.id === depId)
                          const isCompleted = depTask?.status === 'completed'
                          
                          return (
                            <span
                              key={depId}
                              className={`px-3 py-1 border-2 border-black font-mono text-sm ${
                                isCompleted
                                  ? 'bg-blue-400 text-black line-through'
                                  : 'bg-gray-700 text-gray-300'
                              }`}
                            >
                              {depId}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="inline-block">
                    <span className={`${getStatusColor(task.status)} px-4 py-2 border-2 border-black font-bold font-mono text-sm text-black`}>
                      STATUS: {getStatusLabel(task.status)}
                    </span>
                  </div>
                </div>

                {/* Complete Button */}
                {task.status === 'ready' && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onTaskComplete(task.id)}
                    className="px-6 py-3 bg-green-500 hover:bg-green-600 text-black font-bold border-4 border-black shadow-[4px_4px_0_#000] hover:shadow-[6px_6px_0_#000] transition-all"
                  >
                    COMPLETE
                  </motion.button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-green-900 border-4 border-black shadow-[6px_6px_0_#000] p-4">
            <div className="text-green-400 font-bold text-3xl font-mono">{readyTasks.length}</div>
            <div className="text-green-300 font-mono text-sm">READY</div>
          </div>
          <div className="bg-yellow-900 border-4 border-black shadow-[6px_6px_0_#000] p-4">
            <div className="text-yellow-400 font-bold text-3xl font-mono">{blockedTasks.length}</div>
            <div className="text-yellow-300 font-mono text-sm">BLOCKED</div>
          </div>
          <div className="bg-blue-900 border-4 border-black shadow-[6px_6px_0_#000] p-4">
            <div className="text-blue-400 font-bold text-3xl font-mono">{completedTasks.length}</div>
            <div className="text-blue-300 font-mono text-sm">COMPLETED</div>
          </div>
          <div className="bg-red-900 border-4 border-black shadow-[6px_6px_0_#000] p-4">
            <div className="text-red-400 font-bold text-3xl font-mono">{errorTasks.length}</div>
            <div className="text-red-300 font-mono text-sm">ERROR</div>
          </div>
        </div>

        {/* Task Groups */}
        {renderTaskGroup('READY_TO_START', readyTasks, 'text-green-400')}
        {renderTaskGroup('BLOCKED_TASKS', blockedTasks, 'text-yellow-400')}
        {renderTaskGroup('COMPLETED_TASKS', completedTasks, 'text-blue-400')}
        {renderTaskGroup('ERROR_TASKS', errorTasks, 'text-red-400')}
      </motion.div>
    </div>
  )
}
