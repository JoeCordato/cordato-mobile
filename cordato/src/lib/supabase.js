import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const SUPABASE_URL = 'https://fbrqvybcvvpibxxwtzcc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZicnF2eWJjdnZwaWJ4eHd0emNjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyNTIyNTksImV4cCI6MjA5MjgyODI1OX0._3SCIRYUsumTNK3_So3q2YMkV75x6whlpzAlHFnmIOY'; // Add your anon key

// Custom storage adapter using SecureStore for token persistence
const ExpoSecureStoreAdapter = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ─── Clerk + Supabase session bridge ────────────────────────────────────────
// Call this after Clerk signs in to inject the JWT into Supabase
export async function setSupabaseSessionFromClerk(getToken) {
  try {
    const token = await getToken({ template: 'supabase' });
    if (token) {
      await supabase.auth.setSession({
        access_token: token,
        refresh_token: token,
      });
    }
  } catch (error) {
    console.error('Failed to set Supabase session from Clerk:', error);
  }
}

// ─── Helper: get authenticated Supabase client ──────────────────────────────
export async function getAuthedClient(getToken) {
  const token = await getToken({ template: 'supabase' });
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });
}

export default supabase;
