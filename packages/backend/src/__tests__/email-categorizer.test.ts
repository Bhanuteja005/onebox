import { EmailCategorizerService } from '../services/email-categorizer';
import type { Email } from '../types/index';

describe('EmailCategorizerService', () => {
  let categorizer: EmailCategorizerService;

  beforeEach(() => {
    categorizer = new EmailCategorizerService();
  });

  describe('Mock Categorization', () => {
    it('should categorize interested email correctly', async () => {
      const email: Email = {
        id: 'test-1',
        accountId: 'acc-1',
        folder: 'INBOX',
        from: 'prospect@company.com',
        to: ['sales@ourcompany.com'],
        subject: 'Interested in your product',
        bodyText: 'I would love to learn more about your email aggregation platform.',
        date: new Date().toISOString(),
        labels: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const label = await categorizer.categorize(email);
      expect(label).toBe('Interested');
    });

    it('should categorize meeting booked email correctly', async () => {
      const email: Email = {
        id: 'test-2',
        accountId: 'acc-1',
        folder: 'INBOX',
        from: 'client@company.com',
        to: ['sales@ourcompany.com'],
        subject: 'Meeting scheduled for tomorrow',
        bodyText: 'The meeting has been booked for 2 PM tomorrow.',
        date: new Date().toISOString(),
        labels: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const label = await categorizer.categorize(email);
      expect(label).toBe('Meeting Booked');
    });

    it('should categorize out of office email correctly', async () => {
      const email: Email = {
        id: 'test-3',
        accountId: 'acc-1',
        folder: 'INBOX',
        from: 'someone@company.com',
        to: ['sales@ourcompany.com'],
        subject: 'Out of Office Auto-Reply',
        bodyText: 'I am currently out of office and will return next week.',
        date: new Date().toISOString(),
        labels: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const label = await categorizer.categorize(email);
      expect(label).toBe('Out of Office');
    });

    it('should categorize spam email correctly', async () => {
      const email: Email = {
        id: 'test-4',
        accountId: 'acc-1',
        folder: 'INBOX',
        from: 'marketing@spam.com',
        to: Array(10).fill('user@example.com'),
        subject: 'BUY NOW - Limited Time Offer!!!',
        bodyText: 'Click here to claim your prize! Limited offer!',
        date: new Date().toISOString(),
        labels: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const label = await categorizer.categorize(email);
      expect(label).toBe('Spam');
    });

    it('should categorize not interested email correctly', async () => {
      const email: Email = {
        id: 'test-5',
        accountId: 'acc-1',
        folder: 'INBOX',
        from: 'someone@company.com',
        to: ['sales@ourcompany.com'],
        subject: 'Re: Product inquiry',
        bodyText: 'Thank you, but we are not interested at this time.',
        date: new Date().toISOString(),
        labels: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const label = await categorizer.categorize(email);
      expect(label).toBe('Not Interested');
    });
  });
});
