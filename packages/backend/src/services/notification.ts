import axios from 'axios';
import { config } from '../config/index.js';
import type { Email } from '../types/index.js';

export class NotificationService {
  /**
   * Send Slack notification for interested emails
   */
  async sendSlackNotification(email: Email): Promise<void> {
    if (!config.slack.webhookUrl) {
      console.warn('⚠️  Slack webhook URL not configured, skipping notification');
      return;
    }

    try {
      const message = {
        text: '🎯 New Interested Email',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎯 New Interested Email',
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*From:*\n${email.from}`,
              },
              {
                type: 'mrkdwn',
                text: `*Subject:*\n${email.subject}`,
              },
              {
                type: 'mrkdwn',
                text: `*Date:*\n${new Date(email.date).toLocaleString()}`,
              },
              {
                type: 'mrkdwn',
                text: `*Folder:*\n${email.folder}`,
              },
            ],
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Preview:*\n${email.bodyText.substring(0, 200)}${email.bodyText.length > 200 ? '...' : ''}`,
            },
          },
        ],
      };

      await axios.post(config.slack.webhookUrl, message);
      console.log(`✅ Slack notification sent for email: ${email.id}`);
    } catch (error: any) {
      console.error('❌ Failed to send Slack notification:', error.message);
    }
  }

  /**
   * Send webhook notification to external URL
   */
  async sendExternalWebhook(email: Email): Promise<void> {
    if (!config.webhook.externalUrl) {
      console.warn('⚠️  External webhook URL not configured, skipping notification');
      return;
    }

    try {
      const payload = {
        event: 'email.interested',
        timestamp: new Date().toISOString(),
        email: {
          id: email.id,
          from: email.from,
          to: email.to,
          subject: email.subject,
          date: email.date,
          folder: email.folder,
          labels: email.labels,
          preview: email.bodyText.substring(0, 200),
        },
      };

      await axios.post(config.webhook.externalUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Onebox-Email-Aggregator/1.0',
        },
        timeout: 5000,
      });

      console.log(`✅ External webhook sent for email: ${email.id}`);
    } catch (error: any) {
      console.error('❌ Failed to send external webhook:', error.message);
    }
  }

  /**
   * Send both Slack and external webhook for interested emails
   */
  async notifyInterestedEmail(email: Email): Promise<void> {
    await Promise.all([
      this.sendSlackNotification(email),
      this.sendExternalWebhook(email),
    ]);
  }
}

export const notificationService = new NotificationService();
