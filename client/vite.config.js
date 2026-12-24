import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vercel sends the page straight from its own servers, so its public address is filled in while building.
// Everywhere else, the Roz server fills it in.
const { APP_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;
const siteUrl = process.env.VERCEL ? APP_URL || (vercel && `https://${vercel}`) : '';
const address = { name: 'site-address', transformIndexHtml: (html) => (siteUrl ? html.replaceAll('__SITE_URL__', siteUrl) : html) };

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), address],
  server: {
    port: 5180,
    strictPort: true,
    proxy: { '/api': 'http://localhost:4100' },
    fs: { allow: ['..'] },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
