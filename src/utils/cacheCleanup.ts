import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MarketQuote } from '../services/marketPriceService';

export const QUOTE_CACHE_KEY = '@aurelia_quote_cache_v1';
export const QUOTE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const OBSOLETE_KEY_PREFIXES = [
  '@aurelia_temp_',
  '@aurelia_mock_',
  '@aurelia_debug_',
  'aurelia_legacy_',
];

interface CachedQuoteEntry {
  quote: MarketQuote;
  expiresAt: number;
}

export async function readValidQuoteCache(): Promise<Record<string, MarketQuote>> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      raw = window.localStorage.getItem(QUOTE_CACHE_KEY);
    } else {
      raw = await AsyncStorage.getItem(QUOTE_CACHE_KEY);
    }
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, CachedQuoteEntry>;
    const now = Date.now();
    const valid: Record<string, MarketQuote> = {};
    let hadExpired = false;

    for (const [sym, entry] of Object.entries(parsed)) {
      if (entry && typeof entry.expiresAt === 'number' && entry.expiresAt > now && entry.quote) {
        valid[sym] = entry.quote;
      } else {
        hadExpired = true;
      }
    }

    if (hadExpired) {
      await writeQuoteCache(valid);
    }

    return valid;
  } catch {
    return {};
  }
}

export async function writeQuoteCache(quotes: Record<string, MarketQuote>): Promise<void> {
  try {
    const now = Date.now();
    const payload: Record<string, CachedQuoteEntry> = {};
    for (const [sym, quote] of Object.entries(quotes)) {
      if (quote && quote.price > 0) {
        payload[sym] = { quote, expiresAt: now + QUOTE_TTL_MS };
      }
    }
    const raw = JSON.stringify(payload);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(QUOTE_CACHE_KEY, raw);
    } else {
      await AsyncStorage.setItem(QUOTE_CACHE_KEY, raw);
    }
  } catch {}
}

/**
 * Deletes expired quote cache entries and obsolete temporary storage keys.
 */
export async function cleanupTempCaches(): Promise<void> {
  try {
    await readValidQuoteCache();

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && OBSOLETE_KEY_PREFIXES.some((prefix) => k.startsWith(prefix))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } else {
      const allKeys = await AsyncStorage.getAllKeys();
      const keysToRemove = allKeys.filter((k) =>
        OBSOLETE_KEY_PREFIXES.some((prefix) => k.startsWith(prefix))
      );
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
    }
  } catch {}
}
