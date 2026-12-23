import { BrandAppKey } from '../components/common/BrandLogos';
import { ThemeMode } from '../theme/tokens';

export type UserPerson = 'Me' | 'Girlfriend';
export type SpendPersonFilter = 'Both' | 'Me' | 'Girlfriend';
export type WealthOwner = 'Both' | 'Mine' | 'Girlfriend';

export type MoodType =
  | 'Missing you'
  | 'Coffee break'
  | 'Working'
  | 'On my way'
  | 'Date mode';

export interface UserPresence {
  partnerName: string;
  partnerStatus: string;
  isOnline: boolean;
  myMood: MoodType;
  lastActive: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'partner';
  text?: string;
  snapUri?: string;
  timestamp: string;
  isHearted: boolean;
  isPinned: boolean;
}

export type PlanCategory =
  | 'Date Night'
  | 'Trip'
  | 'Anniversary'
  | 'Movie / Outing';

export type PlanPerson = 'Me' | 'Girlfriend' | 'Both';

export interface PlanItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM AM/PM
  category: PlanCategory;
  forPerson?: PlanPerson;
  location?: string;
  note?: string;
}

export type SpendCategory =
  | 'Travel'
  | 'Online Food'
  | 'Quick Groceries'
  | 'Outings & Dining';

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: SpendCategory;
  appKey: BrandAppKey;
  spentOn: 'Both' | 'Me' | 'Girlfriend';
  paidBy: 'Me' | 'Girlfriend';
  date: string; // YYYY-MM-DD
  note?: string;
}

export type AssetCategory = 'SIPs' | 'Stocks' | 'Gold' | 'US ETFs';
export type PlatformType =
  | 'Groww'
  | 'Zerodha Coin'
  | 'Zerodha Kite'
  | 'INDmoney';

export type HoldingAssetClass = 'STOCKS_ETFS' | 'US_STOCKS' | 'MUTUAL_FUNDS';

export interface AssetHolding {
  id: string;
  name: string;
  owner: 'Mine' | 'Girlfriend';
  category: AssetCategory;
  platform: PlatformType;
  monthlySip: number;
  units: number;
  currentPrice: number;
  investedAmount: number;
  dayChangePercent?: number;
  ticker?: string;
  shares?: number;
  avgPrice?: number;
  lastPrice?: number;
  prevClose?: number;
  assetClass?: HoldingAssetClass;
  sparkline?: number[];
}

export interface SipItem {
  id: string;
  ownerRole: 'Me' | 'Girlfriend';
  name: string;
  ticker: string;
  amount: number;
  dayOfMonth: number;
  isActive: boolean;
  lastExecutedDate?: string;
  notes?: string;
}

export interface SalaryBuckets {
  sips: number; // percentage (0-100)
  bills: number;
  couplePool: number;
  travel: number;
  luxury: number;
}

export interface SalaryConfig {
  monthlyTakeHome: number;
  buckets: SalaryBuckets;
}

export interface AppStateData {
  themeMode: ThemeMode;
  presence: UserPresence;
  messages: ChatMessage[];
  plans: PlanItem[];
  expenses: ExpenseItem[];
  holdings: AssetHolding[];
  salary: SalaryConfig;
  isMarketLive: boolean;
  isAppLocked: boolean;
  pinCode: string;
}
