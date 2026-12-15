import { differenceInCalendarDays, differenceInYears, format, isValid, parseISO } from 'date-fns';

export const SECTIONS = [
  { key: 'personal', label: '1. Personal Info', short: 'Personal' },
  { key: 'visa', label: '2. Visa Details', short: 'Visa' },
  { key: 'employment', label: '3. Employment', short: 'Employment' },
  { key: 'business', label: '4. Business', short: 'Business' },
  { key: 'financial', label: '5. Financial', short: 'Financial' },
  { key: 'sponsor', label: '6. Sponsor', short: 'Sponsor' },
  { key: 'travelHistory', label: '7. Travel History', short: 'Travel' },
  { key: 'family', label: '8. Family', short: 'Family' },
  { key: 'property', label: '9. Property', short: 'Property' },
  { key: 'documents', label: '10. Documents', short: 'Documents' },
  { key: 'declaration', label: '11. Declaration', short: 'Declaration' },
];

export function createInitialFormState() {
  return {
    personal: {
      fullName: '',
      nameWithInitials: '',
      nic: '',
      passport: '',
      dob: '',
      age: '',
      gender: '',
      maritalStatus: '',
      nationality: 'Sri Lankan',
      contact: '',
      whatsapp: '',
      email: '',
      address: '',
      province: '',
      district: '',
    },
    visa: {
      visaType: '',
      purpose: '',
      destination: '',
      embassy: '',
      applicationDate: format(new Date(), 'yyyy-MM-dd'),
      travelDate: '',
      returnDate: '',
      duration: '',
      applicants: '1',
      category: '',
      prevRefusal: 'No',
      prevDetails: '',
    },
    employment: {
      status: 'Employed',
      employerName: '',
      designation: '',
      department: '',
      workAddress: '',
      workPhone: '',
      startDate: '',
      monthlySalary: '',
      annualIncome: '',
      supervisorName: '',
    },
    business: {
      businessName: '',
      regNo: '',
      regDate: '',
      nature: '',
      businessAddress: '',
      ownershipPct: '100',
      monthlyRevenue: '',
      annualRevenue: '',
      employeesCount: '',
    },
    financial: {
      bankName: '',
      holderName: '',
      accountNo: '',
      accountType: 'Savings Account',
      balance: '',
      monthlyIncome: '',
      annualIncome: '',
      otherSources: '',
      fixedDeposits: '',
      savings: '',
      propertyOwnership: '',
    },
    sponsor: {
      hasSponsor: 'No',
      fullName: '',
      relationship: '',
      nationality: '',
      country: '',
      occupation: '',
      employer: '',
      monthlyIncome: '',
      annualIncome: '',
      contact: '',
      email: '',
      supportScope: '',
      address: '',
    },
    travelHistory: {
      hasTraveled: 'No',
      countries: '',
      dates: '',
      visaTypes: '',
      approvalRefusal: '',
      stayDuration: '',
    },
    family: {
      father: '',
      mother: '',
      spouse: '',
      children: '',
      membersAbroad: 'No',
      relationshipAbroad: '',
    },
    property: {
      landOwnership: 'No',
      houseOwnership: 'No',
      vehicleOwnership: 'No',
      details: '',
      estimatedValue: '',
      otherAssets: '',
    },
    documents: [],
    declaration: {
      accepted: false,
      signature: '',
      submittedAt: '',
    },
  };
}

export function calculateAgeFromDob(dobStr) {
  if (!dobStr) return '';
  const dob = parseISO(dobStr);
  if (!isValid(dob)) return '';
  const years = differenceInYears(new Date(), dob);
  return years >= 0 && years <= 130 ? String(years) : '';
}

export function calculateDurationDays(travelStr, returnStr) {
  if (!travelStr || !returnStr) return '';
  const start = parseISO(travelStr);
  const end = parseISO(returnStr);
  if (!isValid(start) || !isValid(end)) return '';
  const diff = differenceInCalendarDays(end, start);
  return diff >= 0 ? String(diff) : '';
}

export function calculateAnnualAmount(monthlyVal) {
  const n = Number(monthlyVal);
  if (!monthlyVal || Number.isNaN(n) || n < 0) return '';
  return String(Math.round(n * 12));
}

export function isBusinessRequired(formState) {
  const st = formState?.employment?.status;
  return st === 'Self-Employed' || st === 'Business Owner';
}

export function isSponsorRequired(formState) {
  return formState?.sponsor?.hasSponsor === 'Yes';
}

export function formatCurrency(value) {
  if (value === '' || value === null || value === undefined) return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateValue(val) {
  if (!val) return '—';
  try {
    if (typeof val?.toDate === 'function') {
      return format(val.toDate(), 'dd MMM yyyy, hh:mm a');
    }
    if (typeof val?.seconds === 'number') {
      return format(new Date(val.seconds * 1000), 'dd MMM yyyy, hh:mm a');
    }
    const parsed = typeof val === 'string' ? parseISO(val) : new Date(val);
    if (isValid(parsed)) {
      return format(parsed, 'dd MMM yyyy');
    }
  } catch {
    return String(val);
  }
  return String(val);
}
