'use client';

import { useState, useEffect } from 'react';
import { searchEmails, getAccounts, addAccount } from './api';
import type { Email, Account } from './types';

export default function Home() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const accountsRes = await getAccounts();
      setAccounts(accountsRes.data);
      
      const emailsRes = await searchEmails({ page: 1, size: 50 });
      setEmails(emailsRes.data.emails);
    } catch (error) {
      console.error('Failed to load:', error);
    }
  };

  const handleAddAccount = async () => {
    setLoading(true);
    try {
      await addAccount({
        label: 'Gmail',
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        user: 'pashikantibhanuteja@gmail.com',
        password: 'ysap imkh aoks nyec',
        folders: ['INBOX'],
      });
      alert('✅ Account added successfully! Emails will start syncing. Wait 10-30 seconds...');
      setShowModal(false);
      // Start auto-refreshing every 5 seconds
      const interval = setInterval(loadData, 5000);
      // Stop after 2 minutes
      setTimeout(() => clearInterval(interval), 120000);
      loadData();
    } catch (error: any) {
      console.error('Add account error:', error);
      alert('❌ Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">📧 Onebox Email Aggregator</h1>
            <button
              onClick={() => setShowModal(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              + Add Gmail Account
            </button>
          </div>

          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-2">Connected Accounts ({accounts.length})</h2>
            {accounts.length === 0 ? (
              <p className="text-gray-500">No accounts connected yet. Click "Add Gmail Account" to get started.</p>
            ) : (
              <div className="space-y-2">
                {accounts.map((acc) => (
                  <div key={acc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                      {acc.user[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium">{acc.label}</p>
                      <p className="text-sm text-gray-600">{acc.user}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-2">Recent Emails ({emails.length})</h2>
            {emails.length === 0 ? (
              <p className="text-gray-500">No emails yet. Add an account to start syncing.</p>
            ) : (
              <div className="space-y-2">
                {emails.slice(0, 10).map((email) => (
                  <div key={email.id} className="p-4 border rounded hover:bg-gray-50">
                    <div className="flex justify-between">
                      <div className="flex-1">
                        <p className="font-medium">{email.subject}</p>
                        <p className="text-sm text-gray-600">From: {email.from}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {email.bodyText.substring(0, 100)}...
                        </p>
                      </div>
                      {email.labels.length > 0 && (
                        <span className="px-3 py-1 text-sm rounded-full bg-green-100 text-green-800 h-fit">
                          {email.labels[0]}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Account Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-4">Add Gmail Account</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  Click the button below to add your Gmail account:
                </p>
                <div className="bg-blue-50 p-4 rounded mb-4">
                  <p className="font-medium">📧 pashikantibhanuteja@gmail.com</p>
                  <p className="text-sm text-gray-600 mt-1">Gmail IMAP (port 993)</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={handleAddAccount}
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? '⏳ Adding...' : '✅ Add Account'}
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  className="px-6 py-3 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
