'use strict';
/** ¿Cuánto antes se habría sabido el resultado de 2026 leyendo también las actas observadas? Hora real por mesa del 7 al 29 de junio. */
const path = require('path'), zlib = require('zlib'), fs = require('fs'), R = path.join(__dirname, '..', '..');
const Q = require(R + '/backend/model/quipu'), W = require('./mundo'), base = require(R + '/backend/data/linea_base/r2_2026.json');
function lineaDeTiempo(cada = 1) {
  const X = W.leerMesas('r2_2026'), arm = W.armador(X, '8', '10'), ix = new Map(X.mesa.map((m, i) => [m, i])), tot = new Map();
  X.u.forEach(u => { const d = u[0] === '9' ? u : u.slice(0, 2) + '0000'; tot.set(d, (tot.get(d) || 0) + 1); });
  const O = zlib.gunzipSync(fs.readFileSync(R + '/lab/historico/observadas_7j.csv.gz')).toString().trim().split('\n').slice(1).map(l => l.split(',')).map(x => ({ i: ix.get(x[0]), e: x[1], a: +x[3], b: +x[4] })), T = [...new Set(X.llegada)].sort().filter((_, i, L) => i % cada === 0 || i === L.length - 1);
  return { X, arm, cortes: T.map(t => { const sel = Uint8Array.from(X.llegada, l => +(l <= t)), c = arm.corte(sel); for (const L of [c.dept_breakdown, c.pais_breakdown]) for (const x of L) x.actas_total = tot.get(x.ubigeo);
    return { ...c, t, observadas: O.filter(o => o.e <= t && !sel[o.i]).map(o => ({ ubigeo: X.u[o.i], keiko_votos: o.a, sanchez_votos: o.b, actas: 1 })) }; }) };
}
module.exports = { lineaDeTiempo };
if (require.main === module) {
  const { arm, cortes } = lineaDeTiempo(+process.argv[2] || 1), T = arm.final(), r = {};
  for (const [n, con] of [['sin observadas', false], ['con observadas', true]]) { const m = Q.crear(base), e = {}; r[n] = cortes.map(c => { const z = m.proyectar(con ? c : { ...c, observadas: undefined }, e); return { t: c.t, p: c.pct_actas, m: z.m, ic: 1.96 * z.sd, ll: z.llamable, no: z.observadas, mot: z.motivo }; }); }
  const f = x => `${x.m.toFixed(3)} ±${x.ic.toFixed(3)}${x.ll ? ' LLAMA' : ''}`; const sel = cortes.length > 40 ? Math.floor(cortes.length / 32) : 1;
  cortes.forEach((c, i) => { if (i % sel === 0 || i === cortes.length - 1 || c.pct_actas > 97.5 && c.pct_actas < 98.8) console.log(c.t, c.pct_actas.toFixed(2).padStart(6), 'crudo', c.crudo.toFixed(3), '| sin', f(r['sin observadas'][i]), '| con', f(r['con observadas'][i]), 'obs', Math.round(r['con observadas'][i].no)); });
  for (const n in r) { const L = r[n], k = L.findIndex((x, i) => L.slice(i).every(y => y.ll)); console.log(n, 'resultado', T.toFixed(3), '| dentro', L.filter(x => Math.abs(x.m - T) < x.ic).length, 'de', L.length, '| llama para siempre desde', L[k] && L[k].t, L[k] && L[k].p.toFixed(2), '| llamadas malas', L.filter(x => x.ll && x.m < 50).length); }
}
