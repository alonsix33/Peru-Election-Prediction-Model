'use strict';
/**
 * La llamada: cuándo decir públicamente que alguien ganó.
 *
 * Una llamada no se deshace, así que no basta con que un corte la permita. Tiene que SOSTENERSE: la probabilidad pasa el
 * umbral, sin ninguna alerta y para el mismo candidato, en todos los cortes mientras el conteo avanza al menos `avance`
 * puntos (o pasan `horas`, para la cola, donde casi no entran actas). Desde ahí queda fija.
 *
 * La probabilidad es la de confianza.js, que ya descuenta el tipo de noche. Medido en lab/noches/calibrar.js.
 */
const REGLA = { umbral: 0.995, avance: 1, horas: 2, duda: 0.8 };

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
    if ((r.avance < 0 || (i > ini && (p - h[ini].p >= r.avance - 1e-9 || t - h[ini].t >= r.horas * 3600e3)) || p >= 100)) {
      const u = h[h.length - 1], pr = lado === 'A' ? u.prob : 1 - u.prob; return { estado: 'llamada', lado, i, desde: ini, en_duda: pr < r.duda };
    }
  }
  return ini >= 0 ? { estado: 'por_confirmar', lado, desde: ini } : { estado: 'sin_llamar' };
}
module.exports = { decidir, REGLA };
