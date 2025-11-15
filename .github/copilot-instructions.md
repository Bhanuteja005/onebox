# Onebox Email Aggregator - AI Agent Instructions

## Project Overview

This is a real-time email aggregation platform with AI-powered categorization. The system uses persistent IMAP IDLE connections to sync multiple email accounts, indexes them in Elasticsearch, categorizes with AI (5 labels), and provides a React frontend for management.

## Architecture & Key Components

### Backend Structure (`packages/backend/src/`)

**IMAP Connector** (`services/imap-connector.ts`)
- Uses `imapflow` library with persistent IDLE connections (not cron jobs)
- On connect: fetches last 30 days of emails, then maintains IDLE for real-time
- Passwords encrypted with AES before PostgreSQL storage
- Auto-reconnects on disconnection with 10s backoff

**Email Processing Pipeline** (`services/email-processor.ts`)
- BullMQ worker processes incoming emails sequentially:
  1. Save to PostgreSQL (metadata)
  2. AI categorize (5 labels)
  3. Index in Elasticsearch (full-text search)
  4. Send notifications if "Interested"

**AI Categorizer** (`services/email-categorizer.ts`)
- Uses OpenAI GPT-4 for classification (when API key present)
- Falls back to keyword-based mock categorizer without API key
- 5 labels: Interested, Meeting Booked, Not Interested, Spam, Out of Office
- "Interested" triggers Slack webhook + external webhook POST

**Search & Indexing** (`services/elasticsearch.ts`)
- Custom ES mapping with email-specific analyzer
- Supports full-text search across subject/body and filters by account/folder/label
- Updates labels in both PostgreSQL and Elasticsearch

**RAG Service** (`services/rag.ts`)
- ChromaDB vector store with product/outreach context
- Generates embeddings with OpenAI `text-embedding-ada-002`
- Retrieves relevant context and generates reply with GPT-4
- Mock fallback when OpenAI unavailable

### Frontend (`app/`)

**Next.js App Router** with client-side state management
- `page.tsx`: Main dashboard with email list + detail view
- `api.ts`: Axios client for backend communication
- `types.ts`: Shared TypeScript interfaces with backend

### Database Schema (`packages/backend/src/db/schema.ts`)

**Tables:**
- `accounts`: IMAP credentials (password AES-encrypted)
- `emails`: Normalized email data with JSONB for arrays

**Important:** Uses Drizzle ORM with raw SQL fallback for table creation

## Development Workflows

### Adding New Email Account

```typescript
POST /api/accounts
{
  "host": "imap.gmail.com",
  "port": 993,
  "secure": true,
  "user": "email@gmail.com",
  "password": "app-password",  // Gets encrypted before storage
  "folders": ["INBOX"]
}
```

Backend automatically connects and starts syncing.

### Testing Email Flow (Without Real IMAP)

```typescript
POST /api/emails/test/inject  // Dev only
{
  "accountId": "existing-account-id",
  "from": "test@example.com",
  "to": ["you@example.com"],
  "subject": "Test email",
  "bodyText": "Content here"
}
```

This bypasses IMAP and injects directly into processing queue.

### Running Services

```bash
# Terminal 1: Infrastructure
docker-compose up -d

# Terminal 2: Backend
cd packages/backend
npm run dev

# Terminal 3: Frontend
npm run dev:frontend
```

**Critical:** Backend must start before frontend. Elasticsearch must be healthy.

## Common Patterns & Conventions

### Error Handling
- Services log errors but don't throw (graceful degradation)
- Mock fallbacks when external services unavailable (OpenAI, ChromaDB)
- IMAP auto-reconnects on failure

### Async Processing
- All incoming emails → BullMQ queue (not synchronous)
- Worker processes with 5 concurrency, 3 retries
- Job IDs = email IDs (deduplication)

### Type Safety
- Shared `types/index.ts` between frontend and backend
- All API responses typed
- Database schema uses Drizzle type inference

### Configuration
- All secrets in `.env` (never committed)
- `config/index.ts` centralizes environment variables
- Sensible defaults for local development

## Critical Implementation Details

### IMAP IDLE Implementation
- **Must** use `imapflow` library (not `node-imap`)
- IDLE per folder, not per account
- `client.on('exists')` event triggers new message fetch
- Maintain connection map: `Map<accountId, ImapFlow>`

### Email Categorization Flow
```typescript
email → categorize() → updateDB() → indexES() → notify()
```
All steps in worker, not in API route.

### Search Implementation
- **Always** query Elasticsearch (not PostgreSQL)
- PostgreSQL for metadata/account management only
- ES `multi_match` across subject^3, bodyText^2, from, to

### Notifications
- Slack: incoming webhook with formatted blocks
- External: POST JSON to webhook.site
- Only triggered when label === "Interested"

## Testing Approach

**Unit Tests** (`src/__tests__/`)
- Mock IMAP connections (integration tests need real accounts)
- Test AI categorizer with sample emails
- Verify label assignments match expected keywords

**Manual Testing**
- Use Postman collection for API workflows
- Add Gmail account with app password
- Watch logs for processing pipeline

**Debugging Tips**
- Check `docker-compose ps` for service health
- ES health: `curl localhost:9200/_cluster/health`
- Backend logs show full processing pipeline

## Environment-Specific TODOs

When extending this project, configure:
- `OPENAI_API_KEY` for real AI categorization (otherwise uses mock)
- `SLACK_WEBHOOK_URL` for Slack notifications
- `EXTERNAL_WEBHOOK_URL` for webhook.site demo
- `ENCRYPTION_SECRET` for IMAP password encryption (32+ chars)

## Dependencies & External Services

**Required (Docker):**
- Elasticsearch 8.x (port 9200)
- PostgreSQL 15 (port 5432)
- Redis 7 (port 6379)

**Optional:**
- ChromaDB (port 8000) - for RAG
- Kibana (port 5601) - for ES debugging

**npm Packages:**
- `imapflow`: IMAP client with IDLE support
- `mailparser`: Parse raw email source
- `bullmq`: Queue processing
- `drizzle-orm`: Database ORM
- `@elastic/elasticsearch`: ES client
- `openai`: AI categorization + embeddings

## API Endpoint Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/accounts` | Add IMAP account |
| GET | `/api/accounts` | List accounts |
| DELETE | `/api/accounts/:id` | Remove account |
| GET | `/api/emails` | Search (ES query) |
| GET | `/api/emails/:id` | Get single email |
| POST | `/api/emails/:id/label` | Override AI label |
| POST | `/api/emails/test/inject` | Inject test email (dev) |
| POST | `/api/rag/:id/suggest` | Get RAG reply |

## Known Limitations

- Single-node ES (not production-ready clustering)
- No authentication (implement JWT for production)
- IMAP password encryption uses single secret (use KMS in production)
- No email sending capability (read-only)
- Frontend polling instead of WebSockets (simpler for demo)
- Vector DB context is hardcoded samples (should be dynamic)

## Quick Reference

**Start Everything:**
```bash
docker-compose up -d && cd packages/backend && npm run dev
```

**Check ES Index:**
```bash
curl localhost:9200/emails/_search?pretty
```

**Test Categorizer:**
```bash
cd packages/backend && npm test -- email-categorizer
```

**View Queue:**
Check logs for BullMQ job processing status.
