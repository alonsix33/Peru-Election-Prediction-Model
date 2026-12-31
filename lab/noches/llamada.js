'use strict';
/**
 * ¿Cuándo se puede llamar la elección sin tener que retractarse?
 *
 * Una llamada pública no se deshace. Por eso aquí no se mide cada corte por separado sino la PRIMERA vez que la regla se
 * cumple en la noche: ahí queda fija, y se cuenta como error si al final ganó el otro. Se miran 48 cortes por noche,
 * porque cada corte es una oportunidad más de equivocarse.
 *
 *   node llamada.js correr NOCHES SEMILLA archivo.json.gz [aprender|ciegos|abril]     simula y guarda
 *   node llamada.js medir archivo.json.gz ...                 cuántas veces se equivoca y a qué altura llama
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), { cdf } = require('../../backend/model/quipu'), { decidir, REGLA } = require('../../backend/model/llamada');
const QS = Array.from({ length: 47 }, (_, i) => +(0.02 + i * 0.02).toFixed(2)).concat([0.96, 0.97, 0.98, 0.99, 1]).filter((x, i, L) => L.indexOf(x) === i).sort((a, b) => a - b);
const MARGEN = [[0, 0.5, 'menos de 0.5'], [0.5, 1, '0.5 a 1'], [1, 2, '1 a 2'], [2, 4, '2 a 4'], [4, 8, '4 a 8'], [8, 99, 'más de 8']];
/** La llamada de una noche con una regla. Los cortes no tienen hora: solo cuenta el avance del conteo. */
function primera(x, regla = REGLA) { const d = decidir(x.out.map(([q, , e, ic, , , , ok]) => ({ t: 0, p: 100 * q, prob: cdf((x.T + e - 50) / (ic / 1.96)), alerta: ok || regla.sinAlertas ? '' : 'x', m: e, margen: ic })), regla); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : null; }
module.exports = { primera, MARGEN, QS };
if (process.send) process.on('message', ({ L, que }) => { const { noche, APRENDER, CIEGOS } = require('./examen'), op = que === 'abril' ? { tipos: ['abril'], tarde: true } : que === 'ciegos' ? { tipos: CIEGOS, tarde: true } : que === 'aprender' ? { tipos: APRENDER, tarde: true } : {}; for (const [n, s] of L) process.send(noche(n, s, {}, QS, op)); process.send('fin'); });
else if (require.main === module && process.argv[2] === 'correr') {
  const { M } = require('./examen'), N = +process.argv[3], s0 = +process.argv[4], nom = Object.keys(M).filter(k => process.argv[6] !== 'abril' || ['2026 desde 2021', '2021 sin anterior', '2016 sin anterior'].includes(k)), L = [[], [], [], []], res = []; nom.forEach((n, w) => { for (let i = 0; i < Math.ceil(N / nom.length); i++) L[(w + (w > 3 ? i : 0)) % 4].push([n, s0 * 1e5 + w * 1e4 + i]); }); const t0 = Date.now(); let v = 4;
  const T = L.flat().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])), q = Math.ceil(T.length / 4); [0, 1, 2, 3].forEach(i => { const h = fork(__filename); h.send({ L: T.slice(i * q, (i + 1) * q), que: process.argv[6] }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { fs.writeFileSync(process.argv[5], zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } } else { m.out = m.out.map(o => o.map(y => +y.toFixed(4))); res.push(m); } }); });
} else if (require.main === module) {
  // medir ARCHIVO...   una tabla por archivo.  GUARDAR=llamada.json resume los exámenes para la página
  const pc = x => (x >= 0.995 ? 'todo' : `${Math.round(100 * x)}%`), lee = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f))), clase = x => { const d = 2 * Math.abs(x.T - 50); return MARGEN.findIndex(([a, b]) => d >= a && d < b); }, med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const mide = (S, r = REGLA) => { const L = S.map(x => ({ x, c: primera(x, r) })); return { noches: S.length, malas: L.filter(y => y.c && y.c.mal).length, por: MARGEN.map((_, b) => { const z = L.filter(y => clase(y.x) === b); return { n: z.length, mediana: z.length ? med(z.map(y => (y.c ? y.c.q : 1))) : null, malas: z.filter(y => y.c && y.c.mal).length }; }), fallas: L.filter(y => y.c && y.c.mal).map(y => `${y.x.n}, ${y.x.tipo}, semilla ${y.x.semilla}, final ${y.x.T.toFixed(2)}, al ${pc(y.c.q)}`) }; };
  const dentro = S => { let n = 0, a = 0; for (const x of S) for (const o of x.out) if (o[0] < 1) { n++; a += Math.abs(o[2]) < o[3]; } return +(100 * a / n).toFixed(1); }, fila = m => m.por.map(b => (b.mediana == null ? '-' : `${pc(b.mediana)} [${b.malas}]`).padStart(13)).join(''), todo = [];
  for (const f of process.argv.slice(3)) {
    const S = lee(f); todo.push([f, S]); console.log(`\n${path.basename(f)}: ${S.length} noches. El margen contiene el resultado en ${dentro(S)}% de los cortes`); console.log('% de actas al llamar (mediana) [equivocadas]'.padEnd(52), MARGEN.map(m => m[2].padStart(13)).join(''));
    for (const [t, r] of [['regla vigente', REGLA], ['  sin exigir que se sostenga', { ...REGLA, avance: -1 }], ['  con 95% en vez de 99%', { ...REGLA, umbral: 0.95 }], ['  sin alertas', { ...REGLA, sinAlertas: true }]]) { const m = mide(S, r); console.log(t.padEnd(38), `${m.malas} de ${m.noches}`.padEnd(13), fila(m)); if (r === REGLA) m.fallas.forEach(x => console.log('     mal:', x)); }
    for (const t of [...new Set(S.map(x => x.tipo))].sort()) { const m = mide(S.filter(x => x.tipo === t)); console.log(`   llegada ${t}`.padEnd(38), `${m.malas} de ${m.noches}`.padEnd(13), fila(m)); }
  }
  if (process.env.GUARDAR) { const A = todo[0][1], ini = A.filter(x => x.out[0][0] < 0.03), corte = q => MARGEN.map((_, b) => { const Z = ini.filter(x => clase(x) === b).map(x => { const o = x.out.find(v => v[0] === q); return [(x.T + o[2] > 50) !== (x.T > 50), !!o[6]]; }); return [0, 1].map(k => +(100 * Z.filter(v => v[k]).length / Z.length).toFixed(1)); }), QUE = { A: 'Tipos de noche conocidos', B: 'Tipos nunca vistos', C: '2016 y 2021 en vivo' };
    fs.writeFileSync(process.env.GUARDAR, JSON.stringify({ margen: MARGEN.map(m => m[2]), regla: REGLA, todas: mide(ini), ordenadas: mide(ini.filter(x => x.tipo === '7J')), dentro: dentro(A), examenes: todo.map(([f, S]) => { const l = path.basename(f).match(/examen_(\w)/)[1], m = mide(S); return { id: l, que: QUE[l], noches: m.noches, malas: m.malas }; }), porCorte: [0.04, 0.1, 0.16, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96].map(q => ({ q, por: corte(q) })) })); }
}
