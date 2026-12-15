# Society Audit Report Portal — SAR Sub System

React.js (Vite) + Firebase Cloud Firestore (Spark Free Plan) portal for managing Society Audit Reports with automatic Local Demo Mode fallback and client-side PDF generation (`jsPDF` + `jspdf-autotable`).

## Features

- **Spark Free Plan Only**: Uses only Cloud Firestore (`sar_requests` collection) with automatic `localStorage` Demo Mode fallback when `.env` is unconfigured. No Firebase Storage, no Firebase Auth, no paid billing.
- **Dashboard**: 5 live status stat cards (`Total Requests`, `Pending`, `In Progress`, `Completed`, `Rejected`), real-time stream table, search across Reference ID, Client ID, Society Name, Registration No., NIC, Audit Type, and Opinion, status filtering, inline status workflow updates, PDF preview/download, edit, and delete.
- **8-Section Multi-Step Form**:
  1. Society Information (auto `CLI-YYYY-XXXXXX`, NIC auto-uppercase, phone & email validation)
  2. Audit Request (auto `SAR-YYYY-XXXXXX`, date range checks, supporting doc attachment)
  3. Audit Checklist (repeatable rows, conditional remarks validation, evidence attachment)
  4. Audit Observations (repeatable rows, live Total Financial Impact in LKR)
  5. Recommendations (repeatable rows, target date >= Audit Period From)
  6. Final Audit Report (overall opinion, report date auto `YYYY-MM-DD`, auditor credentials)
  7. Documents (6 categories, <= 150 KB inline files / <= 650 KB total inline quota meter / free cloud links / doc refs)
  8. Review & Submit + PDF Preview & Download

## Quick Start

```bash
npm install
npm run dev
```

To connect a Firebase Spark Free Plan project:
1. Copy `.env.example` to `.env` and fill in your Firebase Web App config values.
2. Deploy `firestore.rules` to your Cloud Firestore database.
