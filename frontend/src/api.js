import { useEffect, useRef, useState } from 'react';

const SERVIDOR = (import.meta.env.VITE_API_URL || '').replace(/\/$/, ''), BASE = (SERVIDOR && !/^https?:/.test(SERVIDOR) ? 'https://' : '') + SERVIDOR + '/api', CADA = 30e3;   // en Cloudflare, la variable de las vistas previas está escrita sin https://
async function traer(ruta) { const r = await fetch(BASE + ruta, { signal: AbortSignal.timeout(20e3) }); if (!r.ok) throw new Error(`Respuesta ${r.status}`); return r.json(); }

/* Lo último que llegó queda guardado en el teléfono, para abrir sin internet. `viejo` avisa que se está viendo eso y no algo recién llegado. */
const lugar = id => `quipu:1:${id || 'actual'}`, guardar = (id, d) => { try { localStorage.setItem(lugar(id), JSON.stringify(d)); } catch { /* sin espacio o en modo privado: se sigue igual */ } };
const guardado = id => { try { const d = JSON.parse(localStorage.getItem(lugar(id))); return d && d.lectura && d.regiones ? d : null; } catch { return null; } };

/** La otra vuelta también se guarda, una vez, para poder pasar a ella sin internet. */
const pedidas = new Set(), traerLaOtra = d => (d.vueltas || []).filter(v => v.id !== d.eleccion && !pedidas.has(v.id)).forEach(v => { pedidas.add(v.id); traer(`/quipu?eleccion=${encodeURIComponent(v.id)}`).then(x => { if (x.lectura && x.regiones) guardar(v.id, x); }).catch(() => pedidas.delete(v.id)); });

/** La elección que se está viendo. Se actualiza sola; si una consulta falla, se queda con lo último que llegó y vuelve a intentar. */
export function useEleccion(id) {
  const [e, poner] = useState({ datos: null, fallas: 0 }), vivo = useRef(null);
  useEffect(() => {
    let reloj, fin = false; vivo.current = id; poner(x => (x.datos && (!id || x.datos.eleccion === id) ? x : { datos: null, fallas: 0 }));
    const ir = async () => {
      clearTimeout(reloj); let espera = CADA;
      try { const datos = await traer('/quipu' + (id ? `?eleccion=${encodeURIComponent(id)}` : '')); if (fin) return; if (!datos.lectura || !datos.regiones) throw new Error('respuesta incompleta'); poner({ datos, fallas: 0 }); guardar(id, datos); traerLaOtra(datos); if (datos.cerrada) espera = 0; }
      catch { if (fin) return; poner(x => { const g = x.datos ? null : guardado(id); return { datos: x.datos || g, fallas: x.fallas + 1, viejo: x.viejo || !!g }; }); espera = 8e3; }
      if (espera && !document.hidden) reloj = setTimeout(ir, espera);
    };
    const volver = () => { if (!document.hidden) ir(); };   // con el celular bloqueado no se consulta; al volver, de inmediato
    ir(); document.addEventListener('visibilitychange', volver); addEventListener('online', volver); return () => { fin = true; clearTimeout(reloj); document.removeEventListener('visibilitychange', volver); removeEventListener('online', volver); };
  }, [id]);
  return e;
}
/** Provincias y distritos de una región (null = ninguna). Si falla, vuelve a intentar sola. */
export function useRegion(eleccion, region, version) {
  const [d, poner] = useState(null), clave = `${eleccion}/${region}`;
  useEffect(() => {
    if (!region) return undefined; let fin = false, reloj;
    const ir = () => traer(`/quipu/region/${region}?eleccion=${encodeURIComponent(eleccion)}`).then(j => { if (!fin) poner({ clave, ...j }); }).catch(() => { if (fin) return; poner(x => (x && x.clave === clave ? x : { clave, falla: true })); reloj = setTimeout(ir, 8e3); });
    ir(); return () => { fin = true; clearTimeout(reloj); };
  }, [clave, eleccion, region, version]);
  return d && d.clave === clave ? d : null;
}
