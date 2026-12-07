import '@testing-library/jest-dom';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

window.URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
window.URL.revokeObjectURL = vi.fn();
window.scrollTo = vi.fn();
