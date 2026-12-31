'use strict';
/**
 * ¿Qué habría dicho Quipu en las segundas vueltas de 2016, 2021 y 2026?
 * Votos reales por mesa. En 2016 y 2021 el orden de las mesas no se conoce: se usa el del 7 de junio de 2026 y se
 * ajusta para que el conteo crudo pase por las cifras que ONPE publicó esas noches. Uso: node recrear.js [ÓRDENES]
 */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const Q = require(R + '/backend/model/quipu'), { armarSegunda } = require(R + '/backend/model/lineaBase'), { decidir } = require(R + '/backend/model/llamada'), W = require('./mundo');
// Ninguna usa la final anterior como referencia: el rival de Keiko cambió las dos veces (examen K en resultados/CRITERIOS.md).
// Cortes publicados: [fracción de actas, % crudo de Keiko]. Prensa de esas fechas citando a ONPE (ver README).
const NOCHES = {
  2016: { x: 'r2_2016', a: 'fp', b: 'ppk', rival: 'Kuczynski', base: { primera: 'r1_2016', a: 'fp', b: 'ppk' },
    pub: [[0.361, 49.42], [0.517, 49.41], [0.8953, 49.475], [0.9255, 49.68], [0.948, 49.77], [0.9667, 49.847], [0.979, 49.84], [0.9949, 49.875], [1, null]] },
  2021: { x: 'r2_2021', a: 'fp', b: 'perulibre', rival: 'Castillo', base: { primera: 'r1_2021', a: 'fp', b: 'perulibre' },
    pub: [[0.4203, 52.905], [0.807, 51.523], [0.865, 50.8], [0.882, 50.4], [0.912, 50.1], [0.926, 49.9], [0.93, 49.875], [1, null]] },
};
const QS = [0.045, 0.1, 0.17, 0.25, 0.37, 0.5, 0.65, 0.8, 0.9, 0.95, 0.98, 1];
/** Órdenes plausibles: el real del 7J con ruido, más un adelanto al azar por departamento. Todos pasan por lo que publicó ONPE. */
function ordenes(X, real, r) {
  const f = r.entre(0, 0.4), g = r.entre(0.02, 0.25), D = new Map(), L = new Map(), o = new Float64Array(X.n), de = (m, k, s) => { if (!m.has(k)) m.set(k, r.n() * s); return m.get(k); };
  for (let i = 0; i < X.n; i++) o[i] = real[i] + de(D, X.u[i].slice(0, 2), f) + de(L, X.u[i], g) + 0.1 * r.n();
  return o;
}
const prep = y => { const N = NOCHES[y], X = W.leerMesas(N.x), arm = W.armador(X, N.a, N.b); return { N, X, arm, real: W.ordenReal(X), T: arm.final(), mod: Q.crear(armarSegunda(N.base)) }; };
function una(z, semilla, pub) {
  const { N, X, arm, real, mod } = z, o = semilla ? ordenes(X, real, W.azar(semilla)) : real, S = pub ? W.comoSePublico(X, arm, o, N.pub) : W.porOrden(o, QS), est = {};
  return S.map(s => { const c = arm.corte(s), y = mod.proyectar(c, est); return { t: 0, p: c.pct_actas, crudo: c.crudo, m: y.m, ic: 1.96 * y.sd, prob: y.pw, alerta: y.alerta || y.espera, margen: 1.96 * y.sd }; }).map((x, i, L) => { const d = decidir(L); return { ...x, ll: d.estado === 'llamada' && i >= d.i, lado: d.lado }; });
}
if (process.send) process.on('message', ({ y, S }) => { const z = prep(y); for (const s of S) process.send({ y, T: z.T, r: una(z, s, true) }); process.send('fin'); });
else if (require.main === module) {
  const { fork } = require('child_process'), n = +process.argv[2] || 100, R_ = {}; let vivos = 4;
  for (const y of Object.keys(NOCHES)) for (const k of [0, 1]) { const h = fork(__filename); h.send({ y, S: Array.from({ length: n }, (_, i) => i + 1).filter(i => i % 2 === k) }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--vivos) fin(); } else (R_[m.y] = R_[m.y] || { T: m.T, L: [] }).L.push(m.r); }); }
  const pct = (a, q) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(q * a.length))];
  function fin() {
    const out = {};
    for (const y in R_) {
      const { T, L } = R_[y], N = NOCHES[y]; console.log(`\n${y}: Keiko contra ${N.rival}. Resultado ${T.toFixed(3)}%. ${L.length} órdenes de llegada compatibles con lo publicado`);
      out[y] = { rival: N.rival, final: T, n: L.length, cortes: N.pub.map((p, i) => { const c = L.map(l => l[i]), m = c.map(x => x.m); return { p: 100 * p[0], publicado: p[1], crudo: pct(c.map(x => x.crudo), 0.5), q: [0.05, 0.25, 0.5, 0.75, 0.95].map(q => pct(m, q)), ic: pct(c.map(x => x.ic), 0.5), dentro: c.filter(x => Math.abs(x.m - T) < x.ic).length / c.length, err: c.reduce((s, x) => s + Math.abs(x.m - T), 0) / c.length, crudoMal: c.filter(x => (x.crudo > 50) !== (T > 50)).length / c.length, llama: c.filter(x => x.ll).length / c.length, mal: c.filter(x => x.ll && (x.lado === 'A') !== (T > 50)).length }; }) };
      for (const c of out[y].cortes) console.log(`${c.p.toFixed(1).padStart(6)}% crudo ${c.crudo.toFixed(2)} (ONPE ${c.publicado || '-'}) | Quipu mediana ${c.q[2].toFixed(2)}, 90% entre ${c.q[0].toFixed(2)} y ${c.q[4].toFixed(2)}, margen ±${c.ic.toFixed(2)}, error medio ${c.err.toFixed(2)}, dentro ${(100 * c.dentro).toFixed(0)}% | llama ${(100 * c.llama).toFixed(0)}%, mal ${c.mal}`);
    }
    fs.writeFileSync(path.join(__dirname, 'resultados', 'recreacion.json'), JSON.stringify(out));
  }
}
module.exports = { NOCHES, prep, una };
