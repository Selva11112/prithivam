-- ============================================================================
-- PRITHIVAM CALENDAR & RLS PERSISTENCE FIX
-- Run in Supabase SQL Editor (rqoutuamocnoutdtrtyz) if plans fail to persist
-- ============================================================================

-- 1. Ensure calendar_plans has all expected columns
ALTER TABLE public.calendar_plans
  ADD COLUMN IF NOT EXISTS for_person text CHECK (for_person IN ('Me', 'Girlfriend', 'Both')) DEFAULT 'Both',
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS note text;

-- 2. Ensure is_allowed_partner() allows both s@gmail.com & prit@gmail.com
CREATE OR REPLACE FUNCTION public.is_allowed_partner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT lower(coalesce(auth.jwt() ->> 'email', '')) IN ('s@gmail.com', 'prit@gmail.com');
$$;

-- 3. Ensure RLS is enabled & full CRUD policy exists on calendar_plans
ALTER TABLE public.calendar_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow allowed partners full access to calendar_plans" ON public.calendar_plans;
CREATE POLICY "Allow allowed partners full access to calendar_plans"
  ON public.calendar_plans
  FOR ALL
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());
