-- ==============================================================================
-- Aurelia Diet & Nutrition Sanctuary — Supplemental Supabase Schema
-- Run in Supabase SQL Editor (does NOT overwrite any existing tables)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.diet_profiles (
  partner_role text PRIMARY KEY CHECK (partner_role IN ('Me', 'Girlfriend')),
  weight_kg numeric NOT NULL DEFAULT 53,
  protein_multiplier numeric NOT NULL DEFAULT 1.5,
  fibre_target_g numeric NOT NULL DEFAULT 28,
  water_target_ml int NOT NULL DEFAULT 2500,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.diet_daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_role text NOT NULL CHECK (partner_role IN ('Me', 'Girlfriend')),
  log_date date NOT NULL,
  food_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  checked_meals jsonb NOT NULL DEFAULT '{}'::jsonb,
  water_ml int NOT NULL DEFAULT 0,
  UNIQUE(partner_role, log_date)
);

CREATE TABLE IF NOT EXISTS public.diet_meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_role text NOT NULL CHECK (partner_role IN ('Me', 'Girlfriend')),
  day_of_week text NOT NULL,
  meal_time text NOT NULL,
  items_text text NOT NULL,
  protein_g numeric NOT NULL DEFAULT 0,
  fibre_g numeric NOT NULL DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.diet_grocery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  name text NOT NULL,
  quantity text NOT NULL,
  price_inr numeric NOT NULL DEFAULT 0,
  is_checked boolean NOT NULL DEFAULT false
);

ALTER TABLE public.diet_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_grocery_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_profiles" ON public.diet_profiles;
CREATE POLICY "Allow allowed partners full access to diet_profiles"
  ON public.diet_profiles FOR ALL TO authenticated
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_daily_logs" ON public.diet_daily_logs;
CREATE POLICY "Allow allowed partners full access to diet_daily_logs"
  ON public.diet_daily_logs FOR ALL TO authenticated
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_meal_plans" ON public.diet_meal_plans;
CREATE POLICY "Allow allowed partners full access to diet_meal_plans"
  ON public.diet_meal_plans FOR ALL TO authenticated
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_grocery_items" ON public.diet_grocery_items;
CREATE POLICY "Allow allowed partners full access to diet_grocery_items"
  ON public.diet_grocery_items FOR ALL TO authenticated
  USING (public.is_allowed_partner())
  WITH CHECK (public.is_allowed_partner());
