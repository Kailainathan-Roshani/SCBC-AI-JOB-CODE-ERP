import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const memoryFirestore = new Map();
const collectionSubscribers = new Set();
let failNextCloudinaryUpload = false;

function notifyFirestoreSubscribers() {
  const docs = Array.from(memoryFirestore.entries()).map(([id, data]) => ({
    id,
    data: () => data,
  }));
  collectionSubscribers.forEach((cb) => cb({ docs }));
}

vi.mock('../utils/pdfGenerator', () => ({
  generateCtfnPdf: vi.fn(),
}));

vi.mock('../firebase/firebaseConfig', async () => {
  const actual = await vi.importActual('../firebase/firebaseConfig');
  return {
    ...actual,
    isFirebaseConfigured: () => true,
    getCurrentUserId: () => 'anonymous',
    getFirebaseServices: () => ({
      configured: true,
      missingKeys: [],
      initializationError: null,
      projectId: 'ctfn-93277',
      storageBucket: 'ctfn-93277.firebasestorage.app',
      app: {},
      auth: null,
      db: {},
      storage: {},
    }),
  };
});

vi.mock('firebase/firestore', async () => {
  const actual = await vi.importActual('firebase/firestore');
  return {
    ...actual,
    collection: vi.fn((_db, name) => ({ name })),
    query: vi.fn((colRef) => colRef),
    orderBy: vi.fn(() => ({})),
    doc: vi.fn((_db, col, id) => ({ col, id })),
    onSnapshot: vi.fn((_q, onNext) => {
      collectionSubscribers.add(onNext);
      const docs = Array.from(memoryFirestore.entries()).map(([id, data]) => ({
        id,
        data: () => data,
      }));
      onNext({ docs });
      return () => {
        collectionSubscribers.delete(onNext);
      };
    }),
    getDocs: vi.fn(async () => ({
      docs: Array.from(memoryFirestore.entries()).map(([id, data]) => ({
        id,
        data: () => data,
      })),
    })),
    setDoc: vi.fn(async (ref, data) => {
      memoryFirestore.set(ref.id, { ...data, updatedAt: new Date().toISOString() });
      notifyFirestoreSubscribers();
    }),
    updateDoc: vi.fn(async (ref, data) => {
      const existing = memoryFirestore.get(ref.id);
      if (!existing) {
        const err = new Error('not found');
        err.code = 'not-found';
        throw err;
      }
      memoryFirestore.set(ref.id, { ...existing, ...data, updatedAt: new Date().toISOString() });
      notifyFirestoreSubscribers();
    }),
    getDoc: vi.fn(async (ref) => {
      const data = memoryFirestore.get(ref.id);
      return {
        exists: () => Boolean(data),
        id: ref.id,
        data: () => data,
      };
    }),
    serverTimestamp: vi.fn(() => new Date().toISOString()),
  };
});

class MockCloudinaryXHR {
  constructor() {
    this.listeners = {};
    this.upload = {
      listeners: {},
      addEventListener: (event, cb) => {
        this.upload.listeners[event] = cb;
      },
    };
    this.status = 200;
    this.responseText = '';
    this.timeout = 0;
  }

  open() {}

  addEventListener(event, cb) {
    this.listeners[event] = cb;
  }

  send(formData) {
    if (failNextCloudinaryUpload) {
      failNextCloudinaryUpload = false;
      this.listeners.error?.();
      return;
    }

    this.upload.listeners.progress?.({ lengthComputable: true, loaded: 100, total: 100 });
    const file = formData.get('file');
    this.status = 200;
    this.responseText = JSON.stringify({
      secure_url: `https://res.cloudinary.com/nlgwboum/image/upload/v1700000/ctfn/applications/${encodeURIComponent(file.name)}`,
      public_id: `ctfn/applications/${file.name}`,
      resource_type: 'image',
      created_at: '2026-12-03T08:00:00Z',
    });
    this.listeners.load?.();
  }
}

describe('CTFN System – Dashboard, Applications & Form Workflow', () => {
  beforeEach(() => {
    memoryFirestore.clear();
    collectionSubscribers.clear();
    localStorage.clear();
    failNextCloudinaryUpload = false;
    globalThis.XMLHttpRequest = MockCloudinaryXHR;
    window.history.replaceState({}, '', '/');
  });

  it('opens directly on the Corporate Dashboard with live Firestore counts and left vertical sidebar', async () => {
    memoryFirestore.set('ctfn_draft_00000000001', {
      submissionId: 'ctfn_draft_00000000001',
      referenceNumber: 'CTFN-20261214-DRF001',
      status: 'draft',
      companyDetails: { companyName: 'Draft Alpha Corp', registrationNumber: 'CRN-101' },
      financialYearDetails: { reportingPeriod: 'FY 2025' },
      noOperationDetails: {},
      directors: [],
      secretaryDetails: {},
      documents: [],
      declaration: {},
      updatedAt: '2026-12-14T10:00:00Z',
    });
    memoryFirestore.set('ctfn_sub_000000000002', {
      submissionId: 'ctfn_sub_000000000002',
      referenceNumber: 'CTFN-20261214-SUB002',
      status: 'Submitted',
      companyDetails: { companyName: 'Submitted Beta Ltd', registrationNumber: 'CRN-202' },
      financialYearDetails: { reportingPeriod: 'FY 2025' },
      noOperationDetails: {},
      directors: [],
      secretaryDetails: {},
      documents: [],
      declaration: {},
      submittedAtClient: '2026-12-14T11:00:00Z',
      updatedAt: '2026-12-14T11:00:00Z',
    });

    render(<App />);

    expect(screen.getByRole('heading', { name: /CTFN Applications Dashboard/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /\b(login|register)\b/i })).not.toBeInTheDocument();

    // Compact header must not contain horizontal primary navigation
    const topHeader = screen.getByRole('banner');
    expect(within(topHeader).queryByRole('navigation')).not.toBeInTheDocument();

    // Verify all 15 menu items reside inside the Left Vertical Sidebar
    const sidebar = screen.getByRole('complementary', { name: /Sidebar Navigation/i });
    const primaryNav = within(sidebar).getByRole('navigation', { name: /Primary Navigation/i });
    const expectedNavLabels = [
      /^Dashboard$/i,
      /^New CTFN Application$/i,
      /^Company Details$/i,
      /^Financial Year Details$/i,
      /^No Operation Details$/i,
      /^Director Details$/i,
      /^Secretary Details$/i,
      /^Document Attachments$/i,
      /^Declaration$/i,
      /^Review & Submit$/i,
      /Draft Applications/i,
      /Submitted Applications/i,
      /Application Records/i,
      /^Reports$/i,
      /^Settings$/i,
    ];
    expectedNavLabels.forEach((pattern) => {
      expect(within(primaryNav).getByRole('link', { name: pattern })).toBeInTheDocument();
    });

    // Verify sidebar collapse / expand toggle and mobile drawer toggle
    const collapseBtn = within(sidebar).getByRole('button', { name: /Collapse sidebar/i });
    fireEvent.click(collapseBtn);
    expect(sidebar).toHaveClass('collapsed');
    const expandBtn = within(sidebar).getByRole('button', { name: /Expand sidebar/i });
    fireEvent.click(expandBtn);
    expect(sidebar).not.toHaveClass('collapsed');

    const mobileMenuBtn = within(topHeader).getByRole('button', { name: /Toggle navigation menu/i });
    fireEvent.click(mobileMenuBtn);
    expect(sidebar).toHaveClass('open');
    fireEvent.click(within(sidebar).getByRole('button', { name: /Close sidebar/i }));
    expect(sidebar).not.toHaveClass('open');

    // Verify all 8 CTFN Form Sections are visible on Dashboard
    expect(screen.getByRole('button', { name: /01.*Company Details/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /04.*Director Details/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /08.*Review & Submit/i })).toBeInTheDocument();

    // Verify records appear in Recent Applications
    expect(screen.getAllByText('Draft Alpha Corp').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Submitted Beta Ltd')).toBeInTheDocument();

    // Navigate to Draft Applications, Submitted Applications, Application Records, Reports & Settings
    fireEvent.click(within(primaryNav).getByRole('link', { name: /Draft Applications/i }));
    expect(screen.getByRole('heading', { name: /^Draft Applications$/i })).toBeInTheDocument();
    expect(screen.getByText('Draft Alpha Corp')).toBeInTheDocument();
    expect(screen.queryByText('Submitted Beta Ltd')).not.toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /Submitted Applications/i }));
    expect(screen.getByRole('heading', { name: /^Submitted Applications$/i })).toBeInTheDocument();
    expect(screen.getByText('Submitted Beta Ltd')).toBeInTheDocument();
    expect(screen.queryByText('Draft Alpha Corp')).not.toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /Application Records/i }));
    expect(screen.getByRole('heading', { name: /^CTFN Applications$/i })).toBeInTheDocument();
    expect(screen.getByText('Draft Alpha Corp')).toBeInTheDocument();
    expect(screen.getByText('Submitted Beta Ltd')).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Reports$/i }));
    expect(screen.getByRole('heading', { name: /CTFN Filing Reports/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Settings$/i }));
    expect(screen.getByRole('heading', { name: /Portal & Filing Settings/i })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: /Save Settings/i }));
    expect(await screen.findByText('Settings Saved')).toBeInTheDocument();

    // Navigate to New CTFN Application & test clicking form section links directly in navigation
    fireEvent.click(within(primaryNav).getByRole('link', { name: /^New CTFN Application$/i }));
    expect(await screen.findAllByRole('tab')).toHaveLength(8);
    expect(screen.getByRole('heading', { name: /^Company Details$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Financial Year Details$/i }));
    expect(screen.getByRole('heading', { name: /^Financial Year Details$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^No Operation Details$/i }));
    expect(screen.getByRole('heading', { name: /^No Operation Details$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Director Details$/i }));
    expect(screen.getByRole('heading', { name: /^Director Details$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Secretary Details$/i }));
    expect(screen.getByRole('heading', { name: /^Secretary Details$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Document Attachments$/i }));
    expect(screen.getByRole('heading', { name: /^Document Attachments$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Declaration$/i }));
    expect(screen.getByRole('heading', { name: /^Declaration$/i })).toBeInTheDocument();

    fireEvent.click(within(primaryNav).getByRole('link', { name: /^Review & Submit$/i }));
    expect(screen.getByRole('heading', { name: /^Review & Submit$/i })).toBeInTheDocument();

    // Open Submission Confirmation for submitted record
    fireEvent.click(within(primaryNav).getByRole('link', { name: /Submitted Applications/i }));
    fireEvent.click(screen.getByRole('button', { name: /Receipt/i }));
    expect(
      await screen.findByText(/CTFN No Operation Application Submitted Successfully/i)
    ).toBeInTheDocument();

    // Back to Dashboard & Continue Draft -> opens draft in CTFN Form with horizontal stepper
    fireEvent.click(screen.getByRole('button', { name: /Back to Dashboard/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue Draft/i }));
    expect(await screen.findAllByRole('tab')).toHaveLength(8);
    expect(await screen.findByDisplayValue('Draft Alpha Corp')).toBeInTheDocument();
  });

  it('supports Cloudinary upload failure, Retry Upload, and removal in CTFN Form', async () => {
    window.history.replaceState({}, '', '/form?new=1');
    render(<App />);

    expect(screen.getAllByRole('tab')).toHaveLength(8);
    fireEvent.click(screen.getByRole('tab', { name: /06\. Document Attachments/i }));

    const fileInput = document.querySelector('input[type="file"]');
    const samplePdf = new File(['%PDF-1.4 sample'], 'certificate.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(fileInput, { target: { files: [samplePdf] } });
    expect(await screen.findByText('certificate.pdf')).toBeInTheDocument();

    failNextCloudinaryUpload = true;
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    expect(await screen.findByRole('button', { name: /Retry Upload/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry Upload/i }));
    expect(await screen.findByText('Uploaded to Cloudinary')).toBeInTheDocument();

    await waitFor(() => {
      const saved = Array.from(memoryFirestore.values())[0];
      expect(saved?.documents).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Remove certificate\.pdf/i }));
    await waitFor(() => {
      const saved = Array.from(memoryFirestore.values())[0];
      expect(saved.documents).toHaveLength(0);
    });
  });

  it('completes Dashboard -> Create New CTFN Form -> Submit -> Confirmation -> Details', async () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole('button', { name: /Create New CTFN Form/i })[0]);

    // Section 01: Company Details
    fireEvent.change(screen.getByLabelText(/Company Registration Number/i), {
      target: { value: 'CRN-77210' },
    });
    fireEvent.change(screen.getByLabelText(/Company Name/i), {
      target: { value: 'Orion Meridian Corp' },
    });
    fireEvent.change(screen.getByLabelText(/Company Type/i), {
      target: { value: 'Private Limited Company' },
    });
    fireEvent.change(screen.getByLabelText(/Date of Incorporation/i), {
      target: { value: '2021-05-10' },
    });
    fireEvent.change(screen.getByLabelText(/Registered Office Address/i), {
      target: { value: '100 Corporate Plaza' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'compliance@orion.io' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Number/i), {
      target: { value: '+1 555 200 3000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 02: Financial Year Details
    fireEvent.change(screen.getByLabelText(/Financial Year Start Date/i), {
      target: { value: '2025-01-01' },
    });
    fireEvent.change(screen.getByLabelText(/Financial Year End Date/i), {
      target: { value: '2025-12-31' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 03: No Operation Details
    fireEvent.change(screen.getByLabelText(/No Operation Status/i), {
      target: { value: 'Completely Dormant (No Operations)' },
    });
    fireEvent.change(screen.getByLabelText(/Period of Non-Operation/i), {
      target: { value: '01 Jan 2025 - 31 Dec 2025' },
    });
    fireEvent.change(screen.getByLabelText(/Reason for Non-Operation/i), {
      target: { value: 'Holding Company with No Active Trading' },
    });
    fireEvent.change(screen.getByLabelText(/Business Activity Status/i), {
      target: { value: 'No Revenue, No Trading & No Operating Expenses' },
    });
    fireEvent.change(screen.getByLabelText(/Supporting Explanation/i), {
      target: { value: 'Entity held zero active commercial contracts during the fiscal period.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 04: Director Details
    fireEvent.change(screen.getByLabelText(/Director Full Name/i), {
      target: { value: 'Clara Vance' },
    });
    fireEvent.change(screen.getByLabelText(/Director Identification Number/i), {
      target: { value: 'DIN-99012' },
    });
    fireEvent.change(screen.getByLabelText(/Residential Address/i), {
      target: { value: '12 Harbor Lane' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'clara@orion.io' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Number/i), {
      target: { value: '+1 555 888 9999' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 05: Secretary Details
    fireEvent.change(screen.getByLabelText(/Secretary Full Name/i), {
      target: { value: 'Julian Frost' },
    });
    fireEvent.change(screen.getByLabelText(/Secretary Registration Number/i), {
      target: { value: 'SEC-4412' },
    });
    fireEvent.change(screen.getByLabelText(/^Address/i), {
      target: { value: '100 Corporate Plaza' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'julian@orion.io' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Number/i), {
      target: { value: '+1 555 777 6666' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 06: Document Attachments
    const fileInput = document.querySelector('input[type="file"]');
    const samplePdf = new File(['%PDF-1.4 sample'], 'dormant_resolution.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [samplePdf] } });
    fireEvent.click(await screen.findByRole('button', { name: /Upload File/i }));
    await waitFor(() => {
      expect(screen.getByText('Uploaded to Cloudinary')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 07: Declaration
    fireEvent.change(screen.getByLabelText(/Authorized Person Name/i), {
      target: { value: 'Clara Vance' },
    });
    fireEvent.change(screen.getByLabelText(/Designation/i), {
      target: { value: 'Director' },
    });
    fireEvent.click(screen.getByLabelText(/Confirmation & Authorization/i));
    fireEvent.click(screen.getByRole('button', { name: /Next Section/i }));

    // Section 08: Review & Submit
    expect(screen.getByRole('heading', { name: /Review & Submit/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Final Submission/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/CTFN No Operation Application Submitted Successfully/i)
      ).toBeInTheDocument();
    });

    // Navigate to Application Details from Confirmation
    fireEvent.click(screen.getByRole('button', { name: /View Application Details/i }));
    expect(await screen.findByText('APPLICATION DETAILS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Orion Meridian Corp' })).toBeInTheDocument();
  });
});
