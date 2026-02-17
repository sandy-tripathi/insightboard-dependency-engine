'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import TranscriptInput from '@/components/TranscriptInput'
import DependencyGraph from '@/components/DependencyGraph'
import TaskList from '@/components/TaskList'
import StatusBanner from '@/components/StatusBanner'

export interface Task {
  id: string
  description: string
  priority: 'low' | 'medium' | 'high'
  dependencies: string[]
  status: 'ready' | 'blocked' | 'completed' | 'error'
  cycleDetected: boolean
}

export default function Home() {
  const [jobId, setJobId] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'pending' | 'processing' | 'completed' | 'failed'>('idle')
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'graph' | 'list'>('graph')
  const [transcript, setTranscript] = useState<string>('')

  // Poll job status
  const pollJobStatus = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/jobs/${id}`)
      const data = await response.json()

      if (response.ok) {
        setStatus(data.status.toLowerCase())
        
        if (data.status === 'COMPLETED') {
          setTasks(data.tasks || [])
          setTranscript(data.transcript || '')
        } else if (data.status === 'FAILED') {
          setError(data.error || 'Job failed')
        } else if (data.status === 'PROCESSING' || data.status === 'PENDING') {
          // Continue polling
          setTimeout(() => pollJobStatus(id), 2000)
        }
      } else {
        setError(data.error || 'Failed to fetch job status')
        setStatus('failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('failed')
    }
  }, [])

  // Handle transcript submission
  const handleSubmit = async (transcriptText: string) => {
    setError(null)
    setStatus('pending')
    setTasks([])

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: transcriptText }),
      })

      const data = await response.json()

      if (response.ok) {
        setJobId(data.jobId)
        
        // Start polling if not immediately completed
        if (data.status === 'COMPLETED' && data.cached) {
          await pollJobStatus(data.jobId)
        } else {
          pollJobStatus(data.jobId)
        }
      } else {
        setError(data.error || 'Failed to submit transcript')
        setStatus('failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('failed')
    }
  }

  // Handle task completion
  const handleTaskComplete = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      })

      if (response.ok) {
        // Refresh job data to get updated task statuses
        if (jobId) {
          const jobResponse = await fetch(`/api/jobs/${jobId}`)
          const jobData = await jobResponse.json()
          if (jobResponse.ok) {
            setTasks(jobData.tasks || [])
          }
        }
      }
    } catch (err) {
      console.error('Failed to update task:', err)
    }
  }

  // Reset to start over
  const handleReset = () => {
    setJobId(null)
    setStatus('idle')
    setTasks([])
    setError(null)
    setTranscript('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900">
      {/* Header */}
      <header className="border-b-4 border-black bg-cyan-400">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="flex items-center gap-3"
            >
              <div className="w-12 h-12 bg-black border-4 border-black rotate-45 flex items-center justify-center">
                <span className="text-cyan-400 text-2xl font-bold -rotate-45">IB</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-black tracking-tight">
                  INSIGHTBOARD
                </h1>
                <p className="text-sm text-black/80 font-mono">DEPENDENCY_ENGINE_v1.0</p>
              </div>
            </motion.div>

            {status === 'completed' && (
              <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                onClick={handleReset}
                className="px-6 py-3 bg-black text-cyan-400 font-bold border-4 border-black hover:bg-purple-600 hover:text-white transition-colors"
              >
                NEW_ANALYSIS
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* Status Banner */}
      <AnimatePresence>
        {status !== 'idle' && status !== 'completed' && (
          <StatusBanner status={status} error={error} />
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <TranscriptInput onSubmit={handleSubmit} />
            </motion.div>
          )}

          {status === 'completed' && tasks.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* View Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => setView('graph')}
                    className={`px-6 py-3 font-bold border-4 border-black transition-all ${
                      view === 'graph'
                        ? 'bg-cyan-400 text-black shadow-[6px_6px_0_#000]'
                        : 'bg-gray-800 text-gray-300 shadow-[4px_4px_0_#000] hover:bg-gray-700'
                    }`}
                  >
                    GRAPH_VIEW
                  </button>
                  <button
                    onClick={() => setView('list')}
                    className={`px-6 py-3 font-bold border-4 border-black transition-all ${
                      view === 'list'
                        ? 'bg-purple-500 text-black shadow-[6px_6px_0_#000]'
                        : 'bg-gray-800 text-gray-300 shadow-[4px_4px_0_#000] hover:bg-gray-700'
                    }`}
                  >
                    LIST_VIEW
                  </button>
                </div>

                <div className="flex items-center gap-4 text-cyan-400 font-mono">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-400 border-2 border-black"></div>
                    <span>READY</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-yellow-400 border-2 border-black"></div>
                    <span>BLOCKED</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-400 border-2 border-black"></div>
                    <span>DONE</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-500 border-2 border-black"></div>
                    <span>ERROR</span>
                  </div>
                </div>
              </div>

              {/* Graph or List View */}
              <AnimatePresence mode="wait">
                {view === 'graph' ? (
                  <motion.div
                    key="graph"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <DependencyGraph
                      tasks={tasks}
                      onTaskComplete={handleTaskComplete}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="list"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <TaskList
                      tasks={tasks}
                      onTaskComplete={handleTaskComplete}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Transcript Preview */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-8 p-6 bg-gray-900 border-4 border-black shadow-[8px_8px_0_#000]"
              >
                <h3 className="text-xl font-bold text-cyan-400 mb-4 font-mono">
                  ORIGINAL_TRANSCRIPT
                </h3>
                <div className="bg-black/50 p-4 rounded border-2 border-cyan-400/30 max-h-48 overflow-y-auto">
                  <p className="text-gray-300 text-sm font-mono whitespace-pre-wrap">
                    {transcript}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t-4 border-black bg-black py-6 mt-20">
        <div className="container mx-auto px-4 text-center">
          <p className="text-cyan-400 font-mono">
            BUILT_WITH <span className="text-purple-400">❤</span> FOR_INSIGHTBOARD_AI
          </p>
          <p className="text-gray-500 text-sm mt-2 font-mono">
            POWERED_BY_CLAUDE_SONNET_4.5 | LEVEL_3_COMPLETE
          </p>
        </div>
      </footer>
    </div>
  )
}
