import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

beforeEach(() => {
  vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', 'nlgwboum');
  vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', 'ctfn_documents_unsigned');
  vi.stubEnv('VITE_CLOUDINARY_UPLOAD_FOLDER', 'ctfn/applications');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
});

window.URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
window.URL.revokeObjectURL = vi.fn();
window.scrollTo = vi.fn();
