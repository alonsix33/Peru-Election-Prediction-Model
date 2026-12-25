import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dirección pública, para la imagen que se ve al compartir. Cloudflare Pages da la de cada versión (1a2b3c4d.sitio.pages.dev); en main se usa la fija.
const { SITIO_URL, CF_PAGES_URL = '', CF_PAGES_BRANCH } = process.env;
const SITIO = (SITIO_URL || (CF_PAGES_BRANCH === 'main' ? CF_PAGES_URL.replace(/\/\/[0-9a-f]{8}\./, '//') : CF_PAGES_URL)).replace(/\/$/, '');

export default defineConfig({
  plugins: [react(), { name: 'sitio', transformIndexHtml: html => html.replaceAll('%SITIO%', SITIO) }],
  server: { proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } }
});
