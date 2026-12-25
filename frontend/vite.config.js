import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dirección pública, para la imagen que se ve al compartir. Cloudflare Pages da la de cada versión (1a2b3c4d.sitio.pages.dev); en main se usa la fija.
const { SITIO_URL, CF_PAGES_URL = '', CF_PAGES_BRANCH } = process.env;
const SITIO = (SITIO_URL || (CF_PAGES_BRANCH === 'main' ? CF_PAGES_URL.replace(/\/\/[0-9a-f]{8}\./, '//') : CF_PAGES_URL)).replace(/\/$/, '');

/** Arma /sw.js con la lista de archivos de esta versión, y anota la versión en la página. La versión es la hora: la más nueva siempre es mayor. */
const VERSION = String(Date.now()), FIJOS = ['/favicon.svg', '/icono-192.png', '/manifest.webmanifest'];
const aplicacion = () => { let raiz = false; return {
  name: 'aplicacion', apply: 'build', enforce: 'post', configResolved: c => { raiz = c.base === '/'; },
  transformIndexHtml: { order: 'post', handler: (html, { bundle = {} }) => { const letras = Object.keys(bundle).filter(f => /\.woff2$/.test(f) && !f.includes('-ext-')); return html.replace('</title>', `</title>${raiz ? `\n    <meta name="version" content="${VERSION}" />` : ''}${letras.map(f => `\n    <link rel="preload" href="${raiz ? '/' : './'}${f}" as="font" type="font/woff2" crossorigin />`).join('')}`); } },
  generateBundle(_, bundle) {
    if (!raiz) return; const L = Object.values(bundle), entrada = L.find(x => x.type === 'chunk' && x.isEntry).fileName, archivos = ['/', ...L.map(x => '/' + x.fileName).filter(f => /\.(js|css|woff2)$/.test(f) && !f.includes('-ext-')), ...FIJOS];
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8').replace("'__VERSION__'", `'${VERSION}'`).replace('__ENTRADA__', entrada).replace("'__ARCHIVOS__'", archivos.map(f => `'${f}'`).join(', ')) });
  },
}; };

export default defineConfig({
  plugins: [react(), { name: 'sitio', transformIndexHtml: html => html.replaceAll('%SITIO%', SITIO) }, aplicacion()],
  server: { proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } }
});
