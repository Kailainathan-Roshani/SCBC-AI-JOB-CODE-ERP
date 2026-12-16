export const EXPECTED_PROJECT_ID = "scbc-itfc-76240";

export const FORBIDDEN_PROJECT_IDS = ["crg", "cur", "f20", "itfb"];

export const COLLECTIONS = Object.freeze({
  APPLICATIONS: "itfc_demo_applications",
  ACTIVITY: "itfc_demo_activity",
  REGISTRY_KEYS: "itfc_demo_registryKeys",
  COUNTERS: "counters",
});

export function getCounterDocId(year = new Date().getFullYear()) {
  return `itfc_demo_${year}`;
}

export const PAYMENT_STATUSES = Object.freeze([
  "Unpaid",
  "Paid",
  "Partial",
  "Waived",
]);

export const PAYMENT_METHODS = Object.freeze([
  "Cash",
  "Bank Transfer",
  "Card",
  "Cheque",
  "Online",
  "N/A",
]);

export const ACTIVITY_ACTIONS = Object.freeze({
  APPLICATION_CREATED: "APPLICATION_CREATED",
  DRAFT_SAVED: "DRAFT_SAVED",
  DRAFT_UPDATED: "DRAFT_UPDATED",
  DRAFT_DELETED: "DRAFT_DELETED",
  APPLICATION_SUBMITTED: "APPLICATION_SUBMITTED",
  APPLICATION_RESUBMITTED: "APPLICATION_RESUBMITTED",
  REVIEW_APPROVED: "REVIEW_APPROVED",
  CORRECTION_REQUESTED: "CORRECTION_REQUESTED",
  PAYMENT_UPDATED: "PAYMENT_UPDATED",
  RAMIS_SUBMITTED: "RAMIS_SUBMITTED",
  APPLICATION_COMPLETED: "APPLICATION_COMPLETED",
});

