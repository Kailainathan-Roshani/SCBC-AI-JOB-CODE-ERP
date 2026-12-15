# LPL – Loan Proposal

Single-dashboard Loan Proposal system (React + Vite + Firebase Firestore/Storage).
Theme: CRP/LPR dark theme (`src/styles/crp-theme.css` + `src/styles/lpr.css` – used unchanged; LPL extras in `lpl.css`).

## Run
```bash
npm install
cp .env.example .env     # fill in Firebase keys
npm run dev
```
Build: `npm run build` (output in `dist/`).

## Firebase
- Firestore collection: `lpl_proposals` (counters in `lpl_counters/proposals`)
- Storage folder: `lpl_documents/{proposalId}/`
- Rules samples: `firestore.rules`, `storage.rules` (publish via Firebase console / CLI)
- Status changes are done by the Main System (update `status` field) — dashboard counts update live.
- "Prepared By" auto-fills from `?user=Name` in the URL or `localStorage.lpl_user`.
