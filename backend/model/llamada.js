'use strict';
/**
 * La llamada: cuándo decir públicamente que alguien ganó.
 *
 * Una llamada no se deshace, así que no basta con que un corte la permita. Tiene que SOSTENERSE: probabilidad sobre el
 * umbral, sin ninguna alerta y para el mismo candidato, en todos los cortes mientras el conteo avanza `avance` puntos. En la
 * cola (desde `cola`% de actas) casi no entran votos y ahí valen también `horas`; antes no, porque un conteo detenido no
 * aporta nada nuevo. Una vez firme, no cambia.
 *
 * La duda es la que declara el motor, sin corregir. Hubo un calibrador que la recortaba según el tipo de noche: en promedio
 * acertaba, pero quitaba protección justo en los casos raros. Ver docs/QUIPU.md, "Lo que se descartó".
 */
const REGLA = { umbral: 0.99, avance: 2, horas: 2, cola: 90, duda: 0.8 };

/**
 * regla.avance < 0 llama al primer corte (solo para comparar).
 * @param {Array} h cortes en orden: { t: ms, p: % de actas, prob: probabilidad de A, alerta: motivo que impide llamar ('' = ninguno) }
 * @returns {{ estado: 'llamada'|'por_confirmar'|'sin_llamar', lado?: 'A'|'B', i?: number, desde?: number, en_duda?: boolean }}
 *          i: corte en que quedó firme; desde: corte en que empezó a cumplirse
 */
function decidir(h, regla = REGLA) {
  const r = { ...REGLA, ...regla }; let ini = -1, lado = null;
  for (let i = 0; i < h.length; i++) {
    const { t, p, prob, alerta } = h[i], l = prob > 0.5 ? 'A' : 'B', ok = !alerta && Math.max(prob, 1 - prob) > r.umbral;
    if (!ok) { ini = -1; lado = null; continue; } if (l !== lado) { ini = i; lado = l; }
    const avanzo = i > ini && p - h[ini].p >= r.avance - 1e-6, espero = i > ini && h[ini].p >= r.cola && t - h[ini].t >= r.horas * 3600e3;
    if (r.avance < 0 || avanzo || espero || p >= 100) { const u = h[h.length - 1], pr = lado === 'A' ? u.prob : 1 - u.prob; return { estado: 'llamada', lado, i, desde: ini, en_duda: pr < r.duda }; }
  }
  return ini >= 0 ? { estado: 'por_confirmar', lado, desde: ini } : { estado: 'sin_llamar' };
}

/** Las alertas del motor, dichas para el público. */
const EN_CLARO = {
  'falta representación: hay departamentos grandes sin contar': 'todavía hay departamentos grandes sin contar',
  'faltan los votos por distrito': 'todavía no llega el detalle por distrito',
  'lo contado no se parece a lo que falta': 'lo contado hasta ahora no representa a lo que falta',
  'faltan cortes: con una sola foto no se distingue el sesgo de llegada': 'hay que ver avanzar el conteo un poco más',
};
const y = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '');
/**
 * La lectura en una frase, para el público. Nombra a alguien una sola vez: cuando la llamada es firme. No hay "favorito"
 * intermedio porque en las pruebas se arrepentía en 1 de cada 10 noches.
 * @param {Object} q { tipo: 'segunda'|'primera', firmes: [nombres], confirmando: bool, motivo, cerrada, pct, cruza: el margen incluye el 50% }
 */
function lectura({ tipo, firmes, confirmando, motivo, cerrada, pct, cruza = true }) {
  const n = firmes.length, act = pct != null ? `${Number(pct).toLocaleString('es-PE', { maximumFractionDigits: 1 })}% de actas` : '';
  if (cerrada) return { estado: 'final', titulo: `Ganó ${firmes[0]}`, detalle: 'Resultado oficial de ONPE, con 100% de actas.' };
  if (tipo === 'segunda' && n) return { estado: 'llamada', titulo: `Gana ${firmes[0]}`, detalle: `Quipu lo llamó con ${act}. Esta lectura ya no cambia.` };
  if (tipo === 'primera' && n >= 2) return { estado: 'llamada', titulo: `Pasan ${y(firmes)}`, detalle: 'Los dos a segunda vuelta. Esta lectura ya no cambia.' };
  const falta = confirmando ? 'Alguien se está despegando, pero falta confirmar que se sostenga.' : motivo && motivo !== 'diferencia dentro del margen' && motivo !== 'el pase todavía se pelea' ? `Por ahora no se puede saber: ${EN_CLARO[motivo] || motivo}.` : null;
  if (tipo === 'primera') return n ? { estado: 'parcial', titulo: `Pasa ${firmes[0]}`, detalle: falta || 'El segundo lugar todavía se pelea.' } : { estado: 'sin_favorito', titulo: 'Sin clasificados claros', detalle: falta || 'Con lo contado, el pase todavía se pelea.' };
  return { estado: 'sin_favorito', titulo: 'Sin favorito claro', detalle: falta || (cruza ? 'La diferencia es menor que el margen: con lo contado, puede ganar cualquiera.' : 'Hay una ventaja mínima, pero todavía puede darse vuelta.') };
}
module.exports = { decidir, lectura, REGLA };
