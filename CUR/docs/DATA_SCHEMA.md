# CUR Firestore & Storage Schema (SOP v1.1)

## Firestore Collections

| Path | Access | Purpose |
|---|---|---|
| `users/{uid}` | Read own only; writes blocked from client | Portal user profile (`role: 'staff' \| 'admin'`, `displayName`, `active`) |
| `counters/cur_applications` | Staff create/increment transactionally | Atomic `{ year, value }` sequence generator for `CUR-YYYY-XXXX` |
| `cur_applications/{applicationId}` | Staff owner + Admin read | Primary CUR application document |
| `cur_activity/{activityId}` | Append-only; Staff reads own `ownerUid`, Admin reads all | Immutable audit log for every creation, update, document change, and status transition |

## `cur_applications/{applicationId}` Fields

```text
referenceNo, status, createdBy, createdByName, createdAt, updatedAt, updatedBy, submittedAt, resubmittedAt
applicantDetails:     { applicantType, businessName, brPvNumber, registeredAddress, district, contactNumber, email, registrationType, natureOfGoods }
proprietorsDirectors: [ { fullName, nicPassport, designation, residentialAddress, contactNumber } ]
taxBankDetails:       { tinNumber, vatNumber, bankName, branchName, accountNumber, accountType }
documents:            { businessRegistration, form1Or20, nicPassport, tinCertificate, vatCertificate, bankConfirmation, addressProof }
fees:                 { governmentFee, serviceFee, total }
payment:              { status: 'Unpaid' | 'Partial' | 'Paid', date, receiptNo }
review:               { reviewedBy, reviewedByName, reviewedAt, remarks }
customsTracking:      { submissionRef, submittedDate, pendingApprovalRemarks, pendingApprovalAt, customsRegNo, completionDate }
```

## `cur_activity/{activityId}` Fields

```text
applicationId, referenceNo, ownerUid, action, fromStatus, toStatus, remarks, performedBy, performedByName, performedByRole, timestamp
```

Supported `action` enum values:
- `APPLICATION_CREATED`
- `APPLICATION_UPDATED`
- `DOCUMENT_UPLOADED`
- `DOCUMENT_REPLACED`
- `DOCUMENT_DELETED`
- `SUBMITTED_FOR_VERIFICATION`
- `CORRECTION_REQUESTED`
- `RESUBMITTED_FOR_VERIFICATION`
- `APPROVED_FOR_CUSTOMS`
- `SUBMITTED_TO_CUSTOMS`
- `MARKED_PENDING_APPROVAL`
- `APPLICATION_COMPLETED`

## Firebase Storage Path & Zero-Data-Loss Replacement

- Path: `cur_documents/{applicationId}/{documentKey}/{timestamp}_{sanitizedFileName}`
- Allowed `documentKey` values: `businessRegistration`, `form1Or20`, `nicPassport`, `tinCertificate`, `vatCertificate`, `bankConfirmation`, `addressProof`
- Allowed formats: `.pdf`, `.jpg`, `.jpeg`, `.png` (`application/pdf`, `image/jpeg`, `image/png`), max `10 MB` per file.
- Replacement sequence:
  1. Upload new file to unique path (old file untouched).
  2. Wait for upload completion and `getDownloadURL`.
  3. Update Firestore metadata and write `DOCUMENT_REPLACED` in `cur_activity`.
  4. Delete old storage object only after Firestore update succeeds (if old-object deletion fails, preserve new state and surface a cleanup warning).

## Seven-Status Workflow Transitions

| From | To | Permitted Role | Action Logged |
|---|---|---|---|
| `(new)` | `Draft` | Staff (owner) | `APPLICATION_CREATED` |
| `Draft` | `Pending Verification` | Staff (owner) | `SUBMITTED_FOR_VERIFICATION` |
| `Pending Verification` | `Correction Required` | Admin | `CORRECTION_REQUESTED` |
| `Correction Required` | `Pending Verification` | Staff (owner) | `RESUBMITTED_FOR_VERIFICATION` |
| `Pending Verification` | `Ready for Customs Submission` | Admin | `APPROVED_FOR_CUSTOMS` |
| `Ready for Customs Submission` | `Submitted to Customs` | Staff (owner) | `SUBMITTED_TO_CUSTOMS` |
| `Submitted to Customs` | `Pending Customs Approval` | Staff (owner) | `MARKED_PENDING_APPROVAL` |
| `Pending Customs Approval` | `Completed` | Staff (owner) | `APPLICATION_COMPLETED` |
