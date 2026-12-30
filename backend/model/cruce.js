'use strict';
/**
 * El cruce: con qué % de actas el que va a ganar pasaría al otro en el conteo de ONPE.
 *
 * Solo tiene sentido cuando ONPE muestra adelante a uno y Quipu calcula que gana el otro. Usa lo que Quipu ya calculó (cuántos votos faltan
 * en cada lugar y para quién) y le agrega una sola idea: cada lugar sigue contando al ritmo que lleva. Si Lima avanza y Argentina está
 * parada, lo de Lima entra antes.
 */
const PARAMS = { ventana: 4, firmeza: 0.01, duda: 0.25 };
// ventana: cuántos puntos de actas hacia atrás se mira el ritmo. firmeza: cuánto pesa el ritmo del país frente al del lugar.
// duda: qué parte de lo que falta contar se suma a cada lado del rango. Ajustados con 500 noches de práctica (lab/noches/extrema.js, semilla 8102)
const num = x => (Number.isFinite(+x) ? +x : 0);

/**
 * Los lugares de un corte: [{ u, a, b, falta, m }]. m: votos de ventaja de A en lo que falta.
 * `antes`: los del corte anterior. Si el lector perdió un departamento, vale lo último que se vio de él: los votos no desaparecen
 */
function lugares(corte, z, antes, [cA, cB] = ['keiko_votos', 'sanchez_votos']) {
  const V = new Map((antes || []).map(x => [x.u, [x.a, x.b]])); for (const x of [...(corte.dept_breakdown || []), ...(corte.pais_breakdown || [])]) V.set(String(x.ubigeo), [num(x[cA]), num(x[cB])]);
  return [...z.domestico.deptos, ...z.exterior.paises].map(d => { const [a, b] = V.get(d.ubigeo) || [0, 0], n = Math.max(a + b, d.votos), falta = n - a - b, fa = Math.min(falta, Math.max(0, n * d.proyectado / 100 - a)); return { u: d.ubigeo, a, b, falta, m: 2 * fa - falta }; });
}

/**
 * @param {Array} h  cortes en orden: { p: % de actas, L: lugares(...) }. El último es el de ahora
 * @returns {null | { p, de, a }}  % de actas en que lo pasaría, y el rango. null si el que va adelante en el conteo es el mismo que ganaría
 *   El rango va de la cuenta más simple (lo que falta llega parejo) a la del ritmo, y un poco más a cada lado
 */
function cruce(h, opts) {
  const o = { ...PARAMS, ...opts }, y = h[h.length - 1], F = y.L.reduce((s, x) => s + x.falta, 0), D = y.L.reduce((s, x) => s + x.a - x.b, 0), M = y.L.reduce((s, x) => s + x.m, 0);
  if (!(F > 0) || y.p >= 100 || D * (D + M) >= 0) return null;
  // El ritmo de cada lugar: cuánto de lo que le faltaba ya contó desde un corte anterior
  let i = h.length - 1; while (i > 0 && y.p - h[i].p < o.ventana) i--; const X = h[i], ant = new Map(X.L.map(x => [x.u, x.a + x.b])), hay = i < h.length - 1, C = y.L.map(x => Math.max(0, x.a + x.b - (ant.get(x.u) || 0))), H = hay ? Math.log(1 + C.reduce((s, x) => s + x, 0) / F) : 1, n0 = o.firmeza * F;
  const R = y.L.map((x, k) => (hay ? (n0 * H + x.falta * Math.log(1 + C[k] / Math.max(1, x.falta))) / (n0 + x.falta) : 1));
  const en = t => { let d = D, f = 0; for (let k = 0; k < R.length; k++) { const q = Math.exp(-R[k] * t); d += y.L[k].m * (1 - q); f += y.L[k].falta * q; } return [d, f / F]; };
  let a = 0, b = 1; while (en(b)[0] * D > 0 && b < 1e6) b *= 1.5; for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (en(c)[0] * D > 0) a = c; else b = c; }
  const p = 100 - (100 - y.p) * en(b)[1], parejo = y.p - (100 - y.p) * D / M, q = o.duda * (100 - y.p); return { p, de: Math.max(y.p, Math.min(p, parejo) - q), a: Math.min(100, Math.max(p, parejo) + q) };
}
module.exports = { cruce, lugares, PARAMS };
