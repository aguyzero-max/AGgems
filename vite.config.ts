import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite 8 + Rolldown. The site is a pure client-side SPA. On Vercel it is served
// from the domain root; on GitHub Pages it lives under /<repo>/ (e.g. /AGgems/).
// The deploy workflow sets VITE_BASE to the repository name so every asset,
// route, the service worker and the player frame resolve under that subfolder.
const base = process.env.VITE_BASE || '/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  // Cross-origin isolation in dev + preview lets the PSP core use threads
  // (SharedArrayBuffer). Cross-origin isolation needs COOP + COEP on the
  // top-level page as well as on /emulator-frame.html, so vercel.json applies
  // the same two headers to every route in production. SharedArrayBuffer in
  // the frame is what makes ppsspp (EJS_threads) work.
  server: {
    host: '0.0.0.0',
    port: 3000,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Keep the React/Motion runtime stable across deploys so returning
        // visitors keep it in the service-worker cache.
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (id.includes('motion') || id.includes('framer-motion')) return 'motion';
            if (id.includes('react-router') || id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) {
              return 'react';
            }
            if (id.includes('lucide-react')) return 'icons';
          }
          return undefined;
        },
      },
    },
  },
});
