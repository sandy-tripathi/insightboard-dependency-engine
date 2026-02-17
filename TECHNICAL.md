# Technical Documentation

## Architecture Overview

### System Design

```
┌─────────────┐
│   Browser   │
│   (Client)  │
└──────┬──────┘
       │ HTTP/HTTPS
       │
┌──────▼──────────────────────────────────────┐
│           Next.js App Router                │
│  ┌────────────────────────────────────┐     │
│  │      Frontend Components           │     │
│  │  - TranscriptInput                 │     │
│  │  - DependencyGraph (React Flow)    │     │
│  │  - TaskList                        │     │
│  └────────────────────────────────────┘     │
│                                              │
│  ┌────────────────────────────────────┐     │
│  │        API Routes                  │     │
│  │  POST /api/analyze                 │     │
│  │  GET  /api/jobs/:id                │     │
│  │  PATCH /api/tasks/:id              │     │
│  └────────────┬───────────────────────┘     │
└───────────────┼──────────────────────────────┘
                │
                │
      ┌─────────▼──────────┐
      │   Job Queue        │
      │  (In-Memory)       │
      └─────────┬──────────┘
                │
     ┌──────────▼─────────┐
     │  LLM Integration   │
     │  (Anthropic API)   │
     └──────────┬─────────┘
                │
     ┌──────────▼─────────┐
     │   Validation &     │
     │   Cycle Detection  │
     └──────────┬─────────┘
                │
     ┌──────────▼─────────┐
     │   PostgreSQL DB    │
     │  - Transcripts     │
     │  - Jobs            │
     │  - Tasks           │
     └────────────────────┘
```

## Core Algorithms

### 1. Cycle Detection (DFS-based)

**File**: `lib/graph.ts`

**Algorithm**: Depth-First Search with Color Coding

**Implementation**:
```typescript
// Color states:
// 0 (White) = Unvisited
// 1 (Gray)  = Currently visiting (in recursion stack)
// 2 (Black) = Fully processed

function detectCycles(tasks: Task[]) {
  // If we encounter a GRAY node during traversal,
  // we've found a back edge (cycle)
  
  // Time: O(V + E)
  // Space: O(V)
}
```

**Why this approach?**
- Detects all cycles, not just one
- Efficient for DAG validation
- Returns specific tasks involved in cycles
- Industry-standard algorithm

**Trade-offs**:
- Recursive (stack depth limited by input size)
- Could use iterative DFS for very large graphs
- For 1000+ tasks, consider Tarjan's algorithm

### 2. Idempotency via Content Hashing

**File**: `lib/validation.ts`

**Algorithm**: SHA-256 Hashing

**Flow**:
```
1. User submits transcript
2. Generate SHA-256 hash of content
3. Check database for existing hash
4. If found:
   - Return cached result (if completed)
   - Return existing job ID (if processing)
5. If not found:
   - Create new job
   - Process transcript
```

**Benefits**:
- Prevents duplicate LLM API calls (cost savings)
- Fast lookup (indexed hash column)
- Deterministic (same input = same hash)

**Limitations**:
- Whitespace changes create new hash
- Solution: Normalize content before hashing

### 3. Dependency Resolution

**File**: `lib/graph.ts`

**Algorithm**: Topological Sort (Kahn's Algorithm)

**Purpose**: Determine valid execution order

**Implementation**:
```typescript
function topologicalSort(tasks: Task[]): string[] | null {
  // Returns null if cycles exist
  // Otherwise returns valid execution order
  
  // Time: O(V + E)
  // Space: O(V)
}
```

**Use cases**:
- Determine which tasks can run in parallel
- Suggest optimal execution order
- Validate dependency graph structure

## Data Models

### Database Schema

#### Transcripts Table
```sql
CREATE TABLE transcripts (
  id            TEXT PRIMARY KEY,
  content       TEXT NOT NULL,
  content_hash  TEXT UNIQUE NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_content_hash ON transcripts(content_hash);
```

**Design decisions**:
- `content_hash` is unique for idempotency
- `TEXT` type for unlimited transcript length
- CUID for IDs (better than UUIDs for databases)

#### Jobs Table
```sql
CREATE TABLE jobs (
  id            TEXT PRIMARY KEY,
  transcript_id TEXT NOT NULL REFERENCES transcripts(id) ON DELETE CASCADE,
  status        TEXT NOT NULL CHECK(status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
  result        JSONB,
  error         TEXT,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_transcript_id ON jobs(transcript_id);
CREATE INDEX idx_status ON jobs(status);
```

**Design decisions**:
- Foreign key with CASCADE delete
- Status enum for type safety
- JSONB for flexible result storage
- Indexed status for queue queries

#### Tasks Table
```sql
CREATE TABLE tasks (
  id              TEXT PRIMARY KEY,
  job_id          TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  description     TEXT NOT NULL,
  priority        TEXT NOT NULL CHECK(priority IN ('LOW', 'MEDIUM', 'HIGH')),
  dependencies    TEXT[] NOT NULL,
  status          TEXT NOT NULL CHECK(status IN ('READY', 'BLOCKED', 'COMPLETED', 'ERROR')),
  cycle_detected  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_job_id ON tasks(job_id);
CREATE INDEX idx_status ON tasks(status);
```

**Design decisions**:
- Array of dependencies (PostgreSQL array type)
- Status tracking for UI updates
- Cycle flag for error display

## API Design

### RESTful Endpoints

#### POST /api/analyze
**Purpose**: Submit transcript for analysis

**Request**:
```json
{
  "transcript": "Meeting notes..."
}
```

**Response** (201 Created):
```json
{
  "jobId": "clx1234567890",
  "status": "PENDING",
  "message": "Job created and queued"
}
```

**Error Response** (400 Bad Request):
```json
{
  "error": "Invalid request",
  "details": [...]
}
```

**Design decisions**:
- Returns immediately with job ID (async pattern)
- Idempotent (same transcript returns cached result)
- Validates input before queueing

#### GET /api/jobs/:jobId
**Purpose**: Check job status and get results

**Response** (200 OK):
```json
{
  "id": "clx1234567890",
  "status": "COMPLETED",
  "tasks": [...],
  "transcript": "...",
  "createdAt": "2025-02-17T10:00:00Z"
}
```

**Polling strategy**:
- Client polls every 2 seconds
- Exponential backoff after 30 seconds
- Timeout after 2 minutes

**Alternative**: WebSockets for real-time updates

#### PATCH /api/tasks/:taskId
**Purpose**: Update task status

**Request**:
```json
{
  "status": "completed"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "task": {
    "id": "task_1",
    "status": "completed"
  }
}
```

**Side effects**:
- Automatically unblocks dependent tasks
- Updates are transactional

## Frontend Architecture

### Component Hierarchy

```
App (page.tsx)
├── TranscriptInput
│   └── [Textarea, Submit Button]
├── StatusBanner
│   └── [Loading States]
└── Results View
    ├── DependencyGraph (React Flow)
    │   └── TaskNode (Custom)
    └── TaskList
        └── TaskCard
```

### State Management

**Pattern**: React Hooks + Context (if needed)

**State Location**:
- `page.tsx`: Global app state (jobId, status, tasks)
- Components: Local UI state (input values, animations)

**Why not Redux?**
- Simple state requirements
- No complex state transitions
- Reduces bundle size

**Future**: Consider Zustand for scaling

### Styling Approach

**Framework**: Tailwind CSS

**Design System**: Neo-Brutalist Tech
- Bold geometric shapes
- High contrast colors (cyan, purple, amber)
- Harsh shadows and borders
- Monospace typography (JetBrains Mono)
- Intentionally raw aesthetic

**Custom Classes**:
```css
.brutalist-border {
  border: 3px solid #000;
  box-shadow: 6px 6px 0 #000;
}
```

**Animations**: Framer Motion
- Smooth page transitions
- Staggered list reveals
- Micro-interactions on hover

## Performance Considerations

### Frontend Optimization

1. **Code Splitting**
   - React Flow loaded only when needed
   - Heavy components use dynamic imports

2. **Rendering**
   - React.memo for expensive components
   - Virtual scrolling for 100+ tasks
   - Debounced task updates

3. **Bundle Size**
   - Tree-shaking enabled
   - Minimal dependencies
   - Current bundle: ~250KB gzipped

### Backend Optimization

1. **Database Queries**
   - Indexed foreign keys
   - Eager loading with `include`
   - Connection pooling

2. **API Response**
   - Only return necessary fields
   - Paginate large result sets
   - Compress responses (gzip)

3. **LLM Calls**
   - Content-based caching
   - Temperature tuning for consistency
   - Token limit optimization

## Security Considerations

### Current Implementation

1. **Input Validation**
   - Zod schema validation
   - XSS prevention (React escapes by default)
   - SQL injection prevention (Prisma ORM)

2. **API Security**
   - Environment variables for secrets
   - CORS enabled for production domain
   - Rate limiting (to be added)

### Production Enhancements

1. **Authentication**
   - NextAuth.js for user auth
   - JWT tokens
   - Session management

2. **Authorization**
   - User-scoped data access
   - API key management
   - Role-based permissions

3. **Rate Limiting**
   - Per-IP rate limiting
   - Per-user quotas
   - DDoS protection (Cloudflare)

4. **Data Protection**
   - Encrypt sensitive data at rest
   - HTTPS only
   - Database backups

## Testing Strategy

### Unit Tests
```typescript
// lib/validation.test.ts
test('removes invalid dependency IDs', () => {
  const result = validateAndSanitizeTasks([...])
  expect(result.sanitized).toBe(true)
})
```

### Integration Tests
```typescript
// api/analyze.test.ts
test('POST /api/analyze creates job', async () => {
  const response = await request(app)
    .post('/api/analyze')
    .send({ transcript: '...' })
  expect(response.status).toBe(201)
})
```

### E2E Tests
```typescript
// playwright/dependency-graph.spec.ts
test('complete task flow', async ({ page }) => {
  await page.goto('/')
  await page.fill('textarea', 'Meeting notes...')
  await page.click('button:has-text("Analyze")')
  await page.waitForSelector('.react-flow')
})
```

## Monitoring & Observability

### Logging
- Request/response logging
- Error tracking with Sentry
- Performance metrics

### Metrics
- API response times
- LLM call duration
- Database query performance
- Job queue depth

### Alerts
- Failed jobs > 10%
- API latency > 2s
- Database connection errors
- API quota exhaustion

## Scalability

### Current Limits
- In-memory job queue: 1000 concurrent jobs
- Database: ~10K tasks/graph
- API: ~100 requests/minute

### Scaling Path

**Phase 1** (10K users):
- Add Redis for job queue
- Database read replicas
- CDN for static assets

**Phase 2** (100K users):
- Microservices architecture
- Event-driven processing
- Horizontal scaling
- Kubernetes deployment

**Phase 3** (1M users):
- Multi-region deployment
- Edge computing (Vercel Edge)
- Advanced caching strategies
- ML model optimization

## Future Enhancements

### Short-term (v1.1)
- [ ] Export to CSV/JSON
- [ ] Task editing
- [ ] Undo/redo
- [ ] Keyboard shortcuts

### Medium-term (v2.0)
- [ ] Real-time collaboration
- [ ] Project templates
- [ ] Advanced analytics
- [ ] Mobile app

### Long-term (v3.0)
- [ ] AI-powered suggestions
- [ ] Integrations (Jira, Asana, etc.)
- [ ] Custom workflows
- [ ] Team workspaces

---

## Contributing

See `CONTRIBUTING.md` for guidelines on:
- Code style
- Testing requirements
- Pull request process
- Issue reporting

---

## License

MIT License - see `LICENSE` file for details
