# F20 Test & Build Verification Report

This file documents the test suites included with F20. Only results from actual command executions in the final delivery report should be cited as verified.

## Automated Suites

1. **Unit & Workflow Logic Suite (`npm test` -> `src/tests/f20.logic.test.js`)**:
   - Empty form defaults and payload sanitization
   - SOP Section 9 status list and allowed transition map
   - Role & ownership permissions (`staff` vs `admin`)
   - Review comment validation and completion transitions
   - Step-by-step and full submission validation
   - File MIME, size, and empty-file validation
   - Duplicate application detection
   - Immutable object path helpers

2. **Firebase Security Rules Suites (`npm run test:rules`)**:
   - `firestore.rules.test.mjs`: Unauthenticated denial, staff ownership isolation, admin full visibility, full status lifecycle enforcement, role self-escalation prevention, immutable history.
   - `storage.rules.test.mjs`: Storage ownership, status lock (`Draft` / `Correction Required` only), category whitelist, MIME and 10 MB size limit.

3. **Production Bundle (`npm run build`)**:
   - Verifies Vite production bundling with `import.meta.env.DEV === false` (dev preview store excluded from production output).
