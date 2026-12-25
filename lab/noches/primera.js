'use strict';
/** Primeras vueltas reales con todos los candidatos.  node primera.js 2026|2021|2016  → una noche con el orden real del 7J */
const path = require('path'), R = path.join(__dirname, '..', '..'), W = require('./mundo'), QP = require(R + '/backend/model/quipuPrimera'), { armarPrimera } = require(R + '/backend/model/lineaBase');
const V = {
  2026: { x: 'r1_2026', q: { anterior: 'r1_2021', segunda: 'r2_2021', a_seg: 'fp' }, nom: { 8: 'Keiko', 10: 'Sánchez', 35: 'López Aliaga', 16: 'Nieto', 14: 'Belmont', 23: 'Álvarez', 2: 'López Chau' } },
  2021: { x: 'r1_2021', q: { anterior: 'r1_2016', segunda: 'r2_2016', a_seg: 'fp' }, nom: { perulibre: 'Castillo', fp: 'Keiko', rp: 'López Aliaga', avpais: 'De Soto', ap: 'Lescano', jpp: 'Mendoza', app: 'Acuña' } },
  2016: { x: 'r1_2016', q: { anterior: 'r1_2011', segunda: 'r2_2011', a_seg: 'fp', catalogo: 'r1_2016' }, nom: { fp: 'Keiko', ppk: 'Kuczynski', fa: 'Mendoza', ap: 'Barnechea', alianza_popular: 'García' } },
};
const cache = {};
function mundo(y, params) {
  if (cache[y]) return cache[y]; const c = V[y], X = W.leerMesas(c.x), us = [...new Set(X.u)].sort(), ux = new Map(us.map((u, i) => [u, i])), ui = Int32Array.from(X.u, u => ux.get(u)), nu = us.length;
  const val = i => X.validos[i] > 0, P = X.partidos, tot = new Float64Array(nu); let nm = 0; for (let i = 0; i < X.n; i++) if (val(i)) { tot[ui[i]]++; nm++; }   // las mesas sin dato (2021) no existen en este mundo
  const T = {}; let s = 0; for (const p of P) { T[p] = X.votos[p].reduce((a, b) => a + b, 0); s += T[p]; } for (const p of P) T[p] *= 100 / s;
  function corte(sel, votos = X.votos) {
    const a = P.map(() => new Float64Array(nu)), c = new Float64Array(nu); let n = 0; for (let i = 0; i < X.n; i++) if (sel[i] && val(i)) { c[ui[i]]++; n++; } P.forEach((p, q) => { const v = votos[p], z = a[q]; for (let i = 0; i < X.n; i++) if (sel[i]) z[ui[i]] += v[i]; });
    const D = new Map(), Pr = new Map(), distritos = [], paises = [], ac = (m, k, j) => { let z = m.get(k); if (!z) m.set(k, z = { ubigeo: k, votos: {}, c: 0, t: 0 }); P.forEach((p, q) => { z.votos[p] = (z.votos[p] || 0) + a[q][j]; }); z.c += c[j]; z.t += tot[j]; }, crudo = {};
    us.forEach((u, j) => { if (u[0] !== '9') { ac(D, u.slice(0, 2) + '0000', j); ac(Pr, u.slice(0, 4) + '00', j); } if (!c[j]) return; const votos = {}; P.forEach((p, q) => { votos[p] = a[q][j]; crudo[p] = (crudo[p] || 0) + a[q][j]; }); if (u[0] === '9') paises.push({ ubigeo: u, votos, pct_actas: 100 * c[j] / tot[j] }); else distritos.push({ ubigeo: u, votos }); });
    const f = m => [...m.values()].map(z => ({ ubigeo: z.ubigeo, votos: z.votos, pct_actas: z.t ? 100 * z.c / z.t : 0, actas_total: z.t })); return { pct_actas: 100 * n / nm, crudo, distritos, paises, departamentos: f(D), provincias: f(Pr) };
  }
  return cache[y] = { ...c, X, T, corte, val, real: W.ordenReal(X), mod: QP.crear(armarPrimera(c.q), { params }) };
}
module.exports = { V, mundo };
if (require.main === module) for (const y of process.argv[2] ? [process.argv[2]] : Object.keys(V)) {
  const z = mundo(y), n = k => z.nom[k] || k, top = Object.entries(z.T).sort((a, b) => b[1] - a[1]), est = {}; console.log(`\n${y} real:`, top.slice(0, 5).map(x => `${n(x[0])} ${x[1].toFixed(2)}`).join(', '));
  const o = z.real.map((r, i) => z.val(i) ? r : 9), nv = z.X.validos.filter(v => v > 0).length / z.X.n, qs = [0.045, 0.1, 0.17, 0.25, 0.37, 0.5, 0.65, 0.8, 0.9, 0.95, 0.98, 1];
  W.porOrden(o, qs.map(q => q * nv)).forEach(s => { const c = z.corte(s), t = Date.now(), r = z.mod.proyectar(c, est), ms = Date.now() - t, C = r.candidatos, cr = Object.entries(c.crudo).sort((a, b) => b[1] - a[1]), d = r.segundo_vs_tercero;
    console.log(`${c.pct_actas.toFixed(1).padStart(5)}% crudo ${n(cr[0][0])}, ${n(cr[1][0])} | ` + C.slice(0, 5).map(x => `${n(x.codigo)} ${x.m.toFixed(1)}±${(1.96 * x.sd).toFixed(1)} (${(100 * x.p_pasa).toFixed(0)}%)`).join(', ') + ` | err medio ${(C.reduce((s, x) => s + Math.abs(x.m - z.T[x.codigo]), 0) / C.length).toFixed(2)} dentro ${C.filter(x => x.lo <= z.T[x.codigo] && z.T[x.codigo] <= x.hi).length}/${C.length} | 2do-3ro ${d.ventaja.toFixed(2)}±${d.margen.toFixed(2)} | pasan ${r.pasan.map(n)} ${r.motivo} ${ms}ms`); });
}
