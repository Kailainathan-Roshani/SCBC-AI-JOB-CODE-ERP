# Integrating F20 into the SCBC Unified 35-Module Portal

`src/module.jsx` exports `<F20Routes />`, `f20NavItem`, and `f20SubNavItems` for drop-in integration inside the Unified 35-Module Portal's `<MainLayout>` and `<Outlet />`.

## Integration Steps

1. **Copy Module Code**: Place the F20 `src/` folders (excluding `src/dev/`, `src/main.jsx`, `src/App.jsx`, and `src/layouts/PortalLayout.jsx`) into your portal (e.g., `src/modules/f20/`).
2. **Connect Existing Firebase Init**: Point `src/firebase/firebase.js` imports inside `f20Service.js` to your portal's shared `{ auth, db, storage }` module. Do not create a duplicate Firebase app instance.
3. **Connect Existing Portal Auth**: Point `src/hooks/useF20User.js` and `src/components/RoleGuard.jsx` to your portal's shared `useAuth()` hook returning `{ user, role, profile, loading }`.
4. **Mount Routes**:
   ```jsx
   import { F20Routes } from './modules/f20/module.jsx';

   <Route element={<MainLayout />}>
     <Route path="/f20/*" element={<F20Routes />} />
   </Route>
   ```
5. **Register Sidebar Navigation**:
   ```js
   import { f20NavItem, f20SubNavItems } from './modules/f20/module.jsx';
   // f20NavItem = { code: 'F20', label: 'F20 – Internal Operational Workflow', path: '/f20', roles: ['staff', 'admin'] }
   ```
6. **Merge Rules & Indexes**: Merge the rules from `firestore.rules`, `storage.rules`, and `firestore.indexes.json` into your portal's deployment files without overwriting existing module rules, then run:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
