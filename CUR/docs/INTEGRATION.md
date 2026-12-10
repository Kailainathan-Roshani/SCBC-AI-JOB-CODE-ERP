# Integrating CUR into the SCBC Unified 35-Module Portal

The CUR module is self-contained inside `src/modules/cur/` and requires **no duplicate login page, registration page, logout button, layout shell, or duplicate Firebase initialization**.

## Required Integration Steps

1. **Copy the module folder**:
   Copy `src/modules/cur/` into your Unified Portal at `src/modules/cur/`.

2. **Verify shared Portal imports**:
   - `src/modules/cur/services/curService.js` imports `{ db, storage }` from `../../../firebase.js`.
   - `src/modules/cur/hooks/useCURUser.js` imports `{ useAuth }` from `../../../context/AuthContext.jsx`.
   - `src/modules/cur/components/RoleGuard.jsx` imports `{ useAuth }` from `../../../context/AuthContext.jsx` and `{ isFirebaseConfigured, missingFirebaseKeys }` from `../../../firebase.js`.
   Adjust those relative paths only if your portal places `firebase.js` or `AuthContext.jsx` at a different depth.

3. **Mount `CURRoutes` inside `MainLayout`**:
   ```jsx
   import { CURRoutes } from './modules/cur';

   <Route element={<MainLayout />}>
     <Route path="/cur/*" element={<CURRoutes />} />
   </Route>
   ```
   Exposed routes:
   - `/cur` — Dashboard (KPI cards, search, status & registration-type filters, applications table)
   - `/cur/new` — Create new 5-step CUR application (`staff` only)
   - `/cur/edit/:id` — Edit own `Draft` or `Correction Required` application (`staff` only)
   - `/cur/view/:id` — View full application, documents, tracking, review panel (when `admin` & `Pending Verification`), and activity timeline
   - `/cur/activity` — Append-only `cur_activity` browser scoped by user role

4. **Register Sidebar Navigation**:
   ```js
   import { curNavItem, curSubNavItems } from './modules/cur';

   // curNavItem:
   // { code: 'CUR', label: 'Customs Registration', path: '/cur', roles: ['staff', 'admin'] }
   ```

5. **Include Styling**:
   Import `src/styles/cur-theme.css` (or map `.cur-shell` classes to your Unified Portal Bootstrap 5 theme).

6. **Merge Firebase Rules & Indexes (Do NOT overwrite other modules)**:
   - Merge the `counters/cur_applications`, `cur_applications`, and `cur_activity` match blocks from `firestore.rules` into your portal's `firestore.rules`.
   - Merge the `/cur_documents/{applicationId}/{documentKey}/{fileName}` match block from `storage.rules` into your portal's `storage.rules`.
   - Merge the 4 composite indexes from `firestore.indexes.json` into your portal's `firestore.indexes.json`.
   - Deploy:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes,storage
     ```

## Temporary Standalone Staff Authentication (Pre-Integration Only)

While testing CUR independently before integrating into the Unified 35-Module Portal, this repository includes **temporary standalone Firebase Email/Password authentication** restricted to genuine active Staff accounts (`users/{uid}` with `role === "staff"` and `active === true`):

- `src/auth/standaloneAuth.js` — Feature toggle and `users/{uid}` Staff validation helper
- `src/components/TemporaryStaffLogin.jsx` — Temporary Staff Email/Password sign-in form
- `src/components/StandaloneAuthGate.jsx` — Route wrapper gating access until active Staff sign-in succeeds
- `src/context/AuthContext.jsx`, `src/layouts/MainLayout.jsx`, `src/App.jsx` — Temporary `signIn` / `signOut` wiring in the host shell

### How to Disable Standalone Auth During Integration

1. **Recommended (Unified Portal integration)**: Copy only `src/modules/cur/` into the Unified Portal. Because `src/modules/cur/` depends solely on the portal's `useAuth()` (`src/context/AuthContext.jsx`) and `src/firebase.js`, the temporary standalone login files outside `src/modules/cur/` are not carried over.
2. **In this standalone repository**:
   - Set `VITE_STANDALONE_AUTH=false` in `.env`, **or**
   - Change `STANDALONE_AUTH_DEFAULT` to `false` in `src/auth/standaloneAuth.js`, **or**
   - Remove `<StandaloneAuthGate>` from `src/App.jsx` and the temporary `signIn` / `signOut` helpers from `src/context/AuthContext.jsx` and `src/layouts/MainLayout.jsx`.
