# 📧 Onebox Email Aggregator

A real-time email aggregation platform with AI-powered categorization, Elasticsearch indexing, and RAG-based suggested replies.

## 🎯 Features Implemented

✅ **Real-time IMAP Sync** - Persistent IDLE connections for multiple accounts  
✅ **30-Day Initial Sync** - Fetches last 30 days of emails on first connect  
✅ **Elasticsearch Indexing** - Full-text search with filters  
✅ **AI Categorization** - 5 labels: Interested, Meeting Booked, Not Interested, Spam, Out of Office  
✅ **Slack Notifications** - Sends webhook for "Interested" emails  
✅ **External Webhooks** - POST to webhook.site for demo  
✅ **REST API** - Complete CRUD for accounts and emails  
✅ **React Frontend** - Search, filter, view, and manage emails  
✅ **RAG Suggested Replies** - Vector DB + LLM for intelligent replies  
✅ **BullMQ Processing** - Queue-based email processing  

## 🏗️ Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│ IMAP Servers│─────>│ IMAP Connector│─────>│  BullMQ     │
│ (Multiple)  │ IDLE │  (ImapFlow)   │      │  Queue      │
└─────────────┘      └──────────────┘      └──────┬──────┘
                                                   │
                     ┌─────────────────────────────▼──┐
                     │   Email Processor Worker       │
                     │  1. Save to PostgreSQL         │
                     │  2. AI Categorization          │
                     │  3. Index in Elasticsearch     │
                     │  4. Send Notifications         │
                     └────────────────────────────────┘
                              │           │
                    ┌─────────▼──┐   ┌───▼──────────┐
                    │Elasticsearch│   │  PostgreSQL  │
                    │   (Search)  │   │ (Metadata)   │
                    └─────────────┘   └──────────────┘
                              │
                     ┌────────▼────────┐
                     │   REST API      │
                     │   (Express)     │
                     └────────┬────────┘
                              │
                     ┌────────▼────────┐
                     │  React Frontend │
                     │    (Next.js)    │
                     └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ (with npm/yarn)
- **Docker** & Docker Compose
- **Git**

### 1. Clone Repository

```bash
git clone <repository-url>
cd inbox
```

### 2. Start Docker Services

```bash
docker-compose up -d
```

This starts:
- Elasticsearch (port 9200)
- PostgreSQL (port 5432)
- Redis (port 6379)
- ChromaDB (port 8000)
- Kibana (port 5601, optional)

Wait ~30 seconds for services to be healthy:

```bash
docker-compose ps
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
# Required
DATABASE_URL=postgresql://onebox:onebox_dev_pass@localhost:5432/onebox
REDIS_URL=redis://localhost:6379
ELASTICSEARCH_URL=http://localhost:9200
CHROMA_URL=http://localhost:8000

# Optional (for full AI features)
OPENAI_API_KEY=sk-your-key-here

# Optional (for notifications)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
EXTERNAL_WEBHOOK_URL=https://webhook.site/your-unique-id

# Security
ENCRYPTION_SECRET=change-this-to-a-random-32-char-string
```

**Note:** Without `OPENAI_API_KEY`, the system uses a mock keyword-based categorizer.

### 4. Install Dependencies

```bash
npm install
cd packages/backend
npm install
cd ../..
```

### 5. Start Backend

```bash
cd packages/backend
npm run dev
```

Backend runs on `http://localhost:3001`

### 6. Start Frontend (New Terminal)

```bash
npm run dev:frontend
```

Frontend runs on `http://localhost:3000`

## 📝 Setting Up Test IMAP Accounts

### Option 1: Gmail (Recommended for Testing)

1. Enable 2-Factor Authentication
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use in API:

```json
{
  "label": "My Gmail",
  "host": "imap.gmail.com",
  "port": 993,
  "secure": true,
  "user": "your-email@gmail.com",
  "password": "your-16-char-app-password",
  "folders": ["INBOX"]
}
```

### Option 2: Ethereal Email (Fake SMTP for Testing)

1. Create account: https://ethereal.email/create
2. Use provided IMAP credentials

### Option 3: Mailtrap (Development Inbox)

1. Sign up: https://mailtrap.io
2. Use provided IMAP credentials

## 🔌 API Endpoints

### Accounts

```http
POST   /api/accounts          # Add IMAP account
GET    /api/accounts          # List accounts
DELETE /api/accounts/:id      # Delete account
```

### Emails

```http
GET    /api/emails                   # Search with filters
GET    /api/emails/:id               # Get single email
POST   /api/emails/:id/label         # Override label
POST   /api/emails/test/inject       # Inject test email (dev)
```

**Search Parameters:**
- `q` - Full-text search
- `account` - Filter by account ID
- `folder` - Filter by folder
- `label` - Filter by AI label
- `page` - Page number (default: 1)
- `size` - Results per page (default: 20)

### RAG

```http
POST   /api/rag/:id/suggest    # Get AI suggested reply
```

### Health

```http
GET    /health                 # Check service health
```

## 📮 Postman Collection

Import `postman/Onebox-Email-Aggregator.postman_collection.json` into Postman.

### Demo Workflow:

1. **Health Check** - Verify services are running
2. **Add Account** - Configure your IMAP account (save returned `id`)
3. **Wait 30 seconds** - Backend fetches last 30 days of emails
4. **List Emails** - See fetched emails with AI labels
5. **Search Emails** - Try full-text search: `?q=meeting`
6. **Filter by Label** - `?label=Interested`
7. **Get Email Details** - Use email `id` from search
8. **Inject Test Email** - Simulate incoming email
9. **Set Label** - Manually override AI categorization
10. **Get Suggested Reply** - Generate AI reply (requires OpenAI key)

### Webhook Demo

Configure webhook.site URL in `.env`:

```bash
# Get unique URL from webhook.site
EXTERNAL_WEBHOOK_URL=https://webhook.site/your-unique-id
```

When an email is categorized as "Interested", check webhook.site for the POST payload.

## 🧪 Running Tests

```bash
cd packages/backend
npm test
```

## 🔍 Monitoring

### Elasticsearch (Kibana)

Open http://localhost:5601 to explore indexed emails.

### Logs

Backend logs show:
- IMAP connection status
- Email processing pipeline
- AI categorization results
- Notification deliveries

## 🛠️ Development

### Project Structure

```
inbox/
├── app/                          # Next.js frontend
│   ├── page.tsx                 # Main email dashboard
│   ├── api.ts                   # API client
│   └── types.ts                 # TypeScript types
├── packages/
│   └── backend/                 # Node.js backend
│       ├── src/
│       │   ├── config/          # Configuration
│       │   ├── db/              # Database schema & connection
│       │   ├── routes/          # API routes
│       │   ├── services/        # Business logic
│       │   │   ├── imap-connector.ts      # IMAP IDLE sync
│       │   │   ├── elasticsearch.ts       # Search indexing
│       │   │   ├── email-categorizer.ts   # AI classification
│       │   │   ├── email-processor.ts     # BullMQ worker
│       │   │   ├── notification.ts        # Slack/webhook
│       │   │   └── rag.ts                # Vector DB + RAG
│       │   ├── types/           # TypeScript interfaces
│       │   └── index.ts         # Express server
│       └── __tests__/           # Unit tests
├── postman/                     # Postman collection
├── docker-compose.yml           # Infrastructure
└── README.md
```

### Adding New IMAP Features

Edit `packages/backend/src/services/imap-connector.ts`

### Customizing AI Categorization

Edit `packages/backend/src/services/email-categorizer.ts`

### Modifying Search Index

Edit `packages/backend/src/services/elasticsearch.ts`

## 🚨 Troubleshooting

### Elasticsearch won't start

```bash
# Increase vm.max_map_count on Linux/Mac
sysctl -w vm.max_map_count=262144

# Windows (WSL2)
wsl -d docker-desktop
sysctl -w vm.max_map_count=262144
```

### IMAP connection fails

- Check firewall/antivirus
- Verify IMAP is enabled for account
- Use app passwords (not account password)
- Check host/port settings

### Emails not appearing

- Check backend logs for errors
- Verify Elasticsearch is healthy: `curl http://localhost:9200/_cluster/health`
- Check BullMQ queue: logs show processing status

### RAG not working

- Requires `OPENAI_API_KEY` in `.env`
- Check ChromaDB is running: `curl http://localhost:8000/api/v1/heartbeat`
- Falls back to mock replies without API key

## 📊 Data Models

### Email

```typescript
interface Email {
  id: string;
  accountId: string;
  folder: string;
  messageId?: string;
  from: string;
  to: string[];
  cc?: string[];
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  attachments?: Attachment[];
  date: string;
  labels: string[];  // AI-assigned categories
  createdAt: string;
  updatedAt: string;
}
```

### Account

```typescript
interface ImapAccount {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  passwordEncrypted: string;  // AES encrypted
  folders: string[];
  createdAt: string;
}
```

## 🏷️ AI Labels

| Label | Description |
|-------|-------------|
| **Interested** | Shows genuine interest (triggers Slack/webhook) |
| **Meeting Booked** | Confirms or schedules a meeting |
| **Not Interested** | Declines or shows no interest |
| **Spam** | Promotional, unsolicited content |
| **Out of Office** | Automated OOO reply |

## 🎬 Demo Checklist

- [ ] Start docker-compose (Elasticsearch + Redis + Postgres + Chroma)
- [ ] Start backend server
- [ ] Start frontend
- [ ] Add IMAP account via API/frontend
- [ ] Wait for initial 30-day sync
- [ ] View emails in frontend dashboard
- [ ] Search by keyword
- [ ] Filter by account/folder/label
- [ ] Send test email to account OR inject test email
- [ ] Observe real-time delivery (< 5 seconds)
- [ ] Check AI categorization label
- [ ] Verify "Interested" email triggers Slack notification
- [ ] Check webhook.site for external webhook POST
- [ ] Request suggested reply (RAG)
- [ ] Manually override label

## 🔐 Security Notes

- **Passwords:** Encrypted with AES before storage
- **Secrets:** Use `.env` file, never commit
- **Production:** Use proper secret management (Vault, AWS Secrets Manager)
- **Demo Accounts:** Reset credentials after submission

## 📦 Deployment

### Backend (Heroku/Railway)

```bash
# Set environment variables
# Deploy from packages/backend
```

### Frontend (Vercel)

```bash
vercel --prod
# Set NEXT_PUBLIC_API_URL to backend URL
```

## 🎓 Next Steps / Enhancements

- [ ] WebSocket for real-time email updates in frontend
- [ ] Email threading/conversation view
- [ ] Attachment preview
- [ ] Calendar integration for meeting booking
- [ ] Multi-user authentication
- [ ] Email compose/send functionality
- [ ] Advanced RAG with fine-tuned embeddings
- [ ] Metrics dashboard (emails/day, response times)

## 📄 License

MIT

---

**Built with:** Node.js, TypeScript, Express, React, Next.js, PostgreSQL, Elasticsearch, Redis, BullMQ, ImapFlow, OpenAI, ChromaDB