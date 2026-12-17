// Seed tax rules. These are PROVISIONAL (verified:false) - compiled from secondary sources
// (CMA Sri Lanka rate sheet, KPMG Sri Lanka alerts on Inland Revenue (Amendment) Act No. 2 of 2025).
// Staff must confirm against the official IRD notice and tick "Mark verified" in Settings.
// Until verified, calculations are shown as DRAFT and filing completion is blocked.
const M = 100; // rupees -> cents
export const SEED_RULES = {
  '2025-2026': {
    assessmentYear: '2025/2026', effectiveFrom: '2025-04-01',
    personalReliefCents: 1800000 * M,
    slabs: [
      { widthCents: 1000000 * M, rateBps: 600 }, { widthCents: 500000 * M, rateBps: 1800 },
      { widthCents: 500000 * M, rateBps: 2400 }, { widthCents: 500000 * M, rateBps: 3000 },
      { widthCents: null, rateBps: 3600 },
    ],
    deductionCategories: [], // e.g. [{ "key":"x","label":"...","maxCents":1000000 }] - add only verified items
    taxCredits: [], conditions: 'Resident individual. Confirm qualifying deductions with IRD guidance.',
    sourceUrl: 'https://www.ird.gov.lk', secondarySources: ['https://cma-srilanka.org/sites/default/files/pub/Tax%20Rate%20YA%202025%202026.pdf'],
    verified: false, lastVerified: null,
  },
  '2024-2025': {
    assessmentYear: '2024/2025', effectiveFrom: '2024-04-01',
    personalReliefCents: 1200000 * M,
    slabs: [
      { widthCents: 500000 * M, rateBps: 600 }, { widthCents: 500000 * M, rateBps: 1200 },
      { widthCents: 500000 * M, rateBps: 1800 }, { widthCents: 500000 * M, rateBps: 2400 },
      { widthCents: 500000 * M, rateBps: 3000 }, { widthCents: null, rateBps: 3600 },
    ],
    deductionCategories: [], taxCredits: [], conditions: 'Relief and slabs per treasury summary; verify against IRD.',
    sourceUrl: 'https://www.ird.gov.lk', secondarySources: [], verified: false, lastVerified: null,
  },
};
