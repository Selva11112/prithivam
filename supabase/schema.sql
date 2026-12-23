-- ==============================================================================
-- Aurelia Private 2-User Luxury App — Complete Supabase Database Schema
-- Run this entire script in your Supabase Project: SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. HELPER FUNCTION: 2-USER PRIVACY LOCK
-- IMPORTANT: Update the two email strings below with your and your girlfriend's actual emails!
CREATE OR REPLACE FUNCTION public.is_allowed_partner()
RETURNS boolean AS $$
BEGIN
  RETURN LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN (
    LOWER('partner1.aurelia@gmail.com'),
    LOWER('herrealemail@gmail.com')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper to get user email
CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS text AS $$
BEGIN
  RETURN LOWER(COALESCE(auth.jwt() ->> 'email', ''));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. TABLES DEFINITION

-- 3.1 PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  display_name text,
  role text CHECK (role IN ('Me', 'Girlfriend')),
  mood text DEFAULT 'Missing you',
  is_online boolean DEFAULT false,
  last_seen timestamptz DEFAULT now()
);

-- 3.2 MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  text text,
  snap_path text,
  liked boolean DEFAULT false,
  pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 3.3 CALENDAR PLANS TABLE
CREATE TABLE IF NOT EXISTS public.calendar_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  plan_date date NOT NULL,
  plan_time text,
  category text,
  for_person text CHECK (for_person IN ('Me', 'Girlfriend', 'Both')) DEFAULT 'Both',
  location text,
  note text,
  created_at timestamptz DEFAULT now()
);

-- 3.4 EXPENSES TABLE
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_id text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL,
  spent_on text CHECK (spent_on IN ('Me', 'Girlfriend', 'Both')),
  paid_by text CHECK (paid_by IN ('Me', 'Girlfriend')),
  expense_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

-- 3.5 HOLDINGS TABLE
CREATE TABLE IF NOT EXISTS public.holdings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner text CHECK (owner IN ('Me', 'Girlfriend')),
  name text NOT NULL,
  symbol text,
  ticker text,
  platform text NOT NULL,
  category text CHECK (category IN ('SIPs', 'Stocks', 'Gold', 'US ETFs')),
  asset_class text CHECK (asset_class IN ('STOCKS_ETFS', 'US_STOCKS', 'MUTUAL_FUNDS')) DEFAULT 'STOCKS_ETFS',
  is_sip boolean DEFAULT false,
  sip_monthly numeric DEFAULT 0,
  sip_date text,
  units numeric NOT NULL,
  shares numeric,
  avg_price numeric NOT NULL,
  invested_amount numeric DEFAULT 0,
  current_price numeric NOT NULL,
  last_price numeric,
  prev_close numeric,
  price_updated_at timestamptz,
  day_pct numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- 3.5B ACTIVE SIPS TABLE
CREATE TABLE IF NOT EXISTS public.sips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_role text CHECK (owner_role IN ('Me', 'Girlfriend')) DEFAULT 'Me',
  name text NOT NULL,
  ticker text,
  amount numeric NOT NULL,
  day_of_month int NOT NULL CHECK (day_of_month >= 1 AND day_of_month <= 28),
  is_active boolean DEFAULT true,
  last_executed_date date,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- 3.6 SALARY CONFIG TABLE
CREATE TABLE IF NOT EXISTS public.salary_config (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  monthly_salary numeric NOT NULL,
  buckets jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- 4. ROW-LEVEL SECURITY (RLS) POLICIES
-- Enable RLS on all 6 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_config ENABLE ROW LEVEL SECURITY;

-- 4.1 PROFILES POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to profiles" ON public.profiles;
CREATE POLICY "Allow allowed partners full access to profiles"
  ON public.profiles
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.2 MESSAGES POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to messages" ON public.messages;
CREATE POLICY "Allow allowed partners full access to messages"
  ON public.messages
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.3 CALENDAR PLANS POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to calendar_plans" ON public.calendar_plans;
CREATE POLICY "Allow allowed partners full access to calendar_plans"
  ON public.calendar_plans
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.4 EXPENSES POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to expenses" ON public.expenses;
CREATE POLICY "Allow allowed partners full access to expenses"
  ON public.expenses
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.5 HOLDINGS POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to holdings" ON public.holdings;
CREATE POLICY "Allow allowed partners full access to holdings"
  ON public.holdings
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.5B SIPS POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to sips" ON public.sips;
CREATE POLICY "Allow allowed partners full access to sips"
  ON public.sips
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4.6 SALARY CONFIG POLICIES
DROP POLICY IF EXISTS "Allow allowed partners full access to salary_config" ON public.salary_config;
CREATE POLICY "Allow allowed partners full access to salary_config"
  ON public.salary_config
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 5. AUTOMATED PROFILE PROVISIONING TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  assigned_role text := 'Me';
  display text := 'Partner';
BEGIN
  -- Determine role based on configured email
  IF LOWER(new.email) = LOWER('herrealemail@gmail.com') THEN
    assigned_role := 'Girlfriend';
    display := 'HerName';
  ELSE
    assigned_role := 'Me';
    display := 'MyName';
  END IF;

  INSERT INTO public.profiles (id, email, display_name, role, mood, is_online, last_seen)
  VALUES (
    new.id,
    new.email,
    display,
    assigned_role,
    'Coffee break',
    true,
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    last_seen = now();

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. PRIVATE STORAGE: chat-snaps BUCKET
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-snaps', 'chat-snaps', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: allow only authenticated allowed partners
DROP POLICY IF EXISTS "Allow allowed partners storage select" ON storage.objects;
CREATE POLICY "Allow allowed partners storage select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'chat-snaps' AND public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners storage insert" ON storage.objects;
CREATE POLICY "Allow allowed partners storage insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'chat-snaps' AND public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners storage delete" ON storage.objects;
CREATE POLICY "Allow allowed partners storage delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'chat-snaps' AND public.is_allowed_partner());

-- 7. REALTIME REPLICATION PUBLICATION
-- Enable publication on interactive tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'calendar_plans'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.calendar_plans;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'expenses'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
  END IF;
END $$;
