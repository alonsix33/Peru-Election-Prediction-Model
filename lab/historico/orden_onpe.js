'use strict';
/**
 * En qué corte de ONPE entró cada mesa de la segunda vuelta 2026.  node orden_onpe.js → orden_7j.csv.gz
 *
 * El repo de donde sale `llegada` recorría las mesas por número y la primera noche iba atrasado: esa hora es la de su
 * lectura, no la de ONPE. Los 127 cortes propios sí son de ONPE, pero por distrito. Aquí se cruzan: en cada distrito y
 * corte entran las mesas que explican los votos y el porcentaje publicados (y toda mesa que el otro repo ya había visto).
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), W = require('../noches/mundo'), { leerCortes } = require('../../scripts/pruebas/lib_cortes_r2_2026');
const X = W.leerMesas('r2_2026'), C = leerCortes(), A = X.votos['8'], B = X.votos['10'], G = W.agrupar(X.u), rnd = W.azar(11), gum = Float64Array.from({ length: X.n }, () => rnd.gumbel()), corte = new Int32Array(X.n).fill(C.length - 1);
const utc = t => { const d = new Date(t.replace(' ', 'T').slice(0, 19) + 'Z'); d.setUTCHours(d.getUTCHours() + 5); return d.toISOString().slice(0, 16) + 'Z'; }, hora = C.map(c => utc(c.captured_at));
const D = C.map(c => new Map([...c.district_breakdown, ...c.pais_breakdown].map(d => [d.ubigeo, [d.keiko_votos, d.sanchez_votos]])));
// Las observadas no se cuentan hasta que el JEE las resuelve: solo entran cuando el otro repo las vio contabilizadas
const OBS = new Set(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'observadas_7j.csv.gz'))).toString().trim().split('\n').slice(1).map(l => l.slice(0, 6)));
let ev = 0, es = 0, w = 0;
for (const [u, J] of G) {
  let R = J.slice(), ka = 0, kb = 0;
  for (let t = 0; t < C.length - 1 && R.length; t++) {
    const d = D[t].get(u), oblig = R.filter(i => X.llegada[i] <= hora[t]), libres = R.filter(i => !(X.llegada[i] <= hora[t]) && !OBS.has(X.mesa[i])); let sel = oblig; const s = L => L.reduce((z, i) => [z[0] + A[i], z[1] + B[i]], [ka, kb]);
    if (d && d[0] + d[1] > ka + kb) {
      const [oa, ob] = s(oblig), falta = d[0] + d[1] - oa - ob;
      if (falta > 0 && libres.length) {
        const meta = d[0] - oa, prueba = l => { const o = libres.map(i => [gum[i] + l * (A[i] + B[i] ? 100 * A[i] / (A[i] + B[i]) - 50 : 0), i]).sort((x, y) => y[0] - x[0]); const L = []; let a = 0, b = 0; for (const [, i] of o) { const n = A[i] + B[i]; if (a + b + n / 2 > falta) { if (a + b + n > falta * 1.02 + 20) break; } L.push(i); a += A[i]; b += B[i]; if (a + b >= falta) break; } return { L, a, b }; };
        let x = -2, y = 2, best = null; for (let k = 0; k < 14; k++) { const m = (x + y) / 2, r = prueba(m), e = r.a + r.b ? r.a / (r.a + r.b) - meta / falta : 0; if (!best || Math.abs(r.a - meta) + 0.3 * Math.abs(r.a + r.b - falta) < best.e) best = { ...r, e: Math.abs(r.a - meta) + 0.3 * Math.abs(r.a + r.b - falta) }; if (e > 0) y = m; else x = m; }
        sel = oblig.concat(best.L);
      }
    }
    if (sel.length) { [ka, kb] = s(sel); const S = new Set(sel); for (const i of sel) corte[i] = t; R = R.filter(i => !S.has(i)); }
    if (d && t % 10 === 0 && d[0] + d[1] > 500) { const v = d[0] + d[1]; ev += Math.abs(ka + kb - v); es += v * Math.abs(100 * ka / Math.max(ka + kb, 1) - 100 * d[0] / v); w += v; }
  }
}
console.log(`diferencia con lo publicado: ${(100 * ev / w).toFixed(2)}% de los votos, ${(es / w).toFixed(2)} puntos por distrito`);
const arm = W.armador(X, '8', '10'); for (const t of [0, 2, 6, 14, 28, 45, 60, 80, 110]) { const k = arm.corte(Uint8Array.from(corte, c => +(c <= t))), c = C[t], pk = c.pais_breakdown.reduce((s, p) => [s[0] + p.keiko_votos, s[1] + p.sanchez_votos], [0, 0]); const a = c.keiko_votos + pk[0], b = c.sanchez_votos + pk[1]; console.log(hora[t], 'ONPE', c.pct_actas, (100 * a / (a + b)).toFixed(2), '| por mesa', k.pct_actas.toFixed(2), k.crudo.toFixed(2)); }
fs.writeFileSync(path.join(__dirname, 'orden_7j.csv.gz'), zlib.gzipSync('mesa,corte,hora\n' + X.mesa.map((m, i) => `${m},${corte[i]},${hora[corte[i]]}\n`).join(''), { level: 9 }));
