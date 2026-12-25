#!/usr/bin/env node
'use strict';
/**
 * El logo de Quipu en todos los tamaños. La forma vive en frontend/src/logo.json: una Q abierta que es a la vez la aguja de la página
 * (azul, lo que calculamos) y una cuerda de quipu con sus nudos. Junto al nombre va suelto; como icono, en cuadro azul.
 *   node scripts/generar_iconos.js        escribe frontend/public (necesita Playwright con Chromium)
 */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), PUB = path.join(__dirname, '../frontend/public'), L = require('../frontend/src/logo.json');
const AZUL = '#1d3fd1', AMARILLO = '#ffe98a', BLANCO = '#fff';
const marca = (t, a) => `<path d="${L.anillo}" fill="none" stroke="${t}" stroke-width="10" stroke-linecap="round"/><path d="${L.aguja}" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/>${L.nudos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`).join('')}`;
/** escala: cuánto del cuadro ocupa la Q. En chico ocupa más, para que se lea. esquina 0: el teléfono recorta la forma. */
const icono = (escala, esquina = 14, fondo = AZUL, t = BLANCO, a = AMARILLO) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${fondo ? `<rect width="64" height="64" rx="${esquina}" fill="${fondo}"/>` : ''}<g transform="translate(32 32) scale(${escala}) translate(-32.6 -32.6)">${marca(t, a)}</g></svg>`;
/** Un .ico con varios PNG adentro */
function ico(L_) { const cab = Buffer.alloc(6 + 16 * L_.length); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(L_.length, 4); let pos = cab.length; L_.forEach(([n, b], i) => { const o = 6 + 16 * i; cab[o] = n; cab[o + 1] = n; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(b.length, o + 8); cab.writeUInt32LE(pos, o + 12); pos += b.length; }); return Buffer.concat([cab, ...L_.map(x => x[1])]); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), esc = (f, x) => fs.writeFileSync(path.join(PUB, f), x);
  const png = async (svg, n) => { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`); return p.screenshot({ omitBackground: true }); };
  esc('favicon.svg', icono(0.78)); esc('favicon.ico', ico([[16, await png(icono(0.88, 12), 16)], [32, await png(icono(0.82), 32)], [48, await png(icono(0.78), 48)]]));
  esc('apple-touch-icon.png', await png(icono(0.7, 0), 180)); esc('icono-192.png', await png(icono(0.74), 192)); esc('icono-512.png', await png(icono(0.74), 512));
  esc('icono-android-512.png', await png(icono(0.56, 0), 512));                                   // Android lo recorta en círculo, gota o cuadrado
  esc('icono-mono-512.png', await png(icono(0.56, 0, null, BLANCO, BLANCO), 512));                // Android con iconos del color del teléfono
  esc('icono-mascara.svg', icono(1, 0, null, '#000', '#000'));                                    // pestañas fijadas en Safari
  // La imagen mientras abre, en iPhone y iPad: una por tamaño de pantalla, en píxeles reales
  const PANTALLAS = [[640, 1136], [750, 1334], [828, 1792], [1125, 2436], [1170, 2532], [1179, 2556], [1206, 2622], [1242, 2208], [1242, 2688], [1260, 2736], [1284, 2778], [1290, 2796], [1320, 2868], [1488, 2266], [1536, 2048], [1620, 2160], [1640, 2360], [1668, 2224], [1668, 2388], [1668, 2420], [2048, 2732], [2064, 2752]];
  fs.mkdirSync(path.join(PUB, 'arranque'), { recursive: true }); for (const [w, h] of PANTALLAS) { const n = Math.round(w * 0.24); await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;height:${h}px;display:grid;place-items:center;background:#fff}svg{width:${n}px}</style><svg viewBox="0 0 64 64">${marca('#111', AZUL)}</svg>`); esc(`arranque/${w}x${h}.png`, await p.screenshot()); }
  const de = (src, sizes, type, purpose) => ({ src, sizes, type, ...(purpose ? { purpose } : {}) }), captura = (src, sizes, form_factor, label) => ({ src, sizes, type: 'image/png', form_factor, label }), atajo = (name, url) => ({ name, url, icons: [de('/icono-192.png', '192x192', 'image/png')] });
  esc('manifest.webmanifest', JSON.stringify({ id: '/', name: 'Quipu · Elecciones del Perú', short_name: 'Quipu', description: 'Cómo va el conteo de ONPE, quién ganaría y qué tan seguro es.', lang: 'es-PE', dir: 'ltr', start_url: '/', scope: '/', display: 'standalone', background_color: BLANCO + 'fff', theme_color: BLANCO + 'fff', categories: ['news', 'politics'], launch_handler: { client_mode: 'navigate-existing' },
    icons: [de('/favicon.svg', 'any', 'image/svg+xml'), de('/icono-192.png', '192x192', 'image/png'), de('/icono-512.png', '512x512', 'image/png'), de('/icono-android-512.png', '512x512', 'image/png', 'maskable'), de('/icono-mono-512.png', '512x512', 'image/png', 'monochrome')],
    shortcuts: [atajo('Resultados', '/'), atajo('Nuestras pruebas', '/#pruebas')],
    screenshots: [captura('/capturas/celular-1.png', '824x1648', 'narrow', 'Quién ganó y por cuánto'), captura('/capturas/celular-2.png', '824x1648', 'narrow', 'Cómo avanzó el conteo'), captura('/capturas/celular-3.png', '824x1648', 'narrow', 'Tu región, provincia y distrito'), captura('/capturas/computadora.png', '1920x1200', 'wide', 'Todo en una pantalla')] }, null, 2) + '\n');
  // Lo que se ve al compartir el enlace por WhatsApp o en redes
  await p.setViewportSize({ width: 1200, height: 630 }); const q = (n, t, a) => `<svg viewBox="0 0 64 64" width="${n}" height="${n}">${marca(t, a)}</svg>`;
  await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Extra+Condensed:wght@800&family=Sofia+Sans:wght@500;800&display=swap" rel="stylesheet"><style>body{margin:0;width:1200px;height:630px;background:${AZUL};color:#fff;overflow:hidden;position:relative}.c{padding:58px 72px}.n{display:flex;align-items:center;gap:16px;font:800 46px "Sofia Sans"}h1{font:800 150px/.88 "Sofia Sans Extra Condensed";margin:44px 0 30px}p{font:500 37px/1.25 "Sofia Sans";max-width:600px;margin:0}.g{position:absolute;right:56px;top:110px}</style><div class="c"><div class="n">${q(62, BLANCO, AMARILLO)}Quipu</div><h1>¿Quién va<br>ganando?</h1><p>El conteo de ONPE y cómo terminaría la elección</p></div><div class="g">${q(430, BLANCO, AMARILLO)}</div>`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  if (!await p.evaluate(() => document.fonts.check('800 150px "Sofia Sans Extra Condensed"'))) throw new Error('no cargó la tipografía');
  esc('compartir.png', await p.screenshot()); await b.close(); console.log(fs.readdirSync(PUB).filter(f => fs.statSync(path.join(PUB, f)).isFile()).map(f => `${f} ${Math.round(fs.statSync(path.join(PUB, f)).size / 102.4) / 10} KB`).join('\n'));
})();
