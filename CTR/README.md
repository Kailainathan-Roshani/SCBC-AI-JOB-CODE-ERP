# SCBC ERP — Corporate Tax Registration (CTR) Module

Independently runnable Corporate Tax Registration (**CTR**) ERP module built with React, Vite, JavaScript, Bootstrap 5, and Firebase (Cloud Firestore & Cloud Storage). Structured for seamless future integration into the host ERP at `src/modules/ctr/`.

## Features

- **Direct CTR Dashboard**: Real-time KPI summary cards, document readiness count, fee collection totals, outstanding balances, quick status chips, search/status filtering, and full-width applications register.
- **Four-Step Application Form**:
  1. **Company & Tax Profile** — Corporate registration details, entity type, accounting year end, tax commencement date, business address, and primary contact.
  2. **Directors' Information** — Dynamic add/remove board of directors entries with duplicate NIC/Passport validation and automatic extra-director fee calculation.
  3. **Supporting Documents** — Checklist with separate `Document Pending` / `Documents Complete` tracking, upload validation (PDF/JPG/PNG up to 10 MB), preview modal, and safe graceful messaging when Cloud Storage is unavailable.
  4. **Fees, Payment & Review** — Configurable fee calculation, priority processing option, discount adjustments, payment tracking (unpaid/partial/paid with receipt reference), and validation before submission.
- **Complete Workflow Lifecycle**:
  - `draft` -> `pending_verification` -> (`verified` | `correction_required` | `rejected`)
  - `correction_required` -> `resubmitted` -> (`verified` | `correction_required` | `rejected`)
  - `verified` -> `ramis_submitted` -> `tin_recorded` -> `completed`
- **Unique Application Reference Generation**: Transactional `CTR-YYYY-XXXX` counter generation.
- **Role-Based Access Control**: Staff and Admin permissions enforced in UI, service layer, Firestore security rules (`firestore.rules`), and Storage rules (`storage.rules`).
- **Audit & Activity History**: Chronological history of creations, draft saves, submissions, corrections, reviews, payments, RAMIS filings, Corporate TIN recordings, and completions.
- **Operational Pages**: Applications Register, Document Readiness Tracker, Payments & Fees Tracker, Activity History, and Reports with CSV Export.
- **Free-Plan / Storage-Unavailable Safe Handling**: Non-storage workflows (Save Draft, view, edit, payment tracking) work without requiring Cloud Storage. Missing required documents remain accurately marked `Document Pending` with zero fake upload records. An isolated local development dummy submission toggle exists strictly when running in unconfigured local test mode.

## Project Structure

```text
├── public/city-skyline.svg
├── src/
│   ├── context/AuthContext.jsx
│   ├── layouts/MainLayout.jsx
│   ├── styles/ctr-theme.css
│   ├── firebase.js
│   ├── App.jsx
│   ├── main.jsx
│   └── modules/ctr/
│       ├── __tests__/
│       ├── components/
│       ├── form/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       ├── utils/
│       ├── constants.js
│       └── index.jsx
├── .env.example
├── firebase.json
├── firestore.indexes.json
├── firestore.rules
├── storage.rules
└── vercel.json
```

## Quick Start

```bash
npm install
npm run dev
```

### Connecting Live Firebase

1. Copy `.env.example` to `.env.local`.
2. Fill in the `VITE_FIREBASE_*` keys for your dedicated CTR / SCBC Firebase project.
3. Keep `VITE_FIREBASE_STORAGE_ENABLED=false` on Spark Free Plan (keeps `Document Pending` handling safe), or set to `true` once Cloud Storage is provisioned.
4. Deploy rules and indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

5. For local Firebase Emulator testing, set `VITE_USE_FIREBASE_EMULATOR=true`.

> **Important**: Never commit `.env` or `.env.local` containing credentials.

## Commands

```bash
npm test       # Run Vitest unit, service, and UI integration tests
npm run build  # Build production bundle into dist/
npm run dev    # Start local Vite development server
```

## Integrating Into Host ERP (`src/modules/ctr/`)

Copy `src/modules/ctr/` into the host project and mount `<CTRModule basePath="/ctr" withLayout={false} />` inside the host router wrapped with the shared `AuthProvider` (passing `portalUser` with `{ uid, role, displayName }`).

## Provisional Requirements Pending SOP Verification

`SOP_CTR.pdf` could not be accessed during this development session. Verify and update the provisional definitions centralized in `src/modules/ctr/constants.js` against the official SOP before production launch:

- Exact Corporate Tax Registration fee schedule (`CTR_PROVISIONAL_FEE_SCHEDULE`).
- Exact mandatory vs optional supporting document checklist (`CTR_DOCUMENT_CHECKLIST`).
- Any additional SOP-specific form fields or corporate TIN format constraints.
