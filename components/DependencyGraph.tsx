'use client'

import { useCallback, useEffect, useState } from 'react'
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  BackgroundVariant,
  ConnectionLineType,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { Task } from '@/app/page'
import { motion } from 'framer-motion'

interface DependencyGraphProps {
  tasks: Task[]
  onTaskComplete: (taskId: string) => void
}

// Custom Node Component
const TaskNode = ({ data }: any) => {
  const getNodeColor = (status: string) => {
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
        return 'bg-red-600'
      case 'medium':
        return 'bg-yellow-600'
      case 'low':
        return 'bg-green-600'
      default:
        return 'bg-gray-600'
    }
  }

  return (
    <div
      className={`${getNodeColor(data.status)} border-4 border-black shadow-[6px_6px_0_#000] p-4 min-w-[250px] max-w-[300px]`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-black font-bold font-mono text-sm">
          [{data.id}]
        </span>
        <span className={`${getPriorityColor(data.priority)} text-white px-2 py-1 text-xs font-bold border-2 border-black`}>
          {data.priority.toUpperCase()}
        </span>
      </div>

      {/* Description */}
      <p className="text-black font-mono text-sm mb-3 break-words">
        {data.description}
      </p>

      {/* Status Badge */}
      <div className="text-black font-bold font-mono text-xs mb-2">
        STATUS: {data.status.toUpperCase()}
      </div>

      {/* Cycle Warning */}
      {data.cycleDetected && (
        <div className="bg-red-700 text-white px-2 py-1 text-xs font-bold border-2 border-black mb-2">
          ⚠️ CYCLE
        </div>
      )}

      {/* Complete Button */}
      {data.status === 'ready' && (
        <button
          onClick={() => data.onComplete(data.id)}
          className="w-full mt-2 px-3 py-2 bg-black text-white font-bold border-2 border-black hover:bg-gray-800 transition-colors text-sm"
        >
          COMPLETE
        </button>
      )}
    </div>
  )
}

const nodeTypes = {
  taskNode: TaskNode,
}

export default function DependencyGraph({ tasks, onTaskComplete }: DependencyGraphProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  // Calculate graph layout using a simple hierarchical layout
  const calculateLayout = useCallback((tasks: Task[]) => {
    const nodeMap = new Map<string, Task>()
    tasks.forEach(task => nodeMap.set(task.id, task))

    // Calculate depth (longest path from node)
    const depths = new Map<string, number>()
    
    const calculateDepth = (taskId: string, visited: Set<string>): number => {
      if (depths.has(taskId)) return depths.get(taskId)!
      if (visited.has(taskId)) return 0 // Cycle detected
      
      visited.add(taskId)
      const task = nodeMap.get(taskId)
      if (!task || task.dependencies.length === 0) {
        depths.set(taskId, 0)
        return 0
      }

      const maxDepth = Math.max(
        ...task.dependencies.map(depId => calculateDepth(depId, new Set(visited)))
      )
      const depth = maxDepth + 1
      depths.set(taskId, depth)
      return depth
    }

    tasks.forEach(task => calculateDepth(task.id, new Set()))

    // Group nodes by depth
    const depthGroups = new Map<number, string[]>()
    depths.forEach((depth, taskId) => {
      if (!depthGroups.has(depth)) depthGroups.set(depth, [])
      depthGroups.get(depth)!.push(taskId)
    })

    // Create nodes with positions
    const newNodes: Node[] = []
    const horizontalSpacing = 400
    const verticalSpacing = 200
    const maxDepth = Math.max(...Array.from(depths.values()))

    depthGroups.forEach((taskIds, depth) => {
      const x = depth * horizontalSpacing
      taskIds.forEach((taskId, index) => {
        const task = nodeMap.get(taskId)!
        const y = index * verticalSpacing
        
        newNodes.push({
          id: taskId,
          type: 'taskNode',
          position: { x, y },
          data: {
            id: task.id,
            description: task.description,
            priority: task.priority,
            status: task.status,
            cycleDetected: task.cycleDetected,
            onComplete: onTaskComplete,
          },
        })
      })
    })

    // Create edges
    const newEdges: Edge[] = []
    tasks.forEach(task => {
      task.dependencies.forEach(depId => {
        const depTask = nodeMap.get(depId)
        const isCompleted = depTask?.status === 'completed'
        
        newEdges.push({
          id: `${depId}-${task.id}`,
          source: depId,
          target: task.id,
          type: 'smoothstep',
          animated: !isCompleted,
          style: {
            stroke: isCompleted ? '#60a5fa' : '#22d3ee',
            strokeWidth: 3,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isCompleted ? '#60a5fa' : '#22d3ee',
          },
        })
      })
    })

    return { nodes: newNodes, edges: newEdges }
  }, [onTaskComplete])

  useEffect(() => {
    const { nodes: newNodes, edges: newEdges } = calculateLayout(tasks)
    setNodes(newNodes)
    setEdges(newEdges)
  }, [tasks, calculateLayout, setNodes, setEdges])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full h-[700px] bg-gray-950 border-4 border-black shadow-[8px_8px_0_#000]"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        connectionLineType={ConnectionLineType.SmoothStep}
        fitView
        fitViewOptions={{
          padding: 0.2,
        }}
        minZoom={0.1}
        maxZoom={1.5}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={2}
          color="#22d3ee"
        />
        <Controls
          className="bg-gray-900 border-4 border-black shadow-[4px_4px_0_#000]"
          style={{
            button: {
              backgroundColor: '#0f172a',
              borderBottom: '2px solid #000',
              color: '#22d3ee',
            },
          }}
        />
      </ReactFlow>

      {/* Graph Info */}
      <div className="absolute top-4 right-4 bg-gray-900 border-4 border-black shadow-[6px_6px_0_#000] p-4 font-mono text-sm">
        <div className="text-cyan-400 font-bold mb-2">[GRAPH_INFO]</div>
        <div className="text-gray-300 space-y-1">
          <div>TASKS: {tasks.length}</div>
          <div>EDGES: {edges.length}</div>
          <div>COMPLETED: {tasks.filter(t => t.status === 'completed').length}</div>
        </div>
      </div>
    </motion.div>
  )
}
