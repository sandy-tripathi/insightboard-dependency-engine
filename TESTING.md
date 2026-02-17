# Testing Guide

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Test Structure

```
__tests__/
├── unit/
│   ├── validation.test.ts
│   ├── graph.test.ts
│   └── llm.test.ts
├── integration/
│   ├── api.test.ts
│   └── database.test.ts
└── e2e/
    └── user-flow.test.ts
```

## Example Tests

### Unit Test: Validation

```typescript
// __tests__/unit/validation.test.ts
import { validateAndSanitizeTasks } from '@/lib/validation'

describe('validateAndSanitizeTasks', () => {
  test('removes invalid dependency IDs', () => {
    const input = [
      { id: 'task_1', description: 'Task 1', priority: 'high', dependencies: [] },
      { id: 'task_2', description: 'Task 2', priority: 'medium', dependencies: ['task_1', 'task_999'] }
    ]

    const result = validateAndSanitizeTasks(input)

    expect(result.valid).toBe(true)
    expect(result.sanitized).toBe(true)
    expect(result.tasks[1].dependencies).toEqual(['task_1'])
    expect(result.errors).toContain(expect.stringContaining('task_999'))
  })

  test('detects duplicate task IDs', () => {
    const input = [
      { id: 'task_1', description: 'Task 1', priority: 'high', dependencies: [] },
      { id: 'task_1', description: 'Task 1 Duplicate', priority: 'low', dependencies: [] }
    ]

    const result = validateAndSanitizeTasks(input)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain(expect.stringContaining('Duplicate task IDs'))
  })

  test('handles empty task list', () => {
    const result = validateAndSanitizeTasks([])

    expect(result.valid).toBe(true)
    expect(result.tasks).toEqual([])
  })
})
```

### Unit Test: Cycle Detection

```typescript
// __tests__/unit/graph.test.ts
import { detectCycles } from '@/lib/graph'

describe('detectCycles', () => {
  test('detects simple cycle', () => {
    const tasks = [
      { id: 'A', description: 'Task A', priority: 'high', dependencies: ['B'] },
      { id: 'B', description: 'Task B', priority: 'medium', dependencies: ['A'] }
    ]

    const result = detectCycles(tasks)

    expect(result.hasCycles).toBe(true)
    expect(result.cycles.length).toBeGreaterThan(0)
    expect(result.blockedTasks.has('A')).toBe(true)
    expect(result.blockedTasks.has('B')).toBe(true)
  })

  test('no cycles in valid DAG', () => {
    const tasks = [
      { id: 'A', description: 'Task A', priority: 'high', dependencies: [] },
      { id: 'B', description: 'Task B', priority: 'medium', dependencies: ['A'] },
      { id: 'C', description: 'Task C', priority: 'low', dependencies: ['B'] }
    ]

    const result = detectCycles(tasks)

    expect(result.hasCycles).toBe(false)
    expect(result.cycles).toEqual([])
    expect(result.blockedTasks.size).toBe(0)
  })

  test('detects self-loop', () => {
    const tasks = [
      { id: 'A', description: 'Task A', priority: 'high', dependencies: ['A'] }
    ]

    const result = detectCycles(tasks)

    expect(result.hasCycles).toBe(true)
    expect(result.blockedTasks.has('A')).toBe(true)
  })

  test('detects complex cycle in large graph', () => {
    const tasks = [
      { id: 'A', description: 'Task A', priority: 'high', dependencies: [] },
      { id: 'B', description: 'Task B', priority: 'medium', dependencies: ['A'] },
      { id: 'C', description: 'Task C', priority: 'low', dependencies: ['B'] },
      { id: 'D', description: 'Task D', priority: 'high', dependencies: ['C'] },
      { id: 'E', description: 'Task E', priority: 'medium', dependencies: ['D', 'B'] } // Creates cycle
    ]

    // Add cycle: E -> B (already depends on chain A -> B -> C -> D -> E)
    tasks[1].dependencies.push('E')

    const result = detectCycles(tasks)

    expect(result.hasCycles).toBe(true)
  })
})
```

### Integration Test: API

```typescript
// __tests__/integration/api.test.ts
import { POST } from '@/app/api/analyze/route'
import { NextRequest } from 'next/server'

describe('POST /api/analyze', () => {
  test('creates job for valid transcript', async () => {
    const request = new NextRequest('http://localhost:3000/api/analyze', {
      method: 'POST',
      body: JSON.stringify({
        transcript: 'Sarah: We need to complete the design first. John: I will build the frontend after designs are done.'
      })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveProperty('jobId')
    expect(data).toHaveProperty('status')
  })

  test('rejects invalid transcript', async () => {
    const request = new NextRequest('http://localhost:3000/api/analyze', {
      method: 'POST',
      body: JSON.stringify({
        transcript: 'short'
      })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data).toHaveProperty('error')
  })

  test('handles missing transcript', async () => {
    const request = new NextRequest('http://localhost:3000/api/analyze', {
      method: 'POST',
      body: JSON.stringify({})
    })

    const response = await POST(request)

    expect(response.status).toBe(400)
  })
})
```

### E2E Test: User Flow

```typescript
// __tests__/e2e/user-flow.test.ts
import { test, expect } from '@playwright/test'

test.describe('Complete User Flow', () => {
  test('analyze transcript and complete tasks', async ({ page }) => {
    // Navigate to home
    await page.goto('http://localhost:3000')

    // Load sample transcript
    await page.click('button:has-text("LOAD_SAMPLE")')

    // Submit transcript
    await page.click('button:has-text("ANALYZE_TRANSCRIPT")')

    // Wait for processing
    await page.waitForSelector('text=COMPLETED', { timeout: 30000 })

    // Switch to graph view
    await page.click('button:has-text("GRAPH_VIEW")')

    // Verify graph is visible
    await expect(page.locator('.react-flow')).toBeVisible()

    // Find and complete a ready task
    const readyTask = page.locator('[data-status="ready"]').first()
    await readyTask.locator('button:has-text("COMPLETE")').click()

    // Verify task is completed
    await expect(readyTask).toHaveAttribute('data-status', 'completed')

    // Switch to list view
    await page.click('button:has-text("LIST_VIEW")')

    // Verify stats updated
    const completedCount = await page.locator('text=COMPLETED').count()
    expect(completedCount).toBeGreaterThan(0)
  })

  test('handles errors gracefully', async ({ page }) => {
    await page.goto('http://localhost:3000')

    // Try to submit empty transcript
    await page.click('button:has-text("ANALYZE_TRANSCRIPT")')

    // Should show validation error
    await expect(page.locator('input:invalid')).toBeVisible()
  })

  test('idempotency - same transcript returns cached result', async ({ page }) => {
    const transcript = 'Unique test transcript ' + Date.now()

    // First submission
    await page.goto('http://localhost:3000')
    await page.fill('textarea', transcript)
    await page.click('button:has-text("ANALYZE_TRANSCRIPT")')
    await page.waitForSelector('text=COMPLETED', { timeout: 30000 })

    const firstJobId = await page.getAttribute('[data-job-id]', 'data-job-id')

    // Reset and submit same transcript
    await page.click('button:has-text("NEW_ANALYSIS")')
    await page.fill('textarea', transcript)
    await page.click('button:has-text("ANALYZE_TRANSCRIPT")')

    // Should complete faster (cached)
    await page.waitForSelector('text=COMPLETED', { timeout: 5000 })

    const secondJobId = await page.getAttribute('[data-job-id]', 'data-job-id')

    // Job IDs should match (idempotent)
    expect(firstJobId).toBe(secondJobId)
  })
})
```

## Manual Testing Checklist

### Functional Tests

- [ ] Submit valid transcript → job created
- [ ] Submit invalid transcript → error shown
- [ ] Submit duplicate transcript → cached result returned
- [ ] Long transcript (2000+ words) → processes correctly
- [ ] Transcript with special characters → handles correctly

### UI Tests

- [ ] Graph view renders correctly
- [ ] List view displays all tasks
- [ ] Can switch between views
- [ ] Task cards show correct status colors
- [ ] Dependencies display correctly
- [ ] Complete button works
- [ ] Completing task unblocks dependents
- [ ] Cycle warnings display
- [ ] Mobile responsive layout works
- [ ] Animations smooth (60fps)

### Performance Tests

- [ ] Small graph (5 tasks) → < 1s render
- [ ] Medium graph (20 tasks) → < 2s render
- [ ] Large graph (100 tasks) → < 5s render
- [ ] API response time < 200ms
- [ ] LLM processing < 15s
- [ ] Page load < 3s

### Error Handling

- [ ] Network error → user-friendly message
- [ ] API timeout → retry or error state
- [ ] Invalid API key → clear error
- [ ] Database connection error → graceful degradation
- [ ] LLM rate limit → queue and retry

### Browser Compatibility

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

## Load Testing

```bash
# Install Apache Bench
apt-get install apache2-utils

# Test analyze endpoint
ab -n 100 -c 10 -T 'application/json' -p transcript.json http://localhost:3000/api/analyze

# Test job status endpoint
ab -n 1000 -c 50 http://localhost:3000/api/jobs/test-job-id
```

## Continuous Integration

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run lint
      - run: npm run type-check
      - run: npm test
      - run: npm run build
```

## Coverage Goals

- **Unit Tests**: > 80% coverage
- **Integration Tests**: All API endpoints
- **E2E Tests**: Critical user paths
- **Overall**: > 70% code coverage

---

**Note**: Run tests frequently during development to catch issues early!
