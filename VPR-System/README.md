# VPR System (Visa Purpose Report)

A complete **React + Vite + Firebase (Firestore & Storage)** application for collecting 11-section Visa Purpose Report intakes, reviewing applications, and printing embassy-ready PDF reports — with **zero login** and **zero auth gates**.

## Stack
- React + Vite
- Firebase (`firestore` + `storage` only — no `getAuth()`)
- `react-router-dom`
- `react-icons`
- `date-fns`
- Native React `useState` forms + custom JS validators (`src/lib/validators.js`)
- Browser `window.print()` with `@media print` styling

## Routes
- `/` — Landing page
- `/form` — 11-section VPR Intake Wizard
- `/form/review` — Pre-submission read-only summary
- `/form/success/:code` — Submission confirmation & printable summary
- `/review` — Employee Review Dashboard (search, filter, stats)
- `/review/:id` — Employee Review Detail & status/remarks update
- `/report/:id` — Printable `.report-paper` Visa Purpose Report (Save as PDF via `window.print()`)

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase Environment
Update `.env` with your Firebase web app credentials:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Deploy Firestore & Storage Rules
Open rules (no auth) are included in `firestore.rules` and `storage.rules`.

### 4. Local Development
```bash
npm run dev
```

### 5. Build & Deploy to Firebase Hosting
```bash
npm run build
npx firebase-tools login
npx firebase-tools init hosting
npx firebase-tools deploy
```
`firebase.json` is pre-configured with `public: "dist"` and SPA rewrite `** -> /index.html`.
