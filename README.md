# SkillSwap — Peer Skill Exchange & Time-Credit Platform

SkillSwap is a client-side SaaS web application built with React, Vite, Tailwind CSS, Lucide icons, and `localStorage`, where students teach and learn peer skills using time credits instead of money.

> **Roll Number:** `2601010009` (configured via `ROLL_NUMBER` in `src/data/constants.js`).

---

## Tech Stack

- **Frontend:** React 19, Vite 6, JavaScript (ESM)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), Linear/Stripe/Notion SaaS design system with full Light (`#FAFAFB`/`#FFFFFF`, indigo + emerald) and Dark (`#09090B`/`#18181B`, electric violet + emerald) themes, system preference detection + `localStorage` persistence
- **Icons:** `lucide-react`
- **State & Persistence:** React Context (`SkillSwapContext`) + atomic domain services + `localStorage` (`skillswap_state_v1`, `skillswap_theme_v1`)
- **Deployment Target:** Vercel static build (`dist/` + `vercel.json` SPA rewrite)

---

## Architecture

```text
src/
├── components/
│   ├── ConfirmDialog.jsx       # Accessible confirmation modal (cancel refund preview, complete, reset)
│   ├── EmptyState.jsx          # Helpful empty states with recovery actions
│   ├── RatingModal.jsx         # Integer 1–5 star rating modal
│   ├── Sidebar.jsx             # Deep navy navigation, quick member switcher, Reset Demo trigger
│   ├── SkillCard.jsx           # Marketplace offer card with self-booking & Fully Booked guards
│   ├── SlotPickerModal.jsx     # Slot selector, overlap/credit warnings, Booking ID receipt
│   ├── StatusBadge.jsx         # Status, level, and category badges
│   ├── ToastContainer.jsx      # Accessible aria-live toast notifications
│   └── TopBar.jsx              # Mobile drawer trigger, Roll Number badge, member switcher, wallet pill, theme toggle
├── context/
│   └── SkillSwapContext.jsx    # Centralized state, derived balances/escrow, atomic actions, toasts
├── data/
│   ├── constants.js            # ROLL_NUMBER, policy constants, validation bounds, categories
│   └── seedData.js             # 5 demo members, 15 skill offers, ledger-consistent seeded scenarios
├── pages/
│   ├── CalendarPage.jsx        # Optional 7-day rolling schedule view
│   ├── LeaderboardPage.jsx     # Optional mentor rankings from verified ledger earnings & ratings
│   ├── MarketplacePage.jsx     # Landing hero, recommendations, search/filter/sort, offer grid
│   ├── MentorDeskPage.jsx      # Validated offer creation, chronological incoming bookings, completion guards
│   ├── MySessionsPage.jsx      # Learner sessions, cancellation policy enforcement, single rating submission
│   └── WalletPage.jsx          # 10 + ledger balance derivation, escrow/retained breakdown, CSV export
├── services/
│   ├── skillSwapService.js     # Pure atomic business rules, credit conservation audit, selectors
│   └── storageService.js       # One-time localStorage initialization, schema check, reset
└── utils/
    ├── dateUtils.js            # Timestamp parsing, interval overlap (back-to-back allowed), formatting
    ├── formatUtils.js          # Signed credit formatting, CSV serialization
    ├── idUtils.js              # Collision-free sequential IDs (BK-xxxx, LD-xxxx, OF-xxxx, SL-xxxx, RT-xxxx)
    └── validationUtils.js      # Strict integer, whitespace, range, oversized input, and 7-day slot validation
```

---

## Local Setup & Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Run unit & React UI integration tests
npm test

# 4. Build production bundle
npm run build
```

---

## Seeded Demo Scenarios (50 Total Conserved Credits)

All balances are strictly derived from `10 + sum(member ledger)`. Across 5 demo members (`5 × 10 = 50` credits), `Sum(Member Balances) + Active Escrow + Non-Refunded Cancellation Pool = 50` at all times:

- **Aarav Mehta (`mem_1`, default, 10 cr, 0 active bookings):** Ready for `10 - 3 = 7` booking tests, self-booking block on his offers, **immediate Mentor Desk completion** (`BK-1005`, started 45m ago), and **premature completion block** (`BK-1008`, starts +4h).
- **Priya Nair (`mem_2`, 4 cr, 2 active bookings):** Ready for **4 vs 5 insufficient credits** test, **late cancellation `cost=3 → refund=1`** (`BK-1007`), and **late cancellation `cost=1 → refund=0`** (`BK-1006`).
- **Rohan Kulkarni (`mem_3`, 9 cr, 1 active booking):** Ready for **full refund `≥ 2h` & slot release** (`BK-1009`) and **rating + duplicate rating rejection** on completed session `BK-1004`.
- **Maya Lin (`mem_4`, 3 cr, 1 active booking):** Includes historical late-cancelled booking `BK-1003` demonstrating retained fee accounting.
- **Vikram Rao (`mem_5`, 6 cr, 3/3 active bookings):** Ready to test **4th active booking rejection** independently of credit balance.

---

## Requirement Checklist

### Core Requirements
- [x] **1. Marketplace:** 15 seeded offers across 6 categories & 5 demo members; displays title, mentor, category, level, duration (`30`/`60`), cost (`1–5`), average rating, open slot count; case-insensitive title/mentor search, combined category/level filters, cost/rating sorting; self-booking and `Fully Booked` offers disabled.
- [x] **2. Credit Wallet:** Every member starts at 10 credits; live balance derived exclusively from `10 + sum(ledger)`; escrow holds on `Booked` sessions; non-refunded cancellation credits tracked separately; complete ledger with signed amounts, dates, and booking references; live conservation audit banner.
- [x] **3. Session Booking:** Multiple slots per offer within 7 days; 1 learner per slot; rejects insufficient credits, occupied/past slots, 4th active booking, overlapping intervals (back-to-back allowed), and self-booking; deducts credits immediately, creates ledger entry, and displays unique Booking ID confirmation.
- [x] **4. My Sessions:** Displays booking ID, skill, mentor, time, credits, and status; allows only `Booked → Completed` or `Booked → Cancelled`; cancels only `Booked` sessions; 100% refund at `≥ 2h` before start else `Math.floor(cost / 2)`; releases cancelled slot; records refunds including `+0`; allows single integer `1–5` rating per completed session and recalculates offer average.
- [x] **5. Mentor Desk:** Validated offer creation (title, category, level, duration, cost, ≥1 future slot within 7 days; rejects empty/whitespace, invalid ranges, oversized inputs, duplicate titles/slots); chronological incoming bookings; only owning mentor can complete `Booked` sessions after start time, crediting wallet once; blocks premature, repeated, or cancelled completion.
- [x] **6. State & Persistence:** `localStorage` persistence initialized once; instant member switching; confirmed Reset Demo; real current time; ledger-consistent seed scenarios.
- [x] **UI/UX:** Linear/Stripe/Notion SaaS design system with Light (`#FAFAFB`/`#FFFFFF`, indigo & emerald) and Dark (`#09090B`/`#18181B`, violet & emerald) themes, system preference auto-detection + `localStorage` persistence, collapsible desktop sidebar, mobile drawer, animated active indicator, interactive ledger visualization, real-time countdowns, staggered card animations respecting `prefers-reduced-motion`, and prominent `Roll Number: 2601010009`.

### Optional Enhancements
- [x] CSV ledger export (`WalletPage.jsx` / `buildLedgerCsv`)
- [x] Dark mode toggle persisted in `localStorage`
- [x] 7-day Schedule Calendar (`CalendarPage.jsx`)
- [x] Category-based skill recommendations (`getCategoryRecommendations`)
- [x] Mentor Leaderboard (`LeaderboardPage.jsx`)

---

## Verification & Test Results

Executed after final edits (`npm test && npm run build`):

1. **Node Unit & Invariant Suite (`tests/skillSwap.test.js` via `node --test`):** **9 / 9 passed**
   - Seeded credit conservation (`50 / 50`) and member starting balances (`10, 4, 9, 3, 6`)
   - `10 - 3 = 7` booking debit, escrow hold, unique Booking ID, and ledger entry
   - All 5 booking blocks (insufficient credits `4 vs 5`, occupied slot, past slot, 4th active booking, overlapping interval) + valid back-to-back session (`endA === startB`)
   - Cancellation boundary (`exact 2h` = full refund, `2h - 1ms` = `Math.floor(cost / 2)`), `cost-3 → refund=1`, `cost-1 → refund=0` (with `+0` ledger entry), and slot release
   - Mentor completion guards (premature, non-owner, cancelled, repeated) and single `+cost` mentor earning
   - Single integer `1–5` rating enforcement, non-integer/out-of-range rejection, and duplicate rating rejection
   - Create Offer validation (whitespace, oversized, invalid duration/cost, past/`>7d` slots, duplicate title)
   - Combined filters, case-insensitive search, sorting, `localStorage` reload persistence, and Reset Demo
   - Optional CSV formatting, category recommendations, and mentor leaderboard ranking

2. **React UI Integration Suite (`tests/ui.test.jsx` via Vitest + React Testing Library + jsdom):** **5 / 5 passed** (with spies asserting **0 `console.error`** and **0 `console.warn`** calls)
   - Landing `Roll Number: 2601010009`, hero headline, disabled self-offers and `Fully Booked`, combined filters
   - Full UI booking flow (`10 - 3 = 7`), insufficient credits (`4 vs 5`), 4th active booking rejection
   - My Sessions cancellations (`+1 cr`, `+0 cr`, full `+2 cr` + slot release in Marketplace) and single rating submission
   - Mentor Desk premature block, valid completion (`+3 cr`), offer validation & creation, simulated reload persistence, Reset Demo transition
   - Dark mode toggle, system preference detection, collapsible sidebar, recommendations, CSV export button, interactive ledger flow, 7-day Calendar, and Leaderboard rendering

3. **Production Build (`npm run build`):** **Passed** (`vite build` produced `dist/index.html`, CSS, and JS bundles cleanly).

---

## GitHub & Vercel Deployment Guide

`vercel.json` is pre-configured with SPA rewrites (`"/(.*)" -> "/index.html"`).

### Option A: Deploy via GitHub + Vercel Dashboard (Recommended)
```bash
git init
git add .
git commit -m "Build SkillSwap peer time-credit platform"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```
1. Log in at [vercel.com](https://vercel.com) and click **Add New → Project**.
2. Import your GitHub repository.
3. Keep Vite defaults (**Framework Preset:** `Vite`, **Build Command:** `npm run build`, **Output Directory:** `dist`).
4. Click **Deploy** and open the generated `https://<your-app>.vercel.app` URL in an incognito window to verify public access without sign-in.

### Option B: Deploy Directly via Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

---

## AI Tools Used

- **Antigravity AI Assistant (Google Gemini):** Used for architecture planning, service/UI implementation, unit & React integration test generation, and documentation.

---

## Known Issues & Limitations

- **Live Chrome DevTools Verification Pending:** Automated Chrome DevTools verification could not connect in this environment because Chrome remote debugging (`chrome://inspect/#remote-debugging`) was inactive. All React UI interactions, persistence, and console-error checks were verified instead via Vitest + React Testing Library (`jsdom`). Visual inspection in a desktop/mobile browser and verification of a live deployed Vercel URL should be run once deployed.
- **Client-Side Persistence Scope:** All data lives in browser `localStorage` on the user's device; clearing browser site data resets state unless re-seeded.
