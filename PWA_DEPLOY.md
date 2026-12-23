# Aurelia PWA Deployment & iPhone Home Screen Guide

Deploy Aurelia as a full-screen, installable Progressive Web App (PWA) over HTTPS—no Mac, Xcode, or Expo Go required.

## 1. Local Preview

Build and preview the static PWA locally:

```bash
npx expo export --platform web
npx serve dist
```

## 2. Deploy to Vercel (Free HTTPS)

1. Push this project to GitHub/GitLab/Bitbucket, or deploy directly from your terminal with:
   ```bash
   npx vercel --prod
   ```
2. In the **Vercel Dashboard → Project Settings → Environment Variables**, add the 5 required variables from `.env.example`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_PARTNER_1_EMAIL`
   - `EXPO_PUBLIC_PARTNER_2_EMAIL`
   - `EXPO_PUBLIC_USE_MOCK_DATA` (set to `false` for live Supabase sync)
3. Redeploy if you added environment variables after the first deploy so they are bundled into the static build.

*(If deploying to **Netlify** or **Cloudflare Pages** instead, set the build command to `npx expo export --platform web` and publish directory to `dist`; `public/_redirects` is already included for SPA routing.)*

## 3. Install on iPhone (iOS Safari)

1. Open your deployed `https://...` URL in **Safari** on iPhone (must be Safari, not Chrome or an in-app browser).
2. Tap the **Share** button (square with upward arrow) at the bottom of Safari.
3. Scroll down and tap **Add to Home Screen**.
4. Confirm the name **Aurelia** and tap **Add**.
5. Launch **Aurelia** from your Home Screen—it opens full-screen with no Safari URL bar, luxury obsidian icon, and safe-area support for the Dynamic Island and home indicator.
