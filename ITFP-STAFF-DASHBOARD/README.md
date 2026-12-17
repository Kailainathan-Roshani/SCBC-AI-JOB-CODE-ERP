# ITFP Staff Dashboard

Internal React + Firebase dashboard for **annual individual income tax (ITFP)** filing in Sri Lanka. One filing per customer per **Assessment Year** (key = `TIN_YYYY-YYYY`). No login screens by design.

## Quick start
1. Extract `ITFP-STAFF-DASHBOARD.zip` and open the folder in VS Code.
2. `npm install`
3. `cp .env.example .env` and fill in your Firebase web-app values (or keep `VITE_USE_EMULATORS=true`).
4. **Local development with emulators (recommended):** install Firebase CLI (`npm i -g firebase-tools`) and Java, then run
   `firebase emulators:start` (uses `firestore.rules`; for local work copy `firestore.dev.rules` → `firestore.rules` and `storage.dev.rules` → `storage.rules` **temporarily**, never deploy them).
5. `npm run dev` → open the printed URL. The app lands directly on the Dashboard.
6. `npm test` runs the logic tests (money, NIC/TIN, tax slabs, APIT/refund, T10, statuses, locking keys).

## Firebase setup
Create a project, enable Firestore and Storage, register a Web app, and copy its config into `.env`. Collections are created on first use; tax rules and settings are seeded automatically (`taxRules`, `systemSettings/app`). Filings live in `filings/{TIN_AY}` with subcollections `notes` and `documents`; `customers/{TIN}` and `auditLogs` are top-level.

## Tax rules – READ THIS
Rules are data (`taxRules/{YYYY-YYYY}`), never hard-coded in the UI. Seeded rules for 2025/2026 and 2024/2025 are **UNVERIFIED**: they were compiled from secondary sources (CMA Sri Lanka rate sheet, KPMG alerts; relief Rs 1.8M for 2025/26 and slabs 6/18/24/30/36%). An unverified rule shows draft calculations and **blocks completion**. Open Settings → Tax rules, check against the official IRD notice, add the official source URL, and click *Save & mark verified*.
Not configured (needs your IRD confirmation): qualifying deductions (none are applied until you add categories with limits), any tax credits, 2023/24 and 2026/27 rules, and filing deadlines. Budget 2027 proposals (relief Rs 1.95M, new slabs) were announced for years starting 1 April 2027 and are not included.

## Security – READ THIS
There is no user identity, so the app cannot enforce staff-vs-admin by itself.
- `firestore.rules` and `storage.rules` **deny all client access**. The shipped client talks to Firestore/Storage directly through `src/lib/db.js`, which works only against emulators or with rules you deliberately relax inside a private network. **Do not expose it publicly with open rules.**
- **Going to production:** replace the `db.js` calls with callable Cloud Functions (`functions/index.js` already provides `createFiling`, `changeStatus` with server-side recalculation and T10/rules checks, and `unlockFiling`), deploy behind VPN / Identity-Aware Proxy / IP allow-list, and use signed URLs for documents. App Check alone is not staff authorization.
- Admin unlock needs `ITFP_ADMIN_SECRET` (`firebase functions:secrets:set ITFP_ADMIN_SECRET`). Never put it in frontend code. The UI's Unlock button is intentionally disabled.
- Run `npm run sync:functions` after editing anything in `src/lib/` so the functions use identical logic.

## Deploy
`npm run build`, then `firebase deploy --only hosting,functions` (rules deploy: `firebase deploy --only firestore:rules,storage`). Hosting an internal tool publicly is not recommended without the access controls above.

## Behaviour notes
Money uses integer cents. Auto-save is debounced (1.2 s) and writes only on change; it never changes status. Completed and Filed are separate and lock editing. Duplicate TIN+year creation is blocked by a transaction on the deterministic key. Notes are append-only. Reports/CSV derive from Firestore; tax figures from unverified rules are shown as "unverified" or excluded.
