import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Environment variables
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
export const PARTNER_1_EMAIL = (process.env.EXPO_PUBLIC_PARTNER_1_EMAIL || '').trim().toLowerCase();
export const PARTNER_2_EMAIL = (process.env.EXPO_PUBLIC_PARTNER_2_EMAIL || '').trim().toLowerCase();
export const USE_MOCK_DATA = process.env.EXPO_PUBLIC_USE_MOCK_DATA === 'true';

const DEFAULT_PARTNER_EMAILS = ['s@gmail.com', 'prit@gmail.com'];
const envEmails = [PARTNER_1_EMAIL, PARTNER_2_EMAIL].filter(Boolean);
export const ALLOWED_EMAILS: string[] = Array.from(
  new Set(envEmails.length > 0 ? [...envEmails, ...DEFAULT_PARTNER_EMAILS] : DEFAULT_PARTNER_EMAILS)
);

export const getPartnerRoleForEmail = (email?: string | null): 'Me' | 'Girlfriend' => {
  const normalized = (email || '').trim().toLowerCase();
  const gfEmail = PARTNER_2_EMAIL || 'prit@gmail.com';
  if (normalized === 'prit@gmail.com' || normalized === gfEmail) {
    return 'Girlfriend';
  }
  return 'Me';
};

export const isAllowedEmail = (email: string): boolean => {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ALLOWED_EMAILS.includes(normalized);
};

export const isSupabaseConfigured = (): boolean => {
  if (USE_MOCK_DATA) return false;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  if (SUPABASE_URL.includes('YOUR_PROJECT_ID')) return false;
  return true;
};

// Platform-safe storage adapter (localStorage for web, AsyncStorage for iOS/Android)
const customStorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
      } catch {
        return null;
      }
      return null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
      } catch {}
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
      } catch {}
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

const effectiveUrl = SUPABASE_URL || 'https://placeholder.supabase.co';
const effectiveKey = SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(effectiveUrl, effectiveKey, {
  auth: {
    storage: customStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
