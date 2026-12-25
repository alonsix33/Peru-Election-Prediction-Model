'use strict';
/**
 * ¿Cuándo se puede llamar la elección sin tener que retractarse?
 *
 * Una llamada pública no se deshace. Por eso aquí no se mide cada corte por separado sino la PRIMERA vez que la regla se
 * cumple en la noche: ahí queda fija, y se cuenta como error si al final ganó el otro. Se miran 48 cortes por noche,
 * porque cada corte es una oportunidad más de equivocarse.
 *
 *   node llamada.js correr NOCHES SEMILLA archivo.json.gz [aprender|ciegos]     simula y guarda
 *   node llamada.js medir archivo.json.gz                     compara reglas
 */
const fs = require('fs'), zlib = require('zlib'), { fork } = require('child_process'), { cdf } = require('../../backend/model/quipu'), { decidir, REGLA } = require('../../backend/model/llamada');
const QS = Array.from({ length: 47 }, (_, i) => +(0.02 + i * 0.02).toFixed(2)).concat([0.96, 0.97, 0.98, 0.99, 1]).filter((x, i, L) => L.indexOf(x) === i).sort((a, b) => a - b);
const MARGEN = [[0, 0.5, 'menos de 0.5'], [0.5, 1, '0.5 a 1'], [1, 2, '1 a 2'], [2, 4, '2 a 4'], [4, 8, '4 a 8'], [8, 99, 'más de 8']];
/** La llamada de una noche con una regla. Los cortes no tienen hora: solo cuenta el avance del conteo. */
function primera(x, regla) { const d = decidir(x.out.map(([q, , e, ic, , , , ok]) => ({ t: 0, p: 100 * q, prob: cdf((x.T + e - 50) / (ic / 1.96)), alerta: ok || regla.sinAlertas ? '' : 'x' })), regla); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : null; }
function medir(S, regla) { const L = S.map(x => ({ x, c: primera(x, regla) })), C = L.filter(y => y.c), med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]; return { n: S.length, llamadas: C.length, mal: C.filter(y => y.c.mal).length, mediana: med(L.map(y => (y.c ? y.c.q : 1))), L }; }
module.exports = { primera, medir, MARGEN, QS };
if (process.send) process.on('message', ({ L, que }) => { const { noche, APRENDER, CIEGOS } = require('./examen'), op = que === 'ciegos' ? { tipos: CIEGOS, tarde: true } : que === 'aprender' ? { tipos: APRENDER, tarde: true } : {}; for (const [n, s] of L) process.send(noche(n, s, {}, QS, op)); process.send('fin'); });
else if (require.main === module && process.argv[2] === 'correr') {
  const { M } = require('./examen'), N = +process.argv[3], s0 = +process.argv[4], nom = Object.keys(M), L = [[], [], [], []], res = []; nom.forEach((n, w) => { for (let i = 0; i < Math.ceil(N / nom.length); i++) L[(w + (w > 3 ? i : 0)) % 4].push([n, s0 * 1e5 + w * 1e4 + i]); }); const t0 = Date.now(); let v = 4;
  const T = L.flat().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])), q = Math.ceil(T.length / 4); [0, 1, 2, 3].forEach(i => { const h = fork(__filename); h.send({ L: T.slice(i * q, (i + 1) * q), que: process.argv[6] }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { fs.writeFileSync(process.argv[5], zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } } else { m.out = m.out.map(o => o.map(y => +y.toFixed(4))); res.push(m); } }); });
} else if (require.main === module) {
  const S = process.argv.slice(3).flatMap(f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)))), pc = x => `${Math.round(100 * x)}%`, clase = x => { const d = 2 * Math.abs(x.T - 50); return MARGEN.findIndex(([a, b]) => d >= a && d < b); }, med = (a, q = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
  console.log(S.length, 'noches,', QS.length, 'cortes cada una. Entre corchetes, llamadas equivocadas.\n'); console.log('regla'.padEnd(38), 'equivocadas'.padEnd(20), '% de actas al llamar, según la diferencia final entre candidatos'); console.log(''.padEnd(59), MARGEN.map(m => m[2].padStart(13)).join(''));
  const fila = r => { const m = medir(S, r), by = MARGEN.map(() => ({ q: [], mal: 0 })); for (const y of m.L) { const b = by[clase(y.x)]; b.q.push(y.c ? y.c.q : 1); if (y.c && y.c.mal) b.mal++; } return { mal: m.mal, n: S.length, by: by.map(b => ({ mediana: med(b.q), p80: med(b.q, 0.8), mal: b.mal, n: b.q.length })) }; }, out = { noches: S.length, regla: REGLA, margen: MARGEN.map(m => m[2]), reglas: [], porCorte: [] };
  for (const u of [0.7, 0.8, 0.85, 0.9, 0.95, 0.975, 0.99]) for (const avance of [0, 1]) { const r = fila({ umbral: u, avance: avance || -1 }); out.reglas.push({ umbral: u, sostenida: !!avance, ...r }); }
  out.reglas.push({ umbral: 0.95, sostenida: true, sinAlertas: true, ...fila({ umbral: 0.95, avance: 1, sinAlertas: true }) });
  for (const r of out.reglas) console.log(`prob > ${100 * r.umbral}%, ${r.sinAlertas ? 'sostenida, SIN alertas' : r.sostenida ? 'sostenida' : 'al primer corte'}`.padEnd(38), `${r.mal} (${(100 * r.mal / r.n).toFixed(2)}%)`.padEnd(20), r.by.map(b => `${pc(b.mediana)} [${b.mal}]`.padStart(13)).join(''));
  console.log('\nSi hubiera que llamar en ese corte sí o sí, % de veces que se equivoca (Quipu / conteo)'); for (const q of [0.04, 0.1, 0.16, 0.2, 0.26, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96, 0.98]) { const by = MARGEN.map((_, b) => { const L = S.filter(x => clase(x) === b).map(x => { const y = x.out.find(v => v[0] === q); return [(x.T + y[2] > 50) !== (x.T > 50), !!y[6]]; }), f = k => +(100 * L.filter(v => v[k]).length / L.length).toFixed(1); return { quipu: f(0), conteo: f(1) }; }); out.porCorte.push({ q, by }); console.log(pc(q).padStart(5), by.map(b => `${b.quipu.toFixed(0)} / ${b.conteo.toFixed(0)}`.padStart(13)).join('')); }
  if (process.env.GUARDAR) fs.writeFileSync(process.env.GUARDAR, JSON.stringify(out));
}
