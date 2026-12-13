# CUR – Customs Registration System
React + Vite + Firebase (Firestore + Storage). One dashboard, no login page, no admin panel.
Theme: `src/css/crp-theme.css` + `src/css/lpr.css` (unchanged) + small `cur.css`.

## Run
1. `npm install`
2. Copy `.env.example` → `.env` and fill your Firebase web-app keys.
3. Firebase console → Authentication → Sign-in method → enable **Anonymous** (silent session, no login UI).
4. Create Firestore + Storage, then paste `firestore.rules` and `storage.rules` into their Rules tabs.
5. `npm run dev`  (build: `npm run build`)

Collection: `cur_applications` · Storage: `cur_documents/{applicationId}/`
Divisional Secretariat has suggestions for Trincomalee, Colombo, Gampaha, Kandy (extend `DS` in `src/data.js`).
