'use strict';
/**
 * Las noches reales de 2026 sin huecos: lo que Quipu habría dicho en cada corte nacional de ONPE.
 *   node completa.js segunda | primera | observadas | ceros       Exámenes L y M de resultados/CRITERIOS.md
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), R = path.join(__dirname, '..', '..'), H = path.join(R, 'lab/historico'), W = require('./mundo'), { decidir } = require(R + '/backend/model/llamada');
const abre = f => zlib.gunzipSync(fs.readFileSync(path.join(H, f))).toString().trim().split('\n').slice(1).map(l => l.split(','));
const nacionales = f => (f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(path.join(H, f))).toString() : fs.readFileSync(path.join(H, f), 'utf8')).trim().split('\n').slice(1).map(l => l.split(',')).map(x => ({ t: Date.parse(x[0]), p: +x[1] }));
const lima = t => new Date(t - 18e6).toISOString().slice(5, 16).replace('T', ' ');

/** Cortes de la segunda vuelta: en cada hora, las actas que ya se veían en la web, más las observadas de ese momento */
function segunda() {
  const X = W.leerMesas('r2_2026'), arm = W.armador(X, '8', '10'), hora = abre('orden_7j.csv.gz').map(x => Date.parse(x[1])), ix = new Map(X.mesa.map((m, i) => [m, i])), O = abre('observadas_7j.csv.gz').map(x => ({ u: X.u[ix.get(x[0])], e: Date.parse(x[1]), c: Date.parse(x[2]), a: +x[3], b: +x[4] })), C = nacionales('cortes_nacionales_7j.csv');
  return { X, arm, T: arm.final(), C, hora, corte: t => ({ ...arm.corte(Uint8Array.from(hora, h => +(h <= t))), observadas: O.filter(o => o.e <= t && o.c > t).map(o => ({ ubigeo: o.u, keiko_votos: o.a, sanchez_votos: o.b, actas: 1 })) }) };
}
/** Donde el registro nacional salta más de un punto de actas, se agregan momentos intermedios: la hora de cada acta permite saber cómo iba. */
function sinSaltos(C, hora) {
  const H = Float64Array.from(hora).sort(), van = t => { let a = 0, b = H.length; while (a < b) { const m = (a + b) >> 1; if (H[m] <= t) a = m + 1; else b = m; } return 100 * a / H.length; };
  return C.flatMap((c, i) => { const d = C[i + 1]; if (!d || d.p - c.p <= 1) return [c]; const n = Math.ceil(d.p - c.p); return [c, ...Array.from({ length: n - 1 }, (_, k) => { const t = Math.round(c.t + (d.t - c.t) * (k + 1) / n); return { t, p: +Math.min(d.p, Math.max(c.p, van(t))).toFixed(3) }; })]; });
}
function examenL() {
  const Q = require(R + '/backend/model/quipu'), base = require(R + '/backend/data/linea_base/r2_2026.json'), S = segunda(), out = {};
  for (const con of [false, true]) {
    const mod = Q.crear(base), est = {}, L = [];
    for (const { t, p } of S.C) { const c = S.corte(t); if (c.pct_actas < 0.5) continue; const z = mod.proyectar(con ? c : { ...c, observadas: undefined }, est); L.push({ t, p, crudo: c.crudo, m: z.m, ic: 1.96 * z.sd, prob: z.pw, alerta: z.alerta || z.espera }); }
    const d = decidir(L.map(x => ({ ...x, margen: x.ic }))), err = f => { const z = L.filter(x => f(new Date(x.t - 18e6).toISOString().slice(5, 16))).map(x => Math.abs(x.m - S.T)); return z.reduce((a, b) => a + b, 0) / z.length; };
    const hueco = err(h => h >= '06-08T01:00' && h < '06-08T06:00'), lado = err(h => (h >= '06-08T00:00' && h < '06-08T01:00') || (h >= '06-08T06:00' && h < '06-08T07:00')), arriba = L.filter(x => x.p >= 1 && x.m < 50);
    console.log(`\n${con ? 'CON' : 'SIN'} observadas: ${L.length} cortes | dentro del margen ${(100 * L.filter(x => Math.abs(x.m - S.T) <= x.ic).length / L.length).toFixed(1)}% | error medio ${(L.reduce((a, x) => a + Math.abs(x.m - S.T), 0) / L.length).toFixed(3)} | 1 a 6 a.m. ${hueco.toFixed(3)}, horas vecinas ${lado.toFixed(3)} | proyecta abajo a Keiko en ${arriba.length} cortes`);
    console.log(`llamada: ${d.estado} a ${d.lado === 'A' ? 'Keiko' : 'Sánchez'}${d.estado === 'llamada' ? ` ${lima(L[d.i].t)} con ${L[d.i].p}%` : ''} | en duda después: ${!!d.en_duda} | prob. máxima de Sánchez ${(100 * Math.max(...L.map(x => 1 - x.prob))).toFixed(0)}% con ${L.reduce((a, x) => x.prob < a.prob ? x : a).p}%`);
    for (let i = 0, u = -9; i < L.length; i++) if (L[i].p - u >= (L[i].p > 92 ? 1.5 : 7) || i === L.length - 1) { u = L[i].p; const x = L[i]; console.log(`${lima(x.t)} ${x.p.toFixed(1).padStart(5)}% | web ${x.crudo.toFixed(2)} | Quipu ${x.m.toFixed(2)} ±${x.ic.toFixed(2)} | prob. Keiko ${(100 * x.prob).toFixed(0)}%${x.alerta ? ' | ' + x.alerta : ''}`); }
    out[con ? 'con' : 'sin'] = { llamada: d.estado === 'llamada' ? { hora: L[d.i].t, pct: L[d.i].p, lado: d.lado } : null, serie: L.map(x => [x.t, x.p, +x.crudo.toFixed(4), +x.m.toFixed(4), +x.ic.toFixed(4), +x.prob.toFixed(4)]) };
  }
  fs.writeFileSync(path.join(__dirname, 'resultados', 'examen_L.json'), JSON.stringify(out));
}
/** Primera vuelta del 12 de abril, en el orden en que ONPE la publicó (lab/historico/orden_12a.csv.gz) */
function primera() {
  const PV = require('./primera'), z = PV.mundo('2026'), hora = abre('orden_12a.csv.gz').map(x => Date.parse(x[1])), C = nacionales('cortes_nacionales_12a.csv.gz'); return { z, C, hora, corte: t => z.corte(Uint8Array.from(hora, h => +(h <= t))) };
}
function examenM() {
  const { z, C, corte } = primera(), est = {}, T = z.T, L = [], n = k => z.nom[k] || k, PASAN = ['8', '10'], ver = ['8', '10', '35', '16']; let u = 0;
  // ONPE publicó 726 cortes: se proyecta uno cada 0.4 puntos de actas o cada hora, que es más seguido de lo que cambia algo
  for (const [i, { t, p }] of C.entries()) { if (p < 0.5 || (i < C.length - 1 && L.length && p - L[L.length - 1].p < 0.4 && t - L[L.length - 1].t < 36e5)) continue; const c = corte(t), r = z.mod.proyectar(c, est); if (r.status !== 'ok') continue; const S = Object.values(c.crudo).reduce((a, b) => a + b, 0); L.push({ t, p, crudo: Object.fromEntries(ver.map(k => [k, 100 * c.crudo[k] / S])), lugar: Object.entries(c.crudo).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === '10') + 1, c: Object.fromEntries(r.candidatos.map(x => [x.codigo, x])), pasan: r.pasan }); }
  const pasaron = [...new Set(L.flatMap(x => x.pasan))].map(k => { const d = decidir(L.map(x => ({ t: x.t, p: x.p, prob: x.pasan.includes(k) ? 1 : 0.5, alerta: '' }))); return { k, d }; }).filter(x => x.d.estado === 'llamada');
  console.log(`${L.length} cortes`); for (const { k, d } of pasaron) console.log(`llamada: pasa ${n(k)} ${lima(L[d.i].t)} con ${L[d.i].p}% | en duda después: ${!!d.en_duda} | ${PASAN.includes(k) ? 'bien' : 'MAL'}`);
  const s20 = L.filter(x => x.p >= 20).map(x => x.c['10'] ? x.c['10'].p_pasa : 0); console.log(`M3: probabilidad mínima de Sánchez desde 20%: ${(100 * Math.min(...s20)).toFixed(1)}%`);
  for (const k of ver) { const E = L.filter(x => x.c[k]); console.log(`${n(k)} (real ${T[k].toFixed(2)}): dentro del margen ${(100 * E.filter(x => x.c[k].lo <= T[k] && T[k] <= x.c[k].hi).length / L.length).toFixed(1)}% de los cortes | error medio Quipu ${(E.reduce((a, x) => a + Math.abs(x.c[k].m - T[k]), 0) / E.length).toFixed(2)}, web ${(L.reduce((a, x) => a + Math.abs(x.crudo[k] - T[k]), 0) / L.length).toFixed(2)}`); }
  for (const x of L) if (x.p - u >= (x.p > 91 ? 1 : 6) || x === L[L.length - 1]) { u = x.p; console.log(`${lima(x.t)} ${x.p.toFixed(1).padStart(5)}% | web: ${ver.map(k => `${n(k).split(' ')[0]} ${x.crudo[k].toFixed(1)}`).join(', ')} (Sánchez ${x.lugar}.º) | Quipu: ${ver.map(k => x.c[k] ? `${n(k).split(' ')[0]} ${x.c[k].m.toFixed(1)}±${(1.96 * x.c[k].sd).toFixed(1)} ${(100 * x.c[k].p_pasa).toFixed(0)}%` : n(k) + ' -').join(', ')}`); }
  fs.writeFileSync(path.join(__dirname, 'resultados', 'examen_M.json'), JSON.stringify({ llamadas: pasaron.map(x => ({ codigo: x.k, hora: L[x.d.i].t, pct: L[x.d.i].p })), serie: L.map(x => [x.t, x.p, ...ver.map(k => [+x.crudo[k].toFixed(3), +(x.c[k] || { m: 0 }).m.toFixed(3), +(1.96 * (x.c[k] || { sd: 0 }).sd).toFixed(3), +(x.c[k] || { p_pasa: 0 }).p_pasa.toFixed(4)])]) }));
}
/**
 * El tramo final de la primera vuelta de abril, con y sin las 5,813 actas observadas que ONPE todavía no sumaba.
 * De esas actas solo tenemos los votos finales: se asume que los que ONPE mostraba eran casi los mismos, como en la segunda vuelta (725 votos netos de diferencia).
 */
function observadas12a() {
  const { z, C, corte } = primera(), { X, T } = z, ix = new Map(X.mesa.map((m, i) => [m, i])), hora = abre('orden_12a.csv.gz').map(x => Date.parse(x[1])), O = abre('linea_12a.csv.gz').filter(x => x[3]).map(x => ({ i: ix.get(x[0]), e: Date.parse(x[3]) })).filter(o => o.i !== undefined && hora[o.i] > o.e);
  console.log(O.length, 'actas observadas con votos'); for (const con of [false, true]) {
    const est = {}, F = []; let u = -9; for (const { t, p } of C) {
      if (p < 60 || p - u < (p < 88 ? 4 : 0.25)) continue; u = p; const c = corte(t);
      if (con) { const M = new Map(); for (const o of O) if (o.e <= t && hora[o.i] > t) { const k = X.u[o.i], q = M.get(k) || { ubigeo: k, votos: {}, actas: 0 }; for (const v of X.partidos) q.votos[v] = (q.votos[v] || 0) + X.votos[v][o.i]; q.actas++; M.set(k, q); } c.observadas = [...M.values()]; }
      const y = z.mod.proyectar(c, est), a = y.candidatos.find(x => x.codigo === '10'); F.push({ t, p, m: a.m, lo: a.lo, hi: a.hi, pr: a.p_pasa, pasan: y.pasan });
    }
    console.log(con ? 'CON observadas' : 'SIN observadas'); for (const [a, b] of [[60, 88], [88, 92], [92, 94], [94, 96], [96, 98], [98, 99.5], [99.5, 101]]) { const L = F.filter(x => x.p >= a && x.p < b), me = f => L.reduce((s, x) => s + f(x), 0) / L.length; console.log(`  ${a} a ${Math.min(b, 100)}%: error con Sánchez ${me(x => x.m - T['10']).toFixed(3)}, margen ±${me(x => (x.hi - x.lo) / 2).toFixed(3)}, dentro ${L.filter(x => x.lo <= T['10'] && T['10'] <= x.hi).length} de ${L.length}, probabilidad ${(100 * me(x => x.pr)).toFixed(0)}%`); }
    const f = F.findIndex((x, i) => F.slice(i).every(y => y.pasan.includes('10'))); console.log(`  lo daría por clasificado desde ${F[f].p}%, ${lima(F[f].t)}`);
  }
}
/** Los distritos sin un solo voto contado a las 9:42 p. m. del 7 de junio: lo que muestra "Nuestras pruebas" */
function ceros(hora = '21:42') {
  const Q = require(R + '/backend/model/quipu'), base = require(R + '/backend/data/linea_base/r2_2026.json'), N = require(R + '/backend/data/lugares.json'), S = segunda(), { X } = S, mod = Q.crear(base), est = {}, F = new Map(), ix = new Map(mod.U.map((u, i) => [u, i])), ref = new Map(base.distritos.map(d => [d.u, d.ref])); X.u.forEach((u, i) => { if (u[0] === '9') return; const z = F.get(u) || [0, 0]; z[0] += X.votos['8'][i]; z[1] += X.votos['10'][i]; F.set(u, z); });
  for (const { t, p } of S.C) {
    if (p < 0.5) continue; const c = S.corte(t), z = mod.proyectar(c, est); if (lima(t).slice(6) !== hora) continue;
    const con = new Set(c.district_breakdown.map(d => d.ubigeo)), e = [...F].filter(([u, f]) => !con.has(u) && f[0] + f[1] > 0).map(([u, f]) => { const r = 100 * f[0] / (f[0] + f[1]), y = z.domestico.y[ix.get(u)]; return { u, y, r, e: Math.abs(y - r), a: Math.abs(ref.get(u) - r), v: f[0] + f[1] }; }), med = k => e.map(x => x[k]).sort((a, b) => a - b)[e.length >> 1], menos = n => (100 * e.filter(x => x.e < n).length / e.length).toFixed(0);
    console.log(`${hora}, ${p}% de actas: ${e.length} distritos sin votos | a menos de 2 puntos ${menos(2)}%, a menos de 5 ${menos(5)}% | error mediano ${med('e').toFixed(1)}, repitiendo 2021 ${med('a').toFixed(1)}`); e.sort((a, b) => b.v - a.v).slice(0, 6).forEach(x => console.log(`  ${(N.distritos || N)[x.u] || x.u}: calculó ${x.y.toFixed(1)}, terminó en ${x.r.toFixed(1)}`)); return;
  }
}
module.exports = { segunda, primera, sinSaltos, abre, nacionales, lima };
if (require.main === module) { if (process.argv[2] === 'segunda') examenL(); else if (process.argv[2] === 'primera') examenM(); else if (process.argv[2] === 'observadas') observadas12a(); else if (process.argv[2] === 'ceros') ceros(process.argv[3]); else console.log('node completa.js segunda | primera | observadas | ceros'); }
