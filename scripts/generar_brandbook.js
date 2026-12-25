#!/usr/bin/env node
'use strict';
/**
 * El brand book: brandbook/brandbook.html en un solo archivo que se abre con doble clic y sin internet, el logo en SVG y PNG, y los colores en
 * JSON. Todo sale de las mismas fuentes que la página (marca.css, logo.json y sus piezas reales), así que no se copia nada a mano.
 *   node scripts/generar_brandbook.js        (~15 s; necesita Playwright con Chromium)
 * `npm test` avisa si algo de eso cambió y falta volver a correrlo.
 */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process'), R = path.join(__dirname, '..'), FE = path.join(R, 'frontend'), BB = path.join(R, 'brandbook');
const FUENTES = ['frontend/src/marca.css', 'frontend/src/logo.json', 'frontend/src/marca/Guia.jsx', 'frontend/src/marca/guia.css'], huella = () => crypto.createHash('sha256').update(FUENTES.map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n')).digest('hex').slice(0, 12);
module.exports = { huella };
if (require.main === module) (async () => {
  const { chromium } = require('playwright'), L = require(FE + '/src/logo.json'), css = fs.readFileSync(FE + '/src/marca.css', 'utf8'), color = {}; for (const m of css.matchAll(/--([a-z-]+):(#[0-9a-f]{3,6});\s*\/\*\s*([^*]+?)\s*\*\//gi)) color[m[1]] = { valor: m[2].length === 4 ? '#' + [...m[2].slice(1)].map(c => c + c).join('') : m[2], uso: m[3] };
  const { azul, amarillo, tinta, papel } = Object.fromEntries(Object.entries(color).map(([k, v]) => [k, v.valor])), LG = path.join(BB, 'logo'); fs.mkdirSync(LG, { recursive: true });
  // El logo. La caja incluye el espacio libre mínimo: el ancho del nudo de la punta (15 de 64)
  const q = (t, a) => `<path d="${L.anillo}" fill="none" stroke="${t}" stroke-width="10" stroke-linecap="round"/><path d="${L.aguja}" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/>${L.nudos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`).join('')}`;
  const svg = (w, h, x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${x}</svg>`, solo = (t, a, f) => svg(94, 94, `${f ? `<rect width="94" height="94" fill="${f}"/>` : ''}<g transform="translate(14.7 14.7)">${q(t, a)}</g>`);
  const N = L.nombre, k = 0.5, ancho = Math.ceil(15 + 64 + 15 + N.ancho * k + 15), con = (t, a, f) => svg(ancho, 94, `${f ? `<rect width="${ancho}" height="94" fill="${f}"/>` : ''}<g transform="translate(14.7 14.7)">${q(t, a)}</g><path transform="translate(${15 + 64 + 15} ${(47 + N.mayuscula * k / 2).toFixed(2)}) scale(${k})" d="${N.d}" fill="${t}"/>`);
  const LOGOS = { 'quipu': solo(tinta, azul), 'quipu-sobre-azul': solo(papel, amarillo, azul), 'quipu-claro': solo(papel, amarillo), 'quipu-una-tinta': solo(tinta, tinta), 'quipu-una-tinta-blanca': solo(papel, papel), 'quipu-con-nombre': con(tinta, azul), 'quipu-con-nombre-sobre-azul': con(papel, amarillo, azul), 'quipu-con-nombre-claro': con(papel, amarillo) };
  const b = await chromium.launch(), p = await b.newPage(); for (const [n, x] of Object.entries(LOGOS)) { fs.writeFileSync(`${LG}/${n}.svg`, x + '\n'); const [, w, h] = x.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number), W = Math.round(1024 * w / h); await p.setViewportSize({ width: W, height: 1024 }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${W}px;height:1024px}</style>${x}`); fs.writeFileSync(`${LG}/${n}.png`, await p.screenshot({ omitBackground: true })); }
  await b.close(); fs.copyFileSync(FE + '/public/favicon.svg', LG + '/icono-app.svg'); fs.copyFileSync(FE + '/public/icono-512.png', LG + '/icono-app.png');
  const cand = [...fs.readFileSync(R + '/backend/services/quipu.js', 'utf8').match(/const PALETA = \[([^\]]*)\]/)[1].matchAll(/#[0-9a-f]{6}/g)].map(x => x[0]);
  fs.writeFileSync(BB + '/colores.json', JSON.stringify({ nota: 'Generado desde frontend/src/marca.css. No se edita a mano.', colores: color, candidatos: cand }, null, 2) + '\n');
  // El libro: las piezas reales, en un solo archivo
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'brandbook-')); execFileSync('npx', ['vite', 'build', '-c', 'vite.marca.config.js', '--outDir', T, '--logLevel', 'error'], { cwd: FE, stdio: 'inherit' });
  const A = f => fs.readFileSync(path.join(T, 'assets', fs.readdirSync(T + '/assets').find(x => x.endsWith(f))), 'utf8'), ico = 'data:image/svg+xml;base64,' + fs.readFileSync(FE + '/public/favicon.svg').toString('base64');
  fs.writeFileSync(BB + '/brandbook.html', `<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>Brand book de Quipu</title>\n<meta name="huella" content="${huella()}">\n<link rel="icon" href="${ico}">\n<style>${A('.css')}</style>\n</head>\n<body>\n<div id="root"></div>\n<script type="module">${A('.js').replace(/<\/(script)/gi, '<\\/$1')}</script>\n</body>\n</html>\n`);
  fs.rmSync(T, { recursive: true, force: true }); console.log(['brandbook.html', 'colores.json', ...fs.readdirSync(LG).map(f => 'logo/' + f), ...fs.readdirSync(BB + '/letras').map(f => 'letras/' + f)].map(f => `${f}  ${Math.round(fs.statSync(path.join(BB, f)).size / 1024)} KB`).join('\n'));
})();
