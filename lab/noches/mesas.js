'use strict';
/**
 * Capa por mesa para la segunda vuelta. Las mesas son las mismas en las dos vueltas, así que si se sabe cuáles ya se contaron:
 *   1. Se sabe cuántos votos faltan y dónde: los que votaron en primera vuelta en cada mesa que falta.
 *   2. Se corrige cada distrito: si lo contado son sus mesas más favorables a A (por cómo votaron en primera vuelta), se descuenta.
 *      Cuánto pesa cada voto de primera vuelta se aprende esa noche, comparando mesas de un mismo distrito.
 * Quipu (el motor) no cambia: recibe el mismo corte, con los votos de cada distrito repartidos como si lo contado representara al distrito.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), M = path.join(__dirname, '..', 'historico', 'mesas');
const NO = new Set(['mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'llegada']);

/** Primera vuelta por mesa, en el orden de X.mesa. Partidos con más de 1%, más blancos, nulos y ausentes. */
function perfiles(X, eleccion) {
  const [cab, ...L] = zlib.gunzipSync(fs.readFileSync(path.join(M, eleccion + '.csv.gz'))).toString().trim().split(/\r?\n/).map(l => l.split(',')), c = Object.fromEntries(cab.map((k, i) => [k, i])), pos = new Map(L.map((x, i) => [x[0], i]));
  const partidos = cab.filter(k => !NO.has(k)), T = partidos.map(k => L.reduce((s, x) => s + +x[c[k]], 0)), tt = T.reduce((a, b) => a + b, 0), usa = partidos.filter((k, i) => T[i] > 0.01 * tt), nombres = [...usa, 'blancos', 'nulos', 'ausentes'];
  const V = nombres.map(() => new Float64Array(X.n)), votantes = new Float64Array(X.n);
  for (let i = 0; i < X.n; i++) { const x = L[pos.get(X.mesa[i])]; if (!x) continue; let v = 0; for (const k of partidos) v += +x[c[k]]; if (v <= 0) continue; votantes[i] = +x[c.emitidos] || v; usa.forEach((k, q) => { V[q][i] = +x[c[k]]; }); const q = usa.length; V[q][i] = +x[c.blancos]; V[q + 1][i] = +x[c.nulos]; V[q + 2][i] = Math.max(+x[c.electores] - x[c.emitidos], 0); }
  return { V, votantes, nombres };
}
/** Resuelve (G + l·I) x = b por Cholesky; G trae la mitad inferior */
function resolver(G0, l, b, p) {
  const G = Float64Array.from(G0), x = Float64Array.from(b); for (let i = 0; i < p; i++) G[i * p + i] += l;
  for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) { let s = G[i * p + j]; for (let k = 0; k < j; k++) s -= G[i * p + k] * G[j * p + k]; G[i * p + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / G[j * p + j]; }
  for (let i = 0; i < p; i++) { for (let k = 0; k < i; k++) x[i] -= G[i * p + k] * x[k]; x[i] /= G[i * p + i]; } for (let i = p - 1; i >= 0; i--) { for (let k = i + 1; k < p; k++) x[i] -= G[k * p + i] * x[k]; x[i] /= G[i * p + i]; } return x;
}
const GRUPOS = 5, grupo = (u, m) => (u[0] === '9' ? 4 : m < 10 ? 0 : m < 40 ? 1 : m < 150 ? 2 : 3);   // el traspaso no es igual en un distrito de 5 mesas que en uno de 1,000

function crear(X, P) {
  const n = X.n, p = P.V.length, us = [...new Set(X.u)].sort(), ux = new Map(us.map((u, i) => [u, i])), ui = Int32Array.from(X.u, u => ux.get(u)), nu = us.length, Z = new Float64Array(n * p), suma = new Float64Array(nu * p), tot = new Float64Array(nu), vd = new Float64Array(nu), md = new Float64Array(nu), nm = new Float64Array(nu);
  for (let i = 0; i < n; i++) { const j = ui[i]; nm[j]++; if (!(P.votantes[i] > 0)) continue; let t = 0; for (let k = 0; k < p; k++) t += P.V[k][i]; for (let k = 0; k < p; k++) { Z[i * p + k] = P.V[k][i] / t; suma[j * p + k] += P.V[k][i]; } tot[j] += t; vd[j] += P.votantes[i]; md[j]++; }
  const zona = us.map(u => (u[0] === '9' ? '9' : u.slice(0, 2))), zs = [...new Set(zona)], zi = Int32Array.from(zona, z => zs.indexOf(z)), vz = new Float64Array(zs.length), mz = new Float64Array(zs.length), gr = Int32Array.from(us, (u, j) => grupo(u, nm[j])); for (let j = 0; j < nu; j++) { vz[zi[j]] += vd[j]; mz[zi[j]] += md[j]; }
  // Mesa sin primera vuelta conocida: como el promedio de su distrito
  const votantes = Float64Array.from(P.votantes); for (let i = 0; i < n; i++) if (!(votantes[i] > 0)) { const j = ui[i]; votantes[i] = md[j] ? vd[j] / md[j] : mz[zi[j]] ? vz[zi[j]] / mz[zi[j]] : 200; if (tot[j] > 0) for (let k = 0; k < p; k++) Z[i * p + k] = suma[j * p + k] / tot[j]; }

  /** contada[i]: 1 si ya se contó. A, B: votos por mesa. conVotos[i] (opcional): 0 si se sabe que se contó, pero no se leyeron sus votos. */
  function leer(contada, A, B, conVotos) {
    const ka = new Float64Array(nu), kb = new Float64Array(nu), ec = new Float64Array(nu), ef = new Float64Array(nu); for (let i = 0; i < n; i++) { const j = ui[i]; if (contada[i]) { ka[j] += A[i]; kb[j] += B[i]; ec[j] += votantes[i]; } else ef[j] += votantes[i]; }
    // Cuántos votos faltan
    const rv = new Float64Array(zs.length), re = new Float64Array(zs.length); let v0 = 0, e0 = 0; for (let j = 0; j < nu; j++) { rv[zi[j]] += ka[j] + kb[j]; re[zi[j]] += ec[j]; if (zona[j] !== '9') { v0 += ka[j] + kb[j]; e0 += ec[j]; } }
    const r0 = e0 > 0 ? v0 / e0 : 0.94, razon = Float64Array.from(rv, (v, d) => (v + 2e4 * (zs[d] === '9' ? 0.75 : r0)) / (re[d] + 2e4)), votos = Float64Array.from(ka, (a, j) => a + kb[j] + ef[j] * (a + kb[j] + 4000 * razon[zi[j]]) / (ec[j] + 4000)), ajuste = new Float64Array(nu);
    // Cuánto pesa cada voto de primera vuelta: regresión entre mesas de un mismo distrito, común al país y con un ajuste por tamaño
    const W = new Float64Array(nu), S = new Float64Array(nu), Zm = new Float64Array(nu * p), usa = new Uint8Array(n); let nc = 0;
    for (let i = 0; i < n; i++) { const w = A[i] + B[i]; if (!contada[i] || w <= 0 || !(P.votantes[i] > 0) || (conVotos && !conVotos[i])) continue; usa[i] = 1; nc++; const j = ui[i]; W[j] += w; S[j] += A[i]; for (let k = 0; k < p; k++) Zm[j * p + k] += w * Z[i * p + k]; }
    if (nc < 200) return { votos, ajuste, us }; for (let j = 0; j < nu; j++) if (W[j] > 0) { S[j] /= W[j]; for (let k = 0; k < p; k++) Zm[j * p + k] /= W[j]; }
    const G = Array.from({ length: GRUPOS + 1 }, () => new Float64Array(p * p)), b = G.map(() => new Float64Array(p)), wt = new Float64Array(GRUPOS), x = new Float64Array(p);
    for (let i = 0; i < n; i++) if (usa[i]) { const j = ui[i], w = A[i] + B[i], y = A[i] / w - S[j], g = gr[j], Gg = G[g], bg = b[g]; for (let k = 0; k < p; k++) x[k] = Z[i * p + k] - Zm[j * p + k]; for (let k = 0; k < p; k++) { const q = w * x[k]; bg[k] += q * y; for (let l = 0; l <= k; l++) Gg[k * p + l] += q * x[l]; } wt[g] += w; }
    for (let g = 0; g < GRUPOS; g++) { for (let k = 0; k < p * p; k++) G[GRUPOS][k] += G[g][k]; for (let k = 0; k < p; k++) b[GRUPOS][k] += b[g][k]; }
    const pais = resolver(G[GRUPOS], 400, b[GRUPOS], p), pesos = Array.from({ length: GRUPOS }, (_, g) => { if (!wt[g]) return pais; const r = Float64Array.from(b[g]); for (let k = 0; k < p; k++) for (let l = 0; l < p; l++) r[k] -= G[g][Math.max(k, l) * p + Math.min(k, l)] * pais[l]; const d = resolver(G[g], 2000, r, p); return pais.map((q, k) => q + d[k]); });
    const ea = new Float64Array(nu), wa = new Float64Array(nu), es = new Float64Array(nu); for (let i = 0; i < n; i++) { const j = ui[i]; if (ka[j] + kb[j] <= 0) continue; const q = pesos[gr[j]]; let e = 0; for (let k = 0; k < p; k++) e += q[k] * Z[i * p + k]; if (contada[i]) { const w = A[i] + B[i]; ea[j] += w * e; wa[j] += w; } else es[j] += votantes[i] * e; }
    for (let j = 0; j < nu; j++) if (wa[j] > 0 && ef[j] > 0) ajuste[j] = (1 - wa[j] / votos[j]) * (es[j] / ef[j] - ea[j] / wa[j]);
    return { votos, ajuste, us, pais };
  }
  /** El mismo corte, listo para Quipu: { corte, votos } */
  function preparar(corte, z, U) {
    const ix = new Map(us.map((u, j) => [u, j])), corr = d => { const j = ix.get(d.ubigeo), v = d.keiko_votos + d.sanchez_votos; if (j === undefined || v <= 0) return d; const s = Math.min(0.995, Math.max(0.005, d.keiko_votos / v + z.ajuste[j])); return { ...d, keiko_votos: v * s, sanchez_votos: v * (1 - s) }; }, D = corte.district_breakdown.map(corr);
    const sube = (L, k) => { const S = new Map(); for (const d of D) { const q = d.ubigeo.slice(0, k), a = S.get(q) || [0, 0]; a[0] += d.keiko_votos; a[1] += d.sanchez_votos; S.set(q, a); } return L.map(x => { const a = S.get(x.ubigeo.slice(0, k)) || [0, 0]; return { ...x, keiko_votos: a[0], sanchez_votos: a[1] }; }); };
    return { corte: { ...corte, district_breakdown: D, pais_breakdown: corte.pais_breakdown.map(d => { const j = ix.get(d.ubigeo); return j === undefined ? d : { ...corr(d), pct_actas: Math.min(100, 100 * (d.keiko_votos + d.sanchez_votos) / z.votos[j]) }; }), dept_breakdown: sube(corte.dept_breakdown, 2), province_breakdown: sube(corte.province_breakdown, 4) }, votos: Float64Array.from(U, u => { const j = ix.get(u); return j === undefined ? 1 : z.votos[j]; }) };
  }
  return { leer, preparar, us, ui, votantes, Z, p };
}
module.exports = { perfiles, crear };
