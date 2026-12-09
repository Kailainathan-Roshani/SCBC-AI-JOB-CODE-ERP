import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { environment: 'node', include: ['src/services/*.integration.js'], env: { VITE_USE_EMULATOR: 'true' }, testTimeout: 30000 },
});
