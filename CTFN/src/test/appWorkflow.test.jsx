import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const memoryFirestore = new Map();
let failNextCloudinaryUpload = false;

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
    doc: vi.fn((_db, col, id) => ({ col, id })),
    setDoc: vi.fn(async (ref, data) => {
      memoryFirestore.set(ref.id, { ...data });
    }),
    updateDoc: vi.fn(async (ref, data) => {
      const existing = memoryFirestore.get(ref.id);
      if (!existing) {
        const err = new Error('not found');
        err.code = 'not-found';
        throw err;
      }
      memoryFirestore.set(ref.id, { ...existing, ...data });
    }),
    getDoc: vi.fn(async (ref) => {
      const data = memoryFirestore.get(ref.id);
      return {
        exists: () => Boolean(data),
        data: () => data,
      };
    }),
    serverTimestamp: vi.fn(() => 'SERVER_TS'),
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

describe('CTFN Application Workflow with Cloudinary & Cloud Firestore', () => {
  beforeEach(() => {
    memoryFirestore.clear();
    failNextCloudinaryUpload = false;
    globalThis.XMLHttpRequest = MockCloudinaryXHR;
    window.history.replaceState({}, '', '/');
  });

  it('opens directly on the CTFN Form with top horizontal stepper and no login/sidebar', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /CTFN – No Operation Company Management System/i })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', { name: /\b(sign in|log in|login|register|dashboard)\b/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /\b(sign in|log in|login|register)\b/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(8);
    expect(tabs[0]).toHaveTextContent('01. Company Details');
    expect(tabs[7]).toHaveTextContent('08. Review & Submit');
  });

  it('supports select, upload failure with Retry Upload, preview, and file removal from Firestore', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: /06\. Document Attachments/i }));
    const fileInput = document.querySelector('input[type="file"]');
    const samplePdf = new File(['%PDF-1.4 sample'], 'certificate.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(fileInput, { target: { files: [samplePdf] } });
    expect(await screen.findByText('certificate.pdf')).toBeInTheDocument();
    expect(screen.getByText(/Selected — Ready to Upload/i)).toBeInTheDocument();
    expect(memoryFirestore.size).toBe(0);

    failNextCloudinaryUpload = true;
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    expect(await screen.findByRole('button', { name: /Retry Upload/i })).toBeInTheDocument();
    expect(memoryFirestore.size).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /Retry Upload/i }));
    expect(await screen.findByText('Uploaded to Cloudinary')).toBeInTheDocument();

    await waitFor(() => {
      const saved = Array.from(memoryFirestore.values())[0];
      expect(saved?.documents).toHaveLength(1);
      expect(saved.documents[0].documentName).toBe('certificate.pdf');
      expect(saved.documents[0].documentUrl).toContain('https://res.cloudinary.com/nlgwboum/');
      expect(saved.documents[0].applicationId).toMatch(/^ctfn_/);
      expect(saved.documents[0].userId).toBe('anonymous');
    });

    expect(screen.getByRole('button', { name: /Preview/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Remove certificate\.pdf/i }));
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Remove certificate\.pdf/i })
      ).not.toBeInTheDocument();
      const saved = Array.from(memoryFirestore.values())[0];
      expect(saved.documents).toHaveLength(0);
    });
  });

  it('completes end-to-end filing, Cloudinary upload, review, final submission, and confirmation', async () => {
    render(<App />);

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
    expect(screen.getAllByText('Orion Meridian Corp').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /Final Submission/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/CTFN No Operation Application Submitted Successfully/i)
      ).toBeInTheDocument();
    });

    const storedRecords = Array.from(memoryFirestore.values());
    expect(storedRecords).toHaveLength(1);
    expect(storedRecords[0].status).toBe('Submitted');
    expect(storedRecords[0].documents[0].documentUrl).toContain('res.cloudinary.com/nlgwboum/');
  });
});
