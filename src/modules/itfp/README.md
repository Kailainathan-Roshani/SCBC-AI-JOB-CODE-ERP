# ITFP (Individual Tax Filing) Module – SCBC ERP Integration

This module implements the **ITFP – Individual Tax Filing Staff Dashboard** inside the existing SCBC AI JOB CODE ERP (`src/modules/itfp/`), reusing the host ERP's authentication, user roles, routing shell, and Firebase project.

## Module Structure

- `ITFPHost.jsx` & `index.jsx`: In-portal host wrapper (`MemoryRouter` synced to `#/itfp/*`) mounted by `src/App.jsx`.
- `layouts/ITFPLayout.jsx`: Scoped dark charcoal, emerald, and gold ITFP dashboard layout and module navigation.
- `context/ITFPUserContext.jsx` & `components/RoleGuard.jsx`: Reuses authenticated ERP `user` (`staff` / `admin`) without any separate login page.
- `forms/Step1Customer.jsx` – `Step7Review.jsx`: 7-step annual filing wizard with multi-employer support, live gross/tax calculation, debounced auto-save, document uploads, remarks, read-only locking, and Admin-only unlock.
- `pages/`: `ITFPDashboard.jsx`, `Customers.jsx`, `ITFPFilingForm.jsx`, `TaxCalculationsPage.jsx`, `Documents.jsx`, `FilingHistory.jsx`, `Reports.jsx`, `Settings.jsx`.
- `services/firestoreService.js`: Transactional Firestore operations across `itfp_customers`, `itfp_filings`, `itfp_filingKeys`, `itfp_documents`, `itfp_staffNotes`, `itfp_taxRules`, `itfp_auditLogs`, `itfp_systemSettings`, plus Firebase Storage (`itfp/{filingId}/{category}/{file}`).
- `utils/taxCalculator.js`: Integer-cent progressive tax slab calculation per Assessment Year.

## Tax Rule Verification Requirement

Tax rules are stored per Assessment Year in Firestore (`itfp_taxRules/2024_2025`, `itfp_taxRules/2025_2026`, `itfp_taxRules/2026_2027`).
- An **Admin** must navigate to **ITFP → Settings → Assessment Year Tax Rules**, click **Load IRD Statutory Reference** (or enter verified IRD slabs/personal relief), verify against official IRD notices (`https://www.ird.gov.lk/`), set `"verified": true`, and save before filings can be marked `Completed`.
- Unverified rules are clearly flagged in the UI and prevent final completion.

## Local Testing & Build

```bash
# Run ITFP unit tests (Node built-in test runner)
node --test src/modules/itfp/tests/itfp.logic.test.js

# Build full SCBC ERP including ITFP module
npm run build
```

## Deploying Updated Security Rules (When Ready)

```bash
firebase deploy --only firestore:rules,storage
```
