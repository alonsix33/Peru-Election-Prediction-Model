'use strict';
/**
 * El cruce: con qué % de actas el que va a ganar pasaría al otro en el conteo de ONPE. Solo tiene sentido cuando ONPE muestra adelante a uno
 * y Quipu calcula que gana el otro.
 *
 * Usa lo que Quipu ya calculó (cuántos votos faltan en cada lugar y para quién) y le agrega el orden en que van a entrar:
 *   1. Cada lugar sigue contando al ritmo que lleva. Si Lima avanza y Argentina está parada, lo de Lima entra antes.
 *   2. Las actas observadas entran al final: las resuelve el Jurado, una por una. Sus votos ya se ven.
 * El margen de error sale de qué tan seguro está Quipu de la diferencia final: angosto si ya lo sabe, ancho si no.
 * La noche del 7 de junio de 2026, desde 96% de actas decía 98.1% a 98.3%. Pasó con 98.2%. Exámenes: AA y AB, lab/noches/resultados/CRITERIOS.md
 */
const PARAMS = { ventana: 4, firmeza: 0.01, lento: 0.02, piso: 0.06 };
// ventana: cuántos puntos de actas hacia atrás se mira el ritmo. firmeza: cuánto pesa el ritmo del país frente al del lugar.
// lento: a qué parte del ritmo del país se resuelven las observadas. piso: parte de lo que falta que siempre se suma al margen
const num = x => (Number.isFinite(+x) ? +x : 0);

/**
 * Los lugares de un corte: [{ u, a, b, falta, m, of, om }]. m: votos de ventaja de A en lo que falta. of y om: la parte que son actas observadas.
 * `antes`: los del corte anterior. Si el lector perdió un departamento, vale lo último que se vio de él: los votos no desaparecen
 */
function lugares(corte, z, antes, [cA, cB] = ['keiko_votos', 'sanchez_votos']) {
  const V = new Map((antes || []).map(x => [x.u, [x.a, x.b]])), O = new Map(); for (const x of [...(corte.dept_breakdown || []), ...(corte.pais_breakdown || [])]) V.set(String(x.ubigeo), [num(x[cA]), num(x[cB])]);
  for (const x of corte.observadas || []) { const u = String(x.ubigeo), k = u[0] === '9' ? u : u.slice(0, 2) + '0000', o = O.get(k) || [0, 0]; o[0] += num(x[cA]); o[1] += num(x[cB]); O.set(k, o); }
  return [...z.domestico.deptos, ...z.exterior.paises].map(d => {
    const [a, b] = V.get(d.ubigeo) || [0, 0], n = Math.max(a + b, d.votos), falta = n - a - b, fa = Math.min(falta, Math.max(0, n * d.proyectado / 100 - a)), [oa, ob] = O.get(d.ubigeo) || [0, 0], k = oa + ob > falta ? falta / (oa + ob) : 1;
    return { u: d.ubigeo, a, b, falta, m: 2 * fa - falta, of: k * (oa + ob), om: k * (oa - ob) };
  });
}
/** Lo que falta, en grupos [votos, ventaja de A, ritmo]: en cada lugar, lo pendiente y lo observado por separado */
function grupos(h, o) {
  const y = h[h.length - 1], P = y.L.map(x => Math.max(0, x.falta - x.of)), PT = P.reduce((s, x) => s + x, 0) || 1; let i = h.length - 1; while (i > 0 && y.p - h[i].p < o.ventana) i--;
  const ant = new Map(h[i].L.map(x => [x.u, x.a + x.b])), hay = i < h.length - 1, C = y.L.map(x => Math.max(0, x.a + x.b - (ant.get(x.u) || 0))), H = Math.max(1e-6, hay ? Math.log(1 + C.reduce((s, x) => s + x, 0) / PT) : 1), n0 = o.firmeza * PT, G = [];
  y.L.forEach((x, k) => { const ob = x.falta - P[k], mo = ob > 0 ? x.om * ob / x.of : 0; if (P[k] > 0) G.push([P[k], x.m - mo, hay ? Math.max(1e-9, (n0 * H + P[k] * Math.log(1 + C[k] / P[k])) / (n0 + P[k])) : 1, H]); if (ob > 0) G.push([ob, mo, o.lento * H, o.lento * H]); });
  return G;
}
/**
 * Sigue el conteo hacia adelante y anota cada vez que cambia quién va primero: [{ p: % de actas, va: 1 si pasa A, -1 si pasa B }], y el punto más
 * bajo del que hoy va primero (en votos). extra: votos de ventaja que se suman a lo que falta. parejo: todos los lugares al mismo ritmo
 */
function cambios(p, D, G, F, extra, parejo) {
  const en = t => { let d = D, f = 0; for (const [n, m, r, rp] of G) { const q = Math.exp(-(parejo ? rp : r) * t); d += (m + extra * n / F) * (1 - q); f += n * q; } return [d, f / F]; }, H = G.reduce((s, g) => s + g[0] * g[3], 0) / F, L = [], s0 = Math.sign(D); let antes = 0, sg = s0, min = Math.abs(D);
  for (let k = 0; k <= 240; k++) { const t = 10 ** (-3 + k / 30) / H, d = en(t)[0], s = Math.sign(d) || sg; min = Math.min(min, d * s0); if (s !== sg) { let a = antes, b = t; for (let j = 0; j < 50; j++) { const c = (a + b) / 2; if (en(c)[0] * sg > 0) a = c; else b = c; } L.push({ p: 100 - (100 - p) * en(b)[1], va: s }); sg = s; } antes = t; }
  return { L, min };
}
/**
 * @param {Array} h  cortes en orden: { p: % de actas, sd: error de la proyección en puntos, L: lugares(...) }. El último es el de ahora
 * @returns {null | { va, gana, pasa, rato }}  va: quién va adelante en el conteo (1 = A, -1 = B). gana: quién calcula Quipu.
 *   pasa: { p, de, a } con qué % de actas pasaría adelante el que gana, y su margen de error (null si ya va adelante y ahí se queda)
 *   rato: { p, hondo } si el que gana va adelante pero el otro lo pasaría por un tiempo: con qué % de actas, y por cuánto (en % de todos los votos)
 */
function cruce(h, opts) {
  const o = { ...PARAMS, ...opts }, y = h[h.length - 1]; if (!y || y.p >= 100) return null; const s = f => y.L.reduce((t, x) => t + f(x), 0), F = s(x => x.falta), D = s(x => x.a - x.b), M = s(x => x.m), T = s(x => x.a + x.b) + F; if (!(F > 0) || !D || !(D + M)) return null;
  const G = grupos(h, o), e = 1.96 * 2 * (y.sd || 0) / 100 * T, gana = Math.sign(D + M), C = cambios(y.p, D, G, F, 0), ult = X => { const z = X.L.filter(x => x.va === gana).pop(); return z ? z.p : null; }, V = []; for (const parejo of [false, true]) for (const x of [e, -e]) V.push(cambios(y.p, D, G, F, x, parejo));
  const p = ult(C), q = o.piso * (100 - y.p), W = V.map(ult), fin = V.map((X, k) => (W[k] ?? (Math.sign(D + M + (k % 2 ? -e : e)) === gana ? y.p : 100)));   // sin cruce: o ya está pasado, o no lo alcanza
  return { va: Math.sign(D), gana, pasa: p === null ? null : { p, de: Math.max(y.p, Math.min(p, ...fin) - q), a: Math.min(100, Math.max(p, ...fin) + q) }, rato: gana === Math.sign(D) && C.L.length > 1 ? { p: C.L[0].p, hondo: 100 * -C.min / T } : null };
}
module.exports = { cruce, lugares, PARAMS };
