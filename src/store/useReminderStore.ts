import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { DietPartnerRole } from '../data/dietSeed';

const REMINDERS_STORAGE_KEY = '@aurelia_reminders_v1';

export type MealReminderKey =
  | 'breakfast'
  | 'fruitNuts'
  | 'lunch'
  | 'officeSnack'
  | 'buttermilk'
  | 'dinner'
  | 'bedtimeMilk';

export interface MealReminderConfig {
  label: string;
  enabled: boolean;
  time: string;
}

export interface PartnerReminderPrefs {
  waterMorningEnabled: boolean;
  waterMorningTime: string;
  waterRepeat2h: boolean;
  meals: Record<MealReminderKey, MealReminderConfig>;
  coupleEveningEnabled: boolean;
  coupleEveningTime: string;
  calendar1DayBefore: boolean;
  calendar1HourBefore: boolean;
  sipReminderEnabled: boolean;
}

export interface CuteReminderPayload {
  id: string;
  title: string;
  message: string;
  emoji: string;
  actionType: 'water' | 'meal' | 'chat' | 'calendar' | 'wealth';
  actionLabel: string;
  route?: string;
}

const DEFAULT_PARTNER_PREFS: PartnerReminderPrefs = {
  waterMorningEnabled: true,
  waterMorningTime: '7:30 AM',
  waterRepeat2h: true,
  meals: {
    breakfast: { label: 'Breakfast', enabled: true, time: '8:30 AM' },
    fruitNuts: { label: 'Fruit & Nuts', enabled: true, time: '11:00 AM' },
    lunch: { label: 'Lunch', enabled: true, time: '1:00 PM' },
    officeSnack: { label: 'Office Snack', enabled: true, time: '4:00 PM' },
    buttermilk: { label: 'Buttermilk', enabled: true, time: '5:30 PM' },
    dinner: { label: 'Dinner', enabled: true, time: '7:30 PM' },
    bedtimeMilk: { label: 'Bedtime Milk', enabled: true, time: '10:00 PM' },
  },
  coupleEveningEnabled: true,
  coupleEveningTime: '9:00 PM',
  calendar1DayBefore: true,
  calendar1HourBefore: true,
  sipReminderEnabled: true,
};

interface ReminderStoreState {
  isLoaded: boolean;
  prefsByPartner: Record<DietPartnerRole, PartnerReminderPrefs>;
  dismissedKeys: Record<string, boolean>;
  activeBanner: CuteReminderPayload | null;
  isModalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  initializeReminders: () => Promise<void>;
  updatePartnerPref: (
    partner: DietPartnerRole,
    updates: Partial<PartnerReminderPrefs>
  ) => void;
  updateMealReminder: (
    partner: DietPartnerRole,
    key: MealReminderKey,
    updates: Partial<MealReminderConfig>
  ) => void;
  triggerBanner: (payload: CuteReminderPayload) => void;
  triggerTestAlert: (partner: DietPartnerRole) => void;
  dismissBanner: () => void;
  snoozeBanner: () => void;
}

async function persistReminders(
  prefsByPartner: Record<DietPartnerRole, PartnerReminderPrefs>,
  dismissedKeys: Record<string, boolean>
) {
  try {
    const raw = JSON.stringify({ prefsByPartner, dismissedKeys });
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(REMINDERS_STORAGE_KEY, raw);
    } else {
      await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, raw);
    }
  } catch (err) {
    console.warn('Failed to save reminders:', err);
  }
}

export const useReminderStore = create<ReminderStoreState>((set, get) => ({
  isLoaded: false,
  prefsByPartner: {
    Girlfriend: JSON.parse(JSON.stringify(DEFAULT_PARTNER_PREFS)),
    Me: JSON.parse(JSON.stringify(DEFAULT_PARTNER_PREFS)),
  },
  dismissedKeys: {},
  activeBanner: null,
  isModalOpen: false,

  setModalOpen: (open) => set({ isModalOpen: open }),

  initializeReminders: async () => {
    try {
      let raw: string | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
      } else {
        raw = await AsyncStorage.getItem(REMINDERS_STORAGE_KEY);
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          prefsByPartner: parsed.prefsByPartner || get().prefsByPartner,
          dismissedKeys: parsed.dismissedKeys || {},
          isLoaded: true,
        });
        return;
      }
    } catch {}
    set({ isLoaded: true });
  },

  updatePartnerPref: (partner, updates) => {
    set((state) => {
      const next = {
        ...state.prefsByPartner,
        [partner]: { ...state.prefsByPartner[partner], ...updates },
      };
      persistReminders(next, state.dismissedKeys);
      return { prefsByPartner: next };
    });
  },

  updateMealReminder: (partner, key, updates) => {
    set((state) => {
      const cur = state.prefsByPartner[partner];
      const next = {
        ...state.prefsByPartner,
        [partner]: {
          ...cur,
          meals: {
            ...cur.meals,
            [key]: { ...cur.meals[key], ...updates },
          },
        },
      };
      persistReminders(next, state.dismissedKeys);
      return { prefsByPartner: next };
    });
  },

  triggerBanner: (payload) => set({ activeBanner: payload }),

  triggerTestAlert: (partner) => {
    const payload: CuteReminderPayload = {
      id: `test_${Date.now()}`,
      title: `Hydration Nudge · ${partner}`,
      message: 'Good morning ✨ 300 ml water first! Stay glowing today.',
      emoji: '💧',
      actionType: 'water',
      actionLabel: '+250 ml 💧',
      route: '/diet',
    };
    set({ activeBanner: payload, isModalOpen: false });
  },

  dismissBanner: () => {
    const current = get().activeBanner;
    if (!current) return;
    set((state) => {
      const nextDismissed = { ...state.dismissedKeys, [current.id]: true };
      persistReminders(state.prefsByPartner, nextDismissed);
      return { activeBanner: null, dismissedKeys: nextDismissed };
    });
  },

  snoozeBanner: () => {
    const current = get().activeBanner;
    set({ activeBanner: null });
    if (!current) return;
    setTimeout(() => {
      set({ activeBanner: { ...current, id: `${current.id}_snooze` } });
    }, 10 * 60 * 1000);
  },
}));
