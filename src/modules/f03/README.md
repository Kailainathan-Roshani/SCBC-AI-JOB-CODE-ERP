# F03 – Form 03 Company Name Change Management Module

Internal staff module integrated into **SCBC AI JOB CODE ERP** (`src/modules/f03/`), accessible from **Corporate Legal Division → F03** in the ERP sidebar (`#/f03`).

## Architecture & ERP Integration

- **Authentication & Roles**: Reuses the existing SCBC ERP Firebase Auth session (`src/App.jsx`) and `users/{uid}` role model (`staff`, `admin`). No duplicate login screen.
- **Firebase Reuse**: `src/modules/f03/firebase/firebase.js` re-exports `{ auth, db, storage }` from `src/firebase.js`.
- **Scoped Theme**: `src/modules/f03/styles/f03.css` isolates the dark charcoal, emerald, gold, and cyan glassmorphism theme under `.f03-shell`.

## Firestore Collections & Storage

- `f03Applications/{docId}` — Form 03 application records (company details, up to 3 proposed names, prior approval, special resolution, dynamic directors, ROC submission, manual payment tracking, approval/completion, soft-delete flags).
- `f03ApplicationKeys/{regKey}` — Atomic uniqueness lock preventing duplicate active applications for the same Company Registration Number.
- `f03Documents/{docId}` — Document metadata across all 10 Form 03 categories.
- `f03Remarks/{remarkId}` — Append-only internal staff remarks (`General Remark`, `Correction Required`, `ROC Feedback`, `Rejection Reason`, `Resubmission Note`, `Completion Note`).
- `applicationHistory/{historyId}` — Chronological audit log of all creates, edits, status transitions, document uploads/replacements/removals, remarks, and soft deletes.
- **Storage path**: `f03/{applicationId}/{category}/{timestamp}_{filename}` (5 MB max; PDF, JPG, PNG; private to active ERP staff).

## Local Testing & Build

```bash
# Run F03 unit tests
node --test src/modules/f03/tests/f03.logic.test.js

# Run ITFP regression tests
node --test src/modules/itfp/tests/itfp.logic.test.js

# Build full ERP
npm run build
```

## Deploying Rules (When Ready)

```bash
firebase deploy --only firestore:rules,storage
```
