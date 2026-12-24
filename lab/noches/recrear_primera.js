'use strict';
/**
 * ¿Habría acertado Quipu a los dos finalistas en 2016, 2021 y 2026?  node recrear_primera.js [ÓRDENES]
 * Votos reales por mesa de cada primera vuelta. El orden de llegada de esas noches no se conoce: se usa el del 7 de junio
 * de 2026 con variaciones al azar, y se reporta la mediana y qué tan seguido acierta.
 */
const { fork } = require('child_process'), fs = require('fs'), path = require('path'), W = require('./mundo'), PV = require('./primera'), QS = [0.045, 0.1, 0.17, 0.25, 0.37, 0.5, 0.65, 0.8, 0.9, 0.95, 0.98, 1];
function una(y, semilla) {
  const z = PV.mundo(y), { X } = z, r = W.azar(semilla), D = new Map(), L = new Map(), de = (m, k, s) => { if (!m.has(k)) m.set(k, r.n() * s); return m.get(k); }, f = semilla ? r.entre(0, 0.4) : 0, g = semilla ? r.entre(0.02, 0.25) : 0, h = semilla ? 0.1 : 0; let nv = 0;
  const o = Float64Array.from({ length: X.n }, (_, i) => { if (!z.val(i)) return 99; nv++; return z.real[i] + de(D, X.u[i].slice(0, 2), f) + de(L, X.u[i], g) + h * r.n(); }), est = {}, top = Object.entries(z.T).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return W.porOrden(o, QS.map(q => q * nv / X.n)).map(s => { const c = z.corte(s), p = z.mod.proyectar(c, est), cr = Object.entries(c.crudo).sort((a, b) => b[1] - a[1]), t = cr.reduce((a, x) => a + x[1], 0), C = Object.fromEntries(p.candidatos.map(x => [x.codigo, x])); return { p: c.pct_actas, pasa: top.slice(0, 5).map(k => C[k] ? C[k].p_pasa : 0), m: top.slice(0, 5).map(k => C[k] ? C[k].m : NaN), crudo: top.slice(0, 5).map(k => 100 * c.crudo[k] / t), crudoOk: +cr.slice(0, 2).every(x => top.slice(0, 2).includes(x[0])), ok: +p.candidatos.slice(0, 2).every(x => top.slice(0, 2).includes(x.codigo)), llama: p.pasan.length, mal: p.pasan.filter(k => !top.slice(0, 2).includes(k)).length }; });
}
if (process.send) process.on('message', L => { for (const [y, s] of L) process.send({ y, r: una(y, s) }); process.send('fin'); });
else if (require.main === module) {
  const n = +process.argv[2] || 40, L = [[], [], [], []], R = { 2016: [], 2021: [], 2026: [] }; let k = 0, vivos = 4; for (const y in R) for (let s = 1; s <= n; s++) L[k++ % 4].push([y, s]);
  L.forEach(l => { const h = fork(__filename); h.send(l); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--vivos) fin(); } else R[m.y].push(m.r); }); }); const med = a => a.filter(Number.isFinite).sort((x, y) => x - y)[Math.floor(a.length / 2)], me = a => a.reduce((s, x) => s + x, 0) / a.length;
  function fin() { const o = {}; for (const y in R) { const z = PV.V[y], T = PV.mundo(y).T, top = Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 5); o[y] = { n: R[y].length, candidatos: top.map(x => ({ codigo: x[0], nombre: z.nom[x[0]] || x[0], real: +x[1].toFixed(2) })), cortes: QS.map((q, i) => { const c = R[y].map(x => x[i]), f = k => top.map((_, j) => +med(c.map(x => x[k][j])).toFixed(3)); return { p: 100 * q, pasa: f('pasa'), proy: f('m'), crudo: f('crudo'), aciertaCrudo: +me(c.map(x => x.crudoOk)).toFixed(3), acierta: +me(c.map(x => x.ok)).toFixed(3), llama2: +me(c.map(x => +(x.llama === 2))).toFixed(3), llama1: +me(c.map(x => +(x.llama >= 1))).toFixed(3), mal: c.reduce((s, x) => s + x.mal, 0) }; }) };
      console.log(`\n${y} (${R[y].length} órdenes): ` + o[y].candidatos.map(c => `${c.nombre} ${c.real}`).join(', ')); for (const c of o[y].cortes) console.log(`${c.p.toFixed(1).padStart(6)}% | pasa: ${c.pasa.map((x, i) => `${o[y].candidatos[i].nombre} ${(100 * x).toFixed(0)}%`).join(', ')} | par correcto: crudo ${(100 * c.aciertaCrudo).toFixed(0)}%, Quipu ${(100 * c.acierta).toFixed(0)}% | llama a los dos ${(100 * c.llama2).toFixed(0)}% | mal ${c.mal}`); }
    fs.writeFileSync(path.join(__dirname, 'resultados', 'recreacion_primera.json'), JSON.stringify(o)); }
}
