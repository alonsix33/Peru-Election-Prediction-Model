'use strict';
/**
 * ¿Conviene partir de la segunda vuelta anterior, o solo de la primera de este año?  (examen K en resultados/CRITERIOS.md)
 * Corre las mismas noches con distintas referencias: siete tipos de llegada y, en 6 de cada 10, otro resultado.
 *   node referencia.js NOCHES_POR_TIPO SEMILLA [filtro: 2016 | 2021 | 2026] [salida.json.gz]     28 por tipo y un año: ~90 s
 */
const { fork } = require('child_process'), fs = require('fs'), zlib = require('zlib'), W = require('./mundo'), E = require('./examen'), { armarSegunda } = require('../../backend/model/lineaBase'), { decidir } = require('../../backend/model/llamada');
const ANO = { 2016: ['fp', 'ppk'], 2021: ['fp', 'perulibre'], 2026: ['8', '10'] }, ANTES = { 2011: ['fp', 'gp'], 2016: ['fp', 'ppk'], 2021: ['fp', 'perulibre'] };
const CASOS = Object.fromEntries([[2016], [2016, 2011], [2021], [2021, 2016], [2021, 2011], [2026], [2026, 2011], [2026, 2016]].map(([y, r]) => [r ? `${y} con ${r}` : `${y} sin anterior`, { y, base: { primera: 'r1_' + y, a: ANO[y][0], b: ANO[y][1], ...(r ? { anterior: 'r2_' + r, a_ant: ANTES[r][0], b_ant: ANTES[r][1] } : {}) } }]));
const TIPOS = [...E.APRENDER, ...E.CIEGOS], QS = [0.01, 0.03, 0.05, 0.08, ...Array.from({ length: 6 }, (_, i) => +(0.1 + i * 0.02).toFixed(3)), ...Array.from({ length: 28 }, (_, i) => +(0.225 + i * 0.025).toFixed(3)), 0.92, 0.94, 0.96, 0.98, 0.99, 1], listo = new Set();
function preparar(n) {
  const { y, base } = CASOS[n], X = W.leerMesas('r2_' + y), c = new Map(); X.u.forEach(u => c.set(u, (c.get(u) || 0) + 1));
  // Las llegadas sesgadas dependen de cómo votó cada distrito: se toma de la primera vuelta en todos los casos, para que las noches sean las mismas
  const r1 = new Map(armarSegunda({ primera: base.primera, a: base.a, b: base.b }).distritos.map(d => [d.u, (d.ref - 50) / 18]));
  E.registrar(n, { X, arm: W.armador(X, base.a, base.b), real: W.ordenReal(X), base: armarSegunda(base), tam: Float64Array.from(X.u, u => (Math.log(c.get(u)) - 3) / 1.5), voto: Float64Array.from(X.u, u => r1.get(u) || 0) }); listo.add(n);
}
if (process.send) process.removeAllListeners('message').on('message', L => { for (const [n, t, s] of L) { if (!listo.has(n)) preparar(n); process.send(E.noche(n, s, {}, QS, { tipos: [t] })); } process.send('fin'); });
else if (require.main === module) {
  const [, , por = 12, s0 = 1, filtro = '', f] = process.argv, K = Object.keys(CASOS).filter(n => n.startsWith(filtro)), G = [[], [], [], []], res = []; let vivos = 4, k = 0;
  for (const n of K) TIPOS.forEach((t, j) => { for (let i = 0; i < +por; i++) G[k++ % 4].push([n, t, +s0 + j * 1000 + i]); });
  const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], me = a => a.reduce((s, x) => s + x, 0) / a.length;
  // out: [actas, error del conteo, error de Quipu, margen, llamable, llamable y mal, el conteo se equivoca, sin alerta]
  const llamada = x => { const d = decidir(x.out.map(o => ({ t: 0, p: 100 * o[0], prob: o[4] ? (x.T + o[2] > 50 ? 1 : 0) : 0.5, alerta: o[7] ? '' : 'x' }))); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : { q: 1, mal: false }; };
  G.forEach(g => { const h = fork(__filename); h.send(g); h.on('message', m => { if (m !== 'fin') return res.push(m); h.kill(); if (--vivos) return; if (f) fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 }));
    for (const n of K) { const L = res.filter(x => x.n === n), C = L.map(llamada), en = q => { const i = QS.indexOf(q); return `${100 * q}%: ${me(L.map(x => Math.abs(x.out[i][2]))).toFixed(2)} (${(100 * me(L.map(x => +(Math.abs(x.out[i][2]) <= x.out[i][3])))).toFixed(0)}%)`; };
      console.log(`${n.padEnd(18)} mal ${String(C.filter(c => c.mal).length).padStart(3)} de ${L.length} | llama con ${(100 * med(C.map(c => c.q))).toFixed(0)}% | error y margen que contiene: ${[0.05, 0.1, 0.2, 0.5, 0.9].map(en).join(' · ')}`); } }); });
}
module.exports = { CASOS };
