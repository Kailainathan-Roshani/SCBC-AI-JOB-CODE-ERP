export const REQUIRED_DOCUMENT_CHECKLIST = [
  {
    key: 'ownerNicCopy',
    label: 'Owner NIC Copy',
    required: true,
    description:
      'National Identity Card copy of the business owner verified against owner NIC details.',
  },
  {
    key: 'dsRegistrationCertificate',
    label: 'DS Registration Certificate',
    required: true,
    description:
      'Divisional Secretariat Business Registration Certificate matching the DS registration number.',
  },
];

export const STORAGE_DISABLED_NOTICE =
  'Document file attachments (Firebase Storage) are disabled in this version and will be enabled in a later version. Track document readiness using the checklist and metadata fields below.';

export function createInitialChecklist() {
  return {
    ownerNicCopy: {
      provided: false,
      documentReference: '',
      remarks: '',
      adminVerified: false,
      attachmentStatus: 'disabled_in_this_version',
    },
    dsRegistrationCertificate: {
      provided: false,
      documentReference: '',
      remarks: '',
      adminVerified: false,
      attachmentStatus: 'disabled_in_this_version',
    },
  };
}
