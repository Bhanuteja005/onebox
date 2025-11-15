import express, { Request, Response } from 'express';
import { db } from '../db/index.js';
import { emails } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { elasticsearchService } from '../services/elasticsearch.js';
import { ragService } from '../services/rag.js';
import type { SearchEmailsQuery, SetLabelRequest, InjectEmailRequest, EmailLabel } from '../types/index.js';
import { EmailProcessorWorker } from '../services/email-processor.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

/**
 * GET /api/emails - Search and list emails
 */
router.get('/', async (req: any, res: any) => {
  try {
    const query: SearchEmailsQuery = {
      q: req.query.q as string,
      account: req.query.account as string,
      folder: req.query.folder as string,
      label: req.query.label as EmailLabel,
      from: req.query.from as string,
      to: req.query.to as string,
      page: req.query.page ? parseInt(req.query.page as string) : 1,
      size: req.query.size ? parseInt(req.query.size as string) : 20,
    };

    const results = await elasticsearchService.searchEmails(query);
    res.json(results);
  } catch (error: any) {
    console.error('Search failed:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

/**
 * GET /api/emails/:id - Get single email
 */
router.get('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;

    const [email] = await db.select().from(emails).where(eq(emails.id, id));

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json(email);
  } catch (error: any) {
    console.error('Failed to get email:', error);
    res.status(500).json({ error: 'Failed to get email' });
  }
});

/**
 * POST /api/emails/:id/label - Set/override email label
 */
router.post('/:id/label', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { label }: SetLabelRequest = req.body;

    const validLabels: EmailLabel[] = [
      'Interested',
      'Meeting Booked',
      'Not Interested',
      'Spam',
      'Out of Office',
    ];

    if (!validLabels.includes(label)) {
      return res.status(400).json({ error: 'Invalid label' });
    }

    // Update in database
    await db
      .update(emails)
      .set({ labels: [label], updatedAt: new Date() })
      .where(eq(emails.id, id));

    // Update in Elasticsearch
    await elasticsearchService.updateEmailLabels(id, [label]);

    res.json({ message: 'Label updated successfully', label });
  } catch (error: any) {
    console.error('Failed to update label:', error);
    res.status(500).json({ error: 'Failed to update label' });
  }
});

/**
 * POST /api/test/inject - Inject test email (dev only)
 */
router.post('/test/inject', async (req: any, res: any) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Not available in production' });
    }

    const data: InjectEmailRequest = req.body;

    const email = {
      id: uuidv4(),
      accountId: data.accountId,
      folder: data.folder || 'INBOX',
      messageId: undefined,
      from: data.from,
      to: data.to,
      cc: undefined,
      subject: data.subject,
      bodyText: data.bodyText,
      bodyHtml: data.bodyHtml,
      attachments: undefined,
      date: data.date || new Date().toISOString(),
      labels: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Add to processing queue
    await EmailProcessorWorker.addToQueue(email);

    res.status(201).json({ message: 'Email injected successfully', emailId: email.id });
  } catch (error: any) {
    console.error('Failed to inject email:', error);
    res.status(500).json({ error: 'Failed to inject email' });
  }
});

export default router;
