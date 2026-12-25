import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dirección pública, para la imagen que se ve al compartir. Cloudflare Pages la da sola en CF_PAGES_URL.
const SITIO = (process.env.SITIO_URL || process.env.CF_PAGES_URL || '').replace(/\/$/, '');

export default defineConfig({
  plugins: [react(), { name: 'sitio', transformIndexHtml: html => html.replaceAll('%SITIO%', SITIO) }],
  server: { proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } }
});
