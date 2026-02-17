import { z } from 'zod'

// Task schema from LLM
export const TaskSchema = z.object({
  id: z.string().min(1, 'Task ID is required'),
  description: z.string().min(1, 'Description is required'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  dependencies: z.array(z.string()).default([]),
})

export const TaskArraySchema = z.array(TaskSchema)

export type RawTask = z.infer<typeof TaskSchema>

// API request schemas
export const AnalyzeRequestSchema = z.object({
  transcript: z.string().min(10, 'Transcript must be at least 10 characters'),
})

export const TaskUpdateSchema = z.object({
  status: z.enum(['ready', 'blocked', 'completed', 'error']),
})

// Validation result
export interface ValidationResult {
  valid: boolean
  tasks: RawTask[]
  errors: string[]
  sanitized: boolean
}

/**
 * Validates and sanitizes tasks from LLM output
 * Removes invalid dependency IDs that don't exist in the task list
 */
export function validateAndSanitizeTasks(
  rawTasks: unknown
): ValidationResult {
  const result: ValidationResult = {
    valid: false,
    tasks: [],
    errors: [],
    sanitized: false,
  }

  // Parse with Zod
  const parseResult = TaskArraySchema.safeParse(rawTasks)
  
  if (!parseResult.success) {
    result.errors.push('Invalid task structure')
    result.errors.push(...parseResult.error.errors.map(e => e.message))
    return result
  }

  let tasks = parseResult.data

  // Build set of valid task IDs
  const validIds = new Set(tasks.map(t => t.id))

  // Check for duplicate IDs
  const idCounts = new Map<string, number>()
  tasks.forEach(task => {
    idCounts.set(task.id, (idCounts.get(task.id) || 0) + 1)
  })

  const duplicates = Array.from(idCounts.entries())
    .filter(([_, count]) => count > 1)
    .map(([id, _]) => id)

  if (duplicates.length > 0) {
    result.errors.push(`Duplicate task IDs found: ${duplicates.join(', ')}`)
  }

  // Sanitize dependencies - remove invalid IDs
  tasks = tasks.map(task => {
    const originalDeps = task.dependencies
    const validDeps = task.dependencies.filter(depId => validIds.has(depId))
    
    if (originalDeps.length !== validDeps.length) {
      result.sanitized = true
      const invalidDeps = originalDeps.filter(d => !validIds.has(d))
      result.errors.push(
        `Task "${task.id}" has invalid dependencies removed: ${invalidDeps.join(', ')}`
      )
    }

    return {
      ...task,
      dependencies: validDeps,
    }
  })

  result.tasks = tasks
  result.valid = duplicates.length === 0
  
  return result
}

/**
 * Generate SHA-256 hash for idempotency
 */
export async function generateHash(content: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(content.trim().toLowerCase())
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  return hashHex
}
