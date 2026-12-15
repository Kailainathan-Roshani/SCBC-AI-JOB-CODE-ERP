# F20 – Internal Operational Workflow Module
### SCBC Business Consulting | Unified 35-Module Internal Staff Portal

Independent, production-ready React + Vite + Bootstrap 5 + Firebase application implementing the **F20 Internal Operational Workflow SOP (Version 1.0 – Draft)**. Designed to run standalone during development and plug cleanly into the **SCBC Unified 35-Module Portal**.

## Implemented Features (SOP-Aligned)

- **Dashboard (`/f20`)**: Real-time KPI cards across SOP statuses (`Draft`, `Submitted`, `Under Review`, `Correction Required`, `Approved`, `Completed`), pending review queue, recent applications table with search and status filtering, and recent activity feed.
- **4-Step Application Wizard (`/f20/new`, `/f20/:id/edit`)**:
  1. **Client Information**: Full name, contact number, email, residential/business address, optional NIC/Passport/ID, optional service reference, plus active duplicate detection warning.
  2. **F20 Operational Details**: Request title, operational category, priority (`Normal`, `High`, `Urgent`), optional target date, operational summary, and internal staff notes.
  3. **Supporting Documents**: Upload, preview modal, download, replace, and remove across `Primary Supporting Documents`, `Client Identification / Authorization`, and `Correspondence & Additional Files` (PDF/JPG/PNG, max 10 MB).
  4. **Completeness Check & Submit**: Full summary review before submitting (`Draft` -> `Submitted`, or `Correction Required` -> `Resubmitted`).
- **Application Management & Queues**:
  - `/f20/applications` (All Applications), `/f20/reviews` (Submitted / Under Review / Resubmitted), `/f20/corrections` (Corrections Required), `/f20/approved` (Approved & Completed).
- **Administrative Review & Completion (`/f20/:id`)**:
  - Admin / Senior Officer can start review (`Under Review`), verify details & documents, **Approve** (`Approved`), **Return for Correction** (`Correction Required` with mandatory comments), **Reject** (`Rejected` with mandatory reason), and mark **Completed** (`Completed`).
- **Document Management (`/f20/documents`)**: Centralized searchable document browser with inline preview and download.
- **Immutable Activity History (`/f20/activity` & per-application timeline)**: Logs creation, updates, document changes, submissions, reviews, corrections, resubmissions, approvals, rejections, and completions.
- **Operational Reports (`/f20/reports`)**: Status distribution, category/document summary, staff workload (Admin), date/status filtering, and CSV export.
- **Security Rules (`firestore.rules`, `storage.rules`)**: Ownership checks, role checks via `users/{uid}.role`, state-machine transition guards, immutable history/activity logs, and Storage MIME/size/status checks.

> **Important SOP Scope Note:** Per SOP Section 15, this module does **not** invent unconfirmed government statutory forms, external portal submissions, or fee/payment schedules. All workflow statuses and fields strictly reflect the approved internal operational workflow in the provided SOP.

## Folder Structure

```
f20/
├─ docs/
│  ├─ DATABASE_SCHEMA.md
│  ├─ INTEGRATION.md
│  ├─ TEST_REPORT.md
│  └─ WORKFLOW.md
├─ src/
│  ├─ components/
│  │  ├─ form/            Step1Client.jsx .. Step4ReviewSubmit.jsx
│  │  └─ ...              Field, StatusBadge, KpiCards, StepIndicator, DocumentUploader, DocumentPreviewModal, ReviewPanel, ActivityTimeline, RoleGuard
│  ├─ constants/          f20Constants.js
│  ├─ context/            AuthContext.jsx
│  ├─ dev/                devDemoStore.js (DEV-only local preview)
│  ├─ firebase/           firebase.js
│  ├─ hooks/              useF20User.js, useF20Applications.js, useF20Application.js, useF20Activity.js
│  ├─ layouts/            PortalLayout.jsx
│  ├─ pages/              F20Dashboard, F20Applications, F20Form, F20Details, F20Documents, F20Activity, F20Reports, F20Settings
│  ├─ services/           f20Service.js
│  ├─ styles/             f20-theme.css
│  ├─ tests/              f20.logic.test.js
│  ├─ utils/              workflow.js, validation.js, formModel.js, format.js, objectPath.js
│  ├─ App.jsx
│  ├─ main.jsx
│  └─ module.jsx          F20Routes, f20NavItem, f20SubNavItems
├─ .env.example
├─ .gitignore
├─ firebase.json
├─ firestore.indexes.json
├─ firestore.rules
├─ firestore.rules.test.mjs
├─ storage.rules
├─ storage.rules.test.mjs
├─ index.html
├─ package.json
└─ vite.config.js
```

## Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure Firebase environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_APP_ID` from Firebase Console.
3. **Provision user roles in Firestore**:
   Create `users/{uid}` documents via Admin SDK or Firebase Console (client writes are blocked):
   ```json
   { "role": "staff", "displayName": "Staff Name", "active": true }
   ```
   Use `"role": "admin"` for Admin / Senior Officer users.
4. **Deploy security rules & indexes**:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

## Commands

```bash
npm run dev         # Starts local dev preview (opens /f20 directly in DEV Preview Mode if not signed in)
npm test            # Runs F20 logic, workflow, validation, and permission unit tests
npm run build       # Production Vite build (dev preview code is excluded when import.meta.env.DEV is false)
npm run test:rules  # Runs Firestore + Storage emulator security tests (requires Java + Firebase Emulators)
```

See [docs/INTEGRATION.md](docs/INTEGRATION.md), [docs/WORKFLOW.md](docs/WORKFLOW.md), [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md), and [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for detailed documentation.
