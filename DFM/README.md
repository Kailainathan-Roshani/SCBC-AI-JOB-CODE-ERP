# SCBC Unified Portal — DFM (Daily Finance & Monitoring)

Independently runnable React + Vite + Bootstrap 5 + Firebase module for the **Accounts & Assurance Division** of SCBC Business Consultants.

Designed for direct integration into the SCBC Unified 35-Module Portal at `src/modules/dfm/`.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173/dfm` — the browser opens directly to the **DFM – Daily Finance & Monitoring Dashboard** (no separate login page).

## Available Commands

```bash
npm install       # Install dependencies
npm run dev       # Start local Vite dev server (opens /dfm)
npm test          # Run financial calculation, validation & workflow unit tests
npm run test:all  # Run unit + static security rule checks
npm run build     # Build production bundle to dist/
npm run preview   # Preview built bundle locally
```

## Connecting Firebase

1. Copy `.env.example` to `.env.local` (never commit `.env.local`).
2. Populate your dedicated DFM Firebase project values:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET` (optional on Spark Free Plan — missing files remain marked as **Document Pending**)
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Deploy Firestore rules, indexes, and Storage rules ONLY to the intended DFM Firebase project:
   - `firestore.rules` (strict production rules — enforces mandatory supporting documents)
   - `firestore.indexes.json`
   - `storage.rules` (scoped exclusively to `dfm_documents/{recordId}/{docCategory}/{fileName}`)
4. Provision authorized profiles in `users/{uid}` with `{ role: 'staff' | 'admin', displayName: '...', active: true }`. Anonymous authentication is explicitly rejected.

### Spark Free Plan & Document Pending

When Cloud Storage is not enabled, staff can still create, edit, and save **Draft** records with full Firestore ledger persistence and accurate financial calculations. Missing supporting documents display separately as **Document Pending**.

For isolated **Firebase Emulator** testing of dummy records without documents:
- Set `VITE_USE_FIREBASE_EMULATORS=true` and `VITE_ALLOW_EMULATOR_DOC_PENDING_SUBMIT=true` in `.env.local` (ignored completely in production builds).
- Load `firestore.rules.dev-emulator` in the local emulator **only**. **NEVER deploy `firestore.rules.dev-emulator` to production.**

## Architecture & Key Paths

- **Routes**: `/dfm`, `/dfm/new`, `/dfm/edit/:id`, `/dfm/view/:id`, `/dfm/review`, `/dfm/activity`
- **Unified Portal Exports**: `src/index.js` exports `DFMRoutes`, `dfmNavItem`, and `dfmSubNavItems`.
- **Firestore Collections**: `dfm_records` (with `transactions` & `history` subcollections), `dfm_activity`, `counters/dfm_applications`, `users/{uid}`
- **Storage Path**: `dfm_documents/{recordId}/{documentCategory}/{fileName}` (PDF, JPG/JPEG, PNG; max 10 MB)
- **Workflow Statuses**: `Draft` → `Pending Review` → `Correction Required` → `Pending Review` / `Verified` → `Completed`

## Financial Calculation & Integrity Note

All ledger calculations run in exact integer minor units (LKR cents) inside `src/utils/financialCalculations.js`:

- `Total Income = Sum of Income transactions`
- `Total Expenses = Sum of Expense transactions`
- `Net Cash Flow = Total Income - Total Expenses`
- `Bank Deposit` and `Bank Withdrawal` transactions are tracked separately and excluded from Income/Expenses to prevent double-counting.

> **Security & Integrity Caveat:** Firestore Security Rules cannot iterate or sum arbitrary subcollections. Production `firestore.rules` enforces integer minor units, non-negative bounds, `netCashFlowMinor == totalIncomeMinor - totalExpensesMinor`, exact transaction count sum, immutable identity/totals once submitted, and strict mandatory document presence. During Admin verification, the client re-reads every transaction document from Firestore and refuses to verify any mismatched summary. For hardened server-side summation guarantees, deploy a trusted backend trigger (e.g., Firebase Cloud Functions on Blaze).

## GitHub & Vercel Readiness

- `.gitignore` excludes `node_modules/`, `dist/`, `.env*` (keeping `.env.example`), `.vercel/`, logs, and backup files.
- `vercel.json` includes SPA rewrite routing to `/index.html`.
- No repository remotes were modified, nothing was pushed to GitHub, and nothing was deployed to Vercel.
