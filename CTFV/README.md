# CTFV – VAT Company Management System

A complete React.js + Firebase (Cloud Firestore & Firebase Storage) VAT Company Management System designed for Sri Lankan VAT compliance and multi-company management.

## Architecture

- **Dashboard**: Real-time Firestore summary metrics (10 KPI cards), 5 interactive Recharts visualizations, quick access shortcuts, recent transactions, company activity timeline, pending VAT returns, upcoming payment deadlines, and recent documents.
- **8 Management Modules**:
  1. **Company Management** (`companies`)
  2. **Client Management** (`clients`)
  3. **VAT Registration** (`vatRegistrations` + VAT certificate upload)
  4. **Sales Management** (`sales` + invoice PDF export & file upload)
  5. **Purchase Management** (`purchases` + Input VAT eligibility & invoice upload)
  6. **VAT Calculation** (`vatCalculations` + configurable Sri Lankan VAT rates in `vatSettings`)
  7. **VAT Return & Payment** (`vatReturns`, `vatPayments`, upcoming deadlines)
  8. **Reports & Documents** (`documents` + PDF / Excel `.xlsx` / CSV exports & Firebase Storage repository)

## Setup & Configuration

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Firebase environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase Web App credentials (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`).
   - If your Firestore / Storage rules require `request.auth != null`, enable Anonymous Authentication in Firebase Console (or use your authorized session provider) and set `VITE_FIREBASE_USE_ANON_AUTH=true`.
3. Deploy the included security rules (`firestore.rules` and `storage.rules`) to your Firebase project:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
4. Run locally:
   ```bash
   npm run dev
   ```
5. Run automated tests & production build:
   ```bash
   npm test
   npm run build
   ```
