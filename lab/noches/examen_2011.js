'use strict';
/**
 * Segunda vuelta de 2011 (Keiko contra Humala): una elección que Quipu nunca vio.
 *
 * Los votos son los oficiales de cada distrito y cada país. No se consiguió el archivo por mesa, así que dentro de cada
 * distrito se usan las mesas reales de 2021: cuánto se aparta cada una de su distrito y en qué lugar de la lista está. Eso
 * conserva lo difícil, que son las mesas de un mismo distrito que votan distinto y llegan en otro momento.
 *
 *   node examen_2011.js probar 2016            el mismo método con 2016, donde sí hay mesas: ¿da lo mismo?
 *   node examen_2011.js real|alterado|publicado NOCHES SEMILLA salida.json.gz
 *   node examen_2011.js medir archivo.json.gz ...
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), W = require('./mundo'), LB = require('../../backend/model/lineaBase');
let E, primera, MARGEN, TIPOS; const cargar = () => { E = require('./examen'); ({ primera, MARGEN } = require('./llamada')); TIPOS = [...E.APRENDER, ...E.CIEGOS]; };   // toman el control del proceso si se cargan antes de recibir el trabajo
const CONFIG = { 2011: { x: 'r2_2011', a: 'fp', b: 'gp', base: { primera: 'r1_2011', a: 'fp', b: 'gp' } }, 2016: { x: 'r2_2016', a: 'fp', b: 'ppk', base: { primera: 'r1_2016', a: 'fp', b: 'ppk' } } };
const IGUAL = { 150901: '150107', 150903: '150114' };   // recodificados después de 2011
const logit = p => Math.log(p / (1 - p)), inv = z => 1 / (1 + Math.exp(-z));
const QS = Array.from({ length: 47 }, (_, i) => +(0.02 + i * 0.02).toFixed(2)).concat([0.96, 0.97, 0.98, 0.99, 1]).filter((x, i, L) => L.indexOf(x) === i).sort((a, b) => a - b);

/** Mesas de 2021 llevadas a los votos de otra elección, distrito por distrito. */
function armarMesas(y) {
  const c = CONFIG[y], D = LB.leer(c.x), Y = W.leerMesas('r2_2021'), cod = u => (D.has(u) ? u : D.has(IGUAL[u]) ? IGUAL[u] : null), G = new Map(); Y.u.forEach((u, i) => { const k = cod(u); if (!k || !Y.validos[i]) return; if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  const X = { n: 0, u: [], mesa: [], votos: { a: [], b: [] } }; let fuera = 0;
  for (const [u, f] of D) {
    const A = f[c.a], V = A + f[c.b]; if (!V) continue; const L = G.get(u); if (!L) { fuera += V; continue; }
    const n21 = L.reduce((s, i) => s + Y.validos[i], 0), k = V / n21, s21 = L.reduce((s, i) => s + Y.votos.fp[i], 0) / n21, p0 = Math.min(1 - 1e-4, Math.max(1e-4, s21)), n = L.map(i => Y.validos[i] * k), d = L.map(i => logit((Y.votos.fp[i] + 2 * p0) / (Y.validos[i] + 2)) - logit(p0)), S = Math.min(1 - 1e-6, Math.max(1e-6, A / V)); let lo = -14, hi = 14; for (let t = 0; t < 50; t++) { const m = (lo + hi) / 2; if (n.reduce((s, v, j) => s + v * inv(d[j] + m), 0) < S * V) lo = m; else hi = m; }
    L.forEach((i, j) => { const a = n[j] * inv(d[j] + (lo + hi) / 2); X.u.push(u); X.mesa.push(Y.mesa[i]); X.votos.a.push(a); X.votos.b.push(n[j] - a); });
  }
  X.n = X.u.length; const o = X.mesa.map((m, i) => i).sort((i, j) => (X.mesa[i] < X.mesa[j] ? -1 : 1)), v = L => Float64Array.from(o, i => L[i]), Z = { n: X.n, u: o.map(i => X.u[i]), mesa: o.map(i => X.mesa[i]), partidos: ['a', 'b'], votos: { a: v(X.votos.a), b: v(X.votos.b) } }; Z.validos = Z.votos.a.map((x, i) => x + Z.votos.b[i]);
  return { X: Z, fuera, total: [...D.values()].reduce((s, f) => s + f[c.a] + f[c.b], 0), oficial: 100 * [...D.values()].reduce((s, f) => s + f[c.a], 0) / [...D.values()].reduce((s, f) => s + f[c.a] + f[c.b], 0), base: LB.armarSegunda(c.base) };
}
function mundo(y) { const m = armarMesas(y), z = { ...m, arm: W.armador(m.X, 'a', 'b'), real: W.ordenReal(m.X) }; E.registrar(y + ' con mesas de 2021', z); return z; }
/** Lo que publicó ONPE esos días: [fracción de actas, % de Keiko entre los dos]. Solo cortes con cifra exacta de actas. */
function publicados() {
  const [cab, ...L] = fs.readFileSync(path.join(__dirname, '..', 'historico', 'cortes_onpe_2011.csv'), 'utf8').trim().split(/\r?\n/).map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, '').replace(/^"|"$/g, ''))), k = n => cab.indexOf(n), P = [];
  for (const x of L) { const q = parseFloat(x[k('pct_actas')]), h = parseFloat(x[k('humala')]), f = parseFloat(x[k('keiko')]); if (!(q > 0 && q < 100 && h > 0 && f > 0) || /aprox/i.test(x[k('nota')] || '')) continue; if (!P.length || 100 * P[P.length - 1][0] < q - 0.05) P.push([q / 100, 100 * f / (f + h)]); }
  return [...P, [1, null]];
}
/** Pasa por cada cifra publicada; entre una y otra, un corte por punto de actas. Igual que vivo.js con FIEL=1. */
function publicado(z, s) {
  const pub = publicados(), r = W.azar(s), orden = Float64Array.from(z.real, x => x + 0.12 * r.n()), n = z.X.n, C = W.comoSePublico(z.X, z.arm, orden, pub), T = z.arm.final(), est = {}, out = [], qs = [...new Set([...pub.map(p => p[0]), ...Array.from({ length: 99 }, (_, i) => (i + 1) / 100).filter(q => q > pub[0][0])])].sort((a, b) => a - b); z.mod = z.mod || require('../../backend/model/quipu').crear(z.base);
  for (const q of qs) {
    const k = pub.findIndex(p => p[0] >= q - 1e-9); let sel; if (Math.abs(pub[k][0] - q) < 1e-9) sel = C[k]; else { sel = Uint8Array.from(C[k - 1]); const entran = []; let ya = 0; for (let i = 0; i < n; i++) { if (sel[i]) ya++; else if (C[k][i]) entran.push(i); } entran.sort((a, b) => orden[a] - orden[b]); for (const i of entran.slice(0, Math.max(0, Math.round(q * n) - ya))) sel[i] = 1; }
    const c = z.arm.corte(sel), m = z.mod.proyectar(c, est); out.push([q, c.crudo - T, m.m - T, 1.96 * m.sd, +m.llamable, +(m.llamable && (m.m > 50) !== (T > 50)), +((c.crudo > 50) !== (T > 50)), +(m.alerta === '' && !m.espera)].map(x => +x.toFixed(4)));
  }
  return { n: '2011', semilla: s, alt: false, tipo: 'publicado', T, out };
}
module.exports = { armarMesas, mundo, publicados, publicado };

if (process.send) process.on('message', ({ que, L }) => { cargar(); const z = mundo('2011'), n = '2011 con mesas de 2021'; for (const [i, s] of L) process.send(que === 'publicado' ? publicado(z, s) : E.noche(n, s, {}, QS, { tipos: [TIPOS[i % TIPOS.length]], tarde: true, real: que === 'real' })); process.send('fin'); });
else if (require.main === module) {
  cargar(); const [, , que, n, s0, f] = process.argv, dentro = S => { let a = 0, t = 0; for (const x of S) for (const o of x.out) if (o[0] < 1) { t++; a += Math.abs(o[2]) <= o[3]; } return (100 * a / t).toFixed(1); }, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  if (que === 'probar') { // con 2016 se conocen las mesas: se comparan las mismas noches con unas y con otras
    const z = mundo(n), T = z.arm.final(); console.log(`${n}: ${z.X.n} mesas, final ${T.toFixed(3)} (oficial ${z.oficial.toFixed(3)}), votos de lugares sin mesas ${z.fuera} de ${z.total}`); if (n !== '2016') return;
    for (const [q, w] of [['mesas reales', '2016 sin anterior'], ['mesas de 2021', '2016 con mesas de 2021']]) { const S = Array.from({ length: 21 }, (_, i) => E.noche(w, 5000 + i, {}, E.M ? QS.filter((_, k) => k % 3 === 0) : QS, { tipos: [TIPOS[i % 7]], real: true })); console.log(q.padEnd(15), 'margen contiene', dentro(S) + '%', '| error mediano', med(S.flatMap(x => x.out.filter(o => o[0] < 1).map(o => Math.abs(o[2])))).toFixed(2), '| margen mediano', med(S.flatMap(x => x.out.filter(o => o[0] < 1).map(o => o[3]))).toFixed(2), '| error del conteo', med(S.flatMap(x => x.out.filter(o => o[0] < 1).map(o => Math.abs(o[1])))).toFixed(2)); }
  } else if (que === 'medir') for (const a of process.argv.slice(3)) {
    const S = JSON.parse(zlib.gunzipSync(fs.readFileSync(a))), C = S.map(x => ({ x, c: primera(x) })), g = L => `${L.filter(y => y.c && y.c.mal).length} de ${L.length}`, cu = L => { const q = med(L.map(y => (y.c ? y.c.q : 1))); return q >= 0.995 ? 'todo' : Math.round(100 * q) + '%'; };
    console.log(`\n${path.basename(a)}: llamadas equivocadas ${g(C)} | margen contiene ${dentro(S)}% | llama con ${cu(C)} de actas (mediana)`); for (const t of [...new Set(S.map(x => x.tipo))]) { const L = C.filter(y => y.x.tipo === t); console.log('  ' + t.padEnd(12), g(L).padStart(9), '| margen', dentro(L.map(y => y.x)) + '%', '| llama con', cu(L)); }
    if (S.some(x => x.alt)) MARGEN.forEach(([p, w, t]) => { const L = C.filter(y => { const d = 2 * Math.abs(y.x.T - 50); return d >= p && d < w; }); if (L.length) console.log('  diferencia', t.padEnd(14), g(L).padStart(9), '| llama con', cu(L)); });
    for (const q of [0.1, 0.26, 0.5, 0.76, 0.9]) { const O = S.map(x => x.out.reduce((m, o) => (Math.abs(o[0] - q) < Math.abs(m[0] - q) ? o : m))).filter(o => Math.abs(o[0] - q) < 0.02); if (O.length > 5) console.log(`  con ${Math.round(100 * q)}%: error del conteo ${med(O.map(o => Math.abs(o[1]))).toFixed(2)}, de Quipu ${med(O.map(o => Math.abs(o[2]))).toFixed(2)} ± ${med(O.map(o => o[3])).toFixed(2)} | conteo con otro adelante ${Math.round(100 * O.filter(o => o[6]).length / O.length)}%`); }
  } else { const P = +(process.env.PROCESOS || 4), L = Array.from({ length: P }, () => []), res = [], t0 = Date.now(); let v = P; for (let i = 0; i < +n; i++) L[i % P].push([i, +s0 * 1e4 + i]); L.forEach(l => { const h = fork(__filename); h.send({ que, L: l }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { res.sort((a, b) => a.semilla - b.semilla); fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } } else { m.out = m.out.map(o => o.map(y => +y.toFixed(4))); res.push(m); } }); }); }
}
