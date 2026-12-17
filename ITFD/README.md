# SCBC Unified Portal — ITFD (All Company Directors) Module

Independently runnable React + Vite + Firebase module for **ITFD (All Company Directors)**, designed for seamless future mounting inside `src/modules/itfd/` of the SCBC Unified 35-Module Portal.

## Features

- Opens directly to the **ITFD Dashboard** (no separate login, registration, Matrix homepage, or Settings page).
- **Five-Step ITFD Application Wizard**:
  1. Director Personal Details (NIC 9-digit V/X or 12-digit / Passport validation)
  2. Linked Company Details (supports multiple companies per director)
  3. Director Income Details (LKR arithmetic totals; no unverified tax rates)
  4. Supporting Documents (Firebase Storage upload/preview/replacement when configured, or Document Checklist fallback without fake uploads)
  5. Fee, Payment, Review & Submit (manual Government/Service fee calculation and full pre-submission review)
- **Real Firestore Save Draft & Submit** with transactional sequential reference numbers (`ITFD-YYYY-00001`).
- **Duplicate Application Prevention** via isolated `registryKeys` collection keyed on normalized `(NIC/Passport, PV Registration Number, Assessment Year)`.
- **Workflow & Status Management**:
  `Draft` -> `Pending Verification` -> `Correction Required` -> `Pending Verification` -> `Ready for RAMIS Submission` -> `Submitted to RAMIS` -> `Completed`
- **Admin Review & Verification**, **Manual RAMIS Tracking**, **Immutable Activity History**, **Document Management**, and **Live Reports**.
- **Environment-Controlled Collection Isolation**:
  - `VITE_ITFD_SHARED_TESTING=true`: uses `itfd_demo_*` collections and `counters/itfd_demo_applications` with Firebase Anonymous Authentication.
  - `VITE_ITFD_SHARED_TESTING=false`: uses production `itfd_*` collections and `counters/itfd_applications` with unified SCBC `users/{uid}` authorization.

## Local Run Instructions

```bash
cd D:/ITFD
npm install
cp .env.example .env.local
# Populate VITE_FIREBASE_* values from your dedicated ITFD Firebase project
npm run dev
```

## Automated Tests & Build

```bash
npm test
npm run build
```

## Security Rules & Indexes

Deploy `firestore.rules`, `storage.rules`, and `firestore.indexes.json` only to the **dedicated ITFD Firebase project** (never overwrite unrelated SCBC job code rules without explicit approval).
