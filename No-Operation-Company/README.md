# CTFN – No Operation Company Management System

Enterprise corporate web application for preparing, validating, documenting, and submitting **CTFN (No Operation Company)** filings using React, Cloud Firestore, Firebase Storage, and structured PDF generation.

## Key Capabilities

- **Direct Form-First Workflow**: Opens directly onto the CTFN Form with no login, register, dashboard, or left sidebar.
- **Top Horizontal Stepper Navigation**: Eight structured sections (`01. Company Details` through `08. Review & Submit`) with glassmorphism styling, gold completion indicators, cyan active highlights, and responsive horizontal scrolling.
- **Comprehensive Validation**: Required fields, email format, phone numbers, date ordering (`End Date > Start Date`), multi-director records, file types/sizes, and declaration execution.
- **Cloud Firestore & Firebase Storage**: Draft persistence, debounced and section-navigation auto-save without duplicate records, `?draft=` / active ID retrieval on refresh, resumable Firebase Storage uploads with progress tracking, and finalized submissions (`status: "Submitted"`).
- **Corporate PDF Export**: Generates structured multi-table PDF filing statements via `jsPDF` and `jspdf-autotable`.

## Setup

1. Ensure `.env` uses Vite `VITE_FIREBASE_*` keys (see `.env.example`):

```bash
cp .env.example .env
```

2. Publish `firestore.rules` and `storage.rules` in Firebase Console (or via `firebase deploy --only firestore:rules,storage`):
   - **Firestore Database** -> **Rules** -> paste contents of `firestore.rules` -> **Publish**
   - **Storage** -> **Rules** -> paste contents of `storage.rules` -> **Publish** (ensure Firebase Storage is initialized for your bucket)

3. Install dependencies and start the development server:

```bash
npm install
npm run dev
```

4. Run automated tests, lint, and production build verification:

```bash
npm test
npm run lint
npm run build
```

## Security Notes (No-Auth Architecture)

Because this application intentionally operates without user authentication, `firestore.rules` and `storage.rules` enforce:
- No collection/bucket listing (`allow list: if false`) to prevent record enumeration.
- High-entropy document/folder IDs (`>= 16` characters).
- Immutable finalized submissions (`resource.data.status == 'draft'` required for updates).
- Strict file type (`application/pdf`, `image/jpeg`, `image/png`) and size (`<= 10 MB`) constraints in Firebase Storage.

Before production deployment, enable **Firebase App Check** and consider routing final submission writes through a verified Cloud Function.
