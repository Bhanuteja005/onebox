import express, { Request, Response } from 'express';
import { db } from '../db/index.js';
import { emails } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { ragService } from '../services/rag.js';

const router = express.Router();

/**
 * POST /api/rag/:id/suggest - Generate suggested reply using RAG
 */
router.post('/:id/suggest', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Fetch email from database
    const [email] = await db.select().from(emails).where(eq(emails.id, id));

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    // Generate suggested reply
    const suggestion = await ragService.generateSuggestedReply({
      id: email.id,
      accountId: email.accountId,
      folder: email.folder,
      messageId: email.messageId || undefined,
      from: email.from,
      to: email.to as string[],
      cc: email.cc as string[] | undefined,
      subject: email.subject,
      bodyText: email.bodyText,
      bodyHtml: email.bodyHtml || undefined,
      attachments: email.attachments as any,
      date: email.date.toISOString(),
      labels: email.labels as string[],
      createdAt: email.createdAt.toISOString(),
      updatedAt: email.updatedAt.toISOString(),
    });

    res.json(suggestion);
  } catch (error: any) {
    console.error('Failed to generate suggested reply:', error);
    res.status(500).json({ error: 'Failed to generate suggested reply' });
  }
});

export default router;
