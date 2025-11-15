import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { initializeDatabase } from './db/index.js';
import { elasticsearchService } from './services/elasticsearch.js';
import { ragService } from './services/rag.js';
import { ImapConnector } from './services/imap-connector.js';
import { EmailProcessorWorker } from './services/email-processor.js';
import accountsRouter, { setImapConnector } from './routes/accounts.js';
import emailsRouter from './routes/emails.js';
import ragRouter from './routes/rag.js';
import { db } from './db/index.js';
import { accounts } from './db/schema.js';

const app = express();

// Middleware
app.use(cors({ origin: config.frontend.url }));
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/accounts', accountsRouter);
app.use('/api/emails', emailsRouter);
app.use('/api/rag', ragRouter);

// Health check
app.get('/health', async (req: Request, res: Response) => {
  const esHealthy = await elasticsearchService.healthCheck();
  
  res.json({
    status: 'ok',
    elasticsearch: esHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
  });
});

// Error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize services and start server
async function start() {
  try {
    console.log('🚀 Starting Onebox Email Aggregator...\n');

    // Initialize database
    console.log('📊 Initializing database...');
    await initializeDatabase();

    // Initialize Elasticsearch
    console.log('🔍 Initializing Elasticsearch...');
    await elasticsearchService.initialize();

    // Initialize RAG service
    console.log('🤖 Initializing RAG service...');
    await ragService.initialize();

    // Initialize IMAP connector
    console.log('📧 Initializing IMAP connector...');
    const imapConnector = new ImapConnector(async (email) => {
      await EmailProcessorWorker.addToQueue(email);
    });
    setImapConnector(imapConnector);

    // Connect to existing accounts
    const existingAccounts = await db.select().from(accounts);
    console.log(`📥 Found ${existingAccounts.length} existing account(s)`);

    for (const account of existingAccounts) {
      try {
        await imapConnector.connect({
          id: account.id,
          label: account.label,
          host: account.host,
          port: account.port,
          secure: account.secure,
          user: account.user,
          passwordEncrypted: account.passwordEncrypted,
          folders: account.folders as string[],
          createdAt: account.createdAt.toISOString(),
        });
      } catch (error: any) {
        console.error(`Failed to connect to ${account.label}:`, error.message);
      }
    }

    // Start server
    app.listen(config.port, () => {
      console.log(`\n✅ Server running on http://localhost:${config.port}`);
      console.log(`📝 Environment: ${config.nodeEnv}`);
      console.log(`\nAPI Endpoints:`);
      console.log(`  POST   /api/accounts - Add IMAP account`);
      console.log(`  GET    /api/accounts - List accounts`);
      console.log(`  DELETE /api/accounts/:id - Delete account`);
      console.log(`  GET    /api/emails - Search emails`);
      console.log(`  GET    /api/emails/:id - Get email`);
      console.log(`  POST   /api/emails/:id/label - Set label`);
      console.log(`  POST   /api/test/inject - Inject test email (dev only)`);
      console.log(`  POST   /api/rag/:id/suggest - Get suggested reply`);
      console.log(`  GET    /health - Health check\n`);
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('\n⚠️  SIGTERM received, shutting down gracefully...');
      await imapConnector.disconnectAll();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      console.log('\n⚠️  SIGINT received, shutting down gracefully...');
      await imapConnector.disconnectAll();
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();
