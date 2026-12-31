'use strict';
/**
 * ¿Sirve Quipu para una elección municipal? Exploración, sin conectar a la página.
 *   node lab/noches/regionales.js ver 140100          la noche real del 4 de octubre de 2026 en una provincia (140100 Lima, 240100 Callao)
 *   node lab/noches/regionales.js reales              las 196 provincias, con las fotos reales de esa noche (~15 s)
 *   node lab/noches/regionales.js lima 60 1           Lima 2010, 2014, 2022 y 2026 vueltas a contar: noches por año y semilla (~1 min)
 * Usa el motor de primera vuelta tal cual, con la provincia como si fuera un país. Aquí gana uno solo: importa el duelo entre los dos de arriba.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), W = require('./mundo');
const M = path.join(__dirname, '../../backend/model/'), LB = require(M + 'lineaBase'), { crear } = require(M + 'quipuPrimera'), { decidir } = require(M + 'llamada'), D = path.join(__dirname, '../historico/regionales/');
/** CSV con comillas solo donde hay comas */
const lee = a => { const [c, ...L] = zlib.gunzipSync(fs.readFileSync(D + a)).toString().trim().split('\n').map(l => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, '')).slice(0, -1)); return L.map(f => Object.fromEntries(c.map((k, i) => [k, f[i] ?? '']))); };
const votos = s => Object.fromEntries((s || '').split(' ').filter(Boolean).map(x => { const [k, n] = x.split(':'); return [k, +n]; })), seg = t => Date.parse(t.replace(' ', 'T') + 'Z') / 1000, suma = v => Object.values(v).reduce((s, n) => s + n, 0), orden = v => Object.entries(v).sort((a, b) => b[1] - a[1]);
const bases = {}, base = (u, anterior) => { const k = String(anterior), B = bases[k] || (bases[k] = LB.armarPrimera(anterior ? { anterior, catalogo: anterior } : { catalogo: 'r1_2026' })); return { ...B, distritos: B.distritos.filter(d => d.u.slice(0, 4) === u.slice(0, 4)), paises: [] }; };

/** Pasa una noche por el motor. cortes: [{ t, p, total: votos, actas, distritos: [{ ubigeo, votos, pct_actas, actas_total }] }] */
function pasar(u, cortes, final, anterior) {
  const m = crear(base(u, anterior), { detalle: true }), est = {}, [g, s] = orden(final).map(x => x[0]), H = [];
  for (const c of cortes) {
    const lugar = { votos: c.total, pct_actas: c.p, actas_total: c.actas }, r = m.proyectar({ distritos: c.distritos, provincias: [{ ubigeo: u, ...lugar }], departamentos: [{ ubigeo: u.slice(0, 2) + '0000', ...lugar }], paises: [] }, est); if (r.status !== 'ok') continue;
    const { codigos: C, mu, dif, motivos } = r.detalle, o = mu.map((_, i) => i).sort((a, b) => mu[b] - mu[a]), i = o[0], d = o.length > 1 ? dif[i][o[1]] : null, a = C.indexOf(g), b = C.indexOf(s), x = a >= 0 && b >= 0 ? dif[a][b] : null;
    H.push({ t: c.t, p: c.p, lider: C[i], prob: r.candidatos.find(q => q.codigo === C[i]).p_primero, alerta: [...motivos].filter(([k]) => k.split('|').includes(String(i))).map(q => q[1]).find(Boolean) || '', dif: d && d.d, mar: d && 1.96 * d.sd, q: x && x.d, qm: x && 1.96 * x.sd, onpe: 100 * ((c.total[g] || 0) - (c.total[s] || 0)) / suma(c.total), primeroOnpe: orden(c.total)[0][0] });
  }
  return { u, gana: g, real: 100 * (final[g] - (final[s] || 0)) / suma(final), H, anuncio: anuncio(H, g, false), sinAlerta: anuncio(H, g, true) };
}
/** La regla de siempre (llamada.js), sobre quien va adelante. flexible: sin la alerta "faltan cortes", pensada para un país con miles de distritos */
function anuncio(H, g, flexible) {
  for (let n = 1; n <= H.length; n++) { const k = H[n - 1].lider, s = x => (x.lider === k ? 1 : -1), d = decidir(H.slice(0, n).map(x => ({ t: x.t * 1000, p: x.p, prob: x.lider === k ? x.prob : 1 - x.prob, alerta: flexible && /faltan cortes/.test(x.alerta) ? '' : x.alerta, m: s(x) * (x.dif || 0), margen: x.mar || 0 }))); if (d.estado === 'llamada' && d.lado === 'A') return { p: H[n - 1].p, t: H[n - 1].t, bien: k === g }; }
  return null;
}

let R = null;
/** Las fotos reales. Los partidos se unen por nombre: ONPE le cambió el código a uno en Puno después de esa noche */
function reales() {
  if (R) return R; const of = new Map(), nom = new Map(), cod = new Map(); R = { of, P: new Map(), Q: new Map() };
  for (const r of lee('oficial_2026.csv.gz')) if (r.eleccion === 'provincial') of.set(r.ubigeo, { nombre: r.nombre, actas: +r.actas, final: votos(r.votos) });
  for (const r of lee('partidos.csv.gz')) if (r.anio === '2026' && r.eleccion === 'provincial') cod.set(r.donde + r.partido, r.codigo); for (const r of lee('noche_2026/partidos.csv.gz')) if (r.eleccion === 'provincial') nom.set(r.ubigeo + '|' + r.codigo, r.partido);
  const fila = r => { const u = r.ubigeo.slice(0, 4) + '00', v = votos(r.votos), o = {}; for (const k in v) { const c = cod.get(u + nom.get(r.ubigeo + '|' + k)) || k; o[c] = (o[c] || 0) + v[k]; } return { t: seg(r.foto), n: +r.contadas, T: +r.actas, v: o }; };
  for (const [a, X] of [['provincial', R.P], ['provincial_por_distrito', R.Q]]) for (const r of lee(`noche_2026/${a}.csv.gz`)) { if (!X.has(r.ubigeo)) X.set(r.ubigeo, []); X.get(r.ubigeo).push(fila(r)); } return R;
}
const en = (L, t) => { let r = null; for (const x of L) { if (x.t > t) break; r = x; } return r; };
function noche(u, paso) {
  const { of, P, Q } = reales(), L = (P.get(u) || []).filter(x => x.n > 0), ds = [...Q].filter(([k]) => k.slice(0, 4) === u.slice(0, 4)); let ult = -99;
  const c = L.filter((x, i) => { const p = 100 * x.n / x.T; if (p - ult < paso && i < L.length - 1) return false; ult = p; return true; }).concat(L.length ? { ...L[L.length - 1], t: seg('2026-10-07 15:28:00') } : []).map(x => ({ t: x.t, p: 100 * x.n / x.T, total: x.v, actas: x.T, distritos: ds.map(([k, F]) => { const f = en(F, x.t); return { ubigeo: k, votos: f ? f.v : {}, pct_actas: f ? 100 * f.n / f.T : 0, actas_total: F[0].T }; }) }));
  return { ...of.get(u), final: undefined, distritos: ds.length, ...pasar(u, c, of.get(u).final, 'r1_2026') };
}

const ANTES = { 2010: null, 2014: 'r1_2011', 2022: 'r1_2021', 2026: 'r1_2026' }, mesas = {};
/** Lima otra vez: los votos de ese año, con el ritmo real de cada distrito el 4 de octubre de 2026 (movido al azar) y un sesgo de llegada dentro de cada distrito */
function lima(y, semilla) {
  const X = mesas[y] || (mesas[y] = lee(`mesas/provincial_${y}.csv.gz`).filter(r => r.ubigeo.startsWith('1401')).map(r => ({ u: r.ubigeo, v: votos(r.votos) })).filter(m => suma(m.v) > 0)), r = W.azar(semilla * 7919 + +y), final = {}; for (const m of X) for (const k in m.v) final[k] = (final[k] || 0) + m.v[k];
  const [g, s] = orden(final).map(x => x[0]), F = [...reales().Q].filter(([k]) => k.startsWith('1401')), pr = reales().P.get('140100').filter(x => x.n > 0), t0 = pr[0].t, por = new Map(), sesgo = 0.5 * r.n(); let blo = 0;
  X.forEach((m, i) => { if (i % 12 === 0) blo = r.n() * 0.5; if (!por.has(m.u)) por.set(m.u, []); const n = suma(m.v); por.get(m.u).push({ m, z: ((m.v[g] || 0) - (m.v[s] || 0)) / n, b: blo }); });   // unas 12 mesas seguidas son del mismo colegio y llegan juntas
  const ritmo = new Map([...por].map(([u, L]) => { const f = (F.find(x => x[0] === u) || F[0])[1], mz = L.reduce((q, x) => q + x.z, 0) / L.length, sz = Math.sqrt(L.reduce((q, x) => q + (x.z - mz) ** 2, 0) / L.length) || 1; L.forEach(x => { x.o = x.b + r.n() - sesgo * (x.z - mz) / sz; }); L.sort((a, b) => a.o - b.o); return [u, { f, mueve: 2700 * r.n(), alto: Math.max(...f.map(x => x.n / x.T)) }]; }));
  const cortes = [], N = X.length; let ult = -99;
  for (const [u, q] of ritmo) Object.assign(q, { L: por.get(u), k: 0, v: {} });
  for (let t = t0; t < t0 + 16 * 3600; t += 300) {
    let n = 0; for (const q of ritmo.values()) { const x = en(q.f, t + q.mueve), k = Math.round(q.L.length * Math.min(1, (x ? x.n / x.T : 0) / q.alto)); for (; q.k < k; q.k++) { const w = q.L[q.k].m.v; for (const c in w) q.v[c] = (q.v[c] || 0) + w[c]; } n += q.k; }
    const p = 100 * n / N; if (!n || p - ult < 3) continue; ult = p; const total = {}; for (const q of ritmo.values()) for (const c in q.v) total[c] = (total[c] || 0) + q.v[c];
    cortes.push({ t, p, total, actas: N, distritos: [...ritmo].map(([u, q]) => ({ ubigeo: u, votos: { ...q.v }, pct_actas: 100 * q.k / q.L.length, actas_total: q.L.length })) });
  }
  return { anio: y, ...pasar('140100', cortes, final, ANTES[y]) };
}

const med = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; }, cien = (a, b) => (b ? (100 * a / b).toFixed(0) : '-') + '%';
function resumen(titulo, A) {
  console.log(`\n${titulo}: ${A.length}`);
  for (const q of [5, 10, 25, 50, 75, 90]) { const L = A.map(r => [r, r.H.find(h => h.p >= q && h.p < q + 12 && h.q != null)]).filter(x => x[1]); if (L.length) console.log(`${String(q).padStart(4)}% de actas (${L.length}) | error en la ventaja: ONPE ${med(L.map(([r, h]) => Math.abs(h.onpe - r.real))).toFixed(2)}, Quipu ${med(L.map(([r, h]) => Math.abs(h.q - r.real))).toFixed(2)} | tiene adelante al que gana: ONPE ${cien(L.filter(([r, h]) => h.primeroOnpe === r.gana).length, L.length)}, Quipu ${cien(L.filter(([r, h]) => h.lider === r.gana).length, L.length)} | su margen contiene el resultado ${cien(L.filter(([r, h]) => Math.abs(h.q - r.real) <= h.qm).length, L.length)}`); }
  for (const [n, k] of [['regla de siempre', 'anuncio'], ['sin la alerta "faltan cortes"', 'sinAlerta']]) { const S = A.filter(r => r[k]); console.log(`  ${n}: anuncia ${S.length}, equivocadas ${S.filter(r => !r[k].bien).length}, con ${med(S.map(r => r[k].p)).toFixed(0)}% de actas (mediana)`); }
}
if (process.send) process.on('message', ([f, ...a]) => { let r; try { r = f === 'lima' ? lima(...a) : noche(...a); } catch (e) { r = { error: e.stack }; } process.send(r); });
else if (require.main === module) {
  const [q, a, b] = process.argv.slice(2), hora = t => new Date(t * 1000).toISOString().slice(5, 16).replace('T', ' ');
  if (q === 'ver') { const r = noche(a, +b || 2.5); console.log(`${r.nombre}: ${r.distritos} distritos, ${r.actas} actas, ganó por ${r.real.toFixed(2)} puntos`); for (const h of r.H) console.log(`${hora(h.t)} ${h.p.toFixed(1).padStart(5)}% | ONPE ${h.onpe.toFixed(2).padStart(6)} | Quipu ${h.q == null ? '-' : h.q.toFixed(2).padStart(6) + ' ±' + h.qm.toFixed(1)} | ${h.lider === r.gana ? 'el que ganó' : 'otro'} ${(100 * h.prob).toFixed(1)}% ${h.alerta}`); console.log('anuncio:', r.anuncio && [hora(r.anuncio.t), r.anuncio.p.toFixed(1), r.anuncio.bien], '| sin la alerta:', r.sinAlerta && [hora(r.sinAlerta.t), r.sinAlerta.p.toFixed(1), r.sinAlerta.bien]); }
  else {
    const T = q === 'lima' ? Object.keys(ANTES).flatMap(y => Array.from({ length: +a || 60 }, (_, i) => ['lima', y, (+b || 1) * 1000 + i])) : [...reales().of.keys()].map(u => ['noche', u, 1]), O = []; let v = 8;
    for (let i = 0; i < 8; i++) { const h = fork(__filename), s = () => { const x = T.shift(); if (x) h.send(x); else { h.kill(); if (!--v) fin(); } }; h.on('message', r => { O.push(r); s(); }); s(); }
    const fin = () => { const E = O.filter(r => r.error), A = O.filter(r => !r.error); if (E.length) console.log('con error', E.length, E[0].error); if (q === 'lima') { for (const y in ANTES) { const L = A.filter(r => r.anio === y); resumen(`Lima ${y}, ganó por ${L[0].real.toFixed(2)} puntos`, L); } } else { resumen('Todas las provincias', A); resumen('Con 20 distritos o más', A.filter(r => r.distritos >= 20)); resumen('Con menos de 8 distritos', A.filter(r => r.distritos < 8)); for (const r of A) for (const k of ['anuncio', 'sinAlerta']) if (r[k] && !r[k].bien) console.log('EQUIVOCADA', k, r.nombre, r.real.toFixed(2), r[k].p.toFixed(0) + '%'); } };
  }
}
module.exports = { noche, lima, pasar };
