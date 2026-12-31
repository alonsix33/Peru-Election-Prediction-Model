import { probabilidad } from '../textos';

/* De la respuesta del servidor a lo que dibuja la página. Aquí no hay nombres de candidatos: todo llega con los datos. */
export const GRIS = '#6d6d6d';
const luz = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Texto sobre el color de un candidato: blanco, o tinta si es claro. Hay partidos de verde claro y de amarillo */
export const sobre = h => (luz(h) > 0.3 ? '#111111' : '#ffffff');

/** Segunda vuelta: el primer candidato va a la derecha de la aguja (ventaja positiva) y el segundo a la izquierda. */
export function leer(j) {
  const v = j.tipo === 'segunda' ? 2 : 1, antes = j.status !== 'ok', fin = !!j.termino, cands = j.candidatos.map(c => ({ ...c, color: c.color || GRIS }));
  const cerrar = (H, f) => (fin && H.length && H[H.length - 1].p < 100 ? [...H, { p: 100, t: null, ...f }] : H);   // el recorrido termina en el resultado
  const e = { v, antes, fin, id: j.eleccion, nombre: j.nombre, fecha: j.fecha, p: j.pct_actas || 0, t: j.captured_at, titulo: j.lectura.titulo, corta: j.lectura.titulo_corto || j.lectura.titulo, detalle: j.lectura.detalle, si: ['final', 'llamada'].includes(j.lectura.estado), porque: j.lectura.porque, cruce: j.cruce || null, vueltas: j.vueltas || [], enVivo: j.en_vivo, pronto: !!j.pronto, quieto: j.sin_novedad_desde,
    regiones: j.regiones, porContar: !fin && j.por_contar && j.por_contar.votos >= 1000 ? j.por_contar : null, resto: j.resto || [], llamada: j.llamada || [], nombres: j.nombres || {}, corto: k => ((j.nombres || {})[k] || {}).corto || 'Otro', tono: k => ((j.nombres || {})[k] || {}).color || GRIS };
  if (v === 2) {
    const [A, B] = cands, firme = (e.llamada.find(x => x.firme) || {}).codigo; Object.assign(e, { A, B });
    if (antes) return { ...e, cands };
    const g = 2 * A.proy - 100, cr = 2 * A.crudo - 100, gana = fin ? (A.votos > B.votos ? A : B).codigo : firme;
    return { ...e, g, glo: 2 * A.lo - 100, ghi: 2 * A.hi - 100, cr, gana, dm: Math.abs(g) < 1 ? 2 : 1, dc: Math.abs(cr) < 1 ? 2 : 1, cands: cands.map(c => ({ ...c, firme: c.codigo === gana, fuera: !!gana && c.codigo !== gana })).sort((a, b) => b.firme - a.firme || b.proy - a.proy),
      hist: cerrar(j.history.map(h => ({ p: h.pct_actas, t: h.time, cr: 2 * h.crudo - 100, g: 2 * h.proy - 100, glo: 2 * h.lo - 100, ghi: 2 * h.hi - 100 })), { cr, g, glo: g, ghi: g }) };
  }
  const listos = cands.filter(c => c.firme).length >= 2;
  return { ...e, dm: 1, dc: 1, listos, cands: cands.map(c => ({ ...c, fuera: listos && !c.firme })), hist: antes ? [] : j.history.map(h => ({ p: h.pct_actas, t: h.time, de: Object.fromEntries(h.candidatos.map(c => [c.codigo, c])) })) };
}
/** Qué tan seguro está Quipu, sobre quien va adelante. Nada antes de los primeros votos, al inicio de la noche ni al terminar. */
export function confianza(e) {
  if (e.antes || e.fin) return null;
  const c = e.v === 2 ? e.cands.find(x => x.codigo === e.gana) || e.cands[0] : e.cands.filter(x => !x.firme).sort((a, b) => b.prob - a.prob)[0]; if (!c || (e.v === 1 && e.listos) || (e.pronto && !c.firme)) return null;
  const dice = `de probabilidad${c.firme ? '' : ` de que ${e.v === 2 ? 'gane' : 'pase'} ${c.nombre}`}`.split(' ');   // en palabras: la última va pegada al signo de pregunta
  return { c, dice, texto: c.firme ? 'Más de 99%' : probabilidad(c.prob), que: e.v === 2 ? 'gane' : 'pase', haria: e.v === 2 ? 'ganaría' : 'pasaría', de100: c.firme ? 'más de 99' : c.prob < 0.01 ? 'menos de 1' : Math.min(99, Math.round(100 * c.prob)) };
}
/** De qué lado está una ventaja */
export const lado = (e, g) => (g >= 0 ? e.A : e.B);
