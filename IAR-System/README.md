# IAR Sub System (React + Firebase Spark Free Plan)

Internal Audit & Review (IAR) Sub System built with React.js, Cloud Firestore (Spark Free Plan only), and client-side PDF generation (`jsPDF` + `jspdf-autotable`).

## Free Plan Compliance
- Uses **Firebase Spark Plan (Free Plan)** with **Cloud Firestore only**.
- **No** Firebase Storage billing, **no** Blaze plan, **no** paid third-party services.
- **No** separate login page, admin panel, or user management.
- Optional Supporting Documents & Evidence use free-plan-compatible document references, free cloud share links (Google Drive / OneDrive), or small inline file metadata (up to 150 KB).

## Setup & Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Firebase Spark project (optional — works immediately in Local Demo Mode without `.env`):
   - Copy `.env.example` to `.env` and fill in your Firebase Web App config (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, etc.).
   - Enable **Cloud Firestore** (in Spark Free Plan) in your Firebase Console and apply `firestore.rules`.
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
