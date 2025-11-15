import express, { Request, Response } from 'express';
import { db } from '../db/index.js';
import { accounts } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import CryptoJS from 'crypto-js';
import { config } from '../config/index.js';
import type { AddAccountRequest } from '../types/index.js';
import { ImapConnector } from '../services/imap-connector.js';
import { EmailProcessorWorker } from '../services/email-processor.js';

const router = express.Router();

// Store IMAP connections
let imapConnector: ImapConnector | null = null;

export function setImapConnector(connector: ImapConnector) {
  imapConnector = connector;
}

/**
 * POST /api/accounts - Add new IMAP account
 */
router.post('/', async (req: any, res: any) => {
  try {
    const data: AddAccountRequest = req.body;

    // Validate required fields
    if (!data.host || !data.port || !data.user || !data.password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Encrypt password
    const passwordEncrypted = CryptoJS.AES.encrypt(
      data.password,
      config.encryption.secret
    ).toString();

    // Insert account
    const [account] = await db
      .insert(accounts)
      .values({
        label: data.label || data.user,
        host: data.host,
        port: data.port,
        secure: data.secure !== false,
        user: data.user,
        passwordEncrypted,
        folders: data.folders || ['INBOX'],
      })
      .returning();

    // Connect to IMAP
    if (imapConnector) {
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
    }

    // Return account without password
    res.status(201).json({
      id: account.id,
      label: account.label,
      host: account.host,
      port: account.port,
      secure: account.secure,
      user: account.user,
      folders: account.folders,
      createdAt: account.createdAt,
    });
  } catch (error: any) {
    console.error('Failed to add account:', error);
    res.status(500).json({ error: 'Failed to add account' });
  }
});

/**
 * GET /api/accounts - List all accounts
 */
router.get('/', async (req: any, res: any) => {
  try {
    const allAccounts = await db.select().from(accounts);

    // Remove encrypted passwords from response
    const sanitized = allAccounts.map((acc) => ({
      id: acc.id,
      label: acc.label,
      host: acc.host,
      port: acc.port,
      secure: acc.secure,
      user: acc.user,
      folders: acc.folders,
      createdAt: acc.createdAt,
    }));

    res.json(sanitized);
  } catch (error: any) {
    console.error('Failed to list accounts:', error);
    res.status(500).json({ error: 'Failed to list accounts' });
  }
});

/**
 * DELETE /api/accounts/:id - Delete account
 */
router.delete('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;

    // Disconnect IMAP
    if (imapConnector) {
      await imapConnector.disconnect(id);
    }

    // Delete from database (cascade will delete associated emails)
    await db.delete(accounts).where(eq(accounts.id, id));

    res.json({ message: 'Account deleted successfully' });
  } catch (error: any) {
    console.error('Failed to delete account:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
