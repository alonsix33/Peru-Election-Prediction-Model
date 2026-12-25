/*
 * Lo que hace que Quipu se pueda instalar y abrir sin internet. vite.config.js completa las tres constantes y lo publica en /sw.js.
 *
 *   La página    siempre se pide a internet primero, así que al abrir se ve lo último. Lo guardado solo entra si no hay red o tarda más de 4 s.
 *   Los archivos (código, estilos, letras) salen de lo guardado: su nombre cambia si cambian, nunca quedan viejos.
 *   Los votos    no pasan por aquí. Los pide y los guarda src/api.js, que dice cuándo son viejos.
 *
 * Recién publicada, Cloudflare puede responder la portada en vez de un archivo, con código 200. Por eso nada se guarda sin revisar qué es:
 * si algo no cuadra se descarta todo y se sigue con la versión anterior, que está completa.
 *
 * Para apagarlo en una emergencia, publicar este archivo con solo esto:
 *   self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
 */
const VERSION = '__VERSION__', ENTRADA = '__ENTRADA__', ARCHIVOS = ['__ARCHIVOS__'], CAJA = `quipu-${VERSION}`;
const TIPO = { js: /javascript/, css: /css/, woff2: /font|octet/, svg: /svg/, png: /png/, webmanifest: /json/ };

async function traer(u) {
  const r = await fetch(u, { cache: 'reload' }), tipo = r.headers.get('content-type') || '';
  if (!r.ok || r.redirected || !(u === '/' ? /html/ : TIPO[u.split('.').pop()]).test(tipo)) throw new Error(`${u} no llegó bien`);
  if (u === '/' && !(await r.clone().text()).includes(ENTRADA)) throw new Error('la portada es de otra versión');
  return r;
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CAJA);
  try { await Promise.all(ARCHIVOS.map(async u => c.put(u, await traer(u)))); } catch (x) { await caches.delete(CAJA); throw x; }   // se reintenta solo en la próxima revisión
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const viejas = (await caches.keys()).filter(k => k.startsWith('quipu-') && k !== CAJA); await Promise.all(viejas.slice(0, -1).map(k => caches.delete(k)));   // se queda la anterior, por si hay una pestaña abierta con ella
  if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'version') e.source.postMessage({ version: VERSION }); });

async function portada(e) {
  const red = (async () => { const r = (await e.preloadResponse) || await fetch(e.request); if (r.status >= 500) throw new Error('el servidor falló'); return r; })();
  e.waitUntil(red.catch(() => {}));
  try { return await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('muy lenta')), 4000))]); } catch { return (await (await caches.open(CAJA)).match('/')) || red; }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') e.respondWith(portada(e));
  else e.respondWith((async () => (await (await caches.open(CAJA)).match(u.pathname)) || (await caches.match(u.pathname)) || fetch(e.request))());   // primero esta versión, luego la anterior
});
