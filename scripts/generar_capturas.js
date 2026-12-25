#!/usr/bin/env node
'use strict';
/** Las capturas que Android y Chrome muestran al instalar. Con la elección de 2026.  cd frontend && npm run build && cd .. && node scripts/generar_capturas.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { servir } = require('./pruebas/lib_sitio'), D = path.join(__dirname, '../frontend/public/capturas');
(async () => {
  const s = await servir(), b = await chromium.launch(), foto = async (f, width, height, deviceScaleFactor, hacer) => { const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); await s.api(p); await p.goto(s.url); await p.waitForSelector('.cols'); await p.evaluate(() => document.fonts.ready); if (hacer) await p.evaluate(hacer); await p.waitForTimeout(700); fs.mkdirSync(D, { recursive: true }); await p.screenshot({ path: `${D}/${f}.png` }); await c.close(); };
  const hasta = t => `(() => { const h = [...document.querySelectorAll('h2')].find(x => x.textContent.includes(${JSON.stringify(t)})); scrollTo(0, scrollY + h.getBoundingClientRect().top - 96); })()`;
  await foto('celular-1', 412, 824, 2); await foto('celular-2', 412, 824, 2, hasta('Cómo avanzó')); await foto('celular-3', 412, 824, 2, hasta('Región por región')); await foto('computadora', 1280, 800, 1.5);
  await b.close(); s.cerrar(); console.log(fs.readdirSync(D).map(f => `${f} ${Math.round(fs.statSync(path.join(D, f)).size / 1024)} KB`).join('\n'));
})();
