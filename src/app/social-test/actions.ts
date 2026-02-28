'use server'

import { redirect } from 'next/navigation';

const LATE_API_KEY = process.env.LATE_API_KEY;
const API_BASE = 'https://getlate.dev/api/v1';

async function getHeaders() {
  if (!LATE_API_KEY) {
    throw new Error('LATE_API_KEY is not defined in environment variables');
  }
  return {
    'Authorization': `Bearer ${LATE_API_KEY}`,
    'Content-Type': 'application/json',
  };
}



export async function fetchAccounts() {
  try {
    const headers = await getHeaders();
    const res = await fetch(`${API_BASE}/social-accounts`, { headers, cache: 'no-store' });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('Failed to fetch social accounts:', res.status, errorText);
      throw new Error(`Failed to fetch social accounts: ${res.status}`);
    }

    const data = await res.json();
    return data;
  } catch (error) {
    console.error('Error in fetchAccounts:', error);
    return { error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
