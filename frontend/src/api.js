import { useEffect, useRef, useState } from 'react';

const BASE = (import.meta.env.VITE_API_URL || '') + '/api', CADA = 30e3;
async function traer(ruta) { const r = await fetch(BASE + ruta, { signal: AbortSignal.timeout(20e3) }); if (!r.ok) throw new Error(`Respuesta ${r.status}`); return r.json(); }

/** La elección que se está viendo. Se actualiza sola; si una consulta falla, se queda con lo último que llegó y vuelve a intentar. */
export function useEleccion(id) {
  const [e, poner] = useState({ datos: null, fallas: 0 }), vivo = useRef(null);
  useEffect(() => {
    let reloj, fin = false; vivo.current = id; poner(x => (x.datos && (!id || x.datos.eleccion === id) ? x : { datos: null, fallas: 0 }));
    const ir = async () => {
      clearTimeout(reloj); let espera = CADA;
      try { const datos = await traer('/quipu' + (id ? `?eleccion=${encodeURIComponent(id)}` : '')); if (fin) return; if (!datos.lectura || !datos.regiones) throw new Error('respuesta incompleta'); poner({ datos, fallas: 0 }); if (datos.cerrada) espera = 0; }
      catch { if (fin) return; poner(x => ({ ...x, fallas: x.fallas + 1 })); espera = 8e3; }
      if (espera && !document.hidden) reloj = setTimeout(ir, espera);
    };
    const volver = () => { if (!document.hidden) ir(); };   // con el celular bloqueado no se consulta; al volver, de inmediato
    ir(); document.addEventListener('visibilitychange', volver); return () => { fin = true; clearTimeout(reloj); document.removeEventListener('visibilitychange', volver); };
  }, [id]);
  return e;
}
/** Provincias y distritos de una región. Se pide solo cuando alguien abre la lista. */
export function useRegion(eleccion, region, version, abierta) {
  const [d, poner] = useState(null), clave = `${eleccion}/${region}`;
  useEffect(() => { if (!abierta) return undefined; let fin = false; traer(`/quipu/region/${region}?eleccion=${encodeURIComponent(eleccion)}`).then(j => { if (!fin) poner({ clave, ...j }); }).catch(() => { if (!fin) poner(x => (x && x.clave === clave ? x : { clave, falla: true })); }); return () => { fin = true; }; }, [clave, eleccion, region, version, abierta]);
  return d && d.clave === clave ? d : null;
}
