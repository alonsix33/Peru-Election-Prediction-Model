'use strict';
/**
 * ¿Cuánto antes se habría sabido el resultado de 2026 leyendo también las actas observadas?
 * Los 127 cortes reales de ONPE, más los votos de las actas que en ese momento estaban observadas.
 */
const path = require('path'), zlib = require('zlib'), fs = require('fs'), R = path.join(__dirname, '..', '..');
const Q = require(R + '/backend/model/quipu'), W = require('./mundo'), base = require(R + '/backend/data/linea_base/r2_2026.json'), { leerCortes, OFICIAL } = require(R + '/scripts/pruebas/lib_cortes_r2_2026');
const utc = t => { const d = new Date(t.replace(' ', 'T').slice(0, 19) + 'Z'); d.setUTCHours(d.getUTCHours() + 5); return d.toISOString().slice(0, 16) + 'Z'; };
/** Cortes reales con .hora (UTC) y .observadas */
function cortesConObservadas() {
  const X = W.leerMesas('r2_2026'), ix = new Map(X.mesa.map((m, i) => [m, i])), O = zlib.gunzipSync(fs.readFileSync(R + '/lab/historico/observadas_7j.csv.gz')).toString().trim().split('\n').slice(1).map(l => l.split(',')).map(x => ({ u: X.u[ix.get(x[0])], e: x[1], c: x[2], a: +x[3], b: +x[4] }));
  return leerCortes().map(c => { const hora = utc(c.captured_at); return { ...c, hora, observadas: O.filter(o => o.e <= hora && o.c > hora).map(o => ({ ubigeo: o.u, keiko_votos: o.a, sanchez_votos: o.b, actas: 1 })) }; });
}
module.exports = { cortesConObservadas };
if (require.main === module) {
  const C = cortesConObservadas(), T = OFICIAL.share, r = {};
  for (const [n, con] of [['sin', false], ['con', true]]) { const m = Q.crear(base), e = {}; r[n] = C.map(c => { const z = m.proyectar(con ? c : { ...c, observadas: undefined }, e); return { hora: c.hora, p: c.pct_actas, m: z.m, ic: 1.96 * z.sd, ll: z.llamable, n: z.observadas }; }); }
  const f = x => `${x.m.toFixed(3)} ±${x.ic.toFixed(3)}${x.ll ? ' LLAMA' : ''}`; C.forEach((c, i) => { if (i % 6 === 0 || c.pct_actas > 96.5 && i % 3 === 0 || i === C.length - 1) console.log(c.hora, String(c.pct_actas).padStart(6), '| sin', f(r.sin[i]), '| con', f(r.con[i]), Math.round(r.con[i].n), 'actas'); });
  const res = {}; for (const n in r) { const L = r[n], k = L.findIndex((x, i) => L.slice(i).every(y => y.ll)); res[n] = { dentro: L.filter(x => Math.abs(x.m - T) < x.ic).length, de: L.length, llama: L[k].hora, llama_pct: L[k].p, malas: L.filter(x => x.ll && x.m < 50).length, serie: L.map(x => [x.hora, x.p, +x.m.toFixed(4), +x.ic.toFixed(4), +x.ll]) }; console.log(n, 'observadas | dentro', res[n].dentro, 'de', L.length, '| llama para siempre desde', L[k].hora, L[k].p, '| malas', res[n].malas); }
  fs.writeFileSync(path.join(__dirname, 'resultados', 'observadas.json'), JSON.stringify(res));
}
