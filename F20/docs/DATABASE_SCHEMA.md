# F20 Firestore & Storage Schema

## Firestore Collections

- **`users/{uid}`**: `{ role: 'staff' | 'admin', displayName: string, active: boolean }` (read own only; writes blocked from client).
- **`counters/f20_{YYYY}`**: `{ value: number }` (incremented transactionally by staff for `F20-YYYY-NNNNN`).
- **`f20_applications/{appId}`**:
  - `refNo`, `status`, `createdBy`, `createdByName`, `createdAt`, `updatedAt`, `updatedBy`
  - `submittedAt`, `resubmittedAt`
  - `client`: `{ fullName, contactNumber, email, address, identificationNo, serviceReference }`
  - `f20Details`: `{ requestTitle, serviceCategory, priority, targetDate, description, internalNotes }`
  - `documents`: `{ supportingFiles: [...], clientIdentification: [...], correspondence: [...] }`
  - `review`: `{ reviewedBy, reviewedByName, reviewedAt, comments }`
  - `completedBy`, `completedByName`, `completedAt`, `completionNote`
- **`f20_applications/{appId}/history/{historyId}`** *(append-only)*:
  `{ action, fromStatus, toStatus, comment, by, byName, byRole, at }`
- **`f20_activity/{activityId}`** *(append-only)*:
  `{ appId, refNo, ownerUid, actorUid, actorName, actorRole, action, fromStatus, toStatus, comment, at }`

## Firebase Storage Paths

- `f20/{appId}/{category}/{timestamp}_{sanitizedFileName}`
- Allowed categories: `supportingFiles`, `clientIdentification`, `correspondence`
- Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png` (max `10 MB`)
