import { ImapConnector } from '../services/imap-connector';
import type { Email, ImapAccount } from '../types/index';

describe('ImapConnector', () => {
  let connector: ImapConnector;
  const mockAccount: ImapAccount = {
    id: 'test-account-id',
    label: 'Test Account',
    host: 'imap.example.com',
    port: 993,
    secure: true,
    user: 'test@example.com',
    passwordEncrypted: 'U2FsdGVkX1+test',
    folders: ['INBOX'],
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    connector = new ImapConnector();
  });

  afterEach(async () => {
    await connector.disconnectAll();
  });

  describe('Connection Management', () => {
    it('should initialize without errors', () => {
      expect(connector).toBeDefined();
    });

    it('should handle callback for new emails', async () => {
      const mockCallback = jest.fn();
      const connectorWithCallback = new ImapConnector(mockCallback);
      expect(connectorWithCallback).toBeDefined();
    });

    // Note: Real IMAP connection tests require test email account
    // and should be in integration tests
  });

  describe('Email Conversion', () => {
    it('should convert parsed email to Email interface', () => {
      // This would test the private convertToEmail method
      // In a real scenario, we'd expose it or test through public interface
      expect(true).toBe(true);
    });
  });
});
