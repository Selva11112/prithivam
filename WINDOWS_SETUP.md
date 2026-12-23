# Aurelia — Windows 11 Setup & Testing Guide

This guide covers running and testing **Aurelia** locally on Windows 11 using Expo Go.

---

## 1. Prerequisites on Windows 11
- **Node.js**: v18.x, v20.x, or v22+ (verified on v26)
- **NPM**: v10+ (verified on v11)
- **Git for Windows**: Configured with LF line endings (handled automatically by [.gitattributes](file:///c:/APP/MANGEMENT/.gitattributes))
- **Expo Go App**: Installed on your personal iPhone or Android phone (free from App Store / Google Play).

---

## 2. Quick Start

Open PowerShell or Windows Terminal in `c:\APP\MANGEMENT`:

```powershell
# 1. Verify dependencies & TypeScript types
npm run typecheck

# 2. Start the Expo development server
npx expo start
```

When the Metro Bundler starts, you will see a QR code in the terminal.

---

## 3. Testing on Physical Device (Expo Go)

### On iOS (iPhone)
1. Ensure your iPhone and Windows 11 PC are on the **same Wi-Fi network**.
2. Open the native **Camera app** on your iPhone.
3. Scan the QR code displayed in your Windows terminal.
4. Tap the prompt **"Open in Expo Go"**.

> **Note on Windows Firewall:** If Expo Go fails to connect, start with LAN tunneling:
> ```powershell
> npx expo start --tunnel
> ```

### On Android
1. Open the **Expo Go** app.
2. Tap **"Scan QR code"** and point your phone at the terminal QR code.

---

## 4. Key App Features to Test

### Tab 1: Pulse (`app/(tabs)/index.tsx`)
- **Partner Presence Pill**: Shows partner status e.g. *"Coffee break ☕"* with pulsing emerald glow. Tapping navigates to Chat.
- **Vibe Strip**: Tap any mood pill (`Missing you`, `Coffee break`, `Date mode`, etc.) to update state live.
- **Wealth Pulse Card**: Displays combined net worth in `₹`, live day P&L, mini sparkline SVG, and simulated 3-second live market ticker. Tap `Live Ticker` / `Paused` pill to toggle.
- **Quick Action Dock**: Tap `Whisper` (→ Chat), `Calendar` (→ Calendar), `Log Spend` (opens Expense modal), `App Stats` (→ Spend).
- **Milestone Ring**: Circular SVG countdown ring updating every second (`DDd · HHh · MMm · SSs`). Tap the sparkle button to celebrate.
- **Monthly Spend Snapshot**: Visual split bar (Me vs Girlfriend) + top 4 app logos.

### Tab 2: Chat & Snap Studio (`app/(tabs)/chat.tsx`)
- **Messaging**: Send custom whispers or tap quick-reply chips.
- **Heart & Pin**: Tap `♥/♡` to react and `★/☆` to pin.
- **Pinned Filter**: Tap the top right pin badge to filter only pinned messages.
- **Snap Studio Modal**:
  - Tap the **Camera icon** in the composer.
  - Choose **Open Native Camera** or **Select from Gallery**.
  - Apply luxury filters: `Normal`, `Gold`, `Rose`, `Noir`.
  - Tap **Rotate (90°)** or cycle **Zoom (1.0x – 1.4x)**.
  - Tap categorized emoji stamps (`Love`, `Faces`, `Fun`, `Gestures`) to stamp onto the photo canvas.
  - Write an overlay caption and tap **Send Snap**.
  - Tap the sent snap bubble in chat to open full-screen zoom!

### Tab 3: Calendar (`app/(tabs)/calendar.tsx`)
- **Month Grid**: Navigate months with `<` and `>`. Tap any day to select it.
- **Plan Indicators**: Rose-gold dots mark dates with scheduled plans.
- **Selected Date Panel**: Shows plans for the date with categories and times. Tap the trash icon to delete.
- **Add Plan**: Tap **+ New Plan**, fill details, and watch the calendar update live.

### Tab 4: Spend & Category Drill-Down (`app/(tabs)/spend.tsx`)
- **Person Switch**: Toggle between `Both (All)`, `On Me`, and `On Girlfriend`.
- **Hero Split Card**: Real-time Me vs Girlfriend percentage split and dual-color progress bar.
- **Strict Outer View**: Displays the 4 Big Categories:
  1. `Travel & Commute` (Rapido, Uber, Ola, IRCTC, Metro, redBus)
  2. `Online Food & Cafes` (Swiggy, Zomato, Toing)
  3. `Quick Groceries & Fresh` (Instamart, Blinkit, Zepto, Flipkart Min, Amazon Now)
  4. `Outings & Dining` (Movies, Dining Out)
- **Drill-Down View**: Tap any category card to drill down into authentic brand SVG logos, per-app progress bars, and transactions for that category.
- **Back Button**: Tap `← All Categories` to return to outer view.
- **Log Spend Modal**: Tap `+ Log Spend`, choose brand logo, enter amount, note, and attribution.

### Tab 5: Wealth (`app/(tabs)/wealth.tsx`)
- **Portfolio vs Salary**: Toggle between sub-tabs at the top.
- **Portfolio**:
  - Owner Switch: `Both (Us)` | `Mine` | `Girlfriend`.
  - Side-by-side awareness cards (Mine vs Girlfriend) with live `₹` totals and SIP focus.
  - Interactive area chart with `1D`, `1W`, `1M`, `6M`, `1Y`, `ALL` timeframes.
  - 2x2 Category Grid (`SIPs` ★, `Stocks`, `Gold`, `US ETFs`). Tap any card to filter holdings list.
  - Add SIP / Asset modal with platforms: `Zerodha Coin`, `Groww`, `Zerodha Kite`, `INDmoney`.
- **Salary**:
  - Editable take-home salary input.
  - Total allocation badge (shows emerald at 100%).
  - 5 interactive bucket steppers (`Investments & SIPs`, `Fixed Bills & Living`, `Shared Couple Pool`, `Travel & Getaways`, `Personal Luxury`) recalculating `₹` amounts in real-time.

### Biometric / PIN Lock Screen
- Tap the lock icon in the Pulse header to lock Aurelia.
- Unlock with device Biometrics or default PIN: `1234`.
