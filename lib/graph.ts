import { RawTask } from './validation'

export interface CycleDetectionResult {
  hasCycles: boolean
  cycles: string[][]
  blockedTasks: Set<string>
}

/**
 * Detects cycles in a dependency graph using DFS with color-coding
 * 
 * Algorithm:
 * - White (0): Unvisited node
 * - Gray (1): Currently visiting (in recursion stack)
 * - Black (2): Fully processed
 * 
 * When we encounter a Gray node, we've found a cycle (back edge)
 * 
 * Time Complexity: O(V + E) where V = number of tasks, E = number of dependencies
 * Space Complexity: O(V) for recursion stack and color tracking
 */
export function detectCycles(tasks: RawTask[]): CycleDetectionResult {
  const result: CycleDetectionResult = {
    hasCycles: false,
    cycles: [],
    blockedTasks: new Set(),
  }

  // Build adjacency list
  const graph = new Map<string, string[]>()
  tasks.forEach(task => {
    graph.set(task.id, task.dependencies)
  })

  // Color states: 0 = white (unvisited), 1 = gray (visiting), 2 = black (processed)
  const colors = new Map<string, number>()
  const parent = new Map<string, string | null>()
  
  // Initialize all nodes as white
  tasks.forEach(task => {
    colors.set(task.id, 0)
    parent.set(task.id, null)
  })

  /**
   * DFS visit function
   * Returns the start node of a cycle if found, null otherwise
   */
  function dfsVisit(nodeId: string, path: string[]): string | null {
    colors.set(nodeId, 1) // Mark as gray (visiting)
    path.push(nodeId)

    const dependencies = graph.get(nodeId) || []

    for (const depId of dependencies) {
      const depColor = colors.get(depId)

      if (depColor === 1) {
        // Found a back edge (cycle)!
        result.hasCycles = true
        
        // Extract the cycle from the path
        const cycleStartIndex = path.indexOf(depId)
        const cycle = path.slice(cycleStartIndex)
        cycle.push(depId) // Close the cycle
        
        result.cycles.push(cycle)
        cycle.forEach(id => result.blockedTasks.add(id))
        
        return depId
      } else if (depColor === 0) {
        // White node - visit it
        parent.set(depId, nodeId)
        const cycleStart = dfsVisit(depId, path)
        if (cycleStart !== null) {
          return cycleStart
        }
      }
      // Black node (already processed) - skip
    }

    colors.set(nodeId, 2) // Mark as black (processed)
    path.pop()
    return null
  }

  // Run DFS from each unvisited node
  for (const task of tasks) {
    if (colors.get(task.id) === 0) {
      dfsVisit(task.id, [])
    }
  }

  return result
}

/**
 * Determines which tasks are ready to start based on dependencies
 */
export function getReadyTasks(
  tasks: RawTask[],
  completedTaskIds: Set<string>,
  blockedTaskIds: Set<string>
): string[] {
  const readyIds: string[] = []

  for (const task of tasks) {
    // Skip if already completed or blocked
    if (completedTaskIds.has(task.id) || blockedTaskIds.has(task.id)) {
      continue
    }

    // Check if all dependencies are completed
    const allDependenciesMet = task.dependencies.every(depId =>
      completedTaskIds.has(depId)
    )

    if (allDependenciesMet) {
      readyIds.push(task.id)
    }
  }

  return readyIds
}

/**
 * Builds a topological sort (execution order) if no cycles exist
 */
export function topologicalSort(tasks: RawTask[]): string[] | null {
  const { hasCycles } = detectCycles(tasks)
  if (hasCycles) {
    return null // Cannot sort with cycles
  }

  const graph = new Map<string, string[]>()
  const inDegree = new Map<string, number>()

  // Initialize
  tasks.forEach(task => {
    graph.set(task.id, [])
    inDegree.set(task.id, 0)
  })

  // Build graph and calculate in-degrees
  tasks.forEach(task => {
    task.dependencies.forEach(depId => {
      const neighbors = graph.get(depId) || []
      neighbors.push(task.id)
      graph.set(depId, neighbors)
      inDegree.set(task.id, (inDegree.get(task.id) || 0) + 1)
    })
  })

  // Kahn's algorithm
  const queue: string[] = []
  const result: string[] = []

  // Start with nodes that have no dependencies
  inDegree.forEach((degree, nodeId) => {
    if (degree === 0) {
      queue.push(nodeId)
    }
  })

  while (queue.length > 0) {
    const nodeId = queue.shift()!
    result.push(nodeId)

    const neighbors = graph.get(nodeId) || []
    neighbors.forEach(neighborId => {
      const newDegree = (inDegree.get(neighborId) || 0) - 1
      inDegree.set(neighborId, newDegree)
      if (newDegree === 0) {
        queue.push(neighborId)
      }
    })
  }

  return result.length === tasks.length ? result : null
}
