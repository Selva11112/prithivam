import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppStateData, PlanItem } from '../types';
import { INITIAL_SEED_DATA } from './seedData';
import { isSupabaseConfigured } from '../lib/supabase';
import { supabaseRepository } from './supabaseRepository';

const STORAGE_KEY = '@aurelia_state_v1';

export interface IDataRepository {
  loadState(): Promise<AppStateData>;
  saveState(state: AppStateData): Promise<void>;
  updateCalendarPlan(
    id: string,
    updates: Partial<Omit<PlanItem, 'id'>>
  ): Promise<{ data: PlanItem | null; error: string | null }>;
  deleteCalendarPlan(id: string): Promise<{ error: string | null }>;
  resetToDefaults(): Promise<AppStateData>;
  isLiveBackend(): boolean;
}

class UnifiedDataRepository implements IDataRepository {
  private memoryCache: AppStateData | null = null;
  private lastSyncError: string | null = null;

  getLastSyncError(): string | null {
    return this.lastSyncError;
  }

  isLiveBackend(): boolean {
    return isSupabaseConfigured();
  }

  async loadState(): Promise<AppStateData> {
    // 1. First retrieve local persisted cache for instant render
    let localState: AppStateData = INITIAL_SEED_DATA;
    try {
      let serialized: string | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        serialized = window.localStorage.getItem(STORAGE_KEY);
      } else {
        serialized = await AsyncStorage.getItem(STORAGE_KEY);
      }

      if (serialized) {
        const parsed = JSON.parse(serialized);
        localState = {
          ...INITIAL_SEED_DATA,
          ...parsed,
        };
      }
    } catch (error) {
      console.warn('Failed reading local storage cache:', error);
    }

    // 2. If Supabase is not configured or in mock mode, return local cache immediately
    if (!this.isLiveBackend()) {
      this.memoryCache = localState;
      return localState;
    }

    // 3. Otherwise, fetch remote data from Supabase
    try {
      supabaseRepository.clearLastError();
      const currentUser = await supabaseRepository.getCurrentUser();
      if (!currentUser) {
        this.lastSyncError = null;
        this.memoryCache = localState;
        return localState;
      }

      const [
        presence,
        messages,
        plans,
        expenses,
        holdings,
        salary,
      ] = await Promise.all([
        supabaseRepository.fetchPresence(),
        supabaseRepository.fetchMessages(),
        supabaseRepository.fetchPlans(),
        supabaseRepository.fetchExpenses(),
        supabaseRepository.fetchHoldings(),
        supabaseRepository.fetchSalaryConfig(),
      ]);

      const remoteErr = supabaseRepository.getLastError();
      this.lastSyncError = remoteErr;

      const mergedState: AppStateData = {
        ...localState,
        presence: presence || localState.presence,
        messages: remoteErr ? (messages.length > 0 ? messages : localState.messages) : messages,
        plans: remoteErr ? (plans.length > 0 ? plans : localState.plans) : plans,
        expenses: remoteErr ? (expenses.length > 0 ? expenses : localState.expenses) : expenses,
        holdings: remoteErr ? (holdings.length > 0 ? holdings : localState.holdings) : holdings,
        salary: salary || localState.salary,
      };

      this.memoryCache = mergedState;
      // Persist latest snapshot to local storage for offline resilience
      await this.saveLocalCache(mergedState);
      return mergedState;
    } catch (err: any) {
      const msg = err?.message || 'Failed fetching from Supabase backend';
      console.error('[DataRepository:loadState]', msg);
      this.lastSyncError = msg;
      this.memoryCache = localState;
      return localState;
    }
  }

  private async saveLocalCache(state: AppStateData): Promise<void> {
    try {
      const serialized = JSON.stringify(state);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, serialized);
      } else {
        await AsyncStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (error) {
      console.warn('Failed saving local cache:', error);
    }
  }

  async updateCalendarPlan(
    id: string,
    updates: Partial<Omit<PlanItem, 'id'>>
  ): Promise<{ data: PlanItem | null; error: string | null }> {
    if (this.memoryCache) {
      this.memoryCache = {
        ...this.memoryCache,
        plans: this.memoryCache.plans
          .map((p) => (p.id === id ? { ...p, ...updates } : p))
          .sort((a, b) => a.date.localeCompare(b.date)),
      };
      await this.saveState(this.memoryCache);
    }
    if (!this.isLiveBackend()) return { data: null, error: null };
    return supabaseRepository.updatePlan(id, updates);
  }

  async deleteCalendarPlan(id: string): Promise<{ error: string | null }> {
    if (this.memoryCache) {
      this.memoryCache = {
        ...this.memoryCache,
        plans: this.memoryCache.plans.filter((p) => p.id !== id),
      };
      await this.saveState(this.memoryCache);
    }
    if (!this.isLiveBackend()) return { error: null };
    return supabaseRepository.deletePlan(id);
  }

  async saveState(state: AppStateData): Promise<void> {
    this.memoryCache = state;
    await this.saveLocalCache(state);
  }

  async resetToDefaults(): Promise<AppStateData> {
    this.memoryCache = INITIAL_SEED_DATA;
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
      await this.saveLocalCache(INITIAL_SEED_DATA);
    } catch (error) {
      console.warn('Failed to reset storage:', error);
    }
    return INITIAL_SEED_DATA;
  }
}

export const dataRepository: IDataRepository = new UnifiedDataRepository();
