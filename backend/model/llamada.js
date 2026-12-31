'use strict';
/**
 * La llamada: cuándo decir públicamente que alguien ganó.
 *
 * Una llamada no se deshace, así que no basta con que un corte la permita. Tiene que SOSTENERSE: probabilidad sobre el
 * umbral, sin ninguna alerta y para el mismo candidato, en todos los cortes mientras el conteo avanza `avance` puntos. En la
 * cola (desde `cola`% de actas) casi no entran votos y ahí valen también `horas`; antes no, porque un conteo detenido no
 * aporta nada nuevo. Una vez firme, no cambia.
 *
 * Y si la proyección de ahora cae fuera del margen de error que ella misma dio hace un rato, ese margen no merece confianza: tampoco se llama
 * (examen AA). En una noche común no pasa casi nunca; pasa cuando se leen mal las actas o cuando una zona entera vota al revés de lo esperado.
 *
 * La duda es la que declara el motor, sin corregir. Hubo un calibrador que la recortaba según el tipo de noche: en promedio
 * acertaba, pero quitaba protección justo en los casos raros. Ver docs/QUIPU.md, "Lo que se descartó".
 */
const REGLA = { umbral: 0.99, avance: 2, horas: 2, cola: 90, duda: 0.8, mira: 30 };   // mira: cuántos puntos de actas hacia atrás se comparan los márgenes

/** ¿La proyección de ahora se salió del margen que declaró algún corte reciente? Con todo contado ya no hay proyección: es el resultado */
function sorpresa(h, i, mira) {
  const x = h[i]; if (!(x.margen > 0) || x.p >= 100) return false;
  for (let j = i - 1; j >= 0 && x.p - h[j].p <= mira; j--) if (h[j].margen > 0 && Math.abs(x.m - h[j].m) > h[j].margen) return true; return false;
}
/**
 * regla.avance < 0 llama al primer corte (solo para comparar).
 * @param {Array} h cortes en orden: { t: ms, p: % de actas, prob: probabilidad de A, alerta: motivo que impide llamar ('' = ninguno),
 *                  m y margen: la proyección y su margen de error, en puntos (si no vienen, no se comparan) }
 * @returns {{ estado: 'llamada'|'por_confirmar'|'sin_llamar', lado?: 'A'|'B', i?: number, desde?: number, en_duda?: boolean }}
 *          i: corte en que quedó firme; desde: corte en que empezó a cumplirse
 */
function decidir(h, regla = REGLA) {
  const r = { ...REGLA, ...regla }; let ini = -1, lado = null;
  for (let i = 0; i < h.length; i++) {
    const { t, p, prob, alerta } = h[i], l = prob > 0.5 ? 'A' : 'B', ok = !alerta && Math.max(prob, 1 - prob) > r.umbral && !sorpresa(h, i, r.mira);
    if (!ok) { ini = -1; lado = null; continue; } if (l !== lado) { ini = i; lado = l; }
    const avanzo = i > ini && p - h[ini].p >= r.avance - 1e-6, espero = i > ini && h[ini].p >= r.cola && t - h[ini].t >= r.horas * 3600e3;
    if (r.avance < 0 || avanzo || espero || p >= 100) { const u = h[h.length - 1], pr = lado === 'A' ? u.prob : 1 - u.prob; return { estado: 'llamada', lado, i, desde: ini, en_duda: pr < r.duda }; }
  }
  return ini >= 0 ? { estado: 'por_confirmar', lado, desde: ini } : { estado: 'sin_llamar' };
}

module.exports = { decidir, REGLA };
