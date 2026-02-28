'use client';

import { useState, useEffect } from 'react';
import { fetchAccounts } from './actions';

export default function SocialTestPage() {
  const [accounts, setAccounts] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const accountsData = await fetchAccounts();
      
      if (accountsData.error) {
          setError(accountsData.error);
      } else {
          setAccounts(accountsData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);
  return (
    <div className="p-8 max-w-4xl mx-auto font-sans">
      <h1 className="text-3xl font-bold mb-6">Social Integration Test</h1>
      <div className="flex gap-4 mb-8">
        {/* Buttons removed as per request */}
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Connected Accounts JSON Response</h2>
        <button
          onClick={loadData}
          disabled={loading}
          className="text-sm bg-gray-200 px-3 py-1 rounded hover:bg-gray-300 transition-colors"
        >
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-4 border border-red-200">
          Error: {error}
        </div>
      )}

      <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto min-h-[300px]">
        {loading && !accounts ? (
            <div className="text-gray-400">Loading...</div>
        ) : (
            <pre className="font-mono text-sm">
            {JSON.stringify(accounts, null, 2)}
            </pre>
        )}
      </div>
    </div>
  );
}
