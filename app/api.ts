import axios from 'axios';
import type { Account, Email, SearchParams, SearchResponse, SuggestedReply } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Accounts
export const getAccounts = () => api.get<Account[]>('/api/accounts');

export const addAccount = (data: {
  label: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  folders?: string[];
}) => api.post<Account>('/api/accounts', data);

export const deleteAccount = (id: string) => api.delete(`/api/accounts/${id}`);

// Emails
export const searchEmails = (params: SearchParams) =>
  api.get<SearchResponse>('/api/emails', { params });

export const getEmail = (id: string) => api.get<Email>(`/api/emails/${id}`);

export const setEmailLabel = (id: string, label: string) =>
  api.post(`/api/emails/${id}/label`, { label });

// RAG
export const getSuggestedReply = (emailId: string) =>
  api.post<SuggestedReply>(`/api/rag/${emailId}/suggest`);

export default api;
