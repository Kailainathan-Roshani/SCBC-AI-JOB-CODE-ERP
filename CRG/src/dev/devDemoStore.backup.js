// DEV-ONLY LOCAL PREVIEW STORE & DEMO AUTH ADAPTER.
// Imported ONLY when import.meta.env.DEV is true; tree-shaken out of production builds.
import { STATUS } from '../modules/crg/constants.js';
import { toPayload } from '../modules/crg/utils/formModel.js';
import { clean } from '../modules/crg/utils/objectPath.js';
import { validateFile, validateForSubmit } from '../modules/crg/utils/validation.js';
import {
  canAdminReview, canCreate, canDeleteDraft, canEditForm, canUpdatePayment,
  statusAfterReview, trackingStepFor, validatePayment, validateReview, validateTracking,
} from '../modules/crg/utils/workflow.js';

const APPS_KEY = 'scbc_crg_dev_apps_v1';
const ROLE_KEY = 'scbc_crg_dev_role_v1';

export const DEMO_USERS = {
  staff1: { uid: 'demo-staff-1', displayName: 'Nadeesha Perera (Staff)', email: 'nadeesha@scbc.local', role: 'staff' },
  staff2: { uid: 'demo-staff-2', displayName: 'Kasun Silva (Staff 2)', email: 'kasun@scbc.local', role: 'staff' },
  admin: { uid: 'demo-admin-1', displayName: 'Dilshan Jayawardena (Admin)', email: 'admin@scbc.local', role: 'admin' },
};

const isoOffset = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString();
const sampleDoc = (appId, docType, name) => ([{
  name,
  path: `demo/${appId}/${docType}/${name}`,
  url: `data:text/plain;charset=utf-8,${encodeURIComponent(`Demo preview placeholder for ${name} (${docType})`)}`,
  size: 24576,
  contentType: 'application/pdf',
  uploadedAt: isoOffset(1),
  uploadedBy: 'demo-staff-1',
}]);

const allDocs = (appId) => ({
  nicPassport: sampleDoc(appId, 'nicPassport', 'NIC_Copies.pdf'),
  form5: sampleDoc(appId, 'form5', 'Signed_Form_5.pdf'),
  form18: sampleDoc(appId, 'form18', 'Signed_Form_18.pdf'),
  form19: sampleDoc(appId, 'form19', 'Signed_Form_19.pdf'),
  aoa: sampleDoc(appId, 'aoa', 'Articles_of_Association.pdf'),
  nameApproval: sampleDoc(appId, 'nameApproval', 'Name_Approval_Letter.pdf'),
});

function seedData() {
  const apps = [
    {
      id: 'crg-demo-001',
      refNo: 'CRG-2026-00001',
      status: STATUS.DRAFT,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(6),
      updatedAt: isoOffset(6),
      updatedBy: 'demo-staff-1',
      client: { name: 'Ruwan Fernando', idNo: '198812345678', phone: '0771234567', email: 'ruwan@greenlanka.lk' },
      company: {
        names: { primary: 'Green Lanka Environmental Foundation', alt1: 'Eco Lanka Guarantee Ltd', alt2: '' },
        objectives: 'Promote reforestation, coastal conservation, and community climate education across Sri Lanka.',
        registeredAddress: 'No. 45, Ward Place, Colombo 07',
        province: 'Western',
        district: 'Colombo',
      },
      members: [{ name: 'Ruwan Fernando', idNo: '198812345678', address: '45 Ward Place, Colombo 07', phone: '0771234567', guaranteeAmount: '10000' }],
      directors: [{ name: 'Ruwan Fernando', idNo: '198812345678', address: '45 Ward Place, Colombo 07', email: 'ruwan@greenlanka.lk', phone: '0771234567', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Ruwan Fernando', idNo: '198812345678', nationality: 'Sri Lankan', address: '45 Ward Place, Colombo 07', natureOfControl: 'Founding member & voting control' }],
      documents: { nicPassport: sampleDoc('crg-demo-001', 'nicPassport', 'Ruwan_NIC.pdf') },
      fees: { governmentFee: '15000', serviceFee: '35000', total: 50000 },
      payment: { status: 'Unpaid', date: '', receiptNo: '' },
    },
    {
      id: 'crg-demo-002',
      refNo: 'CRG-2026-00002',
      status: STATUS.PENDING,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(5),
      updatedAt: isoOffset(4),
      updatedBy: 'demo-staff-1',
      submittedAt: isoOffset(4),
      client: { name: 'Amaya Wijeratne', idNo: '915432109V', phone: '0719876543', email: 'amaya@hopecare.lk' },
      company: {
        names: { primary: 'Hope Care Community Association', alt1: 'Hope Care Sri Lanka', alt2: 'Lanka Hope Foundation' },
        objectives: 'Provide healthcare outreach, nutrition support, and vocational training for underserved rural families.',
        registeredAddress: '18 Peradeniya Road, Kandy',
        province: 'Central',
        district: 'Kandy',
      },
      members: [
        { name: 'Amaya Wijeratne', idNo: '915432109V', address: '18 Peradeniya Rd, Kandy', phone: '0719876543', guaranteeAmount: '25000' },
        { name: 'Suresh Kumar', idNo: '198523456789', address: '22 Temple St, Kandy', phone: '0775551234', guaranteeAmount: '25000' },
      ],
      directors: [
        { name: 'Amaya Wijeratne', idNo: '915432109V', address: '18 Peradeniya Rd, Kandy', email: 'amaya@hopecare.lk', phone: '0719876543', consent: true },
      ],
      secretary: { name: 'Nalin Bandara', regNo: '781234567V', address: '10 Dalada Veediya, Kandy', contact: '0812233445' },
      beneficialOwners: [
        { name: 'Amaya Wijeratne', idNo: '915432109V', nationality: 'Sri Lankan', address: '18 Peradeniya Rd, Kandy', natureOfControl: 'Right to appoint majority of directors' },
      ],
      documents: allDocs('crg-demo-002'),
      fees: { governmentFee: '15000', serviceFee: '40000', total: 55000 },
      payment: { status: 'Paid', date: isoOffset(4).slice(0, 10), receiptNo: 'RCP-2026-104' },
    },
    {
      id: 'crg-demo-003',
      refNo: 'CRG-2026-00003',
      status: STATUS.CORRECTION,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(8),
      updatedAt: isoOffset(3),
      updatedBy: 'demo-admin-1',
      submittedAt: isoOffset(4),
      verifiedBy: 'demo-admin-1',
      verifiedByName: DEMO_USERS.admin.displayName,
      verifiedAt: isoOffset(3),
      correctionRemarks: 'Signed Form 18 scan is blurry; please re-upload a clear PDF and confirm director residential address.',
      client: { name: 'Dinesh Rathnayake', idNo: '861122334V', phone: '0764433221', email: 'dinesh@southernarts.lk' },
      company: {
        names: { primary: 'Southern Cultural & Arts Guild', alt1: 'Galle Heritage Guild', alt2: '' },
        objectives: 'Preserve traditional Sri Lankan handicrafts and organize public arts exhibitions.',
        registeredAddress: '72 Lighthouse Street, Fort, Galle',
        province: 'Southern',
        district: 'Galle',
      },
      members: [{ name: 'Dinesh Rathnayake', idNo: '861122334V', address: '72 Lighthouse St, Galle', phone: '0764433221', guaranteeAmount: '15000' }],
      directors: [{ name: 'Dinesh Rathnayake', idNo: '861122334V', address: '72 Lighthouse St, Galle', email: 'dinesh@southernarts.lk', phone: '0764433221', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Dinesh Rathnayake', idNo: '861122334V', nationality: 'Sri Lankan', address: '72 Lighthouse St, Galle', natureOfControl: 'Sole controlling member' }],
      documents: allDocs('crg-demo-003'),
      fees: { governmentFee: '15000', serviceFee: '35000', total: 50000 },
      payment: { status: 'Partial', date: isoOffset(5).slice(0, 10), receiptNo: 'RCP-2026-098' },
    },
    {
      id: 'crg-demo-004',
      refNo: 'CRG-2026-00004',
      status: STATUS.READY,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(10),
      updatedAt: isoOffset(2),
      updatedBy: 'demo-admin-1',
      submittedAt: isoOffset(3),
      verifiedBy: 'demo-admin-1',
      verifiedByName: DEMO_USERS.admin.displayName,
      verifiedAt: isoOffset(2),
      client: { name: 'Tharindu Mendis', idNo: '199134567890', phone: '0778899001', email: 'tharindu@techbridge.lk' },
      company: {
        names: { primary: 'TechBridge Youth Initiative', alt1: 'Digital Skills Lanka', alt2: '' },
        objectives: 'Deliver free coding, digital literacy, and STEM mentorship programs to school leavers.',
        registeredAddress: '105 High Level Road, Maharagama',
        province: 'Western',
        district: 'Colombo',
      },
      members: [{ name: 'Tharindu Mendis', idNo: '199134567890', address: '105 High Level Rd, Maharagama', phone: '0778899001', guaranteeAmount: '20000' }],
      directors: [{ name: 'Tharindu Mendis', idNo: '199134567890', address: '105 High Level Rd, Maharagama', email: 'tharindu@techbridge.lk', phone: '0778899001', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Tharindu Mendis', idNo: '199134567890', nationality: 'Sri Lankan', address: '105 High Level Rd, Maharagama', natureOfControl: 'Executive control & voting rights' }],
      documents: allDocs('crg-demo-004'),
      fees: { governmentFee: '15000', serviceFee: '35000', total: 50000 },
      payment: { status: 'Paid', date: isoOffset(3).slice(0, 10), receiptNo: 'RCP-2026-101' },
    },
    {
      id: 'crg-demo-005',
      refNo: 'CRG-2026-00005',
      status: STATUS.SUBMITTED,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(14),
      updatedAt: isoOffset(2),
      updatedBy: 'demo-staff-1',
      submittedAt: isoOffset(6),
      verifiedBy: 'demo-admin-1',
      verifiedByName: DEMO_USERS.admin.displayName,
      verifiedAt: isoOffset(4),
      erocReferenceNo: 'EROC-GL-2026-8841',
      erocSubmittedDate: isoOffset(2).slice(0, 10),
      client: { name: 'Nirmala Rodrigo', idNo: '827654321V', phone: '0712233445', email: 'nirmala@coastalcare.lk' },
      company: {
        names: { primary: 'Coastal Fisheries Welfare Association', alt1: '', alt2: '' },
        objectives: 'Support small-scale coastal fishing communities with safety gear and cooperative training.',
        registeredAddress: '33 Beach Road, Negombo',
        province: 'Western',
        district: 'Gampaha',
      },
      members: [{ name: 'Nirmala Rodrigo', idNo: '827654321V', address: '33 Beach Rd, Negombo', phone: '0712233445', guaranteeAmount: '10000' }],
      directors: [{ name: 'Nirmala Rodrigo', idNo: '827654321V', address: '33 Beach Rd, Negombo', email: 'nirmala@coastalcare.lk', phone: '0712233445', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Nirmala Rodrigo', idNo: '827654321V', nationality: 'Sri Lankan', address: '33 Beach Rd, Negombo', natureOfControl: 'Chair & principal controller' }],
      documents: allDocs('crg-demo-005'),
      fees: { governmentFee: '15000', serviceFee: '35000', total: 50000 },
      payment: { status: 'Paid', date: isoOffset(6).slice(0, 10), receiptNo: 'RCP-2026-089' },
    },
    {
      id: 'crg-demo-006',
      refNo: 'CRG-2026-00006',
      status: STATUS.PENDING_BO,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(18),
      updatedAt: isoOffset(1),
      updatedBy: 'demo-staff-1',
      submittedAt: isoOffset(10),
      verifiedBy: 'demo-admin-1',
      verifiedByName: DEMO_USERS.admin.displayName,
      verifiedAt: isoOffset(7),
      erocReferenceNo: 'EROC-GL-2026-7910',
      erocSubmittedDate: isoOffset(5).slice(0, 10),
      companyRegNo: 'GA 00294812',
      client: { name: 'Mahesh Senanayake', idNo: '791234567V', phone: '0773344556', email: 'mahesh@jaffnalibrary.lk' },
      company: {
        names: { primary: 'Northern Scholars Education Trust', alt1: '', alt2: '' },
        objectives: 'Provide university scholarships and public study resources in the Northern Province.',
        registeredAddress: '14 Hospital Road, Jaffna',
        province: 'Northern',
        district: 'Jaffna',
      },
      members: [{ name: 'Mahesh Senanayake', idNo: '791234567V', address: '14 Hospital Rd, Jaffna', phone: '0773344556', guaranteeAmount: '50000' }],
      directors: [{ name: 'Mahesh Senanayake', idNo: '791234567V', address: '14 Hospital Rd, Jaffna', email: 'mahesh@jaffnalibrary.lk', phone: '0773344556', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Mahesh Senanayake', idNo: '791234567V', nationality: 'Sri Lankan', address: '14 Hospital Rd, Jaffna', natureOfControl: 'Principal decision maker' }],
      documents: allDocs('crg-demo-006'),
      fees: { governmentFee: '15000', serviceFee: '45000', total: 60000 },
      payment: { status: 'Paid', date: isoOffset(10).slice(0, 10), receiptNo: 'RCP-2026-077' },
    },
    {
      id: 'crg-demo-007',
      refNo: 'CRG-2026-00007',
      status: STATUS.COMPLETED,
      createdBy: 'demo-staff-1',
      createdByName: DEMO_USERS.staff1.displayName,
      createdAt: isoOffset(25),
      updatedAt: isoOffset(1),
      updatedBy: 'demo-staff-1',
      submittedAt: isoOffset(16),
      verifiedBy: 'demo-admin-1',
      verifiedByName: DEMO_USERS.admin.displayName,
      verifiedAt: isoOffset(12),
      erocReferenceNo: 'EROC-GL-2026-7102',
      erocSubmittedDate: isoOffset(10).slice(0, 10),
      companyRegNo: 'GA 00291105',
      boReferenceNo: 'BO-2026-4419',
      boSubmittedDate: isoOffset(1).slice(0, 10),
      client: { name: 'Harsha Gunasekara', idNo: '198411223344', phone: '0776677889', email: 'harsha@lankaanimalcare.org' },
      company: {
        names: { primary: 'Lanka Animal Welfare Society', alt1: '', alt2: '' },
        objectives: 'Operate stray animal vaccination, sterilization, and rescue shelters.',
        registeredAddress: '88 Nawala Road, Nugegoda',
        province: 'Western',
        district: 'Colombo',
      },
      members: [{ name: 'Harsha Gunasekara', idNo: '198411223344', address: '88 Nawala Rd, Nugegoda', phone: '0776677889', guaranteeAmount: '25000' }],
      directors: [{ name: 'Harsha Gunasekara', idNo: '198411223344', address: '88 Nawala Rd, Nugegoda', email: 'harsha@lankaanimalcare.org', phone: '0776677889', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Harsha Gunasekara', idNo: '198411223344', nationality: 'Sri Lankan', address: '88 Nawala Rd, Nugegoda', natureOfControl: 'Founding director & voting rights' }],
      documents: allDocs('crg-demo-007'),
      fees: { governmentFee: '15000', serviceFee: '40000', total: 55000 },
      payment: { status: 'Paid', date: isoOffset(16).slice(0, 10), receiptNo: 'RCP-2026-064' },
    },
    {
      id: 'crg-demo-008',
      refNo: 'CRG-2026-00008',
      status: STATUS.PENDING,
      createdBy: 'demo-staff-2',
      createdByName: DEMO_USERS.staff2.displayName,
      createdAt: isoOffset(2),
      updatedAt: isoOffset(2),
      updatedBy: 'demo-staff-2',
      submittedAt: isoOffset(2),
      client: { name: 'Priyantha Bandara', idNo: '890123456V', phone: '0715566778', email: 'priyantha@uvaagri.lk' },
      company: {
        names: { primary: 'Uva Organic Farmers Guild', alt1: '', alt2: '' },
        objectives: 'Promote sustainable organic agriculture and fair-trade market access for Uva growers.',
        registeredAddress: '9 Bandarawela Road, Badulla',
        province: 'Uva',
        district: 'Badulla',
      },
      members: [{ name: 'Priyantha Bandara', idNo: '890123456V', address: '9 Bandarawela Rd, Badulla', phone: '0715566778', guaranteeAmount: '10000' }],
      directors: [{ name: 'Priyantha Bandara', idNo: '890123456V', address: '9 Bandarawela Rd, Badulla', email: 'priyantha@uvaagri.lk', phone: '0715566778', consent: true }],
      secretary: { name: 'SCBC Corporate Secretaries (Pvt) Ltd', regNo: 'SEC/2018/0412', address: '120 Galle Road, Colombo 03', contact: '0112345678' },
      beneficialOwners: [{ name: 'Priyantha Bandara', idNo: '890123456V', nationality: 'Sri Lankan', address: '9 Bandarawela Rd, Badulla', natureOfControl: 'Executive control' }],
      documents: allDocs('crg-demo-008'),
      fees: { governmentFee: '15000', serviceFee: '35000', total: 50000 },
      payment: { status: 'Paid', date: isoOffset(2).slice(0, 10), receiptNo: 'RCP-2026-112' },
    },
  ];

  const histories = {
    'crg-demo-001': [{ id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(6) }],
    'crg-demo-002': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(5) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(4) },
    ],
    'crg-demo-003': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(8) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(4) },
      { id: 'h3', from: STATUS.PENDING, to: STATUS.CORRECTION, note: 'Signed Form 18 scan is blurry; please re-upload a clear PDF and confirm director residential address.', by: 'demo-admin-1', byName: DEMO_USERS.admin.displayName, byRole: 'admin', at: isoOffset(3) },
    ],
    'crg-demo-004': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(10) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(3) },
      { id: 'h3', from: STATUS.PENDING, to: STATUS.READY, note: 'Approved for eROC submission', by: 'demo-admin-1', byName: DEMO_USERS.admin.displayName, byRole: 'admin', at: isoOffset(2) },
    ],
    'crg-demo-005': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(14) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(6) },
      { id: 'h3', from: STATUS.PENDING, to: STATUS.READY, note: 'Approved for eROC submission', by: 'demo-admin-1', byName: DEMO_USERS.admin.displayName, byRole: 'admin', at: isoOffset(4) },
      { id: 'h4', from: STATUS.READY, to: STATUS.SUBMITTED, note: 'Record eROC submission', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(2) },
    ],
    'crg-demo-006': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(18) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(10) },
      { id: 'h3', from: STATUS.PENDING, to: STATUS.READY, note: 'Approved for eROC submission', by: 'demo-admin-1', byName: DEMO_USERS.admin.displayName, byRole: 'admin', at: isoOffset(7) },
      { id: 'h4', from: STATUS.READY, to: STATUS.SUBMITTED, note: 'Record eROC submission', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(5) },
      { id: 'h5', from: STATUS.SUBMITTED, to: STATUS.PENDING_BO, note: 'Record ROC approval', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(1) },
    ],
    'crg-demo-007': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(25) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(16) },
      { id: 'h3', from: STATUS.PENDING, to: STATUS.READY, note: 'Approved for eROC submission', by: 'demo-admin-1', byName: DEMO_USERS.admin.displayName, byRole: 'admin', at: isoOffset(12) },
      { id: 'h4', from: STATUS.READY, to: STATUS.SUBMITTED, note: 'Record eROC submission', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(10) },
      { id: 'h5', from: STATUS.SUBMITTED, to: STATUS.PENDING_BO, note: 'Record ROC approval', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(4) },
      { id: 'h6', from: STATUS.PENDING_BO, to: STATUS.COMPLETED, note: 'Record BO submission', by: 'demo-staff-1', byName: DEMO_USERS.staff1.displayName, byRole: 'staff', at: isoOffset(1) },
    ],
    'crg-demo-008': [
      { id: 'h1', from: null, to: STATUS.DRAFT, note: 'Draft created', by: 'demo-staff-2', byName: DEMO_USERS.staff2.displayName, byRole: 'staff', at: isoOffset(2) },
      { id: 'h2', from: STATUS.DRAFT, to: STATUS.PENDING, note: 'Submitted for verification', by: 'demo-staff-2', byName: DEMO_USERS.staff2.displayName, byRole: 'staff', at: isoOffset(2) },
    ],
  };

  return { apps, histories };
}

function readState() {
  try {
    const raw = localStorage.getItem(APPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.apps)) return parsed;
    }
  } catch { /* ignore */ }
  const seeded = seedData();
  try { localStorage.setItem(APPS_KEY, JSON.stringify(seeded)); } catch { /* ignore */ }
  return seeded;
}

function writeState(state) {
  try { localStorage.setItem(APPS_KEY, JSON.stringify(state)); } catch { /* ignore quota */ }
}

const readFileAsDataUrl = (file) => new Promise((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file));
  reader.onerror = () => resolve(URL.createObjectURL(file));
  reader.readAsDataURL(file);
});

export function initDevDemoMode() {
  if (!import.meta.env.DEV) return;

  const authListeners = new Set();
  const dataListeners = new Set();
  let currentKey = (() => {
    try {
      const saved = localStorage.getItem(ROLE_KEY);
      return saved && DEMO_USERS[saved] ? saved : 'staff1';
    } catch { return 'staff1'; }
  })();

  const getUser = () => (currentKey ? DEMO_USERS[currentKey] : null);
  const emitAuth = () => authListeners.forEach((fn) => fn(getUser()));
  const emitData = () => dataListeners.forEach((fn) => fn());

  globalThis.__CRG_DEV_AUTH__ = {
    getUser,
    getUserKey: () => currentKey,
    isActive: () => Boolean(currentKey),
    setUserKey: (key) => {
      currentKey = key && DEMO_USERS[key] ? key : null;
      try {
        if (currentKey) localStorage.setItem(ROLE_KEY, currentKey);
        else localStorage.removeItem(ROLE_KEY);
      } catch { /* ignore */ }
      emitAuth();
    },
    subscribe: (fn) => {
      authListeners.add(fn);
      return () => authListeners.delete(fn);
    },
  };

  const err = (msg, errors = {}) => Object.assign(new Error(msg), { name: 'CRGError', errors });

  globalThis.__CRG_DEV_STORE__ = {
    newApplicationId: () => `crg-demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,

    async getApplication(id) {
      const { apps } = readState();
      return apps.find((a) => a.id === id) || null;
    },

    subscribeApplications(user, onData) {
      const push = () => {
        const { apps } = readState();
        const visible = user.role === 'admin' ? apps : apps.filter((a) => a.createdBy === user.uid);
        onData([...visible].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
      };
      push();
      dataListeners.add(push);
      return () => dataListeners.delete(push);
    },

    subscribeApplication(id, onData) {
      const push = () => {
        const { apps } = readState();
        onData(apps.find((a) => a.id === id) || null);
      };
      push();
      dataListeners.add(push);
      return () => dataListeners.delete(push);
    },

    subscribeHistory(id, onData) {
      const push = () => {
        const { histories } = readState();
        onData([...(histories[id] || [])]);
      };
      push();
      dataListeners.add(push);
      return () => dataListeners.delete(push);
    },

    async createApplication(id, user, form) {
      if (!canCreate(user)) throw err('Only staff can create CRG applications.');
      const state = readState();
      const year = new Date().getFullYear();
      const maxSeq = state.apps.reduce((max, a) => {
        const parts = String(a.refNo || '').split('-');
        const seq = Number(parts[parts.length - 1]);
        return Number.isFinite(seq) ? Math.max(max, seq) : max;
      }, 0);
      const refNo = `CRG-${year}-${String(maxSeq + 1).padStart(5, '0')}`;
      const now = new Date().toISOString();
      const nextApp = {
        id,
        ...clean(toPayload(form)),
        refNo,
        status: STATUS.DRAFT,
        createdBy: user.uid,
        createdByName: user.name || '',
        createdAt: now,
        updatedAt: now,
        updatedBy: user.uid,
      };
      state.apps.unshift(nextApp);
      state.histories[id] = [{
        id: `h-${Date.now()}`, from: null, to: STATUS.DRAFT, note: 'Draft created',
        by: user.uid, byName: user.name || '', byRole: user.role, at: now,
      }];
      writeState(state);
      emitData();
      return refNo;
    },

    async saveDraft(app, user, form) {
      if (!canEditForm(app, user)) throw err('You can edit only your own applications while they are Draft or Correction Required.');
      const state = readState();
      const now = new Date().toISOString();
      state.apps = state.apps.map((a) => (a.id === app.id ? { ...a, ...clean(toPayload(form)), updatedAt: now, updatedBy: user.uid } : a));
      writeState(state);
      emitData();
    },

    async updateDocuments(app, user, documents) {
      if (!canEditForm(app, user)) throw err('Documents can be changed only while the application is Draft or Correction Required.');
      const state = readState();
      const now = new Date().toISOString();
      state.apps = state.apps.map((a) => (a.id === app.id ? { ...a, documents: clean(documents), updatedAt: now, updatedBy: user.uid } : a));
      writeState(state);
      emitData();
    },

    async submitForVerification(app, user, form) {
      if (!canEditForm(app, user)) throw err('You cannot submit this application.');
      const check = validateForSubmit(form);
      if (!check.ok) throw err('Please complete all required fields and documents.', check.errors);
      const state = readState();
      const now = new Date().toISOString();
      const note = app.status === STATUS.CORRECTION ? 'Resubmitted after correction' : 'Submitted for verification';
      state.apps = state.apps.map((a) => (a.id === app.id
        ? { ...a, ...clean(toPayload(form)), status: STATUS.PENDING, submittedAt: now, updatedAt: now, updatedBy: user.uid }
        : a));
      state.histories[app.id] = [
        ...(state.histories[app.id] || []),
        { id: `h-${Date.now()}`, from: app.status, to: STATUS.PENDING, note, by: user.uid, byName: user.name || '', byRole: user.role, at: now },
      ];
      writeState(state);
      emitData();
    },

    async recordTracking(app, user, values) {
      const step = trackingStepFor(app, user);
      if (!step) throw err('You cannot update the external references for this application now.');
      const errors = validateTracking(step, values);
      if (Object.keys(errors).length) throw err('Please fix the highlighted fields.', errors);
      const extra = Object.fromEntries(step.fields.map((f) => [f.name, String(values[f.name]).trim()]));
      const state = readState();
      const now = new Date().toISOString();
      state.apps = state.apps.map((a) => (a.id === app.id ? { ...a, ...extra, status: step.to, updatedAt: now, updatedBy: user.uid } : a));
      state.histories[app.id] = [
        ...(state.histories[app.id] || []),
        { id: `h-${Date.now()}`, from: app.status, to: step.to, note: step.title, by: user.uid, byName: user.name || '', byRole: user.role, at: now },
      ];
      writeState(state);
      emitData();
    },

    async updatePayment(app, user, payment) {
      if (!canUpdatePayment(app, user)) throw err('You cannot update payment details for this application.');
      const errors = validatePayment(payment);
      if (Object.keys(errors).length) throw err('Please fix the highlighted fields.', errors);
      const state = readState();
      const now = new Date().toISOString();
      state.apps = state.apps.map((a) => (a.id === app.id ? { ...a, payment: clean(payment), updatedAt: now, updatedBy: user.uid } : a));
      writeState(state);
      emitData();
    },

    async deleteDraftApplication(app, user) {
      if (!canDeleteDraft(app, user)) throw err('Only your own Draft applications can be deleted.');
      const state = readState();
      state.apps = state.apps.filter((a) => a.id !== app.id);
      delete state.histories[app.id];
      writeState(state);
      emitData();
    },

    async reviewApplication(app, user, decision, remarks = '') {
      if (!canAdminReview(app, user)) throw err('This application is not waiting for your verification.');
      const errors = validateReview(decision, remarks);
      if (Object.keys(errors).length) throw err(Object.values(errors)[0], errors);
      const nextStatus = statusAfterReview(decision);
      const note = decision === 'reject' ? remarks.trim() : 'Approved for eROC submission';
      const state = readState();
      const now = new Date().toISOString();
      state.apps = state.apps.map((a) => (a.id === app.id
        ? {
            ...a,
            status: nextStatus,
            verifiedBy: user.uid,
            verifiedByName: user.name || '',
            verifiedAt: now,
            correctionRemarks: decision === 'reject' ? remarks.trim() : '',
            updatedAt: now,
            updatedBy: user.uid,
          }
        : a));
      state.histories[app.id] = [
        ...(state.histories[app.id] || []),
        { id: `h-${Date.now()}`, from: app.status, to: nextStatus, note, by: user.uid, byName: user.name || '', byRole: user.role, at: now },
      ];
      writeState(state);
      emitData();
    },

    async uploadDocument({ appId, docType, file, user, onProgress }) {
      const problem = validateFile(file);
      if (problem) throw err(problem);
      onProgress?.(40);
      const url = file.size <= 1.5 * 1024 * 1024 ? await readFileAsDataUrl(file) : URL.createObjectURL(file);
      onProgress?.(100);
      const safeName = file.name.replace(/[^\w.-]+/g, '_');
      return {
        name: file.name,
        path: `demo/${appId}/${docType}/${Date.now()}_${safeName}`,
        url,
        size: file.size,
        contentType: file.type,
        uploadedAt: new Date().toISOString(),
        uploadedBy: user.uid,
      };
    },

    async deleteStoredFile() {},

    resetDemoData() {
      const seeded = seedData();
      writeState(seeded);
      emitData();
    },
  };
}
