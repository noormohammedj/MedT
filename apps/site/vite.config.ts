import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps asset paths relative so the built site works from any
// sub-path (GitHub Pages, a preview host or a plain folder).
export default defineConfig({
  base: './',
  plugins: [react()],
  // One small page: a single bundle is simpler than code-splitting here.
  build: { chunkSizeWarningLimit: 700 },
});
