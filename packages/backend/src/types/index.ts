export interface ImapAccount {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  passwordEncrypted: string;
  folders: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface Email {
  id: string;
  accountId: string;
  folder: string;
  messageId?: string;
  from: string;
  to: string[];
  cc?: string[];
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  attachments?: Attachment[];
  date: string;
  labels: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  filename: string;
  contentType: string;
  size: number;
  checksum?: string;
}

export type EmailLabel =
  | 'Interested'
  | 'Meeting Booked'
  | 'Not Interested'
  | 'Spam'
  | 'Out of Office';

export interface SearchEmailsQuery {
  q?: string;
  account?: string;
  folder?: string;
  label?: EmailLabel;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface SearchEmailsResponse {
  emails: Email[];
  total: number;
  page: number;
  size: number;
}

export interface AddAccountRequest {
  label: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  folders?: string[];
}

export interface SetLabelRequest {
  label: EmailLabel;
}

export interface SuggestedReply {
  emailId: string;
  suggestedReply: string;
  relevantContext: string[];
  timestamp: string;
}

export interface InjectEmailRequest {
  accountId: string;
  folder: string;
  from: string;
  to: string[];
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  date?: string;
}
