import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialFormState } from '../config/formSchema';
import * as firebaseConfig from '../firebase/firebaseConfig';
import {
  generateReferenceNumber,
  generateSubmissionId,
  retrieveFormRecord,
  saveDraft,
  submitFinalApplication,
} from '../services/firestoreService';
import {
  buildCloudinaryDownloadUrl,
  formatFileSize,
  uploadDocumentFile,
  validateUploadFile,
} from '../services/storageService';
import { generateCtfnPdf } from '../utils/pdfGenerator';

const mockSave = vi.fn();
const mockAutoTable = vi.fn();

vi.mock('jspdf', () => ({
  jsPDF: class MockJsPdf {
    constructor() {
      this.internal = {
        pageSize: { getWidth: () => 595, getHeight: () => 842 },
        getNumberOfPages: () => 1,
      };
      this.lastAutoTable = { finalY: 200 };
    }
    setFillColor() {}
    rect() {}
    setTextColor() {}
    setFont() {}
    setFontSize() {}
    text() {}
    setPage() {}
    save(...args) {
      mockSave(...args);
    }
  },
}));

vi.mock('jspdf-autotable', () => ({
  default: (...args) => mockAutoTable(...args),
}));

const firestoreStore = new Map();

vi.mock('firebase/firestore', async () => {
  const actual = await vi.importActual('firebase/firestore');
  return {
    ...actual,
    doc: vi.fn((_db, col, id) => ({ col, id })),
    setDoc: vi.fn(async (ref, data) => {
      firestoreStore.set(ref.id, { ...data });
    }),
    updateDoc: vi.fn(async (ref, data) => {
      const existing = firestoreStore.get(ref.id);
      if (!existing) {
        const err = new Error('not found');
        err.code = 'not-found';
        throw err;
      }
      firestoreStore.set(ref.id, { ...existing, ...data });
    }),
    getDoc: vi.fn(async (ref) => {
      const data = firestoreStore.get(ref.id);
      return {
        exists: () => Boolean(data),
        data: () => data,
      };
    }),
    serverTimestamp: vi.fn(() => 'SERVER_TS'),
  };
});

let nextXhrMode = 'success';
let lastXhrRequest = null;

class MockXMLHttpRequest {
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

  open(method, url) {
    lastXhrRequest = { method, url, formData: null };
  }

  addEventListener(event, cb) {
    this.listeners[event] = cb;
  }

  send(formData) {
    lastXhrRequest.formData = formData;
    const mode = nextXhrMode;
    nextXhrMode = 'success';

    if (mode === 'network-error') {
      this.listeners.error?.();
      return;
    }

    if (mode === 'cloudinary-error') {
      this.status = 400;
      this.responseText = JSON.stringify({ error: { message: 'Invalid upload preset' } });
      this.listeners.load?.();
      return;
    }

    this.upload.listeners.progress?.({ lengthComputable: true, loaded: 50, total: 100 });
    this.upload.listeners.progress?.({ lengthComputable: true, loaded: 100, total: 100 });

    const file = formData.get('file');
    const folder = formData.get('folder');
    this.status = 200;
    this.responseText = JSON.stringify({
      secure_url: `https://res.cloudinary.com/nlgwboum/image/upload/v1700000/${folder}/${encodeURIComponent(file.name)}`,
      public_id: `${folder}/${file.name}`,
      resource_type: 'image',
      created_at: '2026-12-03T08:00:00Z',
    });
    this.listeners.load?.();
  }
}

describe('Cloudinary Upload, Firestore Metadata, and PDF Generation', () => {
  beforeEach(() => {
    firestoreStore.clear();
    nextXhrMode = 'success';
    lastXhrRequest = null;
    globalThis.XMLHttpRequest = MockXMLHttpRequest;
  });

  it('validates PDF, JPG, JPEG, and PNG formats and rejects invalid files', () => {
    const validPdf = new File(['%PDF-1.4'], 'Assignment 2.pdf', { type: 'application/pdf' });
    const validJpg = new File(['jpgdata'], 'photo.jpg', { type: 'image/jpeg' });
    const validPng = new File(['pngdata'], 'diagram.png', { type: 'image/png' });
    const badExe = new File(['MZ'], 'malware.exe', { type: 'application/x-msdownload' });
    const emptyPng = new File([], 'empty.png', { type: 'image/png' });

    expect(validateUploadFile(validPdf).valid).toBe(true);
    expect(validateUploadFile(validJpg).valid).toBe(true);
    expect(validateUploadFile(validPng).valid).toBe(true);
    expect(validateUploadFile(badExe).valid).toBe(false);
    expect(validateUploadFile(emptyPng).valid).toBe(false);
    expect(formatFileSize(1536)).toBe('1.5 KB');
  });

  it('uploads PDF, JPG, and PNG via Cloudinary unsigned preset and saves requested Firestore metadata', async () => {
    const spy = vi.spyOn(firebaseConfig, 'getFirebaseServices').mockReturnValue({
      configured: true,
      missingKeys: [],
      initializationError: null,
      app: {},
      db: {},
      storage: {},
    });

    const form = createInitialFormState();
    form.companyDetails.companyName = 'Cloud Verified Corp';
    const id = generateSubmissionId();
    const refNo = generateReferenceNumber();

    await saveDraft({
      submissionId: id,
      referenceNumber: refNo,
      formData: form,
      existsInFirestore: false,
    });

    const testFiles = [
      new File(['%PDF-1.4 data'], 'Assignment 2.pdf', { type: 'application/pdf' }),
      new File(['jpg-bytes'], 'office_scan.jpg', { type: 'image/jpeg' }),
      new File(['png-bytes'], 'signature.png', { type: 'image/png' }),
    ];

    const uploadedDocs = [];
    for (const file of testFiles) {
      const progressValues = [];
      const uploaded = await uploadDocumentFile({
        submissionId: id,
        referenceNumber: refNo,
        file,
        category: 'Supporting_Documents',
        userId: 'user_test_123',
        onProgress: (p) => progressValues.push(p),
      });

      expect(lastXhrRequest.url).toBe('https://api.cloudinary.com/v1_1/nlgwboum/auto/upload');
      expect(lastXhrRequest.formData.get('upload_preset')).toBe('ctfn_documents_unsigned');
      expect(lastXhrRequest.formData.get('folder')).toBe('ctfn/applications');
      expect(progressValues).toEqual([50, 100]);

      expect(uploaded.documentName).toBe(file.name);
      expect(uploaded.documentUrl).toContain('https://res.cloudinary.com/nlgwboum/');
      expect(uploaded.fileType).toBe(file.type);
      expect(uploaded.fileSize).toBe(file.size);
      expect(uploaded.uploadDate).toBe('2026-12-03T08:00:00Z');
      expect(uploaded.userId).toBe('user_test_123');
      expect(uploaded.applicationId).toBe(id);

      uploadedDocs.push(uploaded);
    }

    expect(buildCloudinaryDownloadUrl(uploadedDocs[0].documentUrl)).toContain('/upload/fl_attachment/');

    form.documents = uploadedDocs;
    const submitRes = await submitFinalApplication({
      submissionId: id,
      referenceNumber: refNo,
      formData: form,
    });
    expect(submitRes.status).toBe('Submitted');

    const finalDoc = await retrieveFormRecord(id);
    expect(finalDoc.status).toBe('Submitted');
    expect(finalDoc.documents).toHaveLength(3);
    expect(finalDoc.documents[0].documentName).toBe('Assignment 2.pdf');
    expect(finalDoc.documents[0].applicationId).toBe(id);
    expect(finalDoc.documents[0].userId).toBe('user_test_123');

    spy.mockRestore();
  });

  it('handles Cloudinary API and network failures gracefully', async () => {
    const id = generateSubmissionId();
    const refNo = generateReferenceNumber();
    const pdf = new File(['%PDF-1.4'], 'Assignment 2.pdf', { type: 'application/pdf' });

    nextXhrMode = 'cloudinary-error';
    await expect(
      uploadDocumentFile({ submissionId: id, referenceNumber: refNo, file: pdf })
    ).rejects.toThrow(/Invalid upload preset/i);

    nextXhrMode = 'network-error';
    await expect(
      uploadDocumentFile({ submissionId: id, referenceNumber: refNo, file: pdf })
    ).rejects.toThrow(/Network error/i);
  });

  it('generates and downloads a structured corporate PDF', () => {
    const form = createInitialFormState();
    form.companyDetails.companyName = 'Apex Ventures Ltd';
    generateCtfnPdf({
      formData: form,
      referenceNumber: 'CTFN-20261203-AB12CD',
      submittedAt: '2026-12-03T10:00:00.000Z',
    });

    expect(mockAutoTable).toHaveBeenCalledTimes(7);
    expect(mockSave).toHaveBeenCalledWith('CTFN_Filing_CTFN-20261203-AB12CD.pdf');
  });
});
