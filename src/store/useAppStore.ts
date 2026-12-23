import { create } from 'zustand';
import {
  AppStateData,
  ChatMessage,
  PlanItem,
  ExpenseItem,
  AssetHolding,
  SalaryConfig,
  MoodType,
  SalaryBuckets,
} from '../types';
import { INITIAL_SEED_DATA } from '../services/seedData';
import { dataRepository } from '../services/dataRepository';
import { supabaseRepository } from '../services/supabaseRepository';
import { supabase, isSupabaseConfigured, getPartnerRoleForEmail } from '../lib/supabase';
import { ThemeMode } from '../theme/tokens';
import { findPlanConflict } from '../utils/calendarTime';

export interface AppStoreState extends AppStateData {
  isInitialized: boolean;
  currentRole: 'me' | 'girlfriend';
  currentUserEmail: string | null;
  syncStatus: 'connected' | 'error' | 'offline';
  syncError: string | null;
  marketTickOffset: number;
  realtimeUnsubscribe: (() => void) | null;

  // Actions
  setCurrentUser: (email: string | null) => void;
  initializeStore: () => Promise<void>;
  setupRealtimeSubscriptions: () => void;
  cleanupRealtime: () => void;
  toggleTheme: () => void;
  setMyMood: (mood: MoodType) => void;
  setPartnerStatus: (status: string) => void;

  // Messages
  addMessage: (text?: string, snapUri?: string) => void;
  toggleHeartMessage: (id: string) => void;
  togglePinMessage: (id: string) => void;
  deleteMessage: (id: string) => void;

  // Plans
  addPlan: (plan: Omit<PlanItem, 'id'>) => Promise<{ error: string | null }>;
  addCalendarPlan: (plan: Omit<PlanItem, 'id'>) => Promise<{ error: string | null }>;
  updateCalendarPlan: (
    id: string,
    updates: Partial<Omit<PlanItem, 'id'>>
  ) => Promise<{ error: string | null }>;
  deletePlan: (id: string) => Promise<{ error: string | null }>;
  deleteCalendarPlan: (id: string) => Promise<{ error: string | null }>;

  // Expenses
  addExpense: (expense: Omit<ExpenseItem, 'id'>) => void;
  deleteExpense: (id: string) => void;

  // Holdings
  addHolding: (holding: Omit<AssetHolding, 'id'>) => void;
  updateHolding: (id: string, updates: Partial<Omit<AssetHolding, 'id'>>) => void;
  logBuyShares: (id: string, addShares: number, buyPrice: number) => void;
  logSellShares: (id: string, sellShares: number) => void;
  deleteHolding: (id: string) => void;

  // Salary
  updateTakeHomeSalary: (amount: number) => void;
  updateSalaryBucket: (bucket: keyof SalaryBuckets, percent: number) => void;

  // Live market ticker & security
  toggleMarketLive: () => void;
  incrementMarketTick: () => void;
  setAppLocked: (locked: boolean) => void;
  setPinCode: (pin: string) => void;
  verifyPin: (pin: string) => boolean;
  resetAllData: () => Promise<void>;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...INITIAL_SEED_DATA,
  isInitialized: false,
  currentRole: 'me',
  currentUserEmail: null,
  syncStatus: isSupabaseConfigured() ? 'connected' : 'offline',
  syncError: null,
  marketTickOffset: 0,
  realtimeUnsubscribe: null,

  setCurrentUser: (email: string | null) => {
    const normalized = (email || '').trim().toLowerCase() || null;
    const role = getPartnerRoleForEmail(normalized) === 'Girlfriend' ? 'girlfriend' : 'me';
    set({ currentUserEmail: normalized, currentRole: role });
  },

  initializeStore: async () => {
    try {
      const timeoutPromise = new Promise<AppStateData>((resolve) =>
        setTimeout(() => resolve(INITIAL_SEED_DATA), 3000)
      );
      const loadedData = await Promise.race([
        dataRepository.loadState(),
        timeoutPromise,
      ]);
      const err = (dataRepository as any).getLastSyncError?.() || null;
      set({
        ...loadedData,
        isInitialized: true,
        syncStatus: !isSupabaseConfigured() ? 'offline' : err ? 'error' : 'connected',
        syncError: err,
      });
    } catch (err: any) {
      console.error('Store initialization fallback:', err);
      set({
        isInitialized: true,
        syncStatus: isSupabaseConfigured() ? 'error' : 'offline',
        syncError: err?.message || 'Initialization failed',
      });
    }

    // Set up realtime if Supabase is active
    if (isSupabaseConfigured()) {
      get().setupRealtimeSubscriptions();
    }
  },

  setupRealtimeSubscriptions: () => {
    if (!isSupabaseConfigured()) return;
    get().cleanupRealtime();

    try {
      const channel = supabase
        .channel('aurelia_realtime_sync')
        // Realtime Messages
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          async (payload) => {
            const row: any = payload.new;
            const currentUser = await supabaseRepository.getCurrentUser();
            const dateObj = new Date(row.created_at);
            const hours = dateObj.getHours();
            const minutes = dateObj.getMinutes().toString().padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const formattedHours = hours % 12 || 12;

            const incomingMessage: ChatMessage = {
              id: row.id,
              sender: row.sender_id === currentUser?.id ? 'me' : 'partner',
              text: row.text || undefined,
              snapUri: row.snap_path || undefined,
              timestamp: `${formattedHours}:${minutes} ${ampm}`,
              isHearted: Boolean(row.liked),
              isPinned: Boolean(row.pinned),
            };

            set((state) => {
              // Deduplicate if already present
              if (state.messages.some((m) => m.id === incomingMessage.id)) {
                return state;
              }
              return { messages: [...state.messages, incomingMessage] };
            });
            dataRepository.saveState(get());
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'messages' },
          (payload) => {
            const row: any = payload.new;
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === row.id
                  ? {
                      ...m,
                      isHearted: Boolean(row.liked),
                      isPinned: Boolean(row.pinned),
                    }
                  : m
              ),
            }));
            dataRepository.saveState(get());
          }
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'messages' },
          (payload) => {
            const oldRow: any = payload.old;
            if (oldRow && oldRow.id) {
              set((state) => ({
                messages: state.messages.filter((m) => m.id !== oldRow.id),
              }));
              dataRepository.saveState(get());
            }
          }
        )
        // Realtime Partner Presence
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'profiles' },
          async (payload) => {
            const row: any = payload.new;
            const currentUser = await supabaseRepository.getCurrentUser();
            // If the updated profile is partner, update partner status & presence
            if (currentUser && row.id !== currentUser.id) {
              set((state) => ({
                presence: {
                  ...state.presence,
                  partnerStatus: row.mood || state.presence.partnerStatus,
                  isOnline: row.is_online ?? true,
                  lastActive: 'Just now',
                },
              }));
              dataRepository.saveState(get());
            }
          }
        )
        // Realtime Calendar Plans
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'calendar_plans' },
          (payload) => {
            const row: any = payload.new;
            const newPlan: PlanItem = {
              id: row.id,
              title: row.title,
              date: row.plan_date,
              time: row.plan_time || '07:00 PM',
              category: row.category || 'Date Night',
              forPerson: row.for_person || 'Both',
              location: row.location || undefined,
              note: row.note || undefined,
            };
            set((state) => {
              if (state.plans.some((p) => p.id === newPlan.id)) return state;
              return {
                plans: [...state.plans, newPlan].sort((a, b) =>
                  a.date.localeCompare(b.date)
                ),
              };
            });
            dataRepository.saveState(get());
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'calendar_plans' },
          (payload) => {
            const row: any = payload.new;
            const updatedPlan: PlanItem = {
              id: row.id,
              title: row.title,
              date: row.plan_date,
              time: row.plan_time || '07:00 PM',
              category: row.category || 'Date Night',
              forPerson: row.for_person || 'Both',
              location: row.location || undefined,
              note: row.note || undefined,
            };
            set((state) => ({
              plans: state.plans
                .map((p) => (p.id === updatedPlan.id ? updatedPlan : p))
                .sort((a, b) => a.date.localeCompare(b.date)),
            }));
            dataRepository.saveState(get());
          }
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'calendar_plans' },
          (payload) => {
            const oldRow: any = payload.old;
            if (oldRow && oldRow.id) {
              set((state) => ({
                plans: state.plans.filter((p) => p.id !== oldRow.id),
              }));
              dataRepository.saveState(get());
            }
          }
        )
        // Realtime Expenses
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'expenses' },
          (payload) => {
            const row: any = payload.new;
            const newExp: ExpenseItem = {
              id: row.id,
              title: row.title,
              amount: Number(row.amount),
              category: row.category,
              appKey: row.app_id as any,
              spentOn: row.spent_on || 'Both',
              paidBy: row.paid_by || 'Me',
              date: row.expense_date,
            };
            set((state) => {
              if (state.expenses.some((e) => e.id === newExp.id)) return state;
              return { expenses: [newExp, ...state.expenses] };
            });
            dataRepository.saveState(get());
          }
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'expenses' },
          (payload) => {
            const oldRow: any = payload.old;
            if (oldRow && oldRow.id) {
              set((state) => ({
                expenses: state.expenses.filter((e) => e.id !== oldRow.id),
              }));
              dataRepository.saveState(get());
            }
          }
        )
        .subscribe();

      set({
        realtimeUnsubscribe: () => {
          supabase.removeChannel(channel);
        },
      });
    } catch (err) {
      console.warn('Failed to initialize realtime subscriptions:', err);
    }
  },

  cleanupRealtime: () => {
    const unsub = get().realtimeUnsubscribe;
    if (unsub) {
      try {
        unsub();
      } catch (e) {
        console.warn('Error unsubscribing realtime channel:', e);
      }
      set({ realtimeUnsubscribe: null });
    }
  },

  toggleTheme: () => {
    const nextMode: ThemeMode = get().themeMode === 'dark' ? 'light' : 'dark';
    set({ themeMode: nextMode });
    dataRepository.saveState(get());
  },

  setMyMood: (mood: MoodType) => {
    set((state) => ({
      presence: {
        ...state.presence,
        myMood: mood,
      },
    }));
    dataRepository.saveState(get());
    if (isSupabaseConfigured()) {
      supabaseRepository.updateMyMood(mood);
    }
  },

  setPartnerStatus: (status: string) => {
    set((state) => ({
      presence: {
        ...state.presence,
        partnerStatus: status,
      },
    }));
    dataRepository.saveState(get());
  },

  addMessage: (text?: string, snapUri?: string) => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    const timestamp = `${formattedHours}:${minutes} ${ampm}`;

    const tempId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newMessage: ChatMessage = {
      id: tempId,
      sender: 'me',
      text,
      snapUri,
      timestamp,
      isHearted: false,
      isPinned: false,
    };

    set((state) => ({
      messages: [...state.messages, newMessage],
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.insertMessage(text, snapUri).then((remoteMessage) => {
        if (remoteMessage) {
          // Replace temporary optimistic message ID with permanent UUID
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === tempId ? remoteMessage : m
            ),
          }));
          dataRepository.saveState(get());
        }
      });
    }
  },

  toggleHeartMessage: (id: string) => {
    let nextHeart = false;
    set((state) => ({
      messages: state.messages.map((m) => {
        if (m.id === id) {
          nextHeart = !m.isHearted;
          return { ...m, isHearted: nextHeart };
        }
        return m;
      }),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.toggleHeartMessage(id, nextHeart);
    }
  },

  togglePinMessage: (id: string) => {
    let nextPin = false;
    set((state) => ({
      messages: state.messages.map((m) => {
        if (m.id === id) {
          nextPin = !m.isPinned;
          return { ...m, isPinned: nextPin };
        }
        return m;
      }),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.togglePinMessage(id, nextPin);
    }
  },

  deleteMessage: (id: string) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== id),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.deleteMessage(id);
    }
  },

  addCalendarPlan: async (planInput) => {
    const normalizedInput: Omit<PlanItem, 'id'> = {
      ...planInput,
      forPerson: planInput.forPerson || 'Both',
    };
    const conflict = findPlanConflict(get().plans, normalizedInput);
    if (conflict) {
      const bookedFor = conflict.forPerson || 'Both';
      return {
        error: `Conflict: ${normalizedInput.time} is already booked for ${conflict.title} (${bookedFor}). Choose a different time or switch person.`,
      };
    }

    const tempId = `plan_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newPlan: PlanItem = {
      ...normalizedInput,
      id: tempId,
    };
    set((state) => ({
      plans: [...state.plans, newPlan].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      const remoteRes = await supabaseRepository.insertPlan(normalizedInput);
      if (remoteRes.error) {
        // Roll back optimistic item so UI never pretends a failed DB write succeeded
        set((state) => ({
          plans: state.plans.filter((p) => p.id !== tempId),
        }));
        dataRepository.saveState(get());
        return { error: remoteRes.error };
      }
      if (remoteRes.data) {
        set((state) => ({
          plans: state.plans
            .map((p) => (p.id === tempId ? remoteRes.data! : p))
            .sort((a, b) => a.date.localeCompare(b.date)),
        }));
        dataRepository.saveState(get());
      }
    }
    return { error: null };
  },

  addPlan: async (planInput) => {
    return get().addCalendarPlan(planInput);
  },

  updateCalendarPlan: async (id, updates) => {
    const currentPlan = get().plans.find((p) => p.id === id);
    if (currentPlan) {
      const mergedCandidate = {
        date: updates.date ?? currentPlan.date,
        time: updates.time ?? currentPlan.time,
        forPerson: updates.forPerson ?? currentPlan.forPerson ?? 'Both',
      };
      const conflict = findPlanConflict(get().plans, mergedCandidate, id);
      if (conflict) {
        const bookedFor = conflict.forPerson || 'Both';
        return {
          error: `Conflict: ${mergedCandidate.time} is already booked for ${conflict.title} (${bookedFor}). Choose a different time or switch person.`,
        };
      }
    }

    set((state) => ({
      plans: state.plans
        .map((p) => (p.id === id ? { ...p, ...updates } : p))
        .sort((a, b) => a.date.localeCompare(b.date)),
    }));
    dataRepository.saveState(get());

    const result = await dataRepository.updateCalendarPlan(id, updates);
    if (result.data) {
      set((state) => ({
        plans: state.plans
          .map((p) => (p.id === id ? result.data! : p))
          .sort((a, b) => a.date.localeCompare(b.date)),
      }));
      dataRepository.saveState(get());
    }
    return { error: result.error };
  },

  deleteCalendarPlan: async (id: string) => {
    set((state) => ({
      plans: state.plans.filter((p) => p.id !== id),
    }));
    dataRepository.saveState(get());

    return dataRepository.deleteCalendarPlan(id);
  },

  deletePlan: async (id: string) => {
    return get().deleteCalendarPlan(id);
  },

  addExpense: (expenseInput) => {
    const tempId = `exp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newExpense: ExpenseItem = {
      ...expenseInput,
      id: tempId,
    };
    set((state) => ({
      expenses: [newExpense, ...state.expenses],
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.insertExpense(expenseInput).then((remoteExp) => {
        if (remoteExp) {
          set((state) => ({
            expenses: state.expenses.map((e) =>
              e.id === tempId ? remoteExp : e
            ),
          }));
          dataRepository.saveState(get());
        }
      });
    }
  },

  deleteExpense: (id: string) => {
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.deleteExpense(id);
    }
  },

  addHolding: (holdingInput) => {
    const tempId = `hld_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newHolding: AssetHolding = {
      ...holdingInput,
      id: tempId,
    };
    set((state) => ({
      holdings: [...state.holdings, newHolding],
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.insertHolding(holdingInput).then((remoteHolding) => {
        if (remoteHolding) {
          set((state) => ({
            holdings: state.holdings.map((h) =>
              h.id === tempId ? remoteHolding : h
            ),
          }));
          dataRepository.saveState(get());
        }
      });
    }
  },

  updateHolding: (id, updates) => {
    set((state) => ({
      holdings: state.holdings.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));
    dataRepository.saveState(get());
    if (isSupabaseConfigured()) {
      supabaseRepository.updateHolding(id, updates);
    }
  },

  logBuyShares: (id, addShares, buyPrice) => {
    const existing = get().holdings.find((h) => h.id === id);
    if (!existing || addShares <= 0) return;
    const prevUnits = existing.shares ?? existing.units;
    const nextUnits = Number((prevUnits + addShares).toFixed(4));
    const nextInvested = Number((existing.investedAmount + addShares * buyPrice).toFixed(2));
    const nextAvg = nextUnits > 0 ? Number((nextInvested / nextUnits).toFixed(2)) : buyPrice;
    get().updateHolding(id, {
      units: nextUnits,
      shares: nextUnits,
      investedAmount: nextInvested,
      avgPrice: nextAvg,
    });
  },

  logSellShares: (id, sellShares) => {
    const existing = get().holdings.find((h) => h.id === id);
    if (!existing || sellShares <= 0) return;
    const prevUnits = existing.shares ?? existing.units;
    const nextUnits = Math.max(0, Number((prevUnits - sellShares).toFixed(4)));
    const avg = existing.avgPrice ?? (prevUnits > 0 ? existing.investedAmount / prevUnits : existing.currentPrice);
    const nextInvested = Number((nextUnits * avg).toFixed(2));
    get().updateHolding(id, {
      units: nextUnits,
      shares: nextUnits,
      investedAmount: nextInvested,
    });
  },

  deleteHolding: (id: string) => {
    set((state) => ({
      holdings: state.holdings.filter((h) => h.id !== id),
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.deleteHolding(id);
    }
  },

  updateTakeHomeSalary: (amount: number) => {
    set((state) => ({
      salary: {
        ...state.salary,
        monthlyTakeHome: Math.max(0, amount),
      },
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.saveSalaryConfig(get().salary);
    }
  },

  updateSalaryBucket: (bucket: keyof SalaryBuckets, percent: number) => {
    set((state) => ({
      salary: {
        ...state.salary,
        buckets: {
          ...state.salary.buckets,
          [bucket]: Math.max(0, Math.min(100, percent)),
        },
      },
    }));
    dataRepository.saveState(get());

    if (isSupabaseConfigured()) {
      supabaseRepository.saveSalaryConfig(get().salary);
    }
  },

  toggleMarketLive: () => {
    set((state) => ({
      isMarketLive: !state.isMarketLive,
    }));
  },

  incrementMarketTick: () => {
    if (!get().isMarketLive) return;
    const delta = (Math.random() - 0.45) * 400;
    set((state) => ({
      marketTickOffset: state.marketTickOffset + delta,
    }));
  },

  setAppLocked: (locked: boolean) => {
    set({ isAppLocked: locked });
  },

  setPinCode: (pin: string) => {
    set({ pinCode: pin });
    dataRepository.saveState(get());
  },

  verifyPin: (pin: string) => {
    if (pin === get().pinCode) {
      set({ isAppLocked: false });
      return true;
    }
    return false;
  },

  resetAllData: async () => {
    const defaults = await dataRepository.resetToDefaults();
    set({
      ...defaults,
      isInitialized: true,
      marketTickOffset: 0,
    });
  },
}));
