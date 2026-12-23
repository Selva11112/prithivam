import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DAY_META,
  DAYS_ORDER,
  DayOfWeek,
  DEFAULT_DIET_PROFILES,
  DIET_FOOD_ITEMS,
  DIET_GROCERY_SEED,
  DietGroceryItem,
  DietMealItem,
  DietPartnerProfile,
  DietPartnerRole,
  GIRLFRIEND_WEEKLY_PLAN,
  GroceryCategory,
  ME_DEFAULT_WEEKLY_PLAN,
} from '../data/dietSeed';

const DIET_STORAGE_KEY = '@aurelia_diet_v1';

export interface MealSwapEntry {
  itemsText: string;
  proteinG: number;
  fibreG: number;
}

export interface MealOverrideEntry {
  time: string;
  label: string;
  itemsText: string;
  proteinG: number;
  fibreG: number;
}

export interface AdHocFoodEntry {
  id: string;
  title: string;
  proteinG: number;
  fibreG: number;
}

export interface PartnerDailyLog {
  foodCounts: Record<string, number>;
  checkedMeals: Record<string, boolean>;
  mealSwaps?: Record<string, MealSwapEntry>;
  mealOverrides?: Record<string, MealOverrideEntry>;
  deletedMealIds?: Record<string, boolean>;
  adHocLogs?: AdHocFoodEntry[];
  waterMl: number;
}

interface PersistedDietState {
  activePartner: DietPartnerRole;
  profiles: Record<DietPartnerRole, DietPartnerProfile>;
  dailyLogs: Record<string, PartnerDailyLog>;
  mealPlans: Record<DietPartnerRole, Record<DayOfWeek, DietMealItem[]>>;
  groceryItems: DietGroceryItem[];
}

export interface DietStoreState extends PersistedDietState {
  isDietInitialized: boolean;
  selectedDate: string;
  setSelectedDate: (dateStr: string) => void;
  initializeDietStore: () => Promise<void>;
  setActivePartner: (partner: DietPartnerRole) => void;
  updateProfile: (partner: DietPartnerRole, updates: Partial<DietPartnerProfile>) => void;
  incrementFood: (partner: DietPartnerRole, foodId: string, delta: number, dateStr?: string) => void;
  adjustWater: (partner: DietPartnerRole, deltaMl: number, dateStr?: string) => void;
  toggleMealCheck: (partner: DietPartnerRole, mealId: string, dateStr?: string) => void;
  saveMealSwap: (partner: DietPartnerRole, mealId: string, swap: MealSwapEntry, dateStr?: string) => void;
  restoreMealSwap: (partner: DietPartnerRole, mealId: string, dateStr?: string) => void;
  saveMealOverrideForDate: (
    partner: DietPartnerRole,
    mealId: string,
    override: MealOverrideEntry,
    dateStr?: string
  ) => void;
  clearMealOverrideForDate: (partner: DietPartnerRole, mealId: string, dateStr?: string) => void;
  deleteMealForDate: (partner: DietPartnerRole, mealId: string, dateStr?: string) => void;
  logAdHocEntry: (partner: DietPartnerRole, entry: Omit<AdHocFoodEntry, 'id'>, dateStr?: string) => void;
  resetDailyIntake: (partner: DietPartnerRole, dateStr?: string) => void;
  saveMealItem: (partner: DietPartnerRole, day: DayOfWeek, meal: DietMealItem) => void;
  deleteMealItem: (partner: DietPartnerRole, day: DayOfWeek, mealId: string) => void;
  applyGeneratedWeekPlan: (partner: DietPartnerRole, plan: Record<DayOfWeek, DietMealItem[]>) => void;
  toggleGroceryItem: (id: string) => void;
  addCustomGroceryItem: (item: {
    category: GroceryCategory;
    name: string;
    quantity: string;
    priceInr: number;
  }) => void;
  resetGroceries: () => void;
}

export function getTodayLocalStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTodayWeekday(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const map: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[jsDay];
}

export function getLogKey(partner: DietPartnerRole, dateStr = getTodayLocalStr()): string {
  return `${partner}_${dateStr}`;
}

export function computeDailyTotals(
  partner: DietPartnerRole,
  log: PartnerDailyLog | undefined,
  mealPlans: Record<DietPartnerRole, Record<DayOfWeek, DietMealItem[]>>
): { proteinG: number; fibreG: number; waterMl: number } {
  const safeLog = log || { foodCounts: {}, checkedMeals: {}, waterMl: 0 };
  let proteinG = 0;
  let fibreG = 0;

  for (const food of DIET_FOOD_ITEMS) {
    const count = safeLog.foodCounts[food.id] || 0;
    if (count > 0) {
      proteinG += food.proteinG * count;
      fibreG += food.fibreG * count;
    }
  }

  for (const day of DAYS_ORDER) {
    for (const meal of mealPlans[partner][day] || []) {
      if (safeLog.deletedMealIds?.[meal.id]) continue;
      if (safeLog.checkedMeals[meal.id]) {
        const swap = safeLog.mealSwaps?.[meal.id];
        const override = safeLog.mealOverrides?.[meal.id];
        proteinG += swap ? swap.proteinG : override ? override.proteinG : meal.proteinG;
        fibreG += swap ? swap.fibreG : override ? override.fibreG : meal.fibreG;
      }
    }
  }

  for (const entry of safeLog.adHocLogs || []) {
    proteinG += entry.proteinG;
    fibreG += entry.fibreG;
  }

  return {
    proteinG: Number(proteinG.toFixed(1)),
    fibreG: Number(fibreG.toFixed(1)),
    waterMl: safeLog.waterMl || 0,
  };
}

async function syncDailyLogToSupabase(
  partner: DietPartnerRole,
  dateStr: string,
  log: PartnerDailyLog
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('diet_daily_logs').upsert(
      {
        partner_role: partner,
        log_date: dateStr,
        food_counts: {
          ...log.foodCounts,
          __meal_swaps: log.mealSwaps || {},
          __meal_overrides: log.mealOverrides || {},
          __deleted_meals: log.deletedMealIds || {},
          __ad_hoc: log.adHocLogs || [],
        },
        checked_meals: log.checkedMeals,
        water_ml: log.waterMl || 0,
      },
      { onConflict: 'partner_role,log_date' }
    );
  } catch {
    // Graceful fallback if diet_schema.sql has not been applied yet
  }
}

async function persistDietState(state: PersistedDietState): Promise<void> {
  try {
    const serialized = JSON.stringify({
      activePartner: state.activePartner,
      profiles: state.profiles,
      dailyLogs: state.dailyLogs,
      mealPlans: state.mealPlans,
      groceryItems: state.groceryItems,
    });
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DIET_STORAGE_KEY, serialized);
    } else {
      await AsyncStorage.setItem(DIET_STORAGE_KEY, serialized);
    }
  } catch (err) {
    console.warn('Failed to persist diet state:', err);
  }
}

const DEFAULT_STATE: PersistedDietState = {
  activePartner: 'Girlfriend',
  profiles: DEFAULT_DIET_PROFILES,
  dailyLogs: {},
  mealPlans: {
    Girlfriend: GIRLFRIEND_WEEKLY_PLAN,
    Me: ME_DEFAULT_WEEKLY_PLAN,
  },
  groceryItems: DIET_GROCERY_SEED,
};

export const useDietStore = create<DietStoreState>((set, get) => ({
  ...DEFAULT_STATE,
  isDietInitialized: false,
  selectedDate: getTodayLocalStr(),

  setSelectedDate: (dateStr) => set({ selectedDate: dateStr }),

  initializeDietStore: async () => {
    try {
      let serialized: string | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        serialized = window.localStorage.getItem(DIET_STORAGE_KEY);
      } else {
        serialized = await AsyncStorage.getItem(DIET_STORAGE_KEY);
      }

      if (serialized) {
        const parsed = JSON.parse(serialized);
        set({
          activePartner: parsed.activePartner || 'Girlfriend',
          profiles: { ...DEFAULT_DIET_PROFILES, ...(parsed.profiles || {}) },
          dailyLogs: parsed.dailyLogs || {},
          mealPlans: parsed.mealPlans || DEFAULT_STATE.mealPlans,
          groceryItems:
            Array.isArray(parsed.groceryItems) && parsed.groceryItems.length > 0
              ? parsed.groceryItems
              : DIET_GROCERY_SEED,
          isDietInitialized: true,
        });
        return;
      }
    } catch (err) {
      console.warn('Diet storage load fallback:', err);
    }
    set({ isDietInitialized: true });
  },

  setActivePartner: (partner) => {
    set({ activePartner: partner });
    persistDietState(get());
  },

  updateProfile: (partner, updates) => {
    set((state) => ({
      profiles: {
        ...state.profiles,
        [partner]: {
          ...state.profiles[partner],
          ...updates,
        },
      },
    }));
    persistDietState(get());
  },

  incrementFood: (partner, foodId, delta, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      const prevCount = currentLog.foodCounts[foodId] || 0;
      const nextCount = Math.max(0, prevCount + delta);
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            foodCounts: {
              ...currentLog.foodCounts,
              [foodId]: nextCount,
            },
          },
        },
      };
    });
    persistDietState(get());
  },

  adjustWater: (partner, deltaMl, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            waterMl: Math.max(0, (currentLog.waterMl || 0) + deltaMl),
          },
        },
      };
    });
    persistDietState(get());
  },

  toggleMealCheck: (partner, mealId, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            checkedMeals: {
              ...currentLog.checkedMeals,
              [mealId]: !currentLog.checkedMeals[mealId],
            },
          },
        },
      };
    });
    persistDietState(get());
  },

  resetDailyIntake: (partner, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => ({
      dailyLogs: {
        ...state.dailyLogs,
        [key]: {
          foodCounts: {},
          checkedMeals: {},
          mealSwaps: {},
          adHocLogs: [],
          waterMl: 0,
        },
      },
    }));
    persistDietState(get());
  },

  saveMealSwap: (partner, mealId, swap, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            checkedMeals: {
              ...currentLog.checkedMeals,
              [mealId]: true,
            },
            mealSwaps: {
              ...(currentLog.mealSwaps || {}),
              [mealId]: swap,
            },
          },
        },
      };
    });
    persistDietState(get());
  },

  restoreMealSwap: (partner, mealId, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key];
      if (!currentLog?.mealSwaps?.[mealId]) return state;
      const nextSwaps = { ...currentLog.mealSwaps };
      delete nextSwaps[mealId];
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            mealSwaps: nextSwaps,
          },
        },
      };
    });
    persistDietState(get());
  },

  saveMealOverrideForDate: (partner, mealId, override, dateStr) => {
    const targetDate = dateStr || get().selectedDate;
    const key = getLogKey(partner, targetDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      const updatedLog: PartnerDailyLog = {
        ...currentLog,
        mealOverrides: {
          ...(currentLog.mealOverrides || {}),
          [mealId]: override,
        },
      };
      syncDailyLogToSupabase(partner, targetDate, updatedLog);
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: updatedLog,
        },
      };
    });
    persistDietState(get());
  },

  clearMealOverrideForDate: (partner, mealId, dateStr) => {
    const targetDate = dateStr || get().selectedDate;
    const key = getLogKey(partner, targetDate);
    set((state) => {
      const currentLog = state.dailyLogs[key];
      if (!currentLog?.mealOverrides?.[mealId]) return state;
      const nextOverrides = { ...currentLog.mealOverrides };
      delete nextOverrides[mealId];
      const updatedLog: PartnerDailyLog = {
        ...currentLog,
        mealOverrides: nextOverrides,
      };
      syncDailyLogToSupabase(partner, targetDate, updatedLog);
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: updatedLog,
        },
      };
    });
    persistDietState(get());
  },

  deleteMealForDate: (partner, mealId, dateStr) => {
    const targetDate = dateStr || get().selectedDate;
    const key = getLogKey(partner, targetDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      const nextChecked = { ...currentLog.checkedMeals };
      delete nextChecked[mealId];
      const updatedLog: PartnerDailyLog = {
        ...currentLog,
        checkedMeals: nextChecked,
        deletedMealIds: {
          ...(currentLog.deletedMealIds || {}),
          [mealId]: true,
        },
      };
      syncDailyLogToSupabase(partner, targetDate, updatedLog);
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: updatedLog,
        },
      };
    });
    persistDietState(get());
  },

  logAdHocEntry: (partner, entry, dateStr) => {
    const key = getLogKey(partner, dateStr || get().selectedDate);
    set((state) => {
      const currentLog = state.dailyLogs[key] || {
        foodCounts: {},
        checkedMeals: {},
        waterMl: 0,
      };
      return {
        dailyLogs: {
          ...state.dailyLogs,
          [key]: {
            ...currentLog,
            adHocLogs: [
              ...(currentLog.adHocLogs || []),
              { ...entry, id: `adhoc_${Date.now()}` },
            ],
          },
        },
      };
    });
    persistDietState(get());
  },

  applyGeneratedWeekPlan: (partner, plan) => {
    set((state) => ({
      mealPlans: {
        ...state.mealPlans,
        [partner]: plan,
      },
    }));
    persistDietState(get());
  },

  saveMealItem: (partner, day, meal) => {
    set((state) => {
      const dayMeals = state.mealPlans[partner][day] || [];
      const exists = dayMeals.some((m) => m.id === meal.id);
      const updatedDayMeals = exists
        ? dayMeals.map((m) => (m.id === meal.id ? meal : m))
        : [...dayMeals, meal];
      return {
        mealPlans: {
          ...state.mealPlans,
          [partner]: {
            ...state.mealPlans[partner],
            [day]: updatedDayMeals,
          },
        },
      };
    });
    persistDietState(get());
  },

  deleteMealItem: (partner, day, mealId) => {
    set((state) => ({
      mealPlans: {
        ...state.mealPlans,
        [partner]: {
          ...state.mealPlans[partner],
          [day]: (state.mealPlans[partner][day] || []).filter((m) => m.id !== mealId),
        },
      },
    }));
    persistDietState(get());
  },

  toggleGroceryItem: (id) => {
    set((state) => ({
      groceryItems: state.groceryItems.map((item) =>
        item.id === id ? { ...item, isChecked: !item.isChecked } : item
      ),
    }));
    persistDietState(get());
  },

  addCustomGroceryItem: (item) => {
    const newItem: DietGroceryItem = {
      ...item,
      id: `g_custom_${Date.now()}`,
      isChecked: false,
    };
    set((state) => ({
      groceryItems: [...state.groceryItems, newItem],
    }));
    persistDietState(get());
  },

  resetGroceries: () => {
    set({
      groceryItems: DIET_GROCERY_SEED.map((g) => ({ ...g, isChecked: false })),
    });
    persistDietState(get());
  },
}));

export { DAY_META };
