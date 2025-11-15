import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/index.js';
import type { Email, EmailLabel } from '../types/index.js';

export class EmailCategorizerService {
  private gemini: GoogleGenerativeAI | null = null;
  private model: any = null;
  private useMock: boolean = false;

  constructor() {
    if (config.gemini.apiKey) {
      this.gemini = new GoogleGenerativeAI(config.gemini.apiKey);
      this.model = this.gemini.getGenerativeModel({ model: config.gemini.model });
      console.log('✅ Gemini AI client initialized for email categorization');
    } else {
      this.useMock = true;
      console.log('⚠️  No Gemini API key found, using mock categorizer');
    }
  }

  /**
   * Categorize an email into one of 5 labels
   */
  async categorize(email: Email): Promise<EmailLabel> {
    if (this.useMock || !this.model) {
      return this.mockCategorize(email);
    }

    try {
      const prompt = this.buildPrompt(email);

      const systemPrompt = `You are an email categorizer. Analyze the email and respond with ONLY one of these exact labels:
- Interested
- Meeting Booked
- Not Interested
- Spam
- Out of Office

Do not include any other text in your response.`;

      const fullPrompt = `${systemPrompt}\n\n${prompt}`;

      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      const label = response.text().trim() as EmailLabel;

      // Validate the response
      const validLabels: EmailLabel[] = [
        'Interested',
        'Meeting Booked',
        'Not Interested',
        'Spam',
        'Out of Office',
      ];

      if (validLabels.includes(label)) {
        console.log(`🏷️  Categorized email "${email.subject}" as: ${label}`);
        return label;
      } else {
        console.warn(`Invalid label returned: ${label}, defaulting to Not Interested`);
        return 'Not Interested';
      }
    } catch (error: any) {
      console.error('Failed to categorize with Gemini:', error.message);
      return this.mockCategorize(email);
    }
  }

  /**
   * Build categorization prompt
   */
  private buildPrompt(email: Email): string {
    return `Analyze this email and categorize it:

From: ${email.from}
To: ${email.to.join(', ')}
Subject: ${email.subject}
Body: ${email.bodyText.substring(0, 500)}${email.bodyText.length > 500 ? '...' : ''}

Categorize this email as one of:
1. "Interested" - Shows genuine interest in a product/service/meeting
2. "Meeting Booked" - Confirms or schedules a meeting
3. "Not Interested" - Declines or shows no interest
4. "Spam" - Promotional, unsolicited, or irrelevant content
5. "Out of Office" - Automated out-of-office reply

Response:`;
  }

  /**
   * Mock categorizer for development/testing without API key
   */
  private mockCategorize(email: Email): EmailLabel {
    const subject = email.subject.toLowerCase();
    const body = email.bodyText.toLowerCase();
    const combined = subject + ' ' + body;

    // Simple keyword-based categorization
    if (
      combined.includes('interested') ||
      combined.includes('would love to') ||
      combined.includes('sounds great') ||
      combined.includes('let\'s discuss')
    ) {
      return 'Interested';
    }

    if (
      combined.includes('meeting') ||
      combined.includes('scheduled') ||
      combined.includes('calendar invite') ||
      combined.includes('booked')
    ) {
      return 'Meeting Booked';
    }

    if (
      combined.includes('out of office') ||
      combined.includes('away from') ||
      combined.includes('on vacation') ||
      combined.includes('automatic reply')
    ) {
      return 'Out of Office';
    }

    if (
      combined.includes('not interested') ||
      combined.includes('no thank') ||
      combined.includes('unsubscribe') ||
      combined.includes('stop sending')
    ) {
      return 'Not Interested';
    }

    if (
      combined.includes('buy now') ||
      combined.includes('limited offer') ||
      combined.includes('click here') ||
      subject.includes('re:') === false && email.to.length > 5
    ) {
      return 'Spam';
    }

    // Default categorization
    return 'Not Interested';
  }
}

export const emailCategorizerService = new EmailCategorizerService();
