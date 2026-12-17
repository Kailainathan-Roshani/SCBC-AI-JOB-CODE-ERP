# SCBC ERP — CTR Module Final Delivery Report

**Module**: CTR — Corporate Tax Registration  
**Workspace**: `D:\CTR`  
**Delivery Archive**: `D:\CTR\SCBC-CTR-Module-Delivery.zip`  
**Report Date**: 2026-12-17  
**GitHub / Vercel Status**: Not pushed and not deployed (as instructed)

---

## 1. Executive Summary

The standalone **Corporate Tax Registration (CTR)** ERP module has been implemented with React, Vite, JavaScript, Bootstrap 5, and Firebase (Cloud Firestore & Cloud Storage) in the SCBC Dark Navy and Gold theme, structured for direct future integration at `src/modules/ctr/`.

All application pages, four-step form wizard, dynamic directors' logic, fee calculation, payment tracking, workflow state machine, role-based access enforcement, audit history, `Document Pending` free-plan handling, Firebase security rules, Firestore composite indexes, environment template, tests, and documentation are complete and packaged.

---

## 2. Completed Deliverables

### Configuration & Firebase Readiness
- `package.json`, `vite.config.js`, `index.html`, `vercel.json`, `.gitignore`
- `.env.example` (complete Firebase, Emulator, Storage toggle, and local testing flags — no credentials committed)
- `firebase.json`
- `firestore.rules` (Staff/Admin RBAC, strict workflow transitions, production document gate, immutable reference/timestamps/audit trail)
- `firestore.indexes.json` (composite indexes for status, createdByUid, payment.status, and activity logs)
- `storage.rules` (Staff/Admin access, PDF/JPG/PNG content-type & 10 MB size limit)
- `src/firebase.js` (safe initialization, diagnostics, emulator support, storage availability detection)

### Authentication, Theme & Layout
- `src/context/AuthContext.jsx` (shared portal `portalUser` compatibility + authorized local testing role switch for Staff/Admin)
- `src/layouts/MainLayout.jsx` (rounded sidebar navigation, mobile menu toggle, plain dark navy background, corporate skyline layer)
- `public/city-skyline.svg` (subtle corporate skyline asset — no grids, flags, maps, or lotus imagery)
- `src/styles/ctr-theme.css` (SCBC Dark Navy & Gold ERP theme, gold buttons & active nav, colored KPIs, full-width tables, badges, stepper, timeline)
- Zero Unified 35-Module Portal branding, zero Firebase technical indicators, zero user email addresses, and zero UID values in the UI

### Domain Logic, Services & Hooks (`src/modules/ctr/`)
- `constants.js` (statuses, badges, payment methods, entity types, provisional fee schedule, provisional document checklist, 4-step metadata)
- `utils/`: `objectPath.js`, `format.js`, `documents.js`, `fees.js`, `reference.js`, `formModel.js`, `workflow.js`, `validation.js`, `filters.js`
- `services/ctrRepository.js` (dual persistence adapter supporting Cloud Firestore/Storage + isolated local testing store when backend keys are unconfigured; real-time subscriptions; transactional `CTR-YYYY-XXXX` reference allocation; explicit error mapping)
- `services/ctrService.js` (enforced validation, RBAC, workflow state transitions, anti-fake document checks, isolated dev dummy test submission guard, payment tracking, RAMIS tracking, Corporate TIN recording, completion, audit logging)
- `hooks/`: `useCTRUser.js`, `useCTRApplications.js`, `useCTRApplication.js`, `useCTRActivity.js`

### UI Components, Four-Step Form & Pages
- **Components**: `ApplicationFilters`, `ApplicationsTable`, `StatusBadge` (`WorkflowStatusBadge`, `DocumentStatusBadge`, `PaymentStatusBadge`), `KpiCards`, `Field`, `StepIndicator`, `DynamicList`, `DetailSection`, `ActivityTimeline`, `RoleGuard`, `DocumentUploader`, `DocumentPreviewModal`, `PaymentPanel`, `AdminReviewPanel`, `RamisTrackingPanel`
- **Four-Step Form**: `Step1Company`, `Step2Directors`, `Step3Documents`, `Step4ReviewPayment`
- **Pages**:
  - `CTRDashboard` (direct entry dashboard with real-time KPIs, document/payment summaries, quick status chips, filters, full-width table)
  - `CTRApplications` (full register with search, workflow, document, and payment filters)
  - `CTRForm` (new/edit 4-step wizard, Save Draft, validation, dynamic directors, Document Pending handling, isolated dev dummy test toggle, submit/resubmit)
  - `CTRDetails` (full record view, Admin review actions, RAMIS submission recording, Corporate TIN recording, completion, documents, payments, chronological activity history)
  - `CTRDocuments` (independent Document Pending readiness tracker)
  - `CTRPayments` (fee totals, paid/partial/unpaid filtering, receipt tracking)
  - `CTRActivity` (global audit trail with search and role filter)
  - `CTRReports` (live workflow & entity breakdowns + CSV export)
- **Entrypoints**: `src/modules/ctr/index.jsx`, `src/App.jsx` (with `ErrorBoundary` and `CTRSessionGate`), `src/main.jsx`

### Automated Test Suites (Prepared)
- `src/modules/ctr/__tests__/setupTests.js`
- `src/modules/ctr/__tests__/ctr.logic.test.js`
- `src/modules/ctr/__tests__/ctr.service.test.js`
- `src/modules/ctr/__tests__/ctr.ui.test.jsx`

### Existing Repository Isolation
- No modifications were made to `E:\SCBC-AI-JOB-CODE-ERP` or any existing job code project (CRG, CUR, F20, ITFB, ITFC, ITFD, etc.).

---

## 3. Verification Performed vs. Blocked Checks

### Passed Checks (Executed in Sandbox)
Using Node.js v26.14.0 (`verify_ctr.mjs` static audit + pure-logic assertions):
- Valid JSON syntax verified for `package.json`, `firebase.json`, `firestore.indexes.json`, and `vercel.json`.
- Scanned all 53 `.js` / `.jsx` files under `src/`: **0 missing relative imports**.
- All external package imports match declared entries in `package.json`.
- Verified **0 forbidden UI strings** (Unified 35-Module Portal, Firebase technical labels, Spark Free Plan, test UIDs).
- Verified **0 `.env` / `.env.local` secret files** in workspace.
- Verified pure business logic modules directly:
  - Fee calculation (base fee, extra director surcharge, expedited fee, discount cap)
  - Reference formatting & regex validation (`CTR-YYYY-XXXX`)
  - Document readiness summary & anti-fake/anti-placeholder protection
  - `objectPath` & formatting helpers (`formatCurrency`, `formatFileSize`)
  - Form model syncing, Step 1/2/3/4 validation, duplicate director NIC detection, draft vs full submission rules, payment status derivation (`unpaid` / `partial` / `paid`)
  - Workflow transitions & Staff/Admin RBAC (including illegal jump rejection & post-submit edit lock)
  - Search & multi-filter logic (`searchTerm`, `statusFilter`, `docFilter`, `paymentFilter`)

### Blocked / Unexecuted Checks (Not Reported as Passed)
1. **`npm install` (Denied by user permission prompt for unsandboxed execution)**:
   - Because the sandbox has no network access and unsandboxed `npm install` was denied, `node_modules` could not be installed.
   - Consequently, **`npm test` (Vitest + React Testing Library)**, **`npm run build` (Vite production build)**, and **`npm run dev` (live browser/server check)** were **NOT executed** and are **NOT** reported as passed.
   - To complete those locally, run in `D:\CTR`:
     ```bash
     npm install
     npm test
     npm run build
     npm run dev
     ```
2. **Live Firebase Connection Testing**:
   - No CTR Firebase credentials (`.env.local`) are configured in this workspace; live Firestore, Auth, Storage, and Emulator testing have **NOT** been executed.

---

## 4. Unverified Business Requirements (`SOP_CTR.pdf` Access Denied)

Permission to read `E:\Job Codes SOP File\SOP_CTR.pdf` was denied during workspace inspection (and `E:\SCBC-AI-JOB-CODE-ERP\ITFB\package.json` read permission was also denied). Without circumventing those denials, the module was built using the explicit CTR requirements from the prompt and Sri Lanka Corporate Tax Registration defaults.

Please verify these **provisional** definitions centralized in `src/modules/ctr/constants.js` against the official `SOP_CTR.pdf` before production deployment:

1. **Fee Schedule** (`CTR_PROVISIONAL_FEE_SCHEDULE`):
   - Base fees by entity type (currently Private Limited: LKR 15,000; Public Limited: LKR 25,000; Guarantee: LKR 15,000; Foreign Branch: LKR 30,000; Other: LKR 18,000).
   - Included directors count (`2`), extra director fee (`LKR 2,500`), expedited processing fee (`LKR 7,500`), and government filing fee (`0`).
2. **Supporting Document Checklist** (`CTR_DOCUMENT_CHECKLIST`):
   - Currently 4 required items (Certificate of Incorporation, Form 1/Form 20, Articles of Association, Directors' NIC/Passport copies) and 2 optional items (Board Resolution, Proof of Registered Address).
   - Accepted file formats (`PDF`, `JPG`, `PNG`) and max file size (`10 MB`).
3. **Corporate TIN Format & Additional SOP Fields**:
   - Current TIN validation accepts 6–20 alphanumeric/hyphen characters. Confirm exact IRD Corporate TIN length/format, any mandatory tax commencement / accounting period rules, and any additional required fields or approval steps in `SOP_CTR.pdf`.
4. **Reference Format & Exact ITFB/CRG CSS Spacing**:
   - Reference format uses `CTR-YYYY-XXXX`. Since `ITFB/package.json` read was denied, the dark navy & gold layout was faithfully constructed from the explicit UI requirements (plain dark navy background, bottom `city-skyline.svg`, rounded sidebar, gold primary buttons & active nav, colored KPIs, full-width tables, 4-step form, consistent badges).

---

## 5. Future Integration & GitHub Preparation

- Target repository (not pushed): `Kailainathan-Roshani/SCBC-AI-JOB-CODE-ERP`
- Target branch (not modified): `KISHANI`
- Module integration path: `src/modules/ctr/`
- Mount `<CTRModule basePath="/ctr" withLayout={false} />` inside the shared portal router under the shared `AuthProvider` with `portalUser={{ uid, role, displayName }}`.
- Copy `firestore.rules`, `firestore.indexes.json`, and `storage.rules` sections for `ctr_applications`, `ctr_counters`, `ctr_activity`, and `/ctr/{applicationId}/documents/...` into the host Firebase configuration carefully without weakening existing module rules.
