import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { SipItem } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchLiveQuote,
  MarketQuote,
  REFERENCE_QUOTES,
} from '../services/marketPriceService';
import {
  cleanupTempCaches,
  readValidQuoteCache,
  writeQuoteCache,
} from '../utils/cacheCleanup';
import { useAppStore } from './useAppStore';

const WEALTH_EXT_KEY = '@aurelia_wealth_ext_v1';

export interface WatchlistEntry {
  ticker: string;
  name: string;
  tag: string;
}

export const POPULAR_ETFS: WatchlistEntry[] = [
  { ticker: 'TATAGOLD.NS', name: 'Tata Gold ETF', tag: 'Gold ETF' },
  { ticker: 'TATSILV.NS', name: 'Tata Silver ETF', tag: 'Silver ETF' },
  { ticker: 'NIFTYBEES.NS', name: 'Nippon India ETF Nifty 50 BeES', tag: 'Nifty 50 ETF' },
];

const DEFAULT_SIPS: SipItem[] = [
  {
    id: 'sip_icici_nifty',
    ownerRole: 'Me',
    name: 'ICICI Prudential Nifty 50 ETF',
    ticker: 'NIFTYIETF.NS',
    amount: 1200,
    dayOfMonth: 3,
    isActive: true,
    notes: 'Core Nifty 50 ETF SIP',
  },
  {
    id: 'sip_mid150_bees',
    ownerRole: 'Me',
    name: 'Nippon India ETF Nifty Midcap 150',
    ticker: 'MID150BEES.NS',
    amount: 600,
    dayOfMonth: 11,
    isActive: true,
    notes: 'Midcap 150 growth ETF SIP',
  },
];

interface WealthStoreState {
  quotes: Record<string, MarketQuote>;
  isRefreshingQuotes: boolean;
  sips: SipItem[];
  watchlist: WatchlistEntry[];
  initializeWealthStore: () => Promise<void>;
  refreshMarketQuotes: (extraSymbols?: string[]) => Promise<void>;
  cancelQuoteFetches: () => void;
  startQuotePolling: () => () => void;
  addSip: (sip: Omit<SipItem, 'id'>) => Promise<void>;
  updateSip: (id: string, updates: Partial<Omit<SipItem, 'id'>>) => Promise<void>;
  deleteSip: (id: string) => Promise<void>;
  toggleSipActive: (id: string) => Promise<void>;
  executeMonthlySip: (sipId: string, addedShares: number, buyPrice: number) => Promise<void>;
  addToWatchlist: (entry: WatchlistEntry) => void;
  removeFromWatchlist: (ticker: string) => void;
}

let activeQuoteController: AbortController | null = null;

const initialQuotes: Record<string, MarketQuote> = Object.fromEntries(
  Object.entries(REFERENCE_QUOTES).map(([sym, q]) => [
    sym,
    { ...q, isLive: false, updatedAt: 'Cached' },
  ])
);

async function persistExt(sips: SipItem[], watchlist: WatchlistEntry[]) {
  try {
    const raw = JSON.stringify({ sips, watchlist });
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(WEALTH_EXT_KEY, raw);
    } else {
      await AsyncStorage.setItem(WEALTH_EXT_KEY, raw);
    }
  } catch {}
}

export const useWealthStore = create<WealthStoreState>((set, get) => ({
  quotes: initialQuotes,
  isRefreshingQuotes: false,
  sips: DEFAULT_SIPS,
  watchlist: POPULAR_ETFS,

  initializeWealthStore: async () => {
    await cleanupTempCaches();
    const cachedQuotes = await readValidQuoteCache();
    if (Object.keys(cachedQuotes).length > 0) {
      set({ quotes: { ...get().quotes, ...cachedQuotes } });
    }

    try {
      let raw: string | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(WEALTH_EXT_KEY);
      } else {
        raw = await AsyncStorage.getItem(WEALTH_EXT_KEY);
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.sips) && parsed.sips.length > 0) {
          set({ sips: parsed.sips });
        }
        if (Array.isArray(parsed.watchlist) && parsed.watchlist.length > 0) {
          set({ watchlist: parsed.watchlist });
        }
      }
    } catch {}

    // Fetch sips from Supabase if table exists
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('sips')
          .select('*')
          .order('day_of_month', { ascending: true });
        if (!error && Array.isArray(data) && data.length > 0) {
          const mapped: SipItem[] = data.map((row: any) => ({
            id: row.id,
            ownerRole: row.owner_role === 'Girlfriend' ? 'Girlfriend' : 'Me',
            name: row.name,
            ticker: row.ticker,
            amount: Number(row.amount),
            dayOfMonth: Number(row.day_of_month),
            isActive: Boolean(row.is_active),
            lastExecutedDate: row.last_executed_date || undefined,
            notes: row.notes || undefined,
          }));
          set({ sips: mapped });
          persistExt(mapped, get().watchlist);
        }
      } catch {}
    }

    get().refreshMarketQuotes();
  },

  refreshMarketQuotes: async (extraSymbols = []) => {
    if (activeQuoteController) {
      activeQuoteController.abort();
    }
    const controller = new AbortController();
    activeQuoteController = controller;

    set({ isRefreshingQuotes: true });
    const baseSymbols = [
      '^NSEI',
      '^BSESN',
      'NIFTYIETF.NS',
      'MID150BEES.NS',
      'TATAGOLD.NS',
      'TATSILV.NS',
      'NIFTYBEES.NS',
      ...get().watchlist.map((w) => w.ticker),
      ...extraSymbols,
    ];
    const uniqueSymbols = Array.from(new Set(baseSymbols.filter(Boolean)));
    const curQuotes = get().quotes;

    try {
      const results = await Promise.all(
        uniqueSymbols.map((sym) =>
          fetchLiveQuote(
            sym,
            curQuotes[sym]?.price,
            curQuotes[sym]?.prevClose,
            controller.signal
          )
        )
      );

      if (controller.signal.aborted) return;

      const nextQuotes = { ...curQuotes };
      for (const q of results) {
        nextQuotes[q.symbol] = q;
      }
      set({ quotes: nextQuotes, isRefreshingQuotes: false });
      await writeQuoteCache(nextQuotes);
    } catch {
      if (!controller.signal.aborted) {
        set({ isRefreshingQuotes: false });
      }
    } finally {
      if (activeQuoteController === controller) {
        activeQuoteController = null;
      }
    }
  },

  cancelQuoteFetches: () => {
    if (activeQuoteController) {
      activeQuoteController.abort();
      activeQuoteController = null;
    }
    set({ isRefreshingQuotes: false });
  },

  startQuotePolling: () => {
    const POLL_MS = 60_000;
    let timer: ReturnType<typeof setInterval> | null = null;

    const runPoll = () => {
      if (
        Platform.OS === 'web' &&
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      get().refreshMarketQuotes();
    };

    const startTimer = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(runPoll, POLL_MS);
    };

    const handleVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'hidden') {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        get().cancelQuoteFetches();
      } else {
        cleanupTempCaches();
        get().refreshMarketQuotes();
        startTimer();
      }
    };

    startTimer();
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      get().cancelQuoteFetches();
    };
  },

  addSip: async (sipInput) => {
    const tempId = `sip_${Date.now()}`;
    const newSip: SipItem = { ...sipInput, id: tempId };
    const nextSips = [...get().sips, newSip];
    set({ sips: nextSips });
    persistExt(nextSips, get().watchlist);

    if (isSupabaseConfigured()) {
      try {
        const { data: userRes } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('sips')
          .insert({
            user_id: userRes?.user?.id || null,
            owner_role: sipInput.ownerRole,
            name: sipInput.name,
            ticker: sipInput.ticker,
            amount: sipInput.amount,
            day_of_month: sipInput.dayOfMonth,
            is_active: sipInput.isActive,
            notes: sipInput.notes || null,
          })
          .select()
          .single();
        if (!error && data) {
          const synced = get().sips.map((s) =>
            s.id === tempId ? { ...newSip, id: data.id } : s
          );
          set({ sips: synced });
          persistExt(synced, get().watchlist);
        }
      } catch {}
    }
  },

  updateSip: async (id, updates) => {
    const nextSips = get().sips.map((s) => (s.id === id ? { ...s, ...updates } : s));
    set({ sips: nextSips });
    persistExt(nextSips, get().watchlist);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (isSupabaseConfigured() && isUuid) {
      try {
        const payload: Record<string, any> = {};
        if (updates.name !== undefined) payload.name = updates.name;
        if (updates.ticker !== undefined) payload.ticker = updates.ticker;
        if (updates.amount !== undefined) payload.amount = updates.amount;
        if (updates.dayOfMonth !== undefined) payload.day_of_month = updates.dayOfMonth;
        if (updates.isActive !== undefined) payload.is_active = updates.isActive;
        if (updates.lastExecutedDate !== undefined) payload.last_executed_date = updates.lastExecutedDate;
        if (updates.notes !== undefined) payload.notes = updates.notes;
        if (updates.ownerRole !== undefined) payload.owner_role = updates.ownerRole;
        await supabase.from('sips').update(payload).eq('id', id);
      } catch {}
    }
  },

  deleteSip: async (id) => {
    const nextSips = get().sips.filter((s) => s.id !== id);
    set({ sips: nextSips });
    persistExt(nextSips, get().watchlist);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (isSupabaseConfigured() && isUuid) {
      try {
        await supabase.from('sips').delete().eq('id', id);
      } catch {}
    }
  },

  toggleSipActive: async (id) => {
    const target = get().sips.find((s) => s.id === id);
    if (!target) return;
    await get().updateSip(id, { isActive: !target.isActive });
  },

  executeMonthlySip: async (sipId, addedShares, buyPrice) => {
    const sip = get().sips.find((s) => s.id === sipId);
    if (!sip || addedShares <= 0 || buyPrice <= 0) return;

    const appStore = useAppStore.getState();
    const targetOwner: 'Mine' | 'Girlfriend' =
      sip.ownerRole === 'Girlfriend' ? 'Girlfriend' : 'Mine';

    const existing = appStore.holdings.find(
      (h) =>
        h.owner === targetOwner &&
        ((sip.ticker && h.ticker?.toUpperCase() === sip.ticker.toUpperCase()) ||
          h.name.toLowerCase() === sip.name.toLowerCase())
    );

    if (existing) {
      await appStore.logBuyShares(existing.id, addedShares, buyPrice);
    } else {
      await appStore.addHolding({
        name: sip.name,
        ticker: sip.ticker,
        owner: targetOwner,
        category: 'Stocks',
        assetClass: 'STOCKS_ETFS',
        platform: 'Groww',
        monthlySip: sip.amount,
        units: addedShares,
        shares: addedShares,
        avgPrice: buyPrice,
        currentPrice: buyPrice,
        lastPrice: buyPrice,
        prevClose: buyPrice,
        investedAmount: Number((addedShares * buyPrice).toFixed(2)),
      });
    }

    const todayISO = new Date().toISOString().split('T')[0];
    await get().updateSip(sipId, { lastExecutedDate: todayISO });
  },

  addToWatchlist: (entry) => {
    if (get().watchlist.some((w) => w.ticker.toUpperCase() === entry.ticker.toUpperCase())) {
      return;
    }
    const next = [...get().watchlist, entry];
    set({ watchlist: next });
    persistExt(get().sips, next);
    get().refreshMarketQuotes([entry.ticker]);
  },

  removeFromWatchlist: (ticker) => {
    const next = get().watchlist.filter((w) => w.ticker !== ticker);
    set({ watchlist: next });
    persistExt(get().sips, next);
  },
}));
