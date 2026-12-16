export const modules = [
  {
    id: 'associations', number: '01', title: 'Association management', short: 'Associations', icon: 'Landmark', description: 'Manage registered associations and their organization details.',
    fields: [
      { name: 'name', label: 'Association name', required: true },
      { name: 'registrationNumber', label: 'Registration number', required: true },
      { name: 'address', label: 'Address', type: 'textarea', required: true },
      { name: 'contactDetails', label: 'Contact details', required: true },
      { name: 'registrationDate', label: 'Registration date', type: 'date' },
      { name: 'status', label: 'Association status', type: 'select', options: ['Active', 'Inactive', 'Pending'] },
    ], columns: ['name', 'registrationNumber', 'contactDetails', 'registrationDate', 'status'], searchFields: ['name', 'registrationNumber', 'address'], statusField: 'status',
  },
  {
    id: 'members', number: '02', title: 'Member management', short: 'Members', icon: 'UsersRound', description: 'Keep member records accurate, searchable, and up to date.',
    fields: [
      { name: 'memberId', label: 'Member ID', required: true }, { name: 'fullName', label: 'Full name', required: true },
      { name: 'nicNumber', label: 'NIC number', required: true }, { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'contactNumber', label: 'Contact number', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' },
      { name: 'membershipStatus', label: 'Membership status', type: 'select', options: ['Active', 'Pending', 'Expired', 'Suspended'] },
    ], columns: ['memberId', 'fullName', 'nicNumber', 'contactNumber', 'email', 'membershipStatus'], searchFields: ['memberId', 'fullName', 'nicNumber', 'email'], statusField: 'membershipStatus',
  },
  {
    id: 'committees', number: '03', title: 'Committee management', short: 'Committees', icon: 'Users', description: 'Organize committees, office bearers, and committee periods.',
    fields: [
      { name: 'name', label: 'Committee name', required: true }, { name: 'association', label: 'Association', required: true },
      { name: 'chairman', label: 'Chairman' }, { name: 'secretary', label: 'Secretary' }, { name: 'treasurer', label: 'Treasurer' },
      { name: 'committeeMembers', label: 'Committee members & designations (name — role, one per line)', type: 'textarea' },
      { name: 'periodStart', label: 'Period start', type: 'date' }, { name: 'periodEnd', label: 'Period end', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Completed', 'Pending'] },
    ], columns: ['name', 'association', 'chairman', 'secretary', 'periodStart', 'periodEnd', 'status'], searchFields: ['name', 'association', 'chairman', 'secretary'], statusField: 'status',
  },
  {
    id: 'memberships', number: '04', title: 'Membership management', short: 'Memberships', icon: 'BadgeCheck', description: 'Track membership categories, fees, renewals, and expiry dates.',
    fields: [
      { name: 'memberName', label: 'Member name', required: true }, { name: 'memberId', label: 'Member ID', required: true },
      { name: 'category', label: 'Membership category', type: 'select', options: ['Ordinary', 'Life', 'Associate', 'Honorary'], required: true },
      { name: 'fee', label: 'Membership fee', type: 'number', required: true }, { name: 'startDate', label: 'Membership start', type: 'date' },
      { name: 'expiryDate', label: 'Membership expiry', type: 'date' }, { name: 'status', label: 'Membership status', type: 'select', options: ['Active', 'Pending', 'Expired', 'Renewed'] },
    ], columns: ['memberName', 'memberId', 'category', 'fee', 'expiryDate', 'status'], searchFields: ['memberName', 'memberId', 'category'], statusField: 'status',
  },
  {
    id: 'meetings', number: '05', title: 'Meeting management', short: 'Meetings', icon: 'CalendarDays', description: 'Schedule meetings and record agendas, minutes, and attendance.',
    fields: [
      { name: 'title', label: 'Meeting title', required: true }, { name: 'meetingDate', label: 'Meeting date', type: 'date', required: true },
      { name: 'meetingTime', label: 'Meeting time', type: 'time', required: true }, { name: 'location', label: 'Meeting location', required: true },
      { name: 'agenda', label: 'Meeting agenda', type: 'textarea' }, { name: 'minutes', label: 'Meeting minutes', type: 'textarea' },
      { name: 'attendance', label: 'Attendance (member names, comma separated)', type: 'textarea' },
      { name: 'status', label: 'Meeting status', type: 'select', options: ['Scheduled', 'Completed', 'Cancelled'] },
    ], columns: ['title', 'meetingDate', 'meetingTime', 'location', 'status'], searchFields: ['title', 'location', 'agenda'], statusField: 'status', dateField: 'meetingDate',
  },
  {
    id: 'events', number: '06', title: 'Event management', short: 'Events', icon: 'PartyPopper', description: 'Plan association events and keep participant and status records.',
    fields: [
      { name: 'name', label: 'Event name', required: true }, { name: 'description', label: 'Event description', type: 'textarea' },
      { name: 'eventDate', label: 'Event date', type: 'date', required: true }, { name: 'location', label: 'Event location', required: true },
      { name: 'participants', label: 'Participants (comma separated)', type: 'textarea' },
      { name: 'status', label: 'Event status', type: 'select', options: ['Planned', 'In progress', 'Completed', 'Cancelled'] },
    ], columns: ['name', 'eventDate', 'location', 'participants', 'status'], searchFields: ['name', 'description', 'location'], statusField: 'status', dateField: 'eventDate',
  },
  {
    id: 'transactions', number: '07', title: 'Financial management', short: 'Finances', icon: 'WalletCards', description: 'Record income, expenses, membership collections, and donations.',
    fields: [
      { name: 'description', label: 'Transaction description', required: true },
      { name: 'type', label: 'Transaction type', type: 'select', options: ['Income', 'Expense'], required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['Membership fee', 'Donation', 'Event', 'Grant', 'Operations', 'Other'], required: true },
      { name: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01 }, { name: 'date', label: 'Transaction date', type: 'date', required: true },
      { name: 'reference', label: 'Reference / payer' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ], columns: ['description', 'type', 'category', 'amount', 'date', 'reference'], searchFields: ['description', 'category', 'reference'], dateField: 'date',
  },
];

