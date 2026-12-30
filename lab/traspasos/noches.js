'use strict';
/**
 * Examen Q (Q2 y Q3): ¿desde dónde conviene partir cuando el rival es nuevo?   node noches.js correr NOCHES SEMILLA x.json.gz && node noches.js medir x.json.gz
 *   hoy        los votos de los dos finalistas en primera vuelta
 *   traspaso   hipótesis aprendida en otra elección: a dónde va cada candidato según su inclinación (inclinacion.json)
 *   aprende    el de hoy, más los componentes principales de TODOS los candidatos: Quipu aprende esa noche cómo se reparten
 *   ambas      parte de la hipótesis y además aprende esa noche
 *   juntas     hipótesis aprendida de todas las demás elecciones, con la cercanía de cada candidato a los finalistas (juntas.json)
 *   todo       juntas, y además aprende esa noche
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), R = path.join(__dirname, '../..'), W = require('../noches/mundo'), LB = require(R + '/backend/model/lineaBase'), { decidir } = require(R + '/backend/model/llamada'), { cdf } = require(R + '/backend/model/quipu'), QS = Array.from({ length: 47 }, (_, i) => +(0.02 + i * 0.02).toFixed(2)).concat([0.96, 0.97, 0.98, 0.99, 1]).filter((x, i, L) => L.indexOf(x) === i).sort((a, b) => a - b); let E;   // examen.js escucha mensajes al cargarse: se carga después del primero
const ELE = { 2016: { x: 'r2_2016', a: 'fp', b: 'ppk', mapa: ['r2_2011', 'fp', 'gp'], de: 2021 }, 2021: { x: 'r2_2021', a: 'fp', b: 'perulibre', mapa: ['r2_2011', 'fp', 'gp'], de: 2026 }, 2026: { x: 'r2_2026', a: '8', b: '10', mapa: ['r2_2021', 'fp', 'perulibre'], de: 2021 } }, VAR = process.env.VAR ? process.env.VAR.split(',') : ['hoy', 'traspaso', 'aprende', 'ambas'], TIPOS = ['7J', 'abril', 'sesgada', 'provincias', 'bastion', 'capitales'];
/** Referencia por distrito según la hipótesis de traspaso aprendida en otra elección */
function conTraspaso(y, base) {
  const e = ELE[y], P = LB.leer('r1_' + y), M = LB.leer(e.mapa[0]), [, ma, mb] = e.mapa, [al, be] = JSON.parse(fs.readFileSync(path.join(__dirname, 'inclinacion.json'))).curvas[e.de], inc = {}, tot = {}; let mw = 0, w = 0; const p = u => { const m = M.get(u); return m && m[ma] + m[mb] > 0 ? 100 * m[ma] / (m[ma] + m[mb]) : null; };
  for (const f of P.values()) { const q = p(f.ubigeo); if (q === null) continue; for (const c of P.partidos) { inc[c] = (inc[c] || 0) + f[c] * q; tot[c] = (tot[c] || 0) + f[c]; } mw += f.validos * q; w += f.validos; }
  const t = Object.fromEntries(P.partidos.map(c => [c, c === e.a ? 1 : c === e.b ? 0 : tot[c] ? 1 / (1 + Math.exp(-(al + be * (inc[c] / tot[c] - mw / w)))) : 0.5])), ref = (u, r) => { const f = P.get(u); if (!f || !f.validos) return r; let a = 0, n = 0; for (const c of P.partidos) { a += f[c] * t[c]; n += f[c]; } return n ? 100 * a / n : r; };
  return { ...base, distritos: base.distritos.map(d => { const r = ref(d.u, d.ref); return { ...d, ref: r, ...(d.x ? { x: [r - 50, ...d.x.slice(1)] } : {}) }; }), paises: base.paises.map(d => ({ ...d, ref: ref(d.u, d.ref) })) };
}
/** Lo mismo con lo aprendido de todas las demás elecciones. Cercanía: si un candidato saca sus votos donde es fuerte A o donde es fuerte B, en esa misma primera vuelta. */
function conJuntas(y, base) {
  const e = ELE[y], P = LB.leer('r1_' + y), [al, be] = JSON.parse(fs.readFileSync(path.join(__dirname, 'juntas.json'))).curvas.propia[y], F = [...P.values()].filter(f => f.ubigeo[0] !== '9').map(f => ({ f, w: P.partidos.reduce((s, c) => s + f[c], 0) })).filter(x => x.w > 0), W = F.reduce((s, x) => s + x.w, 0); for (const x of F) x.d = 100 * (x.f[e.a] - x.f[e.b]) / x.w; const m = F.reduce((s, x) => s + x.w * x.d, 0) / W, sd = Math.sqrt(F.reduce((s, x) => s + x.w * (x.d - m) ** 2, 0) / W);
  const t = Object.fromEntries(P.partidos.map(c => { let v = 0, s = 0; for (const x of F) { v += x.f[c]; s += x.f[c] * (x.d - m) / sd; } return [c, c === e.a ? 1 : c === e.b ? 0 : v ? 1 / (1 + Math.exp(-(al + be * s / v))) : 0.5]; })), ref = (u, r) => { const f = P.get(u); let a = 0, n = 0; if (f) for (const c of P.partidos) { a += f[c] * t[c]; n += f[c]; } return n ? 100 * a / n : r; };
  return { ...base, distritos: base.distritos.map(d => { const r = ref(d.u, d.ref); return { ...d, ref: r, ...(d.x ? { x: [r - 50, ...d.x.slice(1)] } : {}) }; }), paises: base.paises.map(d => ({ ...d, ref: ref(d.u, d.ref) })) };
}
const listo = new Set();
function mundo(y, v) {
  const n = y + ' ' + v; if (listo.has(n)) return n; const e = ELE[y], X = W.leerMesas(e.x), q = { primera: 'r1_' + y, a: e.a, b: e.b }; let base = LB.armarSegunda({ ...q, ...(v === 'aprende' || v === 'ambas' || v === 'todo' ? { componentes: 5 } : { componentes: 0 }) }); if (v === 'traspaso' || v === 'ambas') base = conTraspaso(y, base); if (v === 'juntas' || v === 'todo') base = conJuntas(y, base);
  E.registrar(n, { X, arm: W.armador(X, e.a, e.b), real: W.ordenReal(X), base }); listo.add(n); return n;
}
if (process.send) process.on('message', L => { if (E) return; E = require('../noches/examen'); for (const [y, v, s] of L) { const x = E.noche(mundo(y, v), s, {}, QS, { tipos: TIPOS }); process.send({ y, v, s, tipo: x.tipo, alt: x.alt, T: x.T, out: x.out.map(o => o.map(z => +z.toFixed(4))) }); } process.send('fin'); });
else if (process.argv[2] === 'correr') { const N = +process.argv[3], s0 = +process.argv[4], L = [], res = [], t0 = Date.now(); let vivos = 4; for (const y in ELE) for (const v of VAR) for (let i = 0; i < N / 3; i++) L.push([y, v, s0 * 1e4 + i]); const k = Math.ceil(L.length / 4); for (let j = 0; j < 4; j++) { const h = fork(__filename); h.send(L.slice(j * k, (j + 1) * k)); h.on('message', m => { if (m !== 'fin') return res.push(m); h.kill(); if (!--vivos) { fs.writeFileSync(process.argv[5], zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's'); } }); } }
else if (process.argv[2] === 'medir') {
  const S = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[3]))), en = (x, q) => x.out.reduce((m, o) => (Math.abs(o[0] - q) < Math.abs(m[0] - q) ? o : m)), me = a => a.reduce((p, c) => p + c, 0) / Math.max(a.length, 1);
  const llama = x => { const d = decidir(x.out.map(([q, , e, ic, , , , ok]) => ({ t: 0, p: 100 * q, prob: cdf((x.T + e - 50) / (ic / 1.96)), alerta: ok ? '' : 'x' }))); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : null; };
  for (const y of [...Object.keys(ELE), 'todas']) { console.log(`\n${y}\n              error 4%   10%   20%   40%   70% | margen al 10%  20% | dentro | equivocadas | actas al llamar (mediana)`); for (const v of VAR) { const L = S.filter(x => x.v === v && (y === 'todas' || x.y === y)), C = L.map(llama), D = L.flatMap(x => x.out.filter(o => o[0] < 1)), q = C.map(c => (c ? c.q : 1)).sort((a, b) => a - b); console.log(v.padEnd(12), [.04, .1, .2, .4, .7].map(p => me(L.map(x => Math.abs(en(x, p)[2]))).toFixed(2).padStart(6)).join(''), '|', [.1, .2].map(p => '±' + me(L.map(x => en(x, p)[3])).toFixed(1)).join('  '), '|', (100 * me(D.map(o => +(Math.abs(o[2]) < o[3])))).toFixed(1) + '%', '|', `${C.filter(c => c && c.mal).length} de ${L.length}`, '|', (100 * q[q.length >> 1]).toFixed(0) + '%'); } }
}
module.exports = { conTraspaso, conJuntas, ELE };
