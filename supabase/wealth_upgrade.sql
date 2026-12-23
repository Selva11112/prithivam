-- ============================================================================
-- AURELIA WEALTH FINALIZATION: EXACT REAL HOLDINGS + ACTIVE SIPs + CLEANUP
-- Run this in Supabase SQL Editor for project rqoutuamocnoutdtrtyz
-- ============================================================================

-- 1. Extend public.holdings with live ticker, Groww-style columns & in-place price timestamp
ALTER TABLE public.holdings
  ADD COLUMN IF NOT EXISTS ticker text,
  ADD COLUMN IF NOT EXISTS shares numeric,
  ADD COLUMN IF NOT EXISTS invested_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_price numeric,
  ADD COLUMN IF NOT EXISTS prev_close numeric,
  ADD COLUMN IF NOT EXISTS price_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS asset_class text CHECK (asset_class IN ('STOCKS_ETFS', 'US_STOCKS', 'MUTUAL_FUNDS')) DEFAULT 'STOCKS_ETFS';

-- 2. Create public.sips table (with last_executed_date for monthly SIP continuation)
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

ALTER TABLE public.sips
  ADD COLUMN IF NOT EXISTS last_executed_date date;

-- 3. Enable RLS & partner policy on public.sips (s@gmail.com & prit@gmail.com)
ALTER TABLE public.sips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow allowed partners full access to sips" ON public.sips;
CREATE POLICY "Allow allowed partners full access to sips"
  ON public.sips
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

-- 4. Wipe inflated dummy holdings under Mine (s@gmail.com) and insert exact 2 Groww holdings
DELETE FROM public.holdings WHERE owner = 'Me';

INSERT INTO public.holdings (
  user_id, owner, name, symbol, ticker, platform, category, asset_class,
  is_sip, sip_monthly, units, shares, avg_price, invested_amount,
  current_price, last_price, prev_close, price_updated_at, day_pct
) VALUES
(
  '352c6159-ca32-4076-9aca-982a08fe2bb2', 'Me', 'ICICI Prudent.Nifty', 'NIFTYIETF', 'NIFTYIETF.NS',
  'Groww', 'Stocks', 'STOCKS_ETFS', true, 1200, 11, 11, 273.51, 3008.61,
  288.07, 288.07, 288.96, now(), -0.31
),
(
  '352c6159-ca32-4076-9aca-982a08fe2bb2', 'Me', 'MID150BEES', 'MID150BEES', 'MID150BEES.NS',
  'Groww', 'Stocks', 'STOCKS_ETFS', true, 600, 6, 6, 231.45, 1388.70,
  232.15, 232.15, 232.45, now(), -0.13
);

-- 5. Reset & seed exact 2 Active SIPs for Mine (s@gmail.com)
DELETE FROM public.sips WHERE owner_role = 'Me';

INSERT INTO public.sips (user_id, owner_role, name, ticker, amount, day_of_month, is_active) VALUES
(
  '352c6159-ca32-4076-9aca-982a08fe2bb2', 'Me', 'ICICI Prudential Nifty 50 ETF', 'NIFTYIETF.NS', 1200, 3, true
),
(
  '352c6159-ca32-4076-9aca-982a08fe2bb2', 'Me', 'Nippon India ETF Nifty Midcap 150', 'MID150BEES.NS', 600, 11, true
);
