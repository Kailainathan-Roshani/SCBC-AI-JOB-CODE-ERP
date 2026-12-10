# SCBC Business Consulting — CUR (Customs Registration) Module

Production-ready **CUR (Customs Registration)** module for the **SCBC Unified 35-Module Internal Staff Portal**, built with React 19, Vite, Bootstrap 5, React Router, Firebase Authentication, Cloud Firestore, and Firebase Storage.

> **Configuration Notice:** Firebase credentials are not pre-connected. Copy `.env.example` to `.env` and populate your Firebase project's `VITE_FIREBASE_*` keys before running live Firebase operations.

## Module Highlights

- **Portal Integration Ready (`src/modules/cur/`)**: Exports `CURRoutes`, `curNavItem` (`code: 'CUR'`, `label: 'Customs Registration'`, `path: '/cur'`, `roles: ['staff', 'admin']`), `curSubNavItems`, and `useCURUser` (adapter to `useAuth()`).
- **No Demo / No Mock Code**: Uses genuine Firebase Authentication, `users/{uid}` role profiles, Cloud Firestore, and Firebase Storage only. Empty database displays a genuine empty state; all counts come from live Firestore snapshots.
- **Five-Step Application Wizard (`/cur/new`, `/cur/edit/:id`)**:
  1. **Applicant & Business Details**: Applicant Type, Business / Company Name, BR / PV Number (trimmed & uppercased), Registered Address, Sri Lankan District, Contact Number, Email, Registration Type (`Importer`, `Exporter`, `Both Importer & Exporter`), Nature of Goods.
  2. **Proprietor / Directors Details**: Dynamic add/remove rows (min 1) with strict old NIC (`9 digits + V/X`), new NIC (`12 digits`), Passport (`6-15 alphanumeric`), and malformed-NIC rejection (e.g. `8 digits + V`).
  3. **Tax & Commercial Bank Details**: TIN Number, optional VAT Number, Bank Name, Branch Name, Account Number (6-20 digits), Account Type.
  4. **Supporting Documents**: Individual uploaders for all 7 CUR document categories (including conditional `Form 1 / Form 20` for Private Limited Company and `VAT Certificate` when VAT is entered), MIME + extension + 10 MB limits, upload progress, preview modal, download, zero-data-loss replacement, and deletion.
  5. **Fee & Payment Tracking**: Government / Customs Fee, SCBC Service Fee, auto-calculated Total Amount (LKR), Payment Status (`Unpaid`, `Partial`, `Paid`), and mandatory Payment Date + Receipt / Reference Number when `Partial` or `Paid`.
- **Exact 7-Status SOP v1.1 Lifecycle**:
  - `Draft` -> `Pending Verification` -> `Correction Required` / `Ready for Customs Submission` -> `Submitted to Customs` -> `Pending Customs Approval` -> `Completed`
- **Role-Based Access & Admin Review Architecture**:
  - **Staff**: Create, save/edit own `Draft` and `Correction Required` applications, manage documents while editable, submit/resubmit, update Customs tracking references and final Customs Registration Number, and view own application & activity history.
  - **Admin / Senior Officer**: Architecture and security rules ready for genuine `users/{uid}.role === 'admin'` users to view all applications, review `Pending Verification` applications, approve or request corrections with mandatory remarks, and view all audit activity.
- **Immutable Audit Trail (`cur_activity`)**: Append-only activity history recording all 12 SOP v1.1 actions atomically with application writes.

## Folder Structure

```text
CUR/
├── docs/
│   ├── DATA_SCHEMA.md
│   └── INTEGRATION.md
├── src/
│   ├── context/
│   │   └── AuthContext.jsx          # Reference portal auth context reading users/{uid}
│   ├── layouts/
│   │   └── MainLayout.jsx           # Reference portal layout shell with <Outlet />
│   ├── modules/
│   │   └── cur/                     # Drop-in Unified Portal module
│   │       ├── __tests__/
│   │       │   └── cur.logic.test.js
│   │       ├── components/          # Field, DynamicList, DocumentUploader, Panels, Badges
│   │       ├── form/                # Step1ApplicantBusiness .. Step5FeePayment
│   │       ├── hooks/               # useCURUser, useCURApplications, useCURApplication, useCURActivity
│   │       ├── pages/               # CURDashboard, CURForm, CURView, CURActivity
│   │       ├── services/            # curService.js, documentReplacement.js
│   │       ├── utils/               # validation.js, workflow.js, fees.js, formModel.js, reference.js, objectPath.js, format.js
│   │       ├── constants.js
│   │       └── index.jsx            # CURRoutes, curNavItem, curSubNavItems
│   ├── styles/
│   │   └── cur-theme.css
│   ├── App.jsx
│   ├── firebase.js                  # Env-only Firebase SDK initialization
│   └── main.jsx
├── .env.example
├── .gitignore
├── firebase.json
├── firestore.indexes.json
├── firestore.rules
├── firestore.rules.test.mjs
├── index.html
├── package.json
├── storage.rules
├── storage.rules.test.mjs
└── vite.config.js
```

## Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in all six values from **Firebase Console > Project Settings > General > Your apps**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

3. **Provision Staff/Admin profiles in Firestore**:
   Client writes to `users/{uid}` are blocked by `firestore.rules`. Create user profile documents via Firebase Console or Admin SDK:
   ```json
   {
     "role": "staff",
     "displayName": "Staff Full Name",
     "active": true
   }
   ```
   Use `"role": "admin"` for Admin / Senior Officers.

4. **Deploy Security Rules & Composite Indexes**:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

## Commands

```bash
# Start development server (requires .env for Firebase connection)
npm run dev

# Run unit tests (validation, NIC/passport, fees, workflow, reference generator, zero-data-loss replacement)
npm test

# Run production Vite build
npm run build

# Run Firebase Emulator security rules tests (requires Java 17+ and Firebase Emulators)
npm run test:rules
```

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for Unified Portal mounting instructions and [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) for the complete database and security schema.
