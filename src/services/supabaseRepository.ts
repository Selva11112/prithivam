import { Platform } from 'react-native';
import { supabase, isSupabaseConfigured, getPartnerRoleForEmail } from '../lib/supabase';
import {
  ChatMessage,
  PlanItem,
  ExpenseItem,
  AssetHolding,
  SalaryConfig,
  UserPresence,
  MoodType,
} from '../types';

export interface SupabaseProfile {
  id: string;
  email: string;
  display_name: string;
  role: 'Me' | 'Girlfriend';
  mood: string;
  is_online: boolean;
  last_seen: string;
}

class SupabaseRepository {
  private currentUserId: string | null = null;
  private currentUserEmail: string | null = null;
  private lastError: string | null = null;

  getLastError(): string | null {
    return this.lastError;
  }

  clearLastError(): void {
    this.lastError = null;
  }

  private recordError(op: string, error: { message?: string } | null | undefined) {
    if (!error) return;
    const msg = error.message || 'Unknown Supabase error';
    this.lastError = `${op}: ${msg}`;
    console.error(`[Supabase:${op}]`, msg);
  }

  async getCurrentUser() {
    if (!isSupabaseConfigured()) return null;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        this.currentUserId = user.id;
        this.currentUserEmail = user.email || null;
      }
      return user;
    } catch (e) {
      console.warn('Error fetching Supabase user:', e);
      return null;
    }
  }

  private async ensureProfileExists(): Promise<string | null> {
    const user = await this.getCurrentUser();
    if (!user) return null;
    const email = user.email || this.currentUserEmail || '';
    const role = getPartnerRoleForEmail(email);
    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();
      if (!existing) {
        await supabase.from('profiles').upsert(
          {
            id: user.id,
            email,
            display_name: role === 'Girlfriend' ? 'Prithu' : 'Selva',
            role,
            mood: 'Coffee break',
            is_online: true,
            last_seen: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
      }
    } catch {}
    return user.id;
  }

  // Fetch profiles and compute presence
  async fetchPresence(): Promise<UserPresence | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      await this.getCurrentUser();
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*');

      if (error || !profiles) {
        this.recordError('fetchPresence', error);
        return null;
      }

      let myProfile = profiles.find((p) => p.id === this.currentUserId);
      if (!myProfile && this.currentUserId && this.currentUserEmail) {
        const role = getPartnerRoleForEmail(this.currentUserEmail);
        const autoProfile = {
          id: this.currentUserId,
          email: this.currentUserEmail,
          display_name: role === 'Girlfriend' ? 'Prithu' : 'Selva',
          role,
          mood: 'Coffee break',
          is_online: true,
          last_seen: new Date().toISOString(),
        };
        await supabase.from('profiles').upsert(autoProfile, { onConflict: 'id' });
        myProfile = autoProfile as any;
      }

      const partnerProfile = profiles.find((p) => p.id !== this.currentUserId);

      return {
        partnerName:
          partnerProfile?.display_name ||
          (myProfile?.role === 'Girlfriend' ? 'Selva' : 'Prithu'),
        partnerStatus: partnerProfile?.mood || 'Coffee break',
        isOnline: partnerProfile?.is_online ?? true,
        myMood: (myProfile?.mood as MoodType) || 'Coffee break',
        lastActive: partnerProfile?.last_seen
          ? new Date(partnerProfile.last_seen).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Just now',
      };
    } catch (err) {
      console.warn('Error in fetchPresence:', err);
      return null;
    }
  }

  async updateMyMood(mood: MoodType): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await this.getCurrentUser();
      if (!this.currentUserId) return;
      await supabase
        .from('profiles')
        .update({ mood, last_seen: new Date().toISOString() })
        .eq('id', this.currentUserId);
    } catch (err) {
      console.warn('Error updating mood:', err);
    }
  }

  // Messages
  async fetchMessages(): Promise<ChatMessage[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      await this.getCurrentUser();
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (error || !data) {
        this.recordError('fetchMessages', error);
        return [];
      }

      return data.map((row: any) => {
        const dateObj = new Date(row.created_at);
        const hours = dateObj.getHours();
        const minutes = dateObj.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours % 12 || 12;
        const timestamp = `${formattedHours}:${minutes} ${ampm}`;

        return {
          id: row.id,
          sender: row.sender_id === this.currentUserId ? 'me' : 'partner',
          text: row.text || undefined,
          snapUri: row.snap_path || undefined,
          timestamp,
          isHearted: Boolean(row.liked),
          isPinned: Boolean(row.pinned),
        };
      });
    } catch (err) {
      console.warn('Error in fetchMessages:', err);
      return [];
    }
  }

  async insertMessage(text?: string, snapUri?: string): Promise<ChatMessage | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      await this.getCurrentUser();
      if (!this.currentUserId) return null;

      let storedSnapPath = snapUri;

      // If snapUri is a local image, attempt upload to Supabase Storage
      if (snapUri && (snapUri.startsWith('file:') || snapUri.startsWith('blob:') || snapUri.startsWith('data:'))) {
        const uploaded = await this.uploadSnap(snapUri);
        if (uploaded) storedSnapPath = uploaded;
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: this.currentUserId,
          text: text || null,
          snap_path: storedSnapPath || null,
          liked: false,
          pinned: false,
        })
        .select()
        .single();

      if (error || !data) return null;

      const dateObj = new Date(data.created_at);
      const hours = dateObj.getHours();
      const minutes = dateObj.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedHours = hours % 12 || 12;

      return {
        id: data.id,
        sender: 'me',
        text: data.text || undefined,
        snapUri: data.snap_path || undefined,
        timestamp: `${formattedHours}:${minutes} ${ampm}`,
        isHearted: false,
        isPinned: false,
      };
    } catch (err) {
      console.warn('Error in insertMessage:', err);
      return null;
    }
  }

  async toggleHeartMessage(id: string, isHearted: boolean): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase.from('messages').update({ liked: isHearted }).eq('id', id);
    } catch (err) {
      console.warn('Error in toggleHeartMessage:', err);
    }
  }

  async togglePinMessage(id: string, isPinned: boolean): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase.from('messages').update({ pinned: isPinned }).eq('id', id);
    } catch (err) {
      console.warn('Error in togglePinMessage:', err);
    }
  }

  async deleteMessage(id: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase.from('messages').delete().eq('id', id);
    } catch (err) {
      console.warn('Error in deleteMessage:', err);
    }
  }

  // Storage: Upload snap to 'chat-snaps' bucket
  async uploadSnap(localUri: string): Promise<string | null> {
    if (!isSupabaseConfigured()) return localUri;
    try {
      const response = await fetch(localUri);
      const blob = await response.blob();
      const contentType = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg';
      const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
      const filename = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

      const { data, error } = await supabase.storage
        .from('chat-snaps')
        .upload(filename, blob, {
          contentType,
          upsert: true,
        });

      if (error || !data) {
        console.warn('Supabase storage upload error:', error?.message);
        return localUri;
      }

      // Generate public or signed URL
      const { data: urlData } = supabase.storage
        .from('chat-snaps')
        .getPublicUrl(data.path);

      return urlData?.publicUrl || localUri;
    } catch (err) {
      console.warn('Failed to upload snap:', err);
      return localUri;
    }
  }

  // Calendar Plans
  async fetchPlans(): Promise<PlanItem[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase
        .from('calendar_plans')
        .select('*')
        .order('plan_date', { ascending: true });

      if (error || !data) {
        this.recordError('fetchPlans', error);
        return [];
      }

      return data.map((p: any) => ({
        id: p.id,
        title: p.title,
        date: p.plan_date,
        time: p.plan_time || '07:00 PM',
        category: p.category || 'Date Night',
        forPerson: p.for_person || 'Both',
        location: p.location || undefined,
        note: p.note || undefined,
      }));
    } catch (err) {
      console.warn('Error in fetchPlans:', err);
      return [];
    }
  }

  async insertPlan(
    plan: Omit<PlanItem, 'id'>
  ): Promise<{ data: PlanItem | null; error: string | null }> {
    if (!isSupabaseConfigured()) return { data: null, error: null };
    try {
      const userId = await this.ensureProfileExists();
      if (!userId) {
        return { data: null, error: 'Not signed in to Supabase. Please sign in again.' };
      }

      const { data, error } = await supabase
        .from('calendar_plans')
        .insert({
          created_by: userId,
          title: plan.title,
          plan_date: plan.date,
          plan_time: plan.time,
          category: plan.category,
          for_person: plan.forPerson || 'Both',
          location: plan.location || null,
          note: plan.note || null,
        })
        .select()
        .single();

      if (error) {
        this.recordError('insertPlan', error);
        return { data: null, error: error.message };
      }
      if (!data) {
        return { data: null, error: 'Supabase did not return the saved plan.' };
      }

      return {
        data: {
          id: data.id,
          title: data.title,
          date: data.plan_date,
          time: data.plan_time || '07:00 PM',
          category: data.category || 'Date Night',
          forPerson: data.for_person || 'Both',
          location: data.location || undefined,
          note: data.note || undefined,
        },
        error: null,
      };
    } catch (err: any) {
      const msg = err?.message || 'Failed to save plan to Supabase.';
      this.recordError('insertPlan', { message: msg });
      return { data: null, error: msg };
    }
  }

  async updatePlan(
    id: string,
    updates: Partial<Omit<PlanItem, 'id'>>
  ): Promise<{ data: PlanItem | null; error: string | null }> {
    if (!isSupabaseConfigured()) return { data: null, error: null };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return { data: null, error: null };

    try {
      const payload: Record<string, any> = {};
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.date !== undefined) payload.plan_date = updates.date;
      if (updates.time !== undefined) payload.plan_time = updates.time;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.forPerson !== undefined) payload.for_person = updates.forPerson;
      if (updates.location !== undefined) payload.location = updates.location || null;
      if (updates.note !== undefined) payload.note = updates.note || null;

      const { data, error } = await supabase
        .from('calendar_plans')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.warn('Error in updatePlan:', error.message);
        return { data: null, error: error.message };
      }
      if (!data) return { data: null, error: null };

      return {
        data: {
          id: data.id,
          title: data.title,
          date: data.plan_date,
          time: data.plan_time || '07:00 PM',
          category: data.category || 'Date Night',
          forPerson: data.for_person || 'Both',
          location: data.location || undefined,
          note: data.note || undefined,
        },
        error: null,
      };
    } catch (err: any) {
      console.warn('Error in updatePlan:', err);
      return { data: null, error: err?.message || 'Failed to update plan' };
    }
  }

  async deletePlan(id: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured()) return { error: null };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return { error: null };

    try {
      const { error } = await supabase.from('calendar_plans').delete().eq('id', id);
      if (error) {
        console.warn('Error in deletePlan:', error.message);
        return { error: error.message };
      }
      return { error: null };
    } catch (err: any) {
      console.warn('Error in deletePlan:', err);
      return { error: err?.message || 'Failed to delete plan' };
    }
  }

  // Expenses
  async fetchExpenses(): Promise<ExpenseItem[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data) {
        this.recordError('fetchExpenses', error);
        return [];
      }

      return data.map((e: any) => ({
        id: e.id,
        title: e.title,
        amount: Number(e.amount),
        category: e.category,
        appKey: e.app_id,
        spentOn: e.spent_on || 'Both',
        paidBy: e.paid_by || 'Me',
        date: e.expense_date,
      }));
    } catch (err) {
      console.warn('Error in fetchExpenses:', err);
      return [];
    }
  }

  async insertExpense(expense: Omit<ExpenseItem, 'id'>): Promise<ExpenseItem | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      const userId = await this.ensureProfileExists();
      if (!userId) return null;
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          created_by: userId,
          app_id: expense.appKey,
          category: expense.category,
          title: expense.title,
          amount: expense.amount,
          spent_on: expense.spentOn,
          paid_by: expense.paidBy,
          expense_date: expense.date,
        })
        .select()
        .single();

      if (error || !data) {
        this.recordError('insertExpense', error);
        return null;
      }

      return {
        id: data.id,
        title: data.title,
        amount: Number(data.amount),
        category: data.category,
        appKey: data.app_id as any,
        spentOn: data.spent_on,
        paidBy: data.paid_by,
        date: data.expense_date,
      };
    } catch (err) {
      console.warn('Error in insertExpense:', err);
      return null;
    }
  }

  async deleteExpense(id: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase.from('expenses').delete().eq('id', id);
    } catch (err) {
      console.warn('Error in deleteExpense:', err);
    }
  }

  // Holdings
  async fetchHoldings(): Promise<AssetHolding[]> {
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase
        .from('holdings')
        .select('*')
        .order('created_at', { ascending: true });

      if (error || !data) {
        this.recordError('fetchHoldings', error);
        return [];
      }

      return data.map((h: any) => ({
        id: h.id,
        name: h.name,
        owner: h.owner === 'Girlfriend' ? 'Girlfriend' : 'Mine',
        category: h.category,
        platform: h.platform,
        monthlySip: Number(h.sip_monthly || 0),
        units: Number(h.shares ?? h.units),
        shares: Number(h.shares ?? h.units),
        currentPrice: Number(h.last_price ?? h.current_price),
        lastPrice: Number(h.last_price ?? h.current_price),
        prevClose: Number(h.prev_close ?? h.last_price ?? h.current_price),
        avgPrice: Number(h.avg_price),
        investedAmount: Number(h.invested_amount ?? Number(h.units) * Number(h.avg_price)),
        dayChangePercent: Number(h.day_pct || 0),
        ticker: h.ticker || h.symbol || undefined,
        assetClass: h.asset_class || undefined,
      }));
    } catch (err) {
      console.warn('Error in fetchHoldings:', err);
      return [];
    }
  }

  async insertHolding(holding: Omit<AssetHolding, 'id'>): Promise<AssetHolding | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      await this.getCurrentUser();
      const shares = holding.shares ?? holding.units;
      const avgPrice = holding.avgPrice ?? (shares > 0 ? holding.investedAmount / shares : holding.currentPrice);
      const { data, error } = await supabase
        .from('holdings')
        .insert({
          user_id: this.currentUserId,
          owner: holding.owner === 'Girlfriend' ? 'Girlfriend' : 'Me',
          name: holding.name,
          symbol: holding.ticker || null,
          ticker: holding.ticker || null,
          platform: holding.platform,
          category: holding.category,
          asset_class: holding.assetClass || 'STOCKS_ETFS',
          is_sip: holding.monthlySip > 0,
          sip_monthly: holding.monthlySip,
          units: shares,
          shares,
          avg_price: avgPrice,
          invested_amount: holding.investedAmount,
          current_price: holding.currentPrice,
          last_price: holding.lastPrice ?? holding.currentPrice,
          prev_close: holding.prevClose ?? holding.currentPrice,
          day_pct: holding.dayChangePercent || 0,
        })
        .select()
        .single();

      if (error || !data) {
        this.recordError('insertHolding', error);
        return null;
      }

      return {
        id: data.id,
        name: data.name,
        owner: data.owner === 'Girlfriend' ? 'Girlfriend' : 'Mine',
        category: data.category,
        platform: data.platform,
        monthlySip: Number(data.sip_monthly || 0),
        units: Number(data.shares ?? data.units),
        shares: Number(data.shares ?? data.units),
        currentPrice: Number(data.last_price ?? data.current_price),
        lastPrice: Number(data.last_price ?? data.current_price),
        prevClose: Number(data.prev_close ?? data.last_price ?? data.current_price),
        avgPrice: Number(data.avg_price),
        investedAmount: Number(data.invested_amount ?? Number(data.units) * Number(data.avg_price)),
        dayChangePercent: Number(data.day_pct || 0),
        ticker: data.ticker || data.symbol || undefined,
        assetClass: data.asset_class || undefined,
      };
    } catch (err) {
      console.warn('Error in insertHolding:', err);
      return null;
    }
  }

  async updateHolding(id: string, updates: Partial<Omit<AssetHolding, 'id'>>): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return;
    try {
      const payload: Record<string, any> = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.ticker !== undefined) {
        payload.ticker = updates.ticker;
        payload.symbol = updates.ticker;
      }
      if (updates.units !== undefined || updates.shares !== undefined) {
        const s = updates.shares ?? updates.units;
        payload.units = s;
        payload.shares = s;
      }
      if (updates.avgPrice !== undefined) payload.avg_price = updates.avgPrice;
      if (updates.investedAmount !== undefined) payload.invested_amount = updates.investedAmount;
      if (updates.currentPrice !== undefined) {
        payload.current_price = updates.currentPrice;
        payload.last_price = updates.currentPrice;
      }
      if (updates.assetClass !== undefined) payload.asset_class = updates.assetClass;
      const { error } = await supabase.from('holdings').update(payload).eq('id', id);
      if (error) this.recordError('updateHolding', error);
    } catch (err) {
      console.warn('Error in updateHolding:', err);
    }
  }

  async deleteHolding(id: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase.from('holdings').delete().eq('id', id);
    } catch (err) {
      console.warn('Error in deleteHolding:', err);
    }
  }

  // Salary Configuration
  async fetchSalaryConfig(): Promise<SalaryConfig | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      await this.getCurrentUser();
      if (!this.currentUserId) return null;

      const { data, error } = await supabase
        .from('salary_config')
        .select('*')
        .eq('user_id', this.currentUserId)
        .maybeSingle();

      if (error || !data) return null;

      return {
        monthlyTakeHome: Number(data.monthly_salary),
        buckets: data.buckets,
      };
    } catch (err) {
      console.warn('Error in fetchSalaryConfig:', err);
      return null;
    }
  }

  async saveSalaryConfig(salary: SalaryConfig): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await this.getCurrentUser();
      if (!this.currentUserId) return;

      await supabase.from('salary_config').upsert({
        user_id: this.currentUserId,
        monthly_salary: salary.monthlyTakeHome,
        buckets: salary.buckets,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Error saving salary config:', err);
    }
  }
}

export const supabaseRepository = new SupabaseRepository();
