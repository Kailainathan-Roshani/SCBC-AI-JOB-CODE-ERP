# F20 Workflow & Role Matrix

## Status Lifecycle (SOP Section 9)

1. `Draft` — Created by Staff; incomplete data can be saved and edited; can be deleted by owner.
2. `Submitted` — Staff completed required fields & supporting documents and submitted for review.
3. `Under Review` — Admin / Senior Officer opened active review (`Submitted` or `Resubmitted` -> `Under Review`).
4. `Correction Required` — Admin returned record with mandatory review comments; unlocked for Staff owner edits.
5. `Resubmitted` — Staff updated record/documents and resubmitted (`Correction Required` -> `Resubmitted`).
6. `Approved` — Admin verified details and documents and approved the application.
7. `Completed` — Admin marked `Approved` application as completed (`Completed` is final).
8. `Rejected` — Admin rejected application with mandatory reason (`Rejected` is terminal).

## Role & Permission Matrix

| Action | Staff (Owner) | Staff (Non-Owner) | Admin / Senior Officer |
|---|---|---|---|
| Create `Draft` (`F20-YYYY-NNNNN`) | Allowed | N/A | Denied |
| View application & history | Allowed | Denied | Allowed (All) |
| Edit fields & upload/replace/delete docs | Allowed (`Draft`, `Correction Required`) | Denied | Denied |
| Submit (`Draft` -> `Submitted`) | Allowed | Denied | Denied |
| Resubmit (`Correction Required` -> `Resubmitted`) | Allowed | Denied | Denied |
| Delete `Draft` | Allowed | Denied | Denied |
| Start Review (`-> Under Review`) | Denied | Denied | Allowed (`Submitted`, `Resubmitted`) |
| Approve / Return for Correction / Reject | Denied | Denied | Allowed (`Submitted`, `Under Review`, `Resubmitted`) |
| Mark Completed (`Approved` -> `Completed`) | Denied | Denied | Allowed |
| Modify `users/{uid}.role` | Denied | Denied | Denied |
