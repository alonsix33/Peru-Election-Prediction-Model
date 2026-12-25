'use strict';
/**
 * 2016 y 2021 como si se miraran en vivo: desde el primer reporte de ONPE (36% y 42%), un corte por cada punto de actas al
 * inicio y cada 2.5 después. Los cortes que publicó la prensa están muy separados y esconden llamadas apresuradas.
 *   node vivo.js PRIMER_ORDEN ÚLTIMO_ORDEN archivo.json.gz
 * Órdenes 1 a 120: desarrollo. 201 a 320: examen C. 401 a 520 con FIEL=1: examen E (ver resultados/CRITERIOS.md).
 */
/**
 * Pasa exactamente por cada cifra que publicó ONPE: primero se arman esos cortes y luego se reparten, entre uno y otro, las
 * mesas que entraron en el medio. Sin FIEL, el armador despeja cada punto por separado y en 2016 se aparta de lo publicado
 * (a mitad del conteo, 50.1% contra 49.4%): sirve como orden posible, no como retrato de esa noche.
 */
function fiel(W, z, orden, pub, qs) {
  const n = z.X.n, C = W.comoSePublico(z.X, z.arm, orden, pub), out = [];
  for (const [q] of qs) {
    const k = pub.findIndex(p => p[0] >= q - 1e-9), hay = k > 0 ? C[k - 1] : null, sel = hay ? Uint8Array.from(hay) : new Uint8Array(n); if (Math.abs(pub[k][0] - q) < 1e-9) { out.push(Uint8Array.from(C[k])); continue; }
    const entran = []; let ya = 0; for (let i = 0; i < n; i++) { if (sel[i]) ya++; else if (C[k][i]) entran.push(i); }
    entran.sort((a, b) => orden[a] - orden[b]); for (const i of entran.slice(0, Math.max(0, Math.round(q * n) - ya))) sel[i] = 1; out.push(sel);
  }
  return out;
}
const { fork } = require('child_process'), fs = require('fs'), zlib = require('zlib'), path = require('path');
if (process.send) process.on('message', L => {
  const W = require('./mundo'), Q = require('../../backend/model/quipu'), { armarSegunda } = require('../../backend/model/lineaBase'), t = fs.readFileSync(path.join(__dirname, 'recrear.js'), 'utf8'), toma = (a, b) => t.slice(t.indexOf(a), t.indexOf(b, t.indexOf(a)) + b.length), NOCHES = new Function(toma('const NOCHES', '\n};') + ';return NOCHES')(), ordenes = new Function(toma('function ordenes', '\n}') + ';return ordenes')(), M = {};   // recrear.js toma el control del proceso si se carga aquí
  for (const [y, s] of L) {
    const N = NOCHES[y], z = M[y] = M[y] || (() => { const X = W.leerMesas(N.x), arm = W.armador(X, N.a, N.b); return { X, arm, real: W.ordenReal(X), T: arm.final(), mod: Q.crear(armarSegunda(N.base)) }; })(), P = N.pub.filter(p => p[1] !== null), q0 = P[0][0];
    const crudo = q => { for (let k = 1; k < P.length; k++) if (q <= P[k][0]) { const [a, c] = P[k - 1], [b, d] = P[k]; return c + (d - c) * (q - a) / (b - a); } return null; }, qs = []; for (let q = q0; q < 0.995; q += q < q0 + 0.16 ? 0.01 : 0.025) qs.push([+q.toFixed(4), crudo(q)]); qs.push([1, null]); if (process.env.FIEL) { for (const p of N.pub) if (p[1] !== null && !qs.some(x => Math.abs(x[0] - p[0]) < 1e-9)) qs.push([p[0], p[1]]); qs.sort((x, y) => x[0] - y[0]); }
    const est = {}, orden = ordenes(z.X, z.real, W.azar(s)), S = process.env.FIEL ? fiel(W, z, orden, N.pub, qs) : W.comoSePublico(z.X, z.arm, orden, qs), out = S.map((k, j) => { const c = z.arm.corte(k), m = z.mod.proyectar(c, est); return [qs[j][0], c.crudo - z.T, m.m - z.T, 1.96 * m.sd, +m.llamable, +(m.llamable && (m.m > 50) !== (z.T > 50)), +((c.crudo > 50) !== (z.T > 50)), +(m.alerta === '')].map(x => +x.toFixed(4)); }); process.send({ n: y === '2016' ? '2016 sin anterior' : '2021 desde 2016', semilla: s, alt: false, tipo: 'vivo ' + y, T: z.T, out });
  } process.send('fin');
});
else { const [, , a, b, f] = process.argv, L = [[], [], [], []], res = [], t0 = Date.now(); let v = 4; for (let s = +a; s <= +b; s++) { L[s % 2].push(['2016', s]); L[2 + s % 2].push(['2021', s]); }
  L.forEach(l => { const h = fork(__filename); h.send(l); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } } else res.push(m); }); }); }
