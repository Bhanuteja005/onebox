import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import type { ImapAccount, Email } from '../types/index.js';
import CryptoJS from 'crypto-js';
import { config } from '../config/index.js';
import { v4 as uuidv4 } from 'uuid';

export class ImapConnector {
  private connections: Map<string, ImapFlow> = new Map();
  private reconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private onNewEmail?: (email: Email) => Promise<void>;

  constructor(onNewEmail?: (email: Email) => Promise<void>) {
    this.onNewEmail = onNewEmail;
  }

  /**
   * Decrypt password for IMAP authentication
   */
  private decryptPassword(encrypted: string): string {
    try {
      const bytes = CryptoJS.AES.decrypt(encrypted, config.encryption.secret);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Failed to decrypt password:', error);
      throw new Error('Password decryption failed');
    }
  }

  /**
   * Connect to an IMAP account and set up IDLE monitoring
   */
  async connect(account: ImapAccount): Promise<void> {
    const password = this.decryptPassword(account.passwordEncrypted);

    const client = new ImapFlow({
      host: account.host,
      port: account.port,
      secure: account.secure,
      auth: {
        user: account.user,
        pass: password,
      },
      logger: false,
    });

    try {
      await client.connect();
      console.log(`✅ Connected to IMAP account: ${account.label} (${account.user})`);

      this.connections.set(account.id, client);

      // Fetch last 30 days of emails on initial connect
      await this.fetchRecentEmails(account, client);

      // Set up IDLE monitoring for each folder
      for (const folder of account.folders) {
        this.setupIdleMonitoring(account, client, folder);
      }

      // Handle disconnection
      client.on('close', () => {
        console.log(`⚠️  Disconnected from ${account.label}, attempting reconnect...`);
        this.scheduleReconnect(account);
      });

      client.on('error', (err) => {
        console.error(`❌ IMAP error for ${account.label}:`, err.message);
      });
    } catch (error: any) {
      console.error(`❌ Failed to connect to ${account.label}:`, error.message);
      throw error;
    }
  }

  /**
   * Fetch emails from the last 30 days
   */
  private async fetchRecentEmails(account: ImapAccount, client: ImapFlow): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const folder of account.folders) {
      try {
        const lock = await client.getMailboxLock(folder);
        
        try {
          // Search for emails from last 30 days
          const messages = await client.search({ since: thirtyDaysAgo }, { uid: true });
          
          if (!messages || !Array.isArray(messages)) continue;
          
          console.log(`📥 Fetching ${messages.length} emails from ${folder} (last 30 days)`);

          for (const uid of messages) {
            try {
              const message = await client.fetchOne(uid.toString(), {
                source: true,
                uid: true,
              });

              if (!message) continue;
              const parsed = await simpleParser(message.source as Buffer);
              const email = this.convertToEmail(parsed, account.id, folder);

              if (this.onNewEmail) {
                await this.onNewEmail(email);
              }
            } catch (err: any) {
              console.error(`Failed to fetch message ${uid}:`, err.message);
            }
          }
        } finally {
          lock.release();
        }
      } catch (error: any) {
        console.error(`Failed to fetch emails from ${folder}:`, error.message);
      }
    }
  }

  /**
   * Set up IDLE monitoring for real-time email notifications
   */
  private async setupIdleMonitoring(
    account: ImapAccount,
    client: ImapFlow,
    folder: string
  ): Promise<void> {
    try {
      const lock = await client.getMailboxLock(folder);

      try {
        // Listen for new messages
        client.on('exists', async (data) => {
          if (data.path === folder) {
            console.log(`📨 New email in ${account.label}/${folder}`);
            await this.fetchNewMessage(account, client, folder, data.count);
          }
        });

        // Start IDLE
        await client.idle();
      } finally {
        lock.release();
      }
    } catch (error: any) {
      console.error(`Failed to setup IDLE for ${folder}:`, error.message);
    }
  }

  /**
   * Fetch a newly arrived message
   */
  private async fetchNewMessage(
    account: ImapAccount,
    client: ImapFlow,
    folder: string,
    messageSeq: number
  ): Promise<void> {
    try {
      const lock = await client.getMailboxLock(folder);

      try {
        const message = await client.fetchOne(messageSeq.toString(), {
          source: true,
          uid: true,
        });

        if (!message) return;
        const parsed = await simpleParser(message.source as Buffer);
        const email = this.convertToEmail(parsed, account.id, folder);

        if (this.onNewEmail) {
          await this.onNewEmail(email);
        }
      } finally {
        lock.release();
      }
    } catch (error: any) {
      console.error(`Failed to fetch new message:`, error.message);
    }
  }

  /**
   * Convert parsed email to Email interface
   */
  private convertToEmail(parsed: any, accountId: string, folder: string): Email {
    return {
      id: uuidv4(),
      accountId,
      folder,
      messageId: parsed.messageId || undefined,
      from: parsed.from?.text || 'unknown',
      to: parsed.to?.value?.map((addr: any) => addr.address) || [],
      cc: parsed.cc?.value?.map((addr: any) => addr.address) || undefined,
      subject: parsed.subject || '(no subject)',
      bodyText: parsed.text || '',
      bodyHtml: parsed.html || undefined,
      attachments: parsed.attachments?.map((att: any) => ({
        filename: att.filename || 'unnamed',
        contentType: att.contentType || 'application/octet-stream',
        size: att.size || 0,
      })),
      date: parsed.date?.toISOString() || new Date().toISOString(),
      labels: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Schedule reconnection after disconnection
   */
  private scheduleReconnect(account: ImapAccount): void {
    const existingTimer = this.reconnectTimers.get(account.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      console.log(`🔄 Reconnecting to ${account.label}...`);
      this.connect(account).catch((err) => {
        console.error(`Failed to reconnect to ${account.label}:`, err.message);
        this.scheduleReconnect(account); // Try again
      });
    }, 10000); // Retry after 10 seconds

    this.reconnectTimers.set(account.id, timer);
  }

  /**
   * Disconnect from an account
   */
  async disconnect(accountId: string): Promise<void> {
    const client = this.connections.get(accountId);
    if (client) {
      await client.logout();
      this.connections.delete(accountId);
      
      const timer = this.reconnectTimers.get(accountId);
      if (timer) {
        clearTimeout(timer);
        this.reconnectTimers.delete(accountId);
      }
    }
  }

  /**
   * Disconnect all accounts
   */
  async disconnectAll(): Promise<void> {
    const promises = Array.from(this.connections.keys()).map((id) => this.disconnect(id));
    await Promise.all(promises);
  }
}
