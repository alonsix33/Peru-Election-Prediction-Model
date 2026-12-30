'use strict';
/**
 * Examen de Quipu en segunda vuelta: miles de noches con orden de llegada al azar sobre tres elecciones reales.
 *   node examen.js NOCHES SEMILLA ['{"param":valor}'] [mundo]
 * Semillas 1-99 para ajustar, 1000 en adelante para examinar. Nunca juzgar con una semilla ya usada para ajustar.
 */
const path = require('path'), { fork } = require('child_process'), R = path.join(__dirname, '..', '..');
const Q = require(R + '/backend/model/quipu'), { armarSegunda } = require(R + '/backend/model/lineaBase'), W = require('./mundo');
const M = {
  '2026 desde 2021': { x: 'r2_2026', a: '8', b: '10', base: { primera: 'r1_2026', a: '8', b: '10', anterior: 'r2_2021', a_ant: 'fp', b_ant: 'perulibre' } },
  '2021 desde 2016': { x: 'r2_2021', a: 'fp', b: 'perulibre', base: { primera: 'r1_2021', a: 'fp', b: 'perulibre', anterior: 'r2_2016', a_ant: 'fp', b_ant: 'ppk' } },
  '2016 sin anterior': { x: 'r2_2016', a: 'fp', b: 'ppk', base: { primera: 'r1_2016', a: 'fp', b: 'ppk' } },
  '2021 sin anterior': { x: 'r2_2021', a: 'fp', b: 'perulibre', base: { primera: 'r1_2021', a: 'fp', b: 'perulibre' } },
  '2026 sin anterior': { x: 'r2_2026', a: '8', b: '10', base: { primera: 'r1_2026', a: '8', b: '10' } },
  '2026 desde 2016': { x: 'r2_2026', a: '8', b: '10', base: { primera: 'r1_2026', a: '8', b: '10', anterior: 'r2_2016', a_ant: 'fp', b_ant: 'ppk' } },
};
const QS = [0.01, 0.03, 0.05, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.93, 0.97, 0.99, 1];
const cache = {}, clip = (x, a, b) => Math.min(b, Math.max(a, x));
function mundo(n, params) {
  if (!cache[n]) { const c = M[n], X = W.leerMesas(c.x); cache[n] = { X, arm: W.armador(X, c.a, c.b), real: W.ordenReal(X), base: armarSegunda(c.base) }; }
  const z = cache[n]; z.mod = z.mod || Q.crear(z.base, { params }); return z;
}
/** Suma una elección armada aparte (examen_2011.js) sin mezclarla con las de los demás exámenes. z: { X, arm, real, base } */
const registrar = (n, z) => { cache[n] = z; };
/** Resultado alterado: cambio nacional, regional, departamental y distrital, en puntos. El total queda cerca de 50. */
function alterar(z, r) {
  const { X, arm } = z, T = arm.final(), dz = new Map(), de = (k, s) => { if (!dz.has(k)) dz.set(k, r.n() * s); return dz.get(k); }, nac = 50 - T + r.n() * 3, A = new Float64Array(X.n), B = new Float64Array(X.n);
  for (let i = 0; i < X.n; i++) { const u = X.u[i], n = arm.A[i] + arm.B[i]; if (!n) continue; const s = clip(100 * arm.A[i] / n + nac + de(u[0] === '9' ? 'X' : u.slice(0, 1) + 'g', 1.5) + de('d' + u.slice(0, 2), 2.5) + de('p' + u.slice(0, 4), 1.2) + de(u, 1.5), 1, 99); A[i] = n * s / 100; B[i] = n - A[i]; }
  return [A, B];
}
/**
 * Tipos de llegada. APRENDER son los que ve el calibrador; CIEGOS se guardan para juzgarlo y no se usan para nada más.
 *   abril       como se publicó el 12 de abril de 2026: Lima al instante, provincias con un día de atraso (con variaciones al azar)
 *   sesgada     entra antes cierto tipo de distrito: mezcla al azar de tamaño, voto anterior y departamento
 *   provincias  bloques completos de provincias, en orden al azar          (ciego)
 *   bastion     las mesas más favorables a un candidato entran antes       (ciego)
 *   capitales   primero la provincia capital de cada departamento          (ciego)
 */
const APRENDER = ['7J', 'azar', 'regional', 'sesgada'], CIEGOS = ['provincias', 'bastion', 'capitales'];
function llegada(tipo, z, r, A, B) {
  const { X } = z, p = new Float64Array(X.n), K = new Map(), por = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); };
  if (!z.tam) { const c = new Map(); X.u.forEach(u => c.set(u, (c.get(u) || 0) + 1)); z.tam = Float64Array.from(X.u, u => (Math.log(c.get(u)) - 3) / 1.5); const ref = new Map(z.base.distritos.map(d => [d.u, (d.ref - 50) / 18])); z.voto = Float64Array.from(X.u, u => ref.get(u) || 0); }
  const w = [r.n(), r.n(), r.n()], nw = Math.hypot(...w), f = r.entre(0.1, 0.8), sg = r.elegir([-1, 1]), e0 = r.elegir([0, 0.5, 1]);
  for (let i = 0; i < X.n; i++) {
    const u = X.u[i], d = u.slice(0, 2), n = A[i] + B[i], s = n ? 100 * A[i] / n - 50 : 0; if (u[0] === '9') { p[i] = e0 + por(u, () => r.entre(0, 0.6)) + 0.2 * r.u(); continue; }
    if (tipo === 'sesgada') p[i] = z.real[i] + f * (w[0] * z.tam[i] + w[1] * z.voto[i] + w[2] * por('d' + d, () => r.n())) / nw + 0.05 * r.n();
    else if (tipo === 'abril') p[i] = (z.abril = z.abril || W.ordenReal(X, '12a'))[i] + f * 0.4 * por('d' + d, () => r.n()) + f * 0.15 * por('q' + u, () => r.n()) + 0.05 * r.n();
    else if (tipo === 'provincias') p[i] = por('p' + u.slice(0, 4), () => r.u()) + f * 0.3 * r.u();
    else if (tipo === 'bastion') p[i] = z.real[i] - sg * f * s / 40 + 0.05 * r.n();
    else if (tipo === 'capitales') p[i] = z.real[i] + (u.slice(2, 4) === '01' ? 0 : f) + 0.05 * r.n();
  } return p;
}
/** op: { tipos, tarde, real } — real: no se altera el resultado; tarde: en la mitad de las noches se empieza a mirar entre 5% y 45% de actas, como en 2016 y 2021 */
function noche(n, semilla, params, qs = QS, op = {}) {
  const z = mundo(n, params), { X, arm } = z, r = W.azar(semilla), alt = r.u() < 0.6 && !op.real, [A, B] = alt ? alterar(z, r) : [arm.A, arm.B], T = arm.final(A, B), tipo = r.elegir(op.tipos || ['7J', 'azar', 'azar', 'regional']);
  if (op.tarde && r.u() < 0.5) { const q0 = r.entre(0.05, 0.45); qs = qs.filter(q => q >= q0); }
  if (!['7J', 'azar', 'regional'].includes(tipo)) return jugar(z, llegada(tipo, z, r, A, B), A, B, qs, { n, semilla, alt, tipo, T });
  const p = new Float64Array(X.n), K = new Map(), por = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); }, conc = r.elegir([0, 2, 8]), e0 = r.elegir([0, 0.5, 1]), sg = r.entre(0.3, 0.8);
  for (let i = 0; i < X.n; i++) {
    const u = X.u[i], d = u.slice(0, 2), nn = A[i] + B[i], s = nn ? 100 * A[i] / nn : 50, G = r.gumbel();
    if (tipo === '7J') { p[i] = z.real[i] + 0.05 * r.n(); continue; }
    if (u[0] === '9') { p[i] = e0 + por(u, () => r.entre(0, 0.6)) + 0.2 * r.u(); continue; }
    const ini = por('i' + (tipo === 'regional' ? { 14: 'L', 24: 'L' }[d] || (d < '09' ? 'A' : 'B') : d), () => sg * Math.pow(r.u(), 1.6)), vel = por('v' + d, () => r.entre(0.15, 1)), til = por('t' + d, () => 0.03 + 0.05 * r.n());
    const q = 1 / (1 + Math.exp((G - 0.58 + conc * por('c' + u, () => r.n()) + til * (s - 50)) / 1.3)); p[i] = ini + q * vel;
  }
  return jugar(z, p, A, B, qs, { n, semilla, alt, tipo, T });
}
function jugar(z, p, A, B, qs, x) {
  const { arm } = z, { T } = x, est = {}, out = []; W.porOrden(p, qs).forEach((sel, j) => { const c = arm.corte(sel, A, B), y = z.mod.proyectar(c, est); out.push([qs[j], c.crudo - T, y.m - T, 1.96 * y.sd, +y.llamable, +(y.llamable && (y.m > 50) !== (T > 50)), +((c.crudo > 50) !== (T > 50)), +(y.alerta === '' && !y.espera)]); });
  return { ...x, out };
}
if (process.send) process.on('message', ({ L, params }) => { for (const [n, s] of L) process.send(noche(n, s, params)); process.send('fin'); });
else if (require.main === module) {
  const N = +process.argv[2] || 60, s0 = +process.argv[3] || 1, params = JSON.parse(process.argv[4] || '{}'), nom = Object.keys(M).filter(k => !process.argv[5] || k.includes(process.argv[5])), P = 4, L = Array.from({ length: P }, () => []), t0 = Date.now(), res = [];
  // Cada proceso se queda con algunos mundos para no cargarlos todos
  nom.forEach((n, w) => { for (let i = 0; i < Math.ceil(N / nom.length); i++) L[(nom.length >= P ? w : i) % P].push([n, s0 * 1e5 + w * 1e4 + i]); }); let vivos = P;
  L.forEach(l => { const h = fork(__filename); h.send({ L: l, params }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--vivos) informe(); } else res.push(m); }); });
  const media = a => a.reduce((s, x) => s + x, 0) / Math.max(a.length, 1);
  function informe() {
    console.log(`${res.length} noches, ${Math.round((Date.now() - t0) / 1000)} s, params ${JSON.stringify(params)}`);
    console.log('mundo'.padEnd(20), '|  5%: err  IC  cob | 20%: err  IC  cob | 50%: err  IC  cob | 80%: err  IC  cob | 97%: err  IC  cob | cob total | noches con llamada mala | llama al | crudo mal');
    for (const n of [...nom, 'TODO']) { const S = res.filter(x => n === 'TODO' || x.n === n), f = q => { const o = S.map(x => x.out.find(y => y[0] === q)); return `${media(o.map(y => Math.abs(y[2]))).toFixed(2)} ${media(o.map(y => y[3])).toFixed(2)} ${(100 * media(o.map(y => +(Math.abs(y[2]) < y[3])))).toFixed(0).padStart(3)}%`; }, t = S.flatMap(x => x.out);
      console.log(n.padEnd(20), '|', [0.05, 0.2, 0.5, 0.8, 0.97].map(f).join(' | '), '|', (100 * media(t.map(y => +(Math.abs(y[2]) < y[3])))).toFixed(1) + '%', '|', S.filter(x => x.out.some(y => y[5])).length, 'de', S.length, '|', (100 * media(S.map(x => { const i = x.out.findIndex(y => y[4]); return i < 0 ? 1 : x.out[i][0]; }))).toFixed(0) + '%', '|', (100 * media(t.map(y => y[6]))).toFixed(0) + '%', S.some(x => x.out.some(y => !Number.isFinite(y[2]))) ? 'NaN!' : ''); }
    const mal = res.filter(x => x.out.some(y => y[5])); mal.slice(0, 12).forEach(x => { const y = x.out.find(q => q[5]); console.log('  mala:', x.n, x.semilla, x.tipo, x.alt ? 'alterada' : 'real', 'T', x.T.toFixed(2), 'al', y[0], 'err', y[2].toFixed(2), '±', y[3].toFixed(2)); });
    if (process.env.GUARDAR) require('fs').writeFileSync(process.env.GUARDAR, require('zlib').gzipSync(JSON.stringify(res), { level: 9 }));
  }
}
module.exports = { M, mundo, registrar, noche, APRENDER, CIEGOS };
