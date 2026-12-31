'use strict';
/**
 * No bajar la guardia: corre otra vez las mismas noches de un examen guardado, con el modelo de ahora, y compara.
 *   node repetir.js examen_ZF_0.json.gz ... [CARPETA=/tmp/x]     exámenes de inventadas.js (ZF, W, Y1, Y4): cada noche trae su semilla y su combinación
 *   node repetir.js comparar ANTES.json.gz AHORA.json.gz ...     cualquier examen, de a pares
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), I = require('./inventadas'), { REGLA } = require('../../backend/model/llamada'), D = path.join(__dirname, 'resultados'), lee = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(fs.existsSync(f) ? f : path.join(D, f))));
function resumen(S) {
  const inv = !!S[0].q, L = S.map(x => (inv ? I.llamada(x) : (c => (c ? [c] : []))(require('./llamada').primera(x)))), mala = L.map(c => c.some(k => k.mal)), q = L.map((c, i) => (inv && S[i].vuelta === 'primera' ? (c.length === 2 ? Math.max(...c.map(z => z.q)) : 1) : c[0] ? c[0].q : 1)); let a = 0, n = 0, e = 0, m = 0;
  for (const x of S) for (const o of x.out) if (o[0] < 1) { if (x.vuelta === 'primera') { a += o[2]; n += o[3]; } else { a += Math.abs(o[2]) <= o[3]; n++; e += Math.abs(o[2]); m++; } }
  return { noches: S.length, malas: mala.filter(Boolean).length, dentro: 100 * a / n, error: m ? e / m : null, cuando: 100 * q.reduce((s, z) => s + z, 0) / q.length, mala };
}
/** `antes` se mide con la regla que había entonces: sin comparar márgenes (REGLA.mira) */
function comparar(n, A, B) {
  const mira = REGLA.mira; REGLA.mira = -1; const a = resumen(A); REGLA.mira = mira; const b = resumen(B), igual = A.filter((x, i) => JSON.stringify(x.out) === JSON.stringify(B[i].out)).length, f = x => (x == null ? '-' : x.toFixed(3));
  console.log(`${n.padEnd(12)} ${String(a.noches).padStart(5)} noches, ${igual} idénticas | equivocadas ${a.malas} → ${b.malas} (nuevas ${b.mala.filter((m, i) => m && !a.mala[i]).length}) | margen ${a.dentro.toFixed(2)}% → ${b.dentro.toFixed(2)}% | error medio ${f(a.error)} → ${f(b.error)} | anuncia en promedio con ${a.cuando.toFixed(2)}% → ${b.cuando.toFixed(2)}%`); return [a, b];
}
if (process.send && require.main === module) process.on('message', L => { for (const [k, v, s, q] of L) { try { process.send([k, I[v](s, q)]); } catch (e) { process.send([k, null, String(e.stack).slice(0, 300)]); } } process.send('fin'); });
else if (require.main === module && process.argv[2] === 'comparar') { const F = process.argv.slice(3); for (let i = 0; i < F.length; i += 2) { const o = (x, y) => x.semilla - y.semilla || (x.n < y.n ? -1 : 1), A = lee(F[i]).sort(o), B = lee(F[i + 1]).sort(o); comparar(path.basename(F[i], '.json.gz').replace('examen_', ''), A, B); } }
else if (require.main === module) (async () => {
  for (const f of process.argv.slice(2)) { const A = lee(f), B = new Array(A.length), P = +(process.env.PROCESOS || 4), T = Array.from({ length: P }, () => []); A.forEach((x, i) => T[i % P].push([i, x.vuelta, x.semilla, x.q]));
    await Promise.all(T.map(t => new Promise(ok => { const h = fork(__filename); h.send(t); h.on('message', m => { if (m === 'fin') { h.kill(); ok(); } else { if (!m[1]) console.log('error', m[2]); B[m[0]] = m[1]; } }); })));
    if (process.env.CARPETA) fs.writeFileSync(path.join(process.env.CARPETA, path.basename(f)), zlib.gzipSync(JSON.stringify(B), { level: 6 })); comparar(path.basename(f, '.json.gz').replace('examen_', ''), A, B); }
})();
