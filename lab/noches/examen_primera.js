'use strict';
/**
 * Examen de Quipu en primera vuelta: noches con orden de llegada al azar sobre 2016, 2021 y 2026, con todos los candidatos.
 *   node examen_primera.js NOCHES SEMILLA ['{"individual":{...},"duelo":{...}}'] [año]
 * Con VIVO=1 empieza a mirar entre 5% y 45% de actas, con un corte por punto al inicio, como en una noche real.
 * En la mitad de las noches se altera el resultado para que el pase sea reñido entre otros candidatos.
 */
const { fork } = require('child_process'), W = require('./mundo'), PV = require('./primera'), { PARAMS } = require('../../backend/model/quipuPrimera'), { decidir } = require('../../backend/model/llamada');
const QS = [0.03, 0.08, 0.16, 0.25, 0.37, 0.5, 0.65, 0.8, 0.9, 0.95, 0.98, 1], clip = (x, a, b) => Math.min(b, Math.max(a, x));
/**
 * Llegadas difíciles, las mismas de segunda vuelta (examen.js): DIFICIL=1 node examen_primera.js ...
 * ABRIL=1: el orden en que ONPE publicó el 12 de abril de 2026 (Lima al instante, provincias con un día de atraso), con variaciones.
 * El apoyo de un candidato se mide contra lo que varía entre distritos: con el voto repartido entre muchos, son unos 6 puntos y no 18.
 */
const DIFICILES = process.env.ABRIL ? ['abril'] : process.env.DIFICIL ? ['sesgada', 'provincias', 'bastion', 'capitales'] : [];
function dificil(tipo, z, r, t, V, por) {
  const { X, val } = z, D = new Map(); let a = 0, n = 0; for (let i = 0; i < X.n; i++) { if (!val(i)) continue; const d = D.get(X.u[i]) || [0, 0, 0]; d[0] += V[i]; d[1] += X.validos[i]; d[2]++; D.set(X.u[i], d); a += V[i]; n += X.validos[i]; }
  const nac = a / n; let v = 0; for (const d of D.values()) v += d[1] * (d[0] / d[1] - nac) ** 2; const esc = Math.sqrt(v / n), w = [r.n(), r.n(), r.n()], nw = Math.hypot(...w), f = r.entre(0.1, 0.8), sg = r.elegir([-1, 1]), e0 = r.elegir([0, 0.5, 1]);
  for (let i = 0; i < X.n; i++) {
    if (!val(i)) { t[i] = 99; continue; } const u = X.u[i], d = u.slice(0, 2), q = D.get(u); if (u[0] === '9') { t[i] = e0 + por('e' + u, () => r.entre(0, 0.6)) + 0.2 * r.u(); continue; }
    if (tipo === 'sesgada') t[i] = z.real[i] + f * (w[0] * (Math.log(q[2]) - 3) / 1.5 + w[1] * (q[0] / q[1] - nac) / esc + w[2] * por('D' + d, () => r.n())) / nw + 0.05 * r.n();
    else if (tipo === 'abril') t[i] = (z.abril = z.abril || W.ordenReal(X, '12a'))[i] + f * 0.4 * por('D' + d, () => r.n()) + f * 0.15 * por('Q' + u, () => r.n()) + 0.05 * r.n();
    else if (tipo === 'provincias') t[i] = por('P' + u.slice(0, 4), () => r.u()) + f * 0.3 * r.u();
    else if (tipo === 'bastion') t[i] = z.real[i] - sg * f * (V[i] / X.validos[i] - nac) / esc / 2.2 + 0.05 * r.n();
    else t[i] = z.real[i] + (u.slice(2, 4) === '01' ? 0 : f) + 0.05 * r.n();
  }
}
function noche(y, semilla, params) {
  const z = PV.mundo(y, params), { X, val } = z, r = W.azar(semilla), P = X.partidos, tipo = r.elegir(DIFICILES.length ? DIFICILES : ['7J', '7J', 'azar', 'regional']), alt = r.u() < 0.6;
  let votos = X.votos; const K = new Map(), por = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); };
  if (alt) { // cada candidato sube o baja por departamento y distrito, y el 2do, 3ro y 4to se acercan entre sí
    const top = Object.entries(z.T).sort((a, b) => b[1] - a[1]).map(x => x[0]), m = (z.T[top[1]] + z.T[top[2]] + z.T[top[3]]) / 3, fac = {}; P.forEach(p => { const i = top.indexOf(p); fac[p] = (i >= 1 && i <= 3 ? m / z.T[p] : 1) * Math.exp(0.05 * r.n()); });
    votos = {}; P.forEach(p => { votos[p] = new Float64Array(X.n); });
    for (let i = 0; i < X.n; i++) { if (!X.validos[i]) continue; const u = X.u[i]; let s = 0; for (const p of P) { const v = votos[p][i] = X.votos[p][i] * fac[p] * Math.exp(por(p + (u[0] === '9' ? 'X' : u.slice(0, 2)), () => 0.12 * r.n()) + por(p + u, () => 0.08 * r.n())); s += v; } const f = X.validos[i] / s; for (const p of P) votos[p][i] *= f; }
  }
  const T = {}; let s = 0; for (const p of P) { T[p] = 0; for (let i = 0; i < X.n; i++) T[p] += votos[p][i]; s += T[p]; } for (const p of P) T[p] *= 100 / s; const real = Object.entries(T).sort((a, b) => b[1] - a[1]).map(x => x[0]), a = P.includes('8') ? '8' : 'fp', t = new Float64Array(X.n), conc = r.elegir([0, 2, 8]), e0 = r.elegir([0, 0.5, 1]), sg = r.entre(0.3, 0.8), q = r.elegir([a, real[1], real[2]]);
  for (let i = 0; i < X.n; i++) {
    const u = X.u[i], d = u.slice(0, 2), G = r.gumbel(); if (!val(i)) { t[i] = 99; continue; } if (tipo === '7J') { t[i] = z.real[i] + 0.05 * r.n(); continue; } if (u[0] === '9') { t[i] = e0 + por('e' + u, () => r.entre(0, 0.6)) + 0.2 * r.u(); continue; }
    const ini = por('i' + (tipo === 'regional' ? (d === '14' || d === '24' ? 'L' : d < '09' ? 'A' : 'B') : d), () => sg * Math.pow(r.u(), 1.6)), vel = por('v' + d, () => r.entre(0.15, 1)), til = por('t' + d, () => 0.03 + 0.05 * r.n()); t[i] = ini + vel / (1 + Math.exp((G - 0.58 + conc * por('c' + u, () => r.n()) + til * 100 * votos[q][i] / X.validos[i]) / 1.3));
  }
  if (!['7J', 'azar', 'regional'].includes(tipo)) dificil(tipo, z, r, t, votos[q], por);
  let nv = 0; for (let i = 0; i < X.n; i++) nv += +val(i); const est = {}, out = [], dT = (x, w) => T[x] - T[w];
  const q0 = r.entre(0.05, 0.45), qs = process.env.VIVO ? [...Array.from({ length: 12 }, (_, i) => +(q0 + i / 100).toFixed(4)), ...Array.from({ length: 24 }, (_, i) => +(q0 + 0.15 + i * 0.04).toFixed(4)).filter(v => v < 0.99), 1] : QS;
  W.porOrden(t, qs.map(f => f * nv / X.n)).forEach((sel, j) => { const c = z.corte(sel, votos), o = z.mod.proyectar(c, est), C = o.candidatos, D = o.segundo_vs_tercero, cr = Object.entries(c.crudo).sort((p, w) => w[1] - p[1]).slice(0, 2).map(x => x[0]), p2 = real.slice(0, 2);
    out.push([qs[j], C.reduce((h, x) => h + Math.abs(x.m - T[x.codigo]), 0) / C.length, C.filter(x => x.lo <= T[x.codigo] && T[x.codigo] <= x.hi).length / C.length, D ? +(Math.abs(D.ventaja - dT(D.segundo, D.tercero)) < D.margen) : 1, D ? D.margen : 0, o.pasan.length, o.pasan.filter(x => !p2.includes(x)).length, +!cr.every(x => p2.includes(x)), +!C.slice(0, 2).every(x => p2.includes(x.codigo)), C.reduce((h, x) => h + (x.p_pasa - +p2.includes(x.codigo)) ** 2, 0), o.pasan.join('|'), +p2.every(k => C.some(x => x.codigo === k))]); });
  return { y, semilla, tipo, alt, real: real.slice(0, 2), dif: T[real[1]] - T[real[2]], out };
}
if (process.send) process.on('message', ({ L, params }) => { for (const [y, s] of L) process.send(noche(y, s, params)); process.send('fin'); });
else if (require.main === module) {
  const N = +process.argv[2] || 24, s0 = +process.argv[3] || 1, o = JSON.parse(process.argv[4] || '{}'), params = { individual: { ...PARAMS.individual, ...o.individual }, duelo: { ...PARAMS.duelo, ...o.duelo } }, ys = process.argv[5] ? [process.argv[5]] : ['2026', '2021', '2016'], L = [[], [], [], []], t0 = Date.now(), res = []; for (let i = 0; i < N; i++) L[i % 4].push([ys[(i + (i >> 2)) % ys.length], s0 * 1e5 + i]);
  let vivos = 4; L.forEach(l => { const h = fork(__filename); h.send({ L: l, params }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--vivos) fin(); } else res.push(m); }); });
  const me = a => a.reduce((s, x) => s + x, 0) / Math.max(a.length, 1), f = (x, d = 0) => (100 * x).toFixed(d).padStart(4) + '%';
  function fin() {
    console.log(`${res.length} noches, ${Math.round((Date.now() - t0) / 1000)} s ${process.argv[4] || ''}`); console.log('año   actas | error medio | % dentro | 2do-3ro dentro, margen | llama 1, 2 | llamadas malas | crudo se equivoca | Quipu se equivoca de par | Brier');
    if (!process.env.VIVO) for (const y of [...ys, 'TODO']) for (const q of y === 'TODO' ? QS : [0.08, 0.25, 0.5, 0.8, 0.95]) { const S = res.filter(x => y === 'TODO' || x.y === y).map(x => x.out.find(v => v[0] === q)); if (!S.length) continue; console.log(y.padEnd(5), f(q), '|', me(S.map(x => x[1])).toFixed(2), '|', f(me(S.map(x => x[2]))), '|', f(me(S.map(x => x[3]))), '±' + me(S.map(x => x[4])).toFixed(2), '|', f(me(S.map(x => +(x[5] >= 1)))), f(me(S.map(x => +(x[5] === 2)))), '|', S.filter(x => x[6]).length, '|', f(me(S.map(x => x[7]))), '|', f(me(S.map(x => x[8]))), '|', me(S.map(x => x[9])).toFixed(3)); }
    { // La llamada firme: sostenida, y no se deshace
      const F = res.map(x => { const k = [...new Set(x.out.flatMap(v => v[10].split('|').filter(Boolean)))], d = k.map(c => [c, decidir(x.out.map(v => ({ t: 0, p: 100 * v[0], prob: v[10].split('|').includes(c) ? 1 : 0.5, alerta: '' })))]).filter(z => z[1].estado === 'llamada'), q = z => (z ? x.out[z[1].i][0] : 1), o = d.sort((a, b) => a[1].i - b[1].i); return { x, uno: q(o[0]), dos: q(o[1]), mal: d.filter(z => !x.real.includes(z[0])).length }; }), md = a => a.sort((p, w) => p - w)[Math.floor(a.length / 2)];
      console.log('llamada firme: noches con error', F.filter(z => z.mal).length, 'de', F.length); for (const [a, b] of [[0, 0.5], [0.5, 1], [1, 2], [2, 4], [4, 99]]) { const L = F.filter(z => z.x.dif >= a && z.x.dif < b); if (L.length) console.log(`  2do sobre 3ro por ${a} a ${b} puntos: primer clasificado al ${f(md(L.map(z => z.uno)))}, los dos al ${f(md(L.map(z => z.dos)))} de actas, ${L.filter(z => z.mal).length} errores en ${L.length}`); }
    }
    { const z = res.flatMap(x => x.out.filter(v => v[0] >= 0.1).map(v => v[11])); console.log(`los dos que de verdad pasan figuran entre los examinados en ${f(me(z), 2)} de los cortes desde 10% de actas`); }
    const mal = res.filter(x => x.out.some(v => v[6])); console.log('noches con llamada mala:', mal.length, 'de', res.length); mal.slice(0, 10).forEach(x => console.log('  ', x.y, x.semilla, x.tipo, x.alt, 'dif real', x.dif.toFixed(2), 'al', x.out.filter(v => v[6]).map(v => v[0]).join())); if (process.env.GUARDAR) require('fs').writeFileSync(process.env.GUARDAR, require('zlib').gzipSync(JSON.stringify(res), { level: 9 }));
  }
}
