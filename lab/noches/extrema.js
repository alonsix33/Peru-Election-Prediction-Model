'use strict';
/**
 * La prueba extrema (examen AA): finales inventadas que terminan con 0.01 a 0.5 puntos de diferencia, con candidatos nuevos, sin base o con una
 * base equivocada, y con las rarezas de RARO encima (inventadas.js), solas y combinadas. En cada noche corren los dos modelos: Quipu y el cruce.
 *
 *   node extrema.js 0-1000 SEMILLA salida.json.gz [detalle | cruce | lector]     detalle: guarda lo de cada lugar, para ajustar el cruce sin repetir el
 *     cálculo. cruce: las noches del examen AB, con actas observadas. lector: las del AE, con un lector que falla
 *   node extrema.js medir archivo.json.gz ...
 * Semillas 8101 a 8199: práctica. 8201 en adelante: examen.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), I = require('./inventadas'), W = require('./mundo'), R = path.join(__dirname, '..', '..'), { cruce, lugares } = require(R + '/backend/model/cruce');
const BANDA = [[0.01, 0.1], [0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.5]], BASES = {
  'los mismos rivales': { HISTORIA: 'mismos rivales' }, 'un candidato nuevo': { HISTORIA: 'cambió un rival' }, 'dos candidatos nuevos': { HISTORIA: 'cambiaron los dos' },
  'base equivocada': { HISTORIA: 'cambiaron los dos', USA: true },   // en contra de la guía: se parte de una final con otros rivales
  'sin base': { HISTORIA: 'cambiaron los dos', BASE: 'ninguna' } };  // no sabe cómo votó nadie antes: solo qué distritos hay y dónde están
function combinacion(i, semilla) {
  const r = W.azar(semilla + 6e8), b = Object.keys(BASES)[Math.floor(i / 5) % 5], k = r.u(), n = k < 0.4 ? 0 : k < 0.8 ? 1 : k < 0.95 ? 2 : 3, L = [...I.RARO], RARO = Array.from({ length: n }, () => L.splice(Math.floor(r.u() * L.length), 1)[0]);
  return { base: b, q: { MARGEN: BANDA[i % 5], RITMO: 'fino', ...BASES[b], RARO } };
}
/** Examen AB, solo del cruce: finales de 0.05 a 2 puntos, siguiendo la guía y con actas observadas. Seis de cada diez sin rarezas */
const NULAS = ['anulan actas en el bastión de uno', 'queman ánforas y al final cierran de golpe, sin votos'];
function combinacionCruce(i, semilla) {
  const r = W.azar(semilla + 6e8), base = Object.keys(BASES)[i % 3], RARO = r.u() < 0.6 ? [] : [r.elegir(I.RARO.filter(n => !NULAS.includes(n)))];
  return { base, q: { MARGEN: [[0.05, 0.3], [0.3, 1], [1, 2]][Math.floor(i / 3) % 3], RITMO: 'fino', ...BASES[base], RARO, OBS: r.entre(0.005, 0.06) } };
}
/** Examen AE: lo mismo, siempre con un lector que falla */
const LECTORES = ['el lector pierde departamentos', 'el lector pierde distritos y países', 'el lector va atrasado'];
function combinacionLector(i, semilla) { const c = combinacionCruce(i, semilla); return { ...c, q: { ...c.q, RARO: [LECTORES[Math.floor(i / 9) % 3]] } }; }
function noche(i, semilla, detalle, modo) {
  const { base, q } = (modo === 'cruce' ? combinacionCruce : modo === 'lector' ? combinacionLector : combinacion)(i, semilla), h = [], out = [], det = []; let cambios = null, votos = 0;
  const x = I.segunda(semilla, q, z => {
    if (!cambios) { // Cada vez que cambió quien iba adelante en el conteo de ONPE, mirando cada 0.05% de actas
      const n = z.A.length, ix = Array.from({ length: n }, (_, k) => k).sort((a, b) => z.ord[a] - z.ord[b]), paso = n / 2000; let d = 0, s = 0, k = 0; cambios = []; for (let t = 1; t <= 2000; t++) { for (; k < Math.round(t * paso); k++) { d += z.A[ix[k]] - z.B[ix[k]]; votos += z.A[ix[k]] + z.B[ix[k]]; } const g = Math.sign(d); if (g && s && g !== s) cambios.push(t / 20); if (g) s = g; } }
    const L = lugares(z.corte, z.y), p = z.corte.pct_actas; h.push({ p, L, sd: z.y.sd }); if (detalle) det.push([+p.toFixed(3), L.map(l => [l.u, l.a, l.b, Math.round(l.falta), Math.round(l.m)])]);
    const c = cruce(h), x2 = v => +v.toFixed(3); out.push(c ? { va: c.va, gana: c.gana, ...(c.pasa ? { pasa: [c.pasa.p, c.pasa.de, c.pasa.a].map(x2) } : {}), ...(c.rato ? { rato: [c.rato.p, c.rato.hondo].map(x2) } : {}) } : null);
  });
  return { semilla, base, raro: q.RARO, q: x.q, T: x.T, votos, cambios, out: x.out.map((o, k) => [...o, out[k]]), ...(detalle ? { det } : {}) };
}
module.exports = { noche, combinacion, BANDA, BASES };

var lee = a => JSON.parse(zlib.gunzipSync(fs.readFileSync(a)));
if (process.send && require.main === module) process.on('message', ({ L, detalle, modo }) => { for (const [i, s] of L) { try { process.send(noche(i, s, detalle, modo)); } catch (e) { process.send({ error: String(e.stack).slice(0, 400), semilla: s }); } } process.send('fin'); });
else if (require.main === module && process.argv[2] !== 'medir') {
  const [, , tramo, s0, f, det] = process.argv, [d, h] = tramo.split('-').map(Number), P = +(process.env.PROCESOS || 4), L = Array.from({ length: P }, () => []), res = [], mal = [], t0 = Date.now(); for (let i = d; i < h; i++) L[i % P].push([i, +s0 * 1e6 + i]); let v = P;
  L.forEach(l => { const c = fork(__filename); c.send({ L: l, detalle: det === 'detalle', modo: det }); c.on('message', m => { if (m === 'fin') { c.kill(); if (!--v) { res.sort((x, y) => x.semilla - y.semilla); fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 6 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's', mal.length ? `| ${mal.length} con error: ${mal[0].semilla} ${mal[0].error}` : ''); } } else (m.error ? mal : res).push(m); }); });
}
else if (require.main === module) medir(process.argv.slice(3).flatMap(lee));

/* ---------- Lo que se mide ---------- */
function medir(S) {
  const dif = x => 2 * Math.abs(x.T - 50), gana = x => x.T > 50, ley = [0.5, 0.7, 0.8, 0.9, 0.95, 0.98, 0.99], pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '-').padStart(5), med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  const llamada = x => I.llamada({ vuelta: 'segunda', out: x.out, T: x.T })[0] || null, en = (x, q) => x.out.filter(o => o[0] <= q + 1e-9).pop();   // lo último que se sabía con ese % de actas
  const fila = (n, L) => { const c = L.map(llamada), antes = c.filter(k => k && k.q < 1), D = L.flatMap(x => x.out.filter(o => o[0] < 1)); return `${n.padEnd(48)}${String(L.length).padStart(5)} | anuncia antes del final ${String(antes.length).padStart(4)}, mal ${String(antes.filter(k => k.mal).length).padStart(2)} | margen ${pc(D.filter(o => Math.abs(o[2]) <= o[3]).length, D.length)}% |` + ley.map(q => { const Z = L.map(x => [x, en(x, q)]).filter(z => z[1]); return ` ${pc(Z.filter(([x, o]) => x.T + o[2] > 50 === gana(x)).length, Z.length)}/${pc(Z.filter(([x, o]) => x.T + o[1] > 50 === gana(x)).length, Z.length)}`; }).join(''); };
  console.log(`${S.length} noches. Cuántas veces va adelante el que terminó ganando, Quipu/ONPE, con ${ley.map(q => 100 * q + '%').join(', ')} de actas`);
  console.log(fila('TODAS', S)); for (const [a, b] of [[0, 0.05], [0.05, 0.1], [0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.5], [0.5, 9]]) { const L = S.filter(x => dif(x) >= a && dif(x) < b); if (L.length) console.log(fila(`diferencia de ${a} a ${b}`, L)); }
  for (const b of Object.keys(BASES)) { const L = S.filter(x => x.base === b); if (L.length) console.log(fila(b, L)); } for (let k = 0; k < 4; k++) { const L = S.filter(x => x.raro.length === k); if (L.length) console.log(fila(`${k} cosas raras`, L)); }
  for (const n of I.RARO) { const L = S.filter(x => x.raro.includes(n)); if (L.length) console.log(fila('  ' + n, L)); } for (const n of I.LLEGADA) { const L = S.filter(x => x.q.LLEGADA === n); if (L.length) console.log(fila('  llegada: ' + n, L)); }
  for (const [d, h] of [[0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 0.95], [0.95, 0.99], [0.99, 1.01]]) { let k = 0, g = 0, p = 0; for (const x of S) for (const o of x.out) if (o[0] < 1 && o[5]) { const A = o[4] >= 0.5, v = A ? o[4] : 1 - o[4]; if (v >= d && v < h) { k++; p += v; g += A === gana(x); } } if (k) console.log(`  cuando dice ${(100 * p / k).toFixed(0)}% gana ${(100 * g / k).toFixed(0)}% (${k} reportes)`); }
  S.filter(x => { const k = llamada(x); return k && k.mal; }).slice(0, 40).forEach(x => { const k = llamada(x); console.log('  mala', x.semilla, x.base, '|', x.raro.join(' + ') || 'nada raro', '|', x.q.LLEGADA, '| dif', dif(x).toFixed(3), '| anunció con', (100 * k.q).toFixed(1) + '%'); });
  // El cruce: ONPE muestra adelante a uno y Quipu calcula que gana el otro
  for (const x of S) for (const o of x.out) if (o[6] && !Array.isArray(o[6]) && typeof o[6] === 'object') o[6] = o[6].va !== o[6].gana && o[6].pasa ? o[6].pasa : null;
  const C = S.flatMap(x => x.out.filter(o => o[6] && o[0] < 1 && o[5]).map(o => { const A = x.T + o[2] > 50, p = 100 * o[0], v = A ? o[4] : 1 - o[4], sig = x.cambios.find(c => c > p); return { x, p, v, dijo: Array.isArray(o[6]) ? o[6][0] : o[6], rango: Array.isArray(o[6]) ? o[6].slice(1) : null, sig, fin: x.cambios[x.cambios.length - 1], bien: A === gana(x) }; }));
  console.log('\nEl cruce. Según qué tan seguro está Quipu y cuántas actas van: reportes | ocurre | error típico y del peor 10%, en puntos de actas | a menos de 1 punto');
  for (const [d, h] of [[0.5, 0.8], [0.8, 0.95], [0.95, 0.99], [0.99, 1.01]]) for (const [a, b] of [[50, 80], [80, 90], [90, 95], [95, 98], [98, 100]]) { const L = C.filter(c => c.v >= d && c.v < h && c.p >= a && c.p < b); if (L.length < 10) continue; const H = L.filter(c => c.sig), e = H.map(c => Math.abs(c.dijo - c.sig)).sort((p, q) => p - q), t = H.map(c => c.dijo - c.sig); console.log(`  seguro ${Math.round(100 * d)}-${Math.min(100, Math.round(100 * h))}% | actas ${a}-${b}% | ${String(L.length).padStart(5)} | ${pc(H.length, L.length)}% | ${med(e).toFixed(2)} y ${e[Math.floor(0.9 * e.length)].toFixed(2)} (sesgo ${(t.reduce((s, z) => s + z, 0) / t.length).toFixed(2)}) | ${pc(e.filter(z => z <= 1).length, e.length)}%`); }
}
