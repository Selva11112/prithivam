# Aurelia — Supabase Backend Setup Guide (Free Tier, 2-User Privacy Lock)

This guide walks you through connecting your **Aurelia** app to a free Supabase backend with strict 2-user Row-Level Security (RLS) and real-time syncing.

---

## 1. Create a Free Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New Project**.
3. Choose a name (e.g. `aurelia-vault`), set a secure database password, and select your preferred region (e.g. `ap-south-1` Mumbai or `us-east-1`).
4. Wait ~1-2 minutes for your project to provision.

---

## 2. Run Database Schema & 2-User Security Lock

1. In your Supabase Dashboard, open the **SQL Editor** from the left sidebar.
2. Click **+ New Query**.
3. Open `supabase/schema.sql` from this repository.
4. **Important**: Near line 14, update the two email addresses to your and your girlfriend's actual emails:
   ```sql
   CREATE OR REPLACE FUNCTION public.is_allowed_partner()
   RETURNS boolean AS $$
   BEGIN
     RETURN LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN (
       LOWER('julian@example.com'),       -- Replace with Partner 1 email
       LOWER('aurelia@example.com')       -- Replace with Partner 2 email
     );
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER STABLE;
   ```
   *(Also adjust the same email check in `public.handle_new_user()` near line 160 if desired)*.
5. Paste the entire SQL script into the SQL Editor and click **Run**.
6. The script automatically creates:
   - All 6 tables (`profiles`, `messages`, `calendar_plans`, `expenses`, `holdings`, `salary_config`)
   - 2-User Row-Level Security (RLS) policies on every table
   - Private storage bucket `chat-snaps` with partner RLS
   - Automatic user profile provisioning trigger
   - Realtime publication subscriptions

---

## 3. Configure Local Environment (`.env`)

1. In your Supabase Dashboard, go to **Project Settings** > **API**.
2. Copy your **Project URL** and **anon public key**.
3. Open `.env` in `c:\APP\MANGEMENT` and fill in your values:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   EXPO_PUBLIC_PARTNER_1_EMAIL=julian@example.com
   EXPO_PUBLIC_PARTNER_2_EMAIL=aurelia@example.com
   EXPO_PUBLIC_USE_MOCK_DATA=false
   ```

---

## 4. First-Time Partner Setup & Login

You can create both accounts either via the Supabase Dashboard or directly in the app:

### Option A: Directly inside the app (Recommended)
1. Run the app (`.\start-lan.bat` or `npx expo start -c`).
2. When the luxury Aurelia AuthGate appears:
   - Select the **Partner Setup** tab.
   - Enter your email and choose a password (minimum 6 characters).
   - Tap **Initialize Vault Access**.
   - Repeat for your girlfriend's device/account.

### Option B: From the Supabase Dashboard
1. Go to **Authentication** > **Users**.
2. Click **Add User** > **Create user**.
3. Enter `julian@example.com` and password, then confirm.
4. Add the second user `aurelia@example.com`.
5. Now both of you can sign in directly on the app's **Sign In** tab.

---

## 5. Security & Privacy Safeguards

- **Strict 2-User Lockout**: Any attempt to sign in or register with an email not present in `.env` is blocked immediately in the UI. Even if an attacker uses the Supabase API directly, PostgreSQL Row-Level Security (RLS) blocks every query with zero rows returned.
- **Biometric / PIN Secondary Layer**: After Supabase authentication succeeds, Aurelia's secondary biometric Face ID / PIN screen (`SecurityLock`) remains active.
- **Private Snaps**: Snap photos uploaded in chat are stored in the private `chat-snaps` bucket and are only accessible by authenticated partner sessions.

---

## 6. Offline & Mock Data Fallback

If you are traveling without internet, or want to test features with sample data:
- Set `EXPO_PUBLIC_USE_MOCK_DATA=true` in `.env`, or
- Tap **"Use Local Mock Data (Offline Mode)"** at the bottom of the AuthGate screen.
The app will seamlessly switch to local `AsyncStorage` + INR seed data without crashing.
