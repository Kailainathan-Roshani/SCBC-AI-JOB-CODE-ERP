// Builds the UI against the in-memory fake (test/fakeFirestore.js) for browser testing only.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  define: { 'import.meta.env.VITE_USE_EMULATOR': JSON.stringify('true') },
  resolve: { alias: {
    'firebase/firestore': path.resolve('test/fakeFirestore.js'),
    'firebase/app': path.resolve('test/fakeApp.js'),
  } },
  build: { outDir: 'dist-fake' },
});
