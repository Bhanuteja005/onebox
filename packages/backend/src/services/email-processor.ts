import { Queue, Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from '../config/index.js';
import type { Email } from '../types/index.js';
import { db } from '../db/index.js';
import { emails } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { elasticsearchService } from './elasticsearch.js';
import { emailCategorizerService } from './email-categorizer.js';
import { notificationService } from './notification.js';

const connection = new Redis(config.redis.url, {
  maxRetriesPerRequest: null,
});

export const emailQueue = new Queue('email-processing', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

export class EmailProcessorWorker {
  private worker: Worker;

  constructor() {
    this.worker = new Worker(
      'email-processing',
      async (job: Job<Email>) => {
        await this.processEmail(job.data);
      },
      {
        connection,
        concurrency: 5,
      }
    );

    this.worker.on('completed', (job) => {
      console.log(`✅ Job ${job.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`❌ Job ${job?.id} failed:`, err.message);
    });

    console.log('✅ Email processor worker started');
  }

  /**
   * Process an incoming email
   */
  private async processEmail(email: Email): Promise<void> {
    console.log(`⚙️  Processing email: ${email.subject}`);

    try {
      // 1. Store in database
      await db.insert(emails).values({
        id: email.id,
        accountId: email.accountId,
        folder: email.folder,
        messageId: email.messageId,
        from: email.from,
        to: email.to,
        cc: email.cc,
        subject: email.subject,
        bodyText: email.bodyText,
        bodyHtml: email.bodyHtml,
        attachments: email.attachments,
        date: new Date(email.date),
        labels: email.labels,
        createdAt: new Date(email.createdAt),
        updatedAt: new Date(email.updatedAt),
      });

      console.log(`💾 Saved email to database: ${email.id}`);

      // 2. Categorize with AI
      const label = await emailCategorizerService.categorize(email);
      email.labels = [label];

      // Update email with label in database
      await db
        .update(emails)
        .set({ labels: [label], updatedAt: new Date() })
        .where(eq(emails.id, email.id));

      console.log(`🏷️  Email categorized as: ${label}`);

      // 3. Index in Elasticsearch
      await elasticsearchService.indexEmail(email);

      // 4. Send notifications if Interested
      if (label === 'Interested') {
        await notificationService.notifyInterestedEmail(email);
      }

      console.log(`✅ Email processing completed: ${email.id}`);
    } catch (error: any) {
      console.error(`❌ Failed to process email ${email.id}:`, error.message);
      throw error;
    }
  }

  /**
   * Add email to processing queue
   */
  static async addToQueue(email: Email): Promise<void> {
    await emailQueue.add('process-email', email, {
      jobId: email.id,
      removeOnComplete: 100,
      removeOnFail: 100,
    });
  }

  /**
   * Close worker
   */
  async close(): Promise<void> {
    await this.worker.close();
  }
}

export const emailProcessorWorker = new EmailProcessorWorker();
