# Aurelia — macOS & Xcode iOS Sideloading Guide

This guide details how to build and sideload **Aurelia** onto your personal iPhone from macOS using Xcode without publishing to the App Store.

---

## 1. Transferring Project from Windows 11 to macOS

Because Aurelia includes [.gitattributes](file:///c:/APP/MANGEMENT/.gitattributes) with `* text=auto eol=lf`, all line endings remain POSIX LF compliant across OS boundaries.

### Option A: Using Private Git Repository (Recommended)
```bash
# On Windows:
git init
git add .
git commit -m "Aurelia full build"
git remote add origin <your-private-github-or-gitlab-repo>
git branch -M main
git push -u origin main

# On macOS:
git clone <your-private-github-or-gitlab-repo>
cd MANGEMENT
npm install
```

### Option B: Direct Folder Transfer
Copy the project folder to your Mac (exclude `node_modules` and `.expo` folders). Run `npm install` on macOS.

---

## 2. macOS Environment Preparation

1. **Install Xcode**: Download from the Mac App Store.
2. **Install Xcode Command Line Tools**:
   ```bash
   xcode-select --install
   ```
3. **Install CocoaPods** (if not already installed):
   ```bash
   sudo gem install cocoapods
   # or with Homebrew:
   brew install cocoapods
   ```

---

## 3. Generate Native iOS Project (Expo Prebuild)

Run the prebuild command to create the native `ios/` folder with CocoaPods installed:

```bash
npx expo prebuild --platform ios
```

This generates `ios/aurelia.xcworkspace` with all camera, biometric, and haptic permissions configured automatically from [app.json](file:///c:/APP/MANGEMENT/app.json).

---

## 4. Opening and Signing in Xcode

1. Open the generated workspace in Xcode:
   ```bash
   open ios/aurelia.xcworkspace
   ```
2. In the Xcode left navigator, select the root **aurelia** project.
3. Select the **aurelia** target.
4. Navigate to the **Signing & Capabilities** tab:
   - Check **Automatically manage signing**.
   - Under **Team**, select your personal Apple ID (add your Apple ID in Xcode Preferences -> Accounts if not already present). Free personal Apple IDs work for direct device sideloading!
   - Change the **Bundle Identifier** to a unique string if prompted (e.g. `com.<yourname>.aurelia`).

---

## 5. Connecting and Preparing Your iPhone

1. Connect your iPhone to your Mac via USB lightning / USB-C cable.
2. Unlock your iPhone and tap **"Trust This Computer"** if prompted.
3. **Enable Developer Mode** on iOS 16+:
   - On your iPhone: Go to **Settings** → **Privacy & Security** → scroll to bottom → **Developer Mode**.
   - Toggle **Developer Mode ON** and restart your iPhone when prompted.
4. In Xcode's top destination bar, select your connected iPhone device.

---

## 6. Build and Sideload

1. Press **Cmd + R** or click the **Play (Build & Run)** button in Xcode.
2. Xcode will compile the native bundle, link CocoaPods, and install Aurelia directly onto your iPhone.
3. **First-time launch approval**:
   - If iOS displays *"Untrusted Developer"*, go to **Settings** → **General** → **VPN & Device Management** on your iPhone.
   - Tap your Apple ID profile and select **"Trust"**.
4. Tap the **Aurelia** app icon on your home screen to enjoy your private couples vault!

---

## 7. Native Hardware Capabilities Verified
- **Face ID / Touch ID**: Secured via `expo-local-authentication`.
- **Camera & Photos**: Native camera closes immediately upon snap capture and loads into the Snap Studio canvas.
- **Haptic Engine**: Tactile vibrations on tab navigation, reactions, and keypad presses.
