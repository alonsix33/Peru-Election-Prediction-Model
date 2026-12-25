'use strict';
/**
 * 2016 y 2021 como si se miraran en vivo: desde el primer reporte de ONPE (36% y 42%), un corte por cada punto de actas al
 * inicio y cada 2.5 después. Los cortes que publicó la prensa están muy separados y esconden llamadas apresuradas.
 *   node vivo.js PRIMER_ORDEN ÚLTIMO_ORDEN archivo.json.gz
 * Órdenes 1 a 120: desarrollo. 201 a 320: examen (ver resultados/CRITERIOS.md).
 */
const { fork } = require('child_process'), fs = require('fs'), zlib = require('zlib'), path = require('path');
if (process.send) process.on('message', L => {
  const W = require('./mundo'), Q = require('../../backend/model/quipu'), { armarSegunda } = require('../../backend/model/lineaBase'), t = fs.readFileSync(path.join(__dirname, 'recrear.js'), 'utf8'), toma = (a, b) => t.slice(t.indexOf(a), t.indexOf(b, t.indexOf(a)) + b.length), NOCHES = new Function(toma('const NOCHES', '\n};') + ';return NOCHES')(), ordenes = new Function(toma('function ordenes', '\n}') + ';return ordenes')(), M = {};   // recrear.js toma el control del proceso si se carga aquí
  for (const [y, s] of L) {
    const N = NOCHES[y], z = M[y] = M[y] || (() => { const X = W.leerMesas(N.x), arm = W.armador(X, N.a, N.b); return { X, arm, real: W.ordenReal(X), T: arm.final(), mod: Q.crear(armarSegunda(N.base)) }; })(), P = N.pub.filter(p => p[1] !== null), q0 = P[0][0];
    const crudo = q => { for (let k = 1; k < P.length; k++) if (q <= P[k][0]) { const [a, c] = P[k - 1], [b, d] = P[k]; return c + (d - c) * (q - a) / (b - a); } return null; }, qs = []; for (let q = q0; q < 0.995; q += q < q0 + 0.16 ? 0.01 : 0.025) qs.push([+q.toFixed(4), crudo(q)]); qs.push([1, null]);
    const est = {}, out = W.comoSePublico(z.X, z.arm, ordenes(z.X, z.real, W.azar(s)), qs).map((k, j) => { const c = z.arm.corte(k), m = z.mod.proyectar(c, est); return [qs[j][0], c.crudo - z.T, m.m - z.T, 1.96 * m.sd, +m.llamable, +(m.llamable && (m.m > 50) !== (z.T > 50)), +((c.crudo > 50) !== (z.T > 50)), +(m.alerta === '')].map(x => +x.toFixed(4)); }); process.send({ n: y === '2016' ? '2016 sin anterior' : '2021 desde 2016', semilla: s, alt: false, tipo: 'vivo ' + y, T: z.T, out });
  } process.send('fin');
});
else { const [, , a, b, f] = process.argv, L = [[], [], [], []], res = [], t0 = Date.now(); let v = 4; for (let s = +a; s <= +b; s++) { L[s % 2].push(['2016', s]); L[2 + s % 2].push(['2021', s]); }
  L.forEach(l => { const h = fork(__filename); h.send(l); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } } else res.push(m); }); }); }
