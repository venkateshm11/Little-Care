# Little Care – Bubu & Dudu ❤️

> *Bubu takes care. Dudu sends love.*

A private, mobile-first Progressive Web Application (PWA) built exclusively for **two people**:
- **Bubu** (white character, owner / logger)
- **Dudu** (brown character, viewer / supporter)

Built with **React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, React Router, Firebase Auth, Cloud Firestore, IndexedDB Offline Queue, and `vite-plugin-pwa`**.

---

## Project Structure

```text
Little Care/
├── firebase/
│   ├── firestore.rules           # Strict two-account RBAC & pairing rules
│   └── firestore.indexes.json    # Composite Firestore indexes
├── public/
│   └── icons/                    # PWA app icons (SVG + PNG)
├── src/
│   ├── assets/characters/        # Authorized artwork instructions & manifest guide
│   ├── components/
│   │   ├── animations/           # FloatingHearts, CelebrationOverlay, WaterGlass, GoodnightCard
│   │   ├── buttons/              # CircularActionButton (124px baby-pink/water orbs)
│   │   ├── cards/                # ActivityTimelineItem
│   │   ├── charts/               # ProgressCharts (Recharts)
│   │   ├── common/               # CharacterSlot, MealIcon, SyncBadge, LoadingSkeleton
│   │   ├── layout/               # AppShell, BottomSheet
│   │   └── modals/               # FoodLogSheet, WaterLogSheet, EditActivitySheet
│   ├── constants/                # Theme, meals, messages, characterAssets manifest
│   ├── context/                  # AuthContext, DataContext
│   ├── pages/
│   │   ├── auth/                 # AuthPage, PairingPage
│   │   ├── bubu/                 # BubuHomePage, BubuDiaryPage, BubuProgressPage, BubuSettingsPage
│   │   ├── dudu/                 # DuduHomePage, DuduActivityPage, DuduHistoryPage, DuduSettingsPage
│   │   └── shared/               # MessagesPage, UnauthorizedPage
│   ├── services/
│   │   ├── activities/           # Idempotent CRUD, daily summaries, audit logs, offline replay
│   │   ├── auth/                 # Email/password auth & atomic invite pairing
│   │   ├── firebase/             # Firebase initialization + persistentLocalCache
│   │   ├── messages/             # Real-time private couple notes
│   │   ├── notifications/        # Permission, quiet hours, optional FCM token registration
│   │   ├── offline/              # IndexedDB queue & cache (cleared on logout)
│   │   └── settings/             # Couple & Dudu preferences
│   ├── styles/index.css          # Theme tokens & mobile safe-area styles
│   └── utils/                    # IST dates, crypto IDs/invite codes, image compression, stats
├── tests/
│   ├── components/               # Vitest unit & component tests
│   └── security/                 # Firebase Emulator Firestore rules test suite
├── .env.example
├── .firebaserc.example
├── firebase.json
├── vercel.json
└── vite.config.js
```

---

## 1. Local Development Setup

```bash
npm install
cp .env.example .env.local
# Fill in your Firebase Web App config values in .env.local
npm run dev
```

---

## 2. Firebase Setup (Spark Free Plan)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (Spark free plan is enough for core use).
2. Add a **Web App** and copy its config keys into `.env.local`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Enable **Authentication → Sign-in method → Email/Password**.
4. Create a **Cloud Firestore** database (Production mode).
5. Copy `.firebaserc.example` to `.firebaserc` with your project ID, then deploy rules and indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## 3. Two-Account Bootstrap & Pairing Workflow

1. **Bubu** opens the app, selects **Create Account**, and registers her email & password.
2. Bubu clicks **Create Our Little Care Space**. This atomically initializes `appConfig/pairing`, `couples/{coupleId}`, and locks her user profile to `role: "bubu"` (`character: "white"`).
3. Bubu clicks **Generate Invite Code** to create a single-use random code (e.g., `LC-XXXX-XXXX-XXXX`, expires in 48 hours).
4. **Dudu** opens the app on his device, creates his separate email/password account, and enters Bubu's invite code.
5. An atomic Firestore transaction validates and consumes the invite code, binds both UIDs to `coupleId`, sets Dudu's role to `"dudu"` (`character: "brown"`), and **permanently sets `appConfig/pairing.locked = true`**.
6. **Hardening step (recommended on Spark plan):** In Firebase Console → Authentication → Settings → User actions, uncheck **Enable create (sign-up)** after both accounts are created so no stranger can even register an Auth account. Even if left enabled, Firestore Security Rules block all 3rd accounts from reading or writing any data.

---

## 4. Character Artwork (Copyright Compliance)

No generic bear/panda art is included or misrepresented as official Bubu & Dudu characters. The app ships with clearly labeled pastel placeholder tokens via `CharacterSlot`.

To plug in properly licensed/authorized transparent WebP/PNG assets, follow [src/assets/characters/README.md](src/assets/characters/README.md) and set `AUTHORIZED_ASSETS_ENABLED = true` in [src/constants/characterAssets.js](src/constants/characterAssets.js).

---

## 5. Testing

```bash
# Unit & component tests
npm test

# Firestore Security Rules Emulator tests (requires Java 17+ and Firebase CLI)
npm run test:security

# Production build check
npm run build
```

---

## 6. Deploying to Vercel

1. Push the repository to GitHub (never commit `.env.local`).
2. Import the repo in [Vercel](https://vercel.com/).
3. Add all `VITE_FIREBASE_*` environment variables from `.env.example` under **Project Settings → Environment Variables**.
4. Deploy. `vercel.json` handles SPA routing rewrites, strict security headers, and `no-cache` for `sw.js`.
5. Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.

---

## 7. Installing as a PWA

- **Android (Chrome):** Open the deployed URL → menu (`⋮`) → **Install app** / **Add to Home screen**.
- **iPhone / iPad (Safari):** Open the URL → Share icon → **Add to Home Screen**.
- **Desktop (Chrome/Edge):** Click the install icon in the address bar.

---

## 8. Free-Tier Cost & Known Limitations

- **Firebase Spark Plan (Free):** Includes 50K Firestore reads/day, 20K writes/day, and 1 GB storage — orders of magnitude above what two people need.
- **Meal Photos on Spark Plan:** New Firebase projects require the Blaze plan for Cloud Storage buckets. To stay free initially, optional meal photos are client-compressed to `< 140 KB` WebP/JPEG data URLs stored directly inside the private Firestore activity document (strictly validated in `firestore.rules`). For high-resolution photos later, upgrade to Blaze and enable Firebase Storage.
- **Push Notifications:** Foreground browser notifications and quiet hours work directly with user consent. Background Web Push when the app is completely closed requires configuring FCM (`VITE_FIREBASE_VAPID_KEY`) plus a trusted server trigger (e.g., Cloud Functions on Blaze plan). The entire tracking app works cleanly without push notifications.
- **IST Timezone:** Daily boundaries and display timestamps are consistently computed in `Asia/Kolkata` (IST).
