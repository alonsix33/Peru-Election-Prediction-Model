'use strict';
/**
 * Finales INVENTADAS sobre mesas reales. La primera vuelta es la de 2016, 2021 o 2026, mesa por mesa. Todo lo demás se inventa en cada noche:
 * quiénes son los dos finalistas, a dónde se va cada voto, cuánto se aparta cada región, distrito y colegio, y en qué orden llegan las actas.
 * Con PIERDE, CIEGA o SIN1 en la combinación, la lectura por mesa sale con huecos (ver el código).
 * Sirve para examinar la capa por mesa (mesas.js) contra Quipu por distrito, con las mismas noches.
 *
 *   node finales.js 0-1000 SEMILLA salida.json.gz ['{"LLEGADA":"azar"}']
 *   node finales.js medir archivo.json.gz ...
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), W = require('./mundo'), C = require('./mesas'), R = path.join(__dirname, '..', '..'), Q = require(R + '/backend/model/quipu'), LB = require(R + '/backend/model/lineaBase'), { decidir } = require(R + '/backend/model/llamada');
const MARGEN = [[0, 0.25], [0.25, 0.5], [0.5, 1], [1, 2], [2, 4]], LLEGADA = ['junio', 'abril', 'junio movida', 'abril movida', 'a favor de uno', 'por provincias', 'por colegios', 'azar', 'extranjero al final'], QS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.88, 0.9, 0.92, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 0.995];
// Con la capa se duda la mitad de lo que falta, porque se sabe qué es (examen X). Quitar solo la duda del final (dc3 y dd3 en 0) da casi lo mismo.
const P0 = Q.PARAMS, CAPA = process.env.CAPA ? JSON.parse(process.env.CAPA) : { dc: P0.dc / 2, dc3: P0.dc3 / 2, dd: P0.dd / 2, dd3: P0.dd3 / 2 };
const exp = Math.exp, inv = z => 1 / (1 + exp(-z)), logit = p => Math.log(p / (1 - p)), mem = {};
function pais(y) {
  if (mem[y]) return mem[y]; const X = W.leerMesas('r2_' + y), P = C.perfiles(X, 'r1_' + y), capa = C.crear(X, P), n = X.n, ix = Array.from({ length: n }, (_, i) => i).sort((a, b) => (X.mesa[a] < X.mesa[b] ? -1 : 1)), bloque = new Int32Array(n), por = new Map(); let nb = 0;
  for (const i of ix) { const u = X.u[i], z = por.get(u) || { b: -1, c: 0 }; if (z.b < 0 || z.c >= 9) { z.b = nb++; z.c = 0; } z.c++; bloque[i] = z.b; por.set(u, z); }   // un colegio tiene unas 9 mesas seguidas
  return mem[y] = { X, P, capa, bloque, nb, J: W.ordenReal(X), Ab: W.ordenReal(X, '12a'), cand: P.nombres.slice(0, -3).map((c, k) => [c, k, P.V[k].reduce((a, b) => a + b, 0)]).sort((a, b) => b[2] - a[2]).slice(0, 6) };
}
function noche(semilla, fija) {
  const r = W.azar(semilla), q = { MARGEN: r.elegir(MARGEN), LLEGADA: r.elegir(LLEGADA), PAIS: r.elegir(['2016', '2021', '2026']), ...(fija || {}) }, g = pais(q.PAIS), { X, P, capa, bloque, nb, J, Ab } = g, { ui, us, Z, p, votantes } = capa, n = X.n;
  const a = g.cand[Math.floor(r.u() * g.cand.length)]; let b = a; while (b === a) b = g.cand[Math.floor(r.u() * g.cand.length)];
  // A dónde se va cada voto de primera vuelta, y cuántos de esos vuelven a votar por alguno de los dos
  const leal = [r.entre(0.85, 0.98), r.entre(0.85, 0.98)], tau = P.nombres.map((c, k) => (k === a[1] ? leal[0] : k === b[1] ? 1 - leal[1] : inv(1.3 * r.n()))), va = P.nombres.map((c, k) => (k < p - 3 ? r.entre(0.85, 0.98) : k === p - 1 ? r.entre(0.02, 0.1) : r.entre(0.3, 0.8)));
  const s = { d: r.entre(0.05, 0.3), p: r.entre(0.05, 0.15), u: r.entre(0.05, 0.25), b: r.entre(0.04, 0.2), m: r.entre(0.03, 0.1), x: r.entre(0.1, 0.6) }, K = new Map(), de = (k, z) => { if (!K.has(k)) K.set(k, z * r.n()); return K.get(k); }, eb = Float64Array.from({ length: nb }, () => s.b * r.n()), L = new Float64Array(n), N = new Float64Array(n);
  for (let i = 0; i < n; i++) { const u = X.u[i], w = X.validos[i]; if (!w) continue; let t = 0, x = 0; for (let k = 0; k < p; k++) { const z = Z[i * p + k] * va[k]; t += z; x += z * tau[k]; } L[i] = logit(Math.min(0.995, Math.max(0.005, t > 0 ? x / t : 0.5))) + de('d' + u.slice(0, 2), s.d) + de('p' + u.slice(0, 4), s.p) + de(u, s.u) + eb[bloque[i]] + s.m * r.n() + (u[0] === '9' ? de('X', s.x) : 0); N[i] = Math.max(1, Math.round(w * exp(de('v' + u, 0.03)))); }
  const meta = 50 + r.elegir([-1, 1]) * r.entre(...q.MARGEN) / 2; let lo = -8, hi = 8, NT = N.reduce((x, y) => x + y, 0); for (let t = 0; t < 30; t++) { const m = (lo + hi) / 2; let k = 0; for (let i = 0; i < n; i++) if (N[i]) k += N[i] * inv(L[i] + m); if (100 * k / NT < meta) lo = m; else hi = m; }
  const A = new Float64Array(n), B = new Float64Array(n); for (let i = 0; i < n; i++) if (N[i]) { const x = inv(L[i] + lo); A[i] = Math.min(N[i], Math.max(0, Math.round(N[i] * x + Math.sqrt(N[i] * x * (1 - x)) * r.n()))); B[i] = N[i] - A[i]; }
  // El orden de llegada
  const f = r.entre(0.15, 0.6), sg = r.elegir([-1, 1]), base = q.LLEGADA.startsWith('abril') ? Ab : J, eo = Float64Array.from({ length: nb }, () => r.n()), o = Float64Array.from(base, (j, i) => { const u = X.u[i], d = u.slice(0, 2), mo = () => j + 0.4 * f * de('od' + d, 1) + 0.15 * f * de('o' + u, 1) + 0.05 * r.n(), v = A[i] + B[i] ? A[i] / (A[i] + B[i]) - 0.5 : 0;
    return q.LLEGADA === 'azar' ? r.u() : q.LLEGADA === 'por provincias' ? 0.6 * Math.abs(de('op' + u.slice(0, 4), 1)) + 0.5 * r.u() : q.LLEGADA === 'por colegios' ? j + 0.35 * f * eo[bloque[i]] : q.LLEGADA === 'a favor de uno' ? j - 1.2 * f * sg * v + 0.05 * r.n() : q.LLEGADA === 'extranjero al final' ? (u[0] === '9' ? 1.2 + 0.3 * r.u() : mo()) : q.LLEGADA.endsWith('movida') ? mo() : j; });
  const Y = { ...X, votos: { a: A, b: B } }, arm = W.armador(Y, 'a', 'b'), T = arm.final(), lb = LB.armarSegunda({ primera: 'r1_' + q.PAIS, a: a[0], b: b[0], componentes: 5 }), hoy = Q.crear(lb), con = Q.crear(lb, { params: CAPA }), e1 = {}, e2 = {}, x6 = x => +x.toFixed(5), lo2 = q.PIERDE ? Uint8Array.from({ length: n }, () => +(r.u() >= q.PIERDE)) : null, ciega = q.CIEGA ? Uint8Array.from({ length: n }, () => +(r.u() < q.CIEGA)) : null, lector = q.SIN1 ? C.crear(X, { ...P, votantes: P.votantes.map(v => (r.u() < q.SIN1 ? 0 : v)) }) : capa;
  const out = (process.env.SOLO_PAIS ? [] : W.porOrden(o, QS)).map((sel, i) => { const c = arm.corte(sel), h = hoy.proyectar(c, e1), z = lector.leer(ciega ? sel.map((s, m) => s & (1 - ciega[m])) : sel, A, B, lo2), y = lector.preparar(c, z, con.U), m = con.proyectar(y.corte, e2, { votos: y.votos }); return [QS[i], ...[h, m].map(k => [x6(k.m - T), x6(k.sd), x6(k.pw), +(k.alerta === '')])]; });
  let xa = 0, xb = 0, ra = 0, rb = 0; for (let i = 0; i < n; i++) if (X.u[i][0] === '9') { xa += A[i]; xb += B[i]; ra += P.V[a[1]][i]; rb += P.V[b[1]][i]; }
  return { semilla, q, a: a[0], b: b[0], T, afuera: [100 * ra / (ra + rb), 100 * xa / (xa + xb)].map(x6), out };
}
const llamada = (x, v) => { const d = decidir(x.out.map(o => ({ t: 0, p: 100 * o[0], prob: o[v][2], alerta: o[v][3] ? '' : 'x' }))); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : null; };
module.exports = { noche, llamada, QS, MARGEN, LLEGADA };

if (process.send) process.on('message', ({ L, fija }) => { for (const s of L) { try { process.send(noche(s, fija)); } catch (e) { process.send({ error: String(e.stack).slice(0, 400), semilla: s }); } } process.send('fin'); });
else if (require.main === module) {
  if (process.argv[2] === 'medir') {
    const S = process.argv.slice(3).flatMap(f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)))), rms = a => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], I = [1, 2, 4, 6, 8, 9, 11, 13, 14, 16, 17, 18];
    const fila = (n, L) => { for (const v of [1, 2]) { const D = L.flatMap(x => x.out.map(o => o[v])), c = L.map(x => llamada(x, v)); console.log(`${(v === 1 ? n : '').padEnd(24)}${v === 1 ? 'distrito' : 'por mesa'} | error ${I.map(i => rms(L.map(x => x.out[i][v][0])).toFixed(3)).join(' ')} | dentro ${(100 * D.filter(d => Math.abs(d[0]) <= 1.96 * d[1]).length / D.length).toFixed(1)}% | mal ${c.filter(k => k && k.mal).length} de ${L.length} | llama ${c.filter(Boolean).length}, mediana ${(100 * med(c.map(k => (k ? k.q : 1)))).toFixed(1)}%`); } };
    console.log(S.length, 'noches | actas', I.map(i => Math.round(1000 * QS[i]) / 10 + '%').join(' ')); fila('TODAS', S); for (const [x, y] of MARGEN) { const L = S.filter(s => { const d = 2 * Math.abs(s.T - 50); return d >= x && d < y; }); if (L.length) fila(`diferencia ${x} a ${y}`, L); } for (const l of LLEGADA) { const L = S.filter(s => s.q.LLEGADA === l); if (L.length) fila(l, L); } for (const l of ['2016', '2021', '2026']) { const L = S.filter(s => s.q.PAIS === l); if (L.length) fila('mesas de ' + l, L); }
    for (const v of [1, 2]) { console.log(v === 1 ? '¿Se cumple la probabilidad? distrito' : 'por mesa'); for (const [d, h] of [[0.5, 0.65], [0.65, 0.8], [0.8, 0.9], [0.9, 0.95], [0.95, 0.99], [0.99, 1.01]]) { let k = 0, g = 0, p = 0; for (const x of S) for (const o of x.out) { const A = o[v][2] >= 0.5, z = A ? o[v][2] : 1 - o[v][2]; if (z >= d && z < h) { k++; p += z; g += A === (x.T > 50); } } if (k) console.log(`  dice ${(100 * p / k).toFixed(1)}% y gana ${(100 * g / k).toFixed(1)}% (${k})`); } }
    S.filter(x => [1, 2].some(v => (llamada(x, v) || {}).mal)).slice(0, 12).forEach(x => console.log('  mala', x.semilla, JSON.stringify(x.q), x.a, x.b, x.T.toFixed(3), JSON.stringify([1, 2].map(v => llamada(x, v)))));
  } else {
    const [, , tramo, s0, f, fija] = process.argv, [d, h] = tramo.split('-').map(Number), P = +(process.env.PROCESOS || 4), L = Array.from({ length: P }, () => []), res = [], mal = [], t0 = Date.now(); for (let i = d; i < h; i++) L[i % P].push(+s0 * 1e6 + i); let v = P;
    L.forEach(l => { const c = fork(__filename); c.send({ L: l, fija: fija ? JSON.parse(fija) : null }); c.on('message', m => { if (m === 'fin') { c.kill(); if (!--v) { res.sort((x, y) => x.semilla - y.semilla); fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's', mal.length ? `| ${mal.length} con error: ${mal[0].semilla} ${mal[0].error}` : ''); } } else (m.error ? mal : res).push(m); }); });
  }
}
