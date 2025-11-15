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
  attachments?: Array<{
    filename: string;
    contentType: string;
    size: number;
  }>;
  date: string;
  labels: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  folders: string[];
  createdAt: string;
}

export interface SearchParams {
  q?: string;
  account?: string;
  folder?: string;
  label?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface SearchResponse {
  emails: Email[];
  total: number;
  page: number;
  size: number;
}

export interface SuggestedReply {
  emailId: string;
  suggestedReply: string;
  relevantContext: string[];
  timestamp: string;
}
