import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Two entry points: the popup page and the background script. Both are emitted
// with stable names so manifest.json (public/) can reference them.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: { popup: 'popup.html', background: 'src/background.ts' },
      output: { entryFileNames: '[name].js' },
    },
  },
  test: { environment: 'node' },
});
