export const DEFAULT_ASSESSMENT_YEARS = [
  '2023/2024',
  '2024/2025',
  '2025/2026',
  '2026/2027',
  '2027/2028',
];

/**
 * Default quarter mapping uses Sri Lankan Tax Year (April - March).
 * Can be customized in Settings & STF Rules (e.g., Calendar Year Jan - Dec).
 */
export const DEFAULT_QUARTER_MAPPING = {
  calendarMode: 'TAX_YEAR_APRIL_MARCH', // 'TAX_YEAR_APRIL_MARCH' | 'CALENDAR_YEAR_JAN_DEC'
  quarters: {
    Q1: { label: 'Q1 (Apr – Jun)', startMonth: 4, startDay: 1, endMonth: 6, endDay: 30, yearOffset: 0 },
    Q2: { label: 'Q2 (Jul – Sep)', startMonth: 7, startDay: 1, endMonth: 9, endDay: 30, yearOffset: 0 },
    Q3: { label: 'Q3 (Oct – Dec)', startMonth: 10, startDay: 1, endMonth: 12, endDay: 31, yearOffset: 0 },
    Q4: { label: 'Q4 (Jan – Mar)', startMonth: 1, startDay: 1, endMonth: 3, endDay: 31, yearOffset: 1 },
  },
};

export const CALENDAR_YEAR_QUARTER_MAPPING = {
  calendarMode: 'CALENDAR_YEAR_JAN_DEC',
  quarters: {
    Q1: { label: 'Q1 (Jan – Mar)', startMonth: 1, startDay: 1, endMonth: 3, endDay: 31, yearOffset: 0 },
    Q2: { label: 'Q2 (Apr – Jun)', startMonth: 4, startDay: 1, endMonth: 6, endDay: 30, yearOffset: 0 },
    Q3: { label: 'Q3 (Jul – Sep)', startMonth: 7, startDay: 1, endMonth: 9, endDay: 30, yearOffset: 0 },
    Q4: { label: 'Q4 (Oct – Dec)', startMonth: 10, startDay: 1, endMonth: 12, endDay: 31, yearOffset: 0 },
  },
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getQuarterDateRange(assessmentYear, quarter, quarterMapping = DEFAULT_QUARTER_MAPPING) {
  if (!assessmentYear || !quarter) {
    return { startDate: '', endDate: '' };
  }
  const match = String(assessmentYear).match(/^(\d{4})/);
  if (!match) return { startDate: '', endDate: '' };

  const baseYear = Number(match[1]);
  const qCfg = quarterMapping?.quarters?.[quarter] || DEFAULT_QUARTER_MAPPING.quarters[quarter];
  if (!qCfg) return { startDate: '', endDate: '' };

  const startYear = baseYear + (Number(qCfg.yearOffset) || 0);
  const endYear = startYear + (qCfg.endMonth < qCfg.startMonth ? 1 : 0);

  let endDay = Number(qCfg.endDay);
  if (Number(qCfg.endMonth) === 2) {
    endDay = isLeapYear(endYear) ? 29 : 28;
  }

  return {
    startDate: `${startYear}-${pad2(qCfg.startMonth)}-${pad2(qCfg.startDay)}`,
    endDate: `${endYear}-${pad2(qCfg.endMonth)}-${pad2(endDay)}`,
  };
}

export function validateQuarterDates(assessmentYear, quarter, startDate, endDate, quarterMapping = DEFAULT_QUARTER_MAPPING) {
  if (!assessmentYear || !quarter || !startDate || !endDate) {
    return 'Assessment Year, Quarter, Start Date, and End Date are required.';
  }
  if (startDate > endDate) {
    return 'Quarter Start Date cannot be later than Quarter End Date.';
  }
  const expected = getQuarterDateRange(assessmentYear, quarter, quarterMapping);
  if (expected.startDate && expected.endDate) {
    if (startDate < expected.startDate || endDate > expected.endDate) {
      return `Selected dates (${startDate} to ${endDate}) fall outside the configured ${quarter} ${assessmentYear} window (${expected.startDate} to ${expected.endDate}).`;
    }
  }
  return null;
}

export function getDisplayTaxPeriod(filing) {
  if (!filing) return '—';
  const q = filing.quarter || '';
  const startYear = filing.quarterStartDate ? filing.quarterStartDate.slice(0, 4) : '';
  if (q && startYear) return `${q} ${startYear}`;
  if (q && filing.assessmentYear) return `${q} ${filing.assessmentYear}`;
  return q || filing.assessmentYear || '—';
}
