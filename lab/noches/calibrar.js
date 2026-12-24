'use strict';
/**
 * Enseña a Quipu a reconocer el tipo de noche (backend/model/confianza.js).
 *   node calibrar.js aprender noches.json.gz                 ajusta, y antes se examina dejando fuera cada elección
 *   node calibrar.js examinar otras_noches.json.gz           prueba a ciegas con noches que no se usaron para aprender
 * Las noches salen de: node llamada.js correr N SEMILLA archivo.json.gz
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { entradas, factor, MAX_VACIO } = require('../../backend/model/confianza'), { cdf } = require('../../backend/model/quipu'), { decidir, REGLA } = require('../../backend/model/llamada'), { MARGEN } = require('./llamada');
const F = path.join(__dirname, '../../backend/data/confianza.json'), lee = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f))), med = (a, q = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * q)], pc = x => `${Math.round(100 * x)}%`;
/** Máxima verosimilitud de log(error² / margen²) = x·b, por Newton, con contracción hacia cero. Cada noche pesa lo mismo. */
function ajustar(S) {
  const X = [], E = [], w = []; for (const x of S) for (const o of x.out) if (o[0] < 1) { X.push(entradas(o.slice(8, 15))); E.push((o[2] / (o[3] / 1.96)) ** 2); w.push(1 / x.out.length); }
  const n = X[0].length, b = new Array(n).fill(0); b[0] = -1;
  for (let it = 0; it < 40; it++) { const g = new Array(n).fill(0), H = Array.from({ length: n }, () => new Array(n).fill(0)); for (let k = 0; k < X.length; k++) { let s = 0; for (let i = 0; i < n; i++) s += X[k][i] * b[i]; const r = E[k] * Math.exp(-s), a = 0.5 * w[k] * (r - 1), h = 0.5 * w[k] * Math.max(r, 0.2); for (let i = 0; i < n; i++) { g[i] += a * X[k][i]; for (let j = 0; j <= i; j++) H[i][j] += h * X[k][i] * X[k][j]; } }
    for (let i = 0; i < n; i++) { if (i) { g[i] -= 3 * b[i]; H[i][i] += 3; } for (let j = i + 1; j < n; j++) H[i][j] = H[j][i]; } const M = H.map((f, i) => [...f, g[i]]); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } const d = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * d[k]; d[i] = s / M[i][i]; } let mx = 0; for (let i = 0; i < n; i++) { const p = Math.max(-0.5, Math.min(0.5, d[i])); b[i] += p; mx = Math.max(mx, Math.abs(p)); } if (mx < 1e-6) break; }
  return b;
}
function llamar(x, C, regla) { const d = decidir(x.out.map(o => ({ t: 0, p: 100 * o[0], prob: cdf((x.T + o[2] - 50) / (o[3] / 1.96 * (C ? factor(o.slice(8, 15), C) : 1))), alerta: (C ? o[11] < MAX_VACIO : o[7]) ? '' : 'x' })), regla); return d.estado === 'llamada' ? { q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) } : { q: 1, mal: false }; }
const fila = (S, C, regla) => { const L = S.map(x => ({ d: 2 * Math.abs(x.T - 50), ...llamar(x, C, regla) })); return `${L.filter(y => y.mal).length} de ${L.length}`.padStart(12) + '  ' + MARGEN.map(([a, b]) => { const z = L.filter(y => y.d >= a && y.d < b); return z.length ? `${pc(med(z.map(y => y.q)))} [${z.filter(y => y.mal).length}]`.padStart(13) : '-'.padStart(13); }).join(''); };
const honesto = (S, C) => { let n = 0, a = 0, b = 0, e2 = 0; for (const x of S) for (const o of x.out) if (o[0] < 1) { const z = Math.abs(o[2]) / (o[3] / 1.96 * (C ? factor(o.slice(8, 15), C) : 1)); n++; a += z < 1.96; b += z < 2.58; e2 += z * z; } return `dentro del margen de 95%: ${(100 * a / n).toFixed(1)}%, de 99%: ${(100 * b / n).toFixed(1)}%, error real/declarado ${Math.sqrt(e2 / n).toFixed(2)}`; };
const cab = () => console.log(''.padEnd(34), 'equivocadas ', MARGEN.map(m => m[2].padStart(13)).join(''));
module.exports = { ajustar, llamar, honesto, fila };
if (require.main === module) {
  const [, , que, ...fs_] = process.argv, S = fs_.flatMap(lee), REG = [[0.98, 1], [0.99, 1], [0.995, 1], [0.999, 1]], base = { piso: +(process.env.PISO || 0.4), colchon: +(process.env.COLCHON || 1.15) };
  if (que === 'aprender') {
    const mundos = [...new Set(S.map(x => x.n))]; console.log('CADA ELECCIÓN JUZGADA SIN HABERLA VISTO AL APRENDER'); const T = []; for (const m of mundos) { const C = { ...base, b: ajustar(S.filter(x => x.n !== m && !(m.slice(0, 4) === x.n.slice(0, 4)))) }, Z = S.filter(x => x.n === m); console.log(' ' + m.padEnd(20), honesto(Z, null), '→', honesto(Z, C)); Z.forEach(x => T.push({ x, C })); }
    cab(); console.log('hoy: 95%'.padEnd(34), fila(S, null, { umbral: 0.95, avance: 1 })); for (const [u, a] of REG) { const L = T.map(({ x, C }) => ({ d: 2 * Math.abs(x.T - 50), ...llamar(x, C, { umbral: u, avance: a }) })); console.log(`dinámica: ${100 * u}%, avance ${a}`.padEnd(34), `${L.filter(y => y.mal).length} de ${L.length}`.padStart(12) + '  ' + MARGEN.map(([p, q]) => { const z = L.filter(y => y.d >= p && y.d < q); return `${pc(med(z.map(y => y.q)))} [${z.filter(y => y.mal).length}]`.padStart(13); }).join('')); }
    const C = { ...base, b: ajustar(S).map(x => +x.toFixed(4)), noches: S.length }; if (!process.env.SOLO_VER) fs.writeFileSync(F, JSON.stringify(C)); console.log('\ncoeficientes', C.b.join(' '));
  } else {
    const C = JSON.parse(fs.readFileSync(F)); console.log(`PRUEBA A CIEGAS: ${S.length} noches nuevas`); console.log(' antes  ', honesto(S, null)); console.log(' ahora  ', honesto(S, C)); for (const t of ['7J', 'azar', 'regional']) { const Z = S.filter(x => x.tipo === t); console.log(`   noches ${t}`.padEnd(20), honesto(Z, C)); }
    cab(); console.log('hoy: 95%'.padEnd(34), fila(S, null, { umbral: 0.95, avance: 1 })); for (const [u, a] of REG) console.log(`dinámica: ${100 * u}%, avance ${a}`.padEnd(34), fila(S, C, { umbral: u, avance: a }));
    if (process.env.GUARDAR) { // Resumen para la página
      const g = (Z, c, r) => { const L = Z.map(x => ({ d: 2 * Math.abs(x.T - 50), ...llamar(x, c, r) })); return { noches: L.length, malas: L.filter(y => y.mal).length, por: MARGEN.map(([a, b]) => { const z = L.filter(y => y.d >= a && y.d < b); return { n: z.length, mediana: med(z.map(y => y.q)), p80: med(z.map(y => y.q), 0.8), malas: z.filter(y => y.mal).length }; }) }; }, J = S.filter(x => x.tipo === '7J');
      const corte = q => MARGEN.map(([a, b]) => { const Z = S.filter(x => { const d = 2 * Math.abs(x.T - 50); return d >= a && d < b; }).map(x => { const o = x.out.find(v => v[0] === q); return [(x.T + o[2] > 50) !== (x.T > 50), !!o[6]]; }); return [0, 1].map(k => +(100 * Z.filter(v => v[k]).length / Z.length).toFixed(1)); });
      fs.writeFileSync(process.env.GUARDAR, JSON.stringify({ margen: MARGEN.map(m => m[2]), regla: REGLA, max_vacio: MAX_VACIO, todas: g(S, C, REGLA), ordenadas: g(J, C, REGLA), fija: g(S, null, { umbral: 0.95, avance: 1 }), dentro: +honesto(S, C).match(/95%: ([\d.]+)/)[1], porCorte: [0.04, 0.1, 0.16, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96].map(q => ({ q, por: corte(q) })) }));
    }
    for (const t of ['7J', 'azar', 'regional']) { const Z = S.filter(x => x.tipo === t); console.log(`\n${t === '7J' ? 'noches como la del 7 de junio' : t === 'azar' ? 'llegada al azar' : 'llegada por regiones'}`); console.log('hoy: 95%'.padEnd(34), fila(Z, null, { umbral: 0.95, avance: 1 })); for (const [u, a] of REG) console.log(`dinámica: ${100 * u}%, avance ${a}`.padEnd(34), fila(Z, C, { umbral: u, avance: a })); }
  }
}
