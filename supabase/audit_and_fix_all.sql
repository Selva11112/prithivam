-- ==============================================================================
-- Aurelia Complete Audit & Setup SQL (Core + Diet + RLS + Realtime + Seed)
-- Safe & Idempotent: Paste into Supabase SQL Editor -> Run
-- ==============================================================================

-- 1. 2-USER RLS ALLOWLIST (s@gmail.com & prit@gmail.com)
CREATE OR REPLACE FUNCTION public.is_allowed_partner()
RETURNS boolean AS $$
BEGIN
  RETURN LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN (
    LOWER('s@gmail.com'),
    LOWER('prit@gmail.com')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 2. ENSURE for_person COLUMN ON calendar_plans
ALTER TABLE public.calendar_plans
  ADD COLUMN IF NOT EXISTS for_person text CHECK (for_person IN ('Me', 'Girlfriend', 'Both')) DEFAULT 'Both';

-- 3. ENSURE BOTH PARTNER PROFILES EXIST
INSERT INTO public.profiles (id, email, display_name, role, mood, is_online, last_seen)
VALUES
  ('352c6159-ca32-4076-9aca-982a08fe2bb2', 's@gmail.com', 'Selva', 'Me', 'Coffee break', true, now()),
  ('b2635ba0-41f9-4ecb-b086-5b7a77c93606', 'prit@gmail.com', 'Prithu', 'Girlfriend', 'Coffee break', true, now())
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  display_name = EXCLUDED.display_name,
  role = EXCLUDED.role,
  last_seen = now();

-- 4. DIET & NUTRITION SANCTUARY TABLES (4 TABLES)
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

-- 5. RLS ON DIET TABLES
ALTER TABLE public.diet_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_grocery_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_profiles" ON public.diet_profiles;
CREATE POLICY "Allow allowed partners full access to diet_profiles"
  ON public.diet_profiles FOR ALL TO authenticated
  USING (public.is_allowed_partner()) WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_daily_logs" ON public.diet_daily_logs;
CREATE POLICY "Allow allowed partners full access to diet_daily_logs"
  ON public.diet_daily_logs FOR ALL TO authenticated
  USING (public.is_allowed_partner()) WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_meal_plans" ON public.diet_meal_plans;
CREATE POLICY "Allow allowed partners full access to diet_meal_plans"
  ON public.diet_meal_plans FOR ALL TO authenticated
  USING (public.is_allowed_partner()) WITH CHECK (public.is_allowed_partner());

DROP POLICY IF EXISTS "Allow allowed partners full access to diet_grocery_items" ON public.diet_grocery_items;
CREATE POLICY "Allow allowed partners full access to diet_grocery_items"
  ON public.diet_grocery_items FOR ALL TO authenticated
  USING (public.is_allowed_partner()) WITH CHECK (public.is_allowed_partner());

-- 6. SEED DIET PROFILES & 29 GROCERY ITEMS (IF EMPTY)
INSERT INTO public.diet_profiles (partner_role, weight_kg, protein_multiplier, fibre_target_g, water_target_ml)
VALUES
  ('Girlfriend', 53, 1.5, 28, 2500),
  ('Me', 70, 1.5, 30, 3000)
ON CONFLICT (partner_role) DO NOTHING;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.diet_grocery_items) = 0 THEN
    INSERT INTO public.diet_grocery_items (category, name, quantity, price_inr, is_checked) VALUES
      ('Protein-rich foods', 'Eggs', '18 pcs', 130, false),
      ('Protein-rich foods', 'Milk', '2.5 L', 160, false),
      ('Protein-rich foods', 'Paneer', '350-400 g', 170, false),
      ('Protein-rich foods', 'Curd', '700-800 g', 65, false),
      ('Protein-rich foods', 'Soya chunks', '100 g', 25, false),
      ('Protein-rich foods', 'Roasted chana', '150 g', 35, false),
      ('Protein-rich foods', 'Dal', '250 g dry', 45, false),
      ('Protein-rich foods', 'Chickpeas', '100 g dry', 20, false),
      ('Protein-rich foods', 'Green gram', '100 g dry', 20, false),
      ('Protein-rich foods', 'Chicken', '150 g raw', 50, false),
      ('Fruits and vegetables', 'Bananas', '2-3 pcs', 20, false),
      ('Fruits and vegetables', 'Apples', '2 pcs', 50, false),
      ('Fruits and vegetables', 'Guava', '2 pcs', 30, false),
      ('Fruits and vegetables', 'Orange', '1-2 pcs', 25, false),
      ('Fruits and vegetables', 'Papaya', '200 g', 20, false),
      ('Fruits and vegetables', 'Mixed vegetables', '1 kg', 80, false),
      ('Fruits and vegetables', 'Cucumber', '500 g', 25, false),
      ('Fruits and vegetables', 'Carrot', '250 g', 20, false),
      ('Fruits and vegetables', 'Spinach', '300 g', 30, false),
      ('Fruits and vegetables', 'Onion / tomato / lemon', '500 g assorted', 40, false),
      ('Grains, nuts and seeds', 'Oats', '200 g', 45, false),
      ('Grains, nuts and seeds', 'Whole wheat bread', '1 small pack', 45, false),
      ('Grains, nuts and seeds', 'Rice', '500 g dry', 35, false),
      ('Grains, nuts and seeds', 'Wheat flour', '500 g', 30, false),
      ('Grains, nuts and seeds', 'Idli/dosa batter', '500 g', 45, false),
      ('Grains, nuts and seeds', 'Almonds', '100 g', 90, false),
      ('Grains, nuts and seeds', 'Peanuts', '100 g', 20, false),
      ('Grains, nuts and seeds', 'Chia seeds', '50 g', 45, false),
      ('Grains, nuts and seeds', 'Pumpkin seeds', '50 g', 45, false);
  END IF;
END $$;

-- 7. AUDIT ROW COUNTS ACROSS ALL 10 TABLES
SELECT
  (SELECT count(*) FROM public.profiles) AS profiles,
  (SELECT count(*) FROM public.messages) AS messages,
  (SELECT count(*) FROM public.calendar_plans) AS calendar_plans,
  (SELECT count(*) FROM public.expenses) AS expenses,
  (SELECT count(*) FROM public.holdings) AS holdings,
  (SELECT count(*) FROM public.salary_config) AS salary_config,
  (SELECT count(*) FROM public.diet_profiles) AS diet_profiles,
  (SELECT count(*) FROM public.diet_daily_logs) AS diet_daily_logs,
  (SELECT count(*) FROM public.diet_meal_plans) AS diet_meal_plans,
  (SELECT count(*) FROM public.diet_grocery_items) AS diet_grocery_items;
