/* Quipu como aplicación: se instala, se abre sin internet y se pone al día sola. La otra mitad está en sw.js. */
const etiqueta = n => document.querySelector(`meta[name="${n}"]`), MIA = Number((etiqueta('version') || {}).content) || 0;
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Color de la barra del teléfono: sigue a lo que hay arriba. Sin nombre, blanco. */
export function colorDeArriba(nombre) { const m = etiqueta('theme-color'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue(`--${nombre || 'papel'}`).trim(); }

/** Recarga sin que la persona pierda el lugar. Una sola vez por versión: si Cloudflare todavía entrega la anterior, no se queda dando vueltas. */
function recargar(version) { try { if (sessionStorage.alDia === version) return; sessionStorage.alDia = version; sessionStorage.altura = Math.round(scrollY); } catch { return; } location.reload(); }
function volverALugar() {
  let y = 0; try { y = +sessionStorage.altura || 0; sessionStorage.removeItem('altura'); } catch { return; } if (!y) return;
  const t0 = Date.now(), t = setInterval(() => { if (document.documentElement.scrollHeight >= y + innerHeight) { scrollTo(0, y); clearInterval(t); } else if (Date.now() - t0 > 5e3) clearInterval(t); }, 80);
}

export function iniciar() {
  if (!MIA || !('serviceWorker' in navigator)) return; volverALugar();
  const sw = navigator.serviceWorker; let nueva = null, desde = Date.now(), tocada = false;
  const revisarSi = () => { if (nueva && (document.hidden || (!tocada && Date.now() - desde < 2e4))) recargar(nueva); };   // recién abierta y sin tocar, o cuando no la están mirando: nunca a mitad de la lectura
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { tocada = true; }, { passive: true });
  sw.addEventListener('message', e => { const v = e.data && e.data.version; if (Number(v) > MIA) { nueva = v; revisarSi(); } });
  const preguntar = () => { if (sw.controller) sw.controller.postMessage('version'); }; sw.addEventListener('controllerchange', preguntar);
  const registrar = () => sw.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    const buscar = () => reg.update().catch(() => {}); setInterval(() => { if (!document.hidden) buscar(); }, 10 * 6e4);   // en una noche larga, con la página abierta
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { desde = Date.now(); tocada = false; preguntar(); buscar(); } revisarSi(); });
  }).catch(() => {});
  if (document.readyState === 'complete') registrar(); else addEventListener('load', registrar);
  // La imagen al abrir en iPhone y iPad: cada tamaño de pantalla pide la suya
  if (esIOS()) { const l = document.createElement('link'), [a, h] = [screen.width, screen.height].sort((x, y) => x - y).map(x => Math.round(x * devicePixelRatio)); l.rel = 'apple-touch-startup-image'; l.media = '(orientation: portrait)'; l.href = `/arranque/${a}x${h}.png`; document.head.append(l); }
}

/** El navegador avisa que se puede instalar antes de que la página termine de dibujarse: se guarda para el botón. */
let pedido = null; const oyentes = new Set();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; oyentes.forEach(f => f()); }); addEventListener('appinstalled', () => { pedido = null; oyentes.forEach(f => f()); });
export const alCambiar = f => { oyentes.add(f); return () => oyentes.delete(f); };
export const sePuedeInstalar = () => !!pedido;
export async function instalar() { const p = pedido; if (!p) return; pedido = null; await p.prompt(); await p.userChoice.catch(() => {}); oyentes.forEach(f => f()); }
