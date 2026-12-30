'use strict';
/** Sirve frontend/dist como lo hace Cloudflare, y contesta /api/quipu con los servicios de verdad, sin base de datos. Para revisar la página en un navegador. */
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), Q = require(R + '/backend/services/quipu'), nada = { query: async () => ({ rows: [] }) };
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', ico: 'image/x-icon', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
/** o.carpeta(): de dónde servir ahora mismo. o.lenta(ruta): milisegundos que demora. o.falla(ruta): si devuelve true, responde la portada con código 200, como Cloudflare recién publicado. */
async function servir(o = {}) {
  const dist = o.carpeta || (() => path.join(R, 'frontend/dist')); if (!fs.existsSync(dist() + '/index.html')) { console.error('Primero: cd frontend && npm run build'); process.exit(1); }
  const srv = http.createServer(async (q, r) => { const D = dist(), ruta = new URL(q.url, 'http://x').pathname; if (o.lenta && o.lenta(ruta)) await new Promise(ok => setTimeout(ok, o.lenta(ruta))); const f = path.join(D, ruta === '/' ? 'index.html' : ruta), hay = f.startsWith(D) && fs.existsSync(f) && fs.statSync(f).isFile(); let g = hay ? f : D + '/404.html'; r.statusCode = hay ? 200 : 404; if (o.falla && o.falla(ruta)) { g = D + '/index.html'; r.statusCode = 200; } if (o.caida && o.caida()) return q.socket.destroy(); r.setHeader('content-type', TIPO[g.split('.').pop()] || 'text/plain'); r.setHeader('cache-control', 'public, max-age=0, must-revalidate'); r.end(fs.readFileSync(g)); });
  await new Promise(ok => srv.listen(o.puerto || 0, '127.0.0.1', ok));
  const api = (p, datos, region) => p.route('**/api/**', async r => { const u = new URL(r.request().url()), id = u.searchParams.get('eleccion') || 'r2_2026', m = u.pathname.match(/region\/(\d+)/), d = typeof datos === 'function' ? datos(u) : datos; if (d === null) return r.abort('internetdisconnected'); return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: m ? (d ? region || '{"grupos":[],"nombres":{}}' : (await Q.paraRegion(nada, id, m[1])).crudo.toString()) : JSON.stringify(d || await Q.proyeccionActual(nada, id)) }); });
  return { url: `http://localhost:${srv.address().port}/`, api, cerrar: () => srv.close() };
}
module.exports = { servir };
