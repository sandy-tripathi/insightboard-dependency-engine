import Groq from 'groq-sdk'

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
})

export interface LLMTask {
  id: string
  description: string
  priority: 'low' | 'medium' | 'high'
  dependencies: string[]
}

export async function analyzeTranscript(transcript: string): Promise<LLMTask[]> {
  const prompt = `You are an AI assistant that analyzes meeting transcripts and extracts actionable tasks with dependencies.

Analyze the following meeting transcript and identify all tasks that need to be completed. For each task:
1. Assign a unique ID (use format: task_1, task_2, task_3, etc.)
2. Write a clear, actionable description
3. Assign a priority (low, medium, or high)
4. Identify which other tasks must be completed BEFORE this task can start (dependencies)

CRITICAL RULES:
- Only reference task IDs that actually exist in your output
- Use the exact ID format: task_1, task_2, etc.
- Dependencies should be an array of task IDs (can be empty if no dependencies)
- DO NOT create circular dependencies
- Return ONLY a valid JSON array, no markdown, no explanation

Example output:
[
  {
    "id": "task_1",
    "description": "Clear actionable description",
    "priority": "high",
    "dependencies": []
  },
  {
    "id": "task_2",
    "description": "Another task description",
    "priority": "medium",
    "dependencies": ["task_1"]
  }
]

Meeting Transcript:
${transcript}

Return ONLY the JSON array, nothing else.`

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
    })

    let text = completion.choices[0]?.message?.content || ''
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

    const tasks = JSON.parse(text)

    if (!Array.isArray(tasks)) {
      throw new Error('Response is not an array')
    }

    return tasks as LLMTask[]
  } catch (error) {
    console.error('Groq Error:', error)
    throw new Error(`Failed to analyze transcript: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}