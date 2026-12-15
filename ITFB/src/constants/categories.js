export const BUSINESS_CATEGORIES = [
  'Sole Proprietorship',
  'Partnership',
  'Individual Business',
  'Other Business',
];

export const PAYMENT_STATUS_OPTIONS = [
  'Not Required',
  'Pending',
  'Paid',
  'Waived',
];

export const PAYMENT_METHOD_OPTIONS = [
  'Cash',
  'Bank Transfer',
  'Cheque',
  'Online Payment',
  'Other',
];

export function createInitialPayment() {
  return {
    applicable: false,
    status: 'Not Required',
    amount: '',
    receiptNumber: '',
    paymentDate: '',
    paymentMethod: '',
    remarks: '',
  };
}
