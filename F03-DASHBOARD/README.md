# F03 – Staff Management Dashboard (Form 03 Company Name Change)

Internal tool for office staff to manage Sri Lankan company name change (Form 03) applications.
React + Vite + Firebase Firestore, styled with your supplied CSS (`src/styles/base.css`, unchanged; `src/styles/app.css` only extends it).
**No login, no authentication, no payments, no SMS/email, no ROC integration.** Opens straight on the Dashboard.

## Setup
1. `npm install`
2. Create a Firebase project and enable **Firestore** (Firebase Storage is not used).
3. `cp .env.example .env` and fill in your web-app config (never commit `.env`).
4. `npm run dev` → http://localhost:5173
5. `firebase deploy --only firestore:rules` after reading *Security limitations* below.
6. First run: open **Staff**, add the first staff member (selected automatically under *Working As*), then use the app.

Scripts: `npm run build` · `npm test` (unit tests) · `npm run test:integration` (Firestore emulator) · `npm run build:fake && npm run preview:fake` (in-memory test build, see Testing).

## Sidebar / modules
Overview: Dashboard · Companies: All Companies, Register Company · F03 Filing: New F03 Filing, All Filings, Pending, Completed, Filing History · Records: Documents, Reports & Analytics, Notifications · Administration: Staff, Audit Logs, Settings & F03 Rules · Bottom: **Working As** + **My Profile**.
Approved and Rejected/Resubmission lists are still available from the Dashboard cards (`/#/approved`, `/#/rejected`) and the status filter on All Filings.

## Working As (not authentication)
Choose a staff member at the bottom of the sidebar. The choice is kept in this browser (`localStorage`) across navigation and refresh, and is stamped on everything you do: created/updated-by on applications, history, audit logs, documents, settings, staff changes. Only **active** staff can be selected; if the selected person is deactivated you are asked to choose again; with nobody selected, save/delete/status/staff actions are disabled with a warning.
**It does not verify identity** – anyone can select any staff member.

## Firestore collections
`f03Applications` (company, nameChange, directors[], roc, documents[] metadata, remarks, status, refNo, createdBy/updatedBy, timestamps, soft-delete flag) · `applicationHistory` (per-application activity with staff) · `staff` · `auditLogs` · `notifications` · `f03Settings` (`main` + counters `counter-<year>`, `staffCounter`).
Every business change is written **together with** its history, audit and notification records in one batch/transaction. Reference numbers (e.g. `F03-2026-0001`) and staff IDs (`STF-0001`) are allocated in transactions.
Existing data is never reset; records written by the first version (without staff fields) still display ("Not recorded").

## Workflow rules
- **Save as Draft** needs only a company name; formats you enter are still checked.
- **Save Filing / Save Changes** checks required fields, ≥1 complete director, date rules, and stage-specific details and documents (checklist editable in Settings).
- Status is never changed automatically; changing it on the View page runs the same checks, so nothing becomes Approved/Completed without the recorded information.
- Delete is a **soft delete** (restorable from All Filings → "Show deleted records").
- Excel exports contain no NIC numbers, director addresses or document contents.
- Settings: office preferences are editable and audited; the legal requirements (special resolution + ROC prior approval, the workflow itself) are shown as fixed.

## Security limitations (read before real use)
No login means Firebase cannot tell staff from anyone else.
- `firestore.rules` opens only the collections this app uses, forbids hard deletes, makes `auditLogs`/`applicationHistory` append-only, validates shapes, and **expires on 2027-01-06**. Anyone with your project's web config can still read and write those collections within that window. Use test data only until real access control exists (Firebase Auth + App Check, or an organisational access layer in front of the app *and* the database).
- **Audit logs are not tamper-proof and do not prove identity**: they record who was *selected*; anyone can write entries claiming any name.
- Director NIC numbers are stored in Firestore. **NIC copies and other documents are never uploaded**: files stay in this browser's IndexedDB and only name/size/category are saved. So a file can be previewed/downloaded only on the computer it was attached from, and clearing browser data removes it. `storage.rules` denies everything.
- Notifications are shared by all users of the install ("read" is global).
- Duplicate registration-number checks run in the browser; two people saving the same number at the same instant could both pass.

## Testing status
- **Unit tests** (`npm test`, 27 passing): validators (reg no, phone, NIC, email, dates, name match), stage rules, file checks (extension, MIME, size, signature), history/audit diffs (no NICs), settings, reference-number format, export columns.
- **End-to-end browser test** (`test/e2e_browser.py`, Playwright + Chrome; ~55 checks, all passing) against `npm run build:fake`: an in-memory stand-in for Firestore (`test/fakeFirestore.js`). It verified sidebar navigation, staff add/edit/deactivate/search, Working As persistence over navigation and refresh, attribution on create/edit, audit entries and filters, documents, notifications, reports, settings, delete/restore, exports, validation and mobile layout.
- **Not yet verified against real Firestore:** the stand-in does not enforce security rules or real transaction behaviour. `src/services/app.integration.js` covers the real service layer and `firestore.rules` on the emulator but **has not been run** (the emulator could not be downloaded in the build environment). Run `npm run test:integration` (needs `firebase-tools` and Java) and check the first real saves in the Firebase console before relying on the system.

## Folder structure
`src/pages` screens · `src/components` shared UI · `src/services` Firebase, Firestore, staff/settings, document store, data context · `src/utils` constants, validators, model, history diff, export · `test` harness and browser test · `firestore.rules`, `storage.rules`, `firebase.json`.
