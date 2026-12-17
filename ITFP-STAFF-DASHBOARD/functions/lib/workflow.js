export const STATUSES = ['Draft', 'Pending', 'In Progress', 'Completed', 'Filed'];
const NEXT = { Draft: ['Pending', 'In Progress'], Pending: ['Draft', 'In Progress'], 'In Progress': ['Pending', 'Completed'], Completed: ['Filed'], Filed: [] };
export const canTransition = (from, to) => (NEXT[from] || []).includes(to);
export const isLocked = (s) => s === 'Completed' || s === 'Filed';
export const ruleKey = (ay) => String(ay).replace('/', '-');
// Deterministic key: one filing per TIN + Assessment Year (used as the Firestore document id).
export const filingKey = (tin, ay) => `${String(tin).trim()}_${ruleKey(ay)}`;
export const ASSESSMENT_YEARS = ['2023/2024', '2024/2025', '2025/2026', '2026/2027'];
export const DOC_CATEGORIES = ['T10 Certificate', 'Salary Slips', 'EPF Statement', 'Other Supporting Documents'];
export const INCOME_FIELDS = [
  ['basic', 'Annual Basic Salary'], ['transport', 'Transport Allowance'], ['attendance', 'Attendance Allowance'],
  ['otherAllow', 'Other Allowances'], ['bonus', 'Bonus'], ['incentives', 'Incentives'], ['otherEmp', 'Other Employment Income'],
];
