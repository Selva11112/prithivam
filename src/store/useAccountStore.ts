import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const ACCOUNT_STORAGE_KEY = '@aurelia_account_v1';

export type AccentPalette = 'champagne' | 'rose' | 'emerald';
export type AutoLockTimer = 'Off' | '5 min' | '15 min' | 'On Exit';

export const ACCENT_COLORS: Record<AccentPalette, { label: string; hex: string }> = {
  champagne: { label: 'Champagne Gold', hex: '#D9B978' },
  rose: { label: 'Rose Gold', hex: '#E5A5A5' },
  emerald: { label: 'Emerald Dusk', hex: '#34D399' },
};

interface AccountPrefs {
  displayName: string;
  partnerNickname: string;
  avatarUri?: string;
  anniversaryDate: string;
  accentPalette: AccentPalette;
  hideBalances: boolean;
  pinEnabled: boolean;
  autoLockTimer: AutoLockTimer;
  rememberMe: boolean;
  lastSyncedAt: string;
}

interface AccountStoreState extends AccountPrefs {
  isAccountLoaded: boolean;
  initializeAccountStore: () => Promise<void>;
  updateAccountPrefs: (updates: Partial<AccountPrefs>) => void;
  markSyncedNow: () => void;
}

const DEFAULT_ACCOUNT_PREFS: AccountPrefs = {
  displayName: 'Selva',
  partnerNickname: 'Prithu',
  avatarUri: undefined,
  anniversaryDate: '2026-12-28',
  accentPalette: 'champagne',
  hideBalances: false,
  pinEnabled: false,
  autoLockTimer: '5 min',
  rememberMe: true,
  lastSyncedAt: 'Just now',
};

async function persistAccount(prefs: AccountPrefs) {
  try {
    const raw = JSON.stringify(prefs);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ACCOUNT_STORAGE_KEY, raw);
    } else {
      await AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, raw);
    }
  } catch (err) {
    console.warn('Failed to persist account prefs:', err);
  }
}

export const useAccountStore = create<AccountStoreState>((set, get) => ({
  ...DEFAULT_ACCOUNT_PREFS,
  isAccountLoaded: false,

  initializeAccountStore: async () => {
    try {
      let raw: string | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
      } else {
        raw = await AsyncStorage.getItem(ACCOUNT_STORAGE_KEY);
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        set({ ...DEFAULT_ACCOUNT_PREFS, ...parsed, isAccountLoaded: true });
        return;
      }
    } catch {}
    set({ isAccountLoaded: true });
  },

  updateAccountPrefs: (updates) => {
    set((state) => {
      const next: AccountPrefs = {
        displayName: updates.displayName ?? state.displayName,
        partnerNickname: updates.partnerNickname ?? state.partnerNickname,
        avatarUri: updates.avatarUri !== undefined ? updates.avatarUri : state.avatarUri,
        anniversaryDate: updates.anniversaryDate ?? state.anniversaryDate,
        accentPalette: updates.accentPalette ?? state.accentPalette,
        hideBalances: updates.hideBalances ?? state.hideBalances,
        pinEnabled: updates.pinEnabled ?? state.pinEnabled,
        autoLockTimer: updates.autoLockTimer ?? state.autoLockTimer,
        rememberMe: updates.rememberMe ?? state.rememberMe,
        lastSyncedAt: updates.lastSyncedAt ?? state.lastSyncedAt,
      };
      persistAccount(next);
      return next;
    });
  },

  markSyncedNow: () => {
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    get().updateAccountPrefs({ lastSyncedAt: `Today, ${nowStr}` });
  },
}));
