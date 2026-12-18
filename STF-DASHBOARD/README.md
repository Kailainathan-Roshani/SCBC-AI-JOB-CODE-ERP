# STF – SSCL Filing Staff Dashboard (Job Code: No. 20)

Internal Staff Management Dashboard for Sri Lankan **Social Security Contribution Levy (SSCL)** company filings (**Income Tax Division**).

## Tech Stack
- React.js 19 + Vite 6 + React Router 7
- Firebase Firestore & Firebase Storage SDK (`firebase`)
- Lucide React Icons (`lucide-react`)
- Custom CSS3 Design System (`src/styles/*`)

## Setup & Running Locally
```bash
npm install
npm run dev
```

To build for production:
```bash
npm run build
```

To run calculation & validation tests:
```bash
node --test tests/sscl.test.mjs
```

## Firebase Configuration (Spark / Free Plan)
1. Copy `.env.example` to `.env` and fill in your Firebase Web App keys (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, etc.). Never commit `.env`.
2. When `.env` is not yet configured, the application runs with **Local IndexedDB Persistence** so every module works across page refreshes without faking a Firebase connection.
3. **Firebase Storage on Spark Plan**: Newer Firebase Spark projects may not include Storage without upgrading to Blaze. Keep `VITE_FIREBASE_ENABLE_STORAGE=false` unless your Spark project has an active Storage bucket. When disabled, uploads are persisted in Local IndexedDB (`Local Development Storage`) and clearly labelled as not uploaded to Firebase Storage.

## Security Limitations (No-Login Architecture)
- This application uses a manual **Staff Identity** selector (no login page or password authentication) as requested for internal operational tracking (`Created By`, `Assigned To`, `Uploaded By`, `Updated By`).
- Manual staff selection is **operational attribution**, not user authentication.
- Client-side audit logs are **not tamper-proof** without authenticated server-side enforcement.
- `firestore.rules` and `storage.rules` deny public read/write access by default (`allow read, write: if false;`) and must only be opened with verified Firebase Authentication claims before shared production deployment.
