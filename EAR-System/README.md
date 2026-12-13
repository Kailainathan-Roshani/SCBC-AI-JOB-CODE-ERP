# EAR – External Audit Report

Digitized External Audit Report web application for Sri Lankan audit firms, built with **React 18 + Vite + TypeScript + Firebase**.

Compliant with the **Companies Act No. 07 of 2007 (Section 163)** and **Sri Lanka Auditing Standard SLAuS 700 (Revised)**.

---

## Features

- **9-Step Wizard (56 Fields)** with per-step Zod validation (`react-hook-form` + `zod`), draft saving at any step, and real-time computed financial totals (`Net Profit` and `Total Equity`).
- **Auto-Generated EAR References** (`EAR-YYYY-####`) via atomic Firestore transactions on `/ear_counters/{year}`.
- **Auto-Filled Auditor Profile** (Section 3) from the signed-in Firebase user's `/users/{uid}` document.
- **File Uploads stored in Firestore** (free Spark plan, no Firebase Storage / card needed) for statutory PDFs, supporting Excel schedules (max 10 MB/file), and auditor PNG signature (`react-signature-canvas`).
- **Role-Based Access Control** (`auditor`, `senior_auditor`, `admin`) enforced in both UI route guards and `firestore.rules` / `storage.rules`.
- **Real-Time Dashboard & Registry** using Firestore `onSnapshot` listeners.
- **Printable Statutory Report** (`/ear/:id/print`) using `.report-paper` and `react-to-print`.
- **Admin Consoles** for `/master_data` lookup lists and `/users` role/profile management.

---

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, `react-router-dom` v6
- **State:** React Context + `useReducer` (`AuthContext`, `EarContext`)
- **Forms & Validation:** `react-hook-form`, `zod`
- **Backend:** Firebase Auth, Cloud Firestore, Cloud Storage, Firebase Hosting
- **Print & Signature:** `react-to-print`, `react-signature-canvas`, `react-icons`
- **Styling:** Semantic JSX classes ready for the external plain CSS theme (no Tailwind or generated CSS included)

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase project settings:

```bash
cp .env.example .env
```

Required variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### 3. Deploy Firestore & Storage Security Rules

```bash
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules,storage
```

### 4. Provision Initial Admin User

1. Create a user with Email/Password in **Firebase Console → Authentication**.
2. Copy the user's `uid` and create a document at `/users/{uid}` in Firestore:

```json
{
  "name": "Senior Partner",
  "email": "admin@firm.lk",
  "role": "admin",
  "caMembershipNo": "FCA 1234",
  "firmName": "Lanka Audit Associates",
  "firmAddress": "Colombo 02, Sri Lanka",
  "phone": "+94 11 234 5678"
}
```

### 5. Add CSS Theme Files

Place your CSS theme files inside `src/styles/` and import them in `src/main.tsx`.

### 6. Run Development Server & Production Build

```bash
npm run dev
npm run build
```

### 7. Deploy to Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```
