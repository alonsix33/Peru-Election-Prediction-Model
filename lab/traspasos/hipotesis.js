'use strict';
/**
 * Suponer a quién se irá el voto de los que quedaron fuera. Se examinó (S, T y U en ../noches/resultados/CRITERIOS.md) y NO se usa: funciona
 * cuando está Keiko y falla cuando no. Vive aquí, y no en backend/, para poder repetir los exámenes.
 */
const LB = require('../../backend/model/lineaBase'), { esPais } = LB, r3 = x => Math.round(x * 1000) / 1000;
/**
 * A quién se irá el voto de los que quedaron fuera, según su cercanía: si sacaron sus votos donde es fuerte A o donde es fuerte B, en esa misma
 * primera vuelta. No usa elecciones pasadas ni decide a dedo quién es de derecha. La curva se aprendió de 2011, 2016, 2021 y 2026 (lab/traspasos/).
 * Devuelve la proporción que va con A, por candidato.
 */
const CURVA_TRASPASO = [-1.3, 9];
function traspasos(P, a, b, [alfa, beta] = CURVA_TRASPASO) {
  const F = [...P.values()].filter(f => !esPais(f.ubigeo)).map(f => ({ f, w: P.partidos.reduce((s, c) => s + f[c], 0) })).filter(x => x.w > 0), W = F.reduce((s, x) => s + x.w, 0);
  for (const x of F) x.d = 100 * (x.f[a] - x.f[b]) / x.w; const m = F.reduce((s, x) => s + x.w * x.d, 0) / W, sd = Math.sqrt(F.reduce((s, x) => s + x.w * (x.d - m) ** 2, 0) / W);
  return Object.fromEntries(P.partidos.map(c => { let v = 0, s = 0; for (const x of F) { v += x.f[c]; s += x.f[c] * (x.d - m) / sd; } return [c, c === a ? 1 : c === b ? 0 : v ? 1 / (1 + Math.exp(-(alfa + beta * s / v))) : 0.5]; }));
}
/** modo 'base': la hipótesis es el punto de partida. 'pista': se parte como hoy y esa noche se aprende cuánto creerle. */
function conHipotesis(base, modo, curva) {
  const q = base.consulta, P = LB.leer(q.primera), T = traspasos(P, q.a, q.b, curva), conT = (u, r) => { const f = P.get(u); let x = 0, n = 0; if (f) for (const c of P.partidos) { x += f[c] * T[c]; n += f[c]; } return n ? 100 * x / n : r; };
  if (modo === 'pista') return { ...base, xs: [...(base.xs || [0.15, 0.1, 0.1, 0.1, 0.7]), 0.6], distritos: base.distritos.map(d => ({ ...d, x: [...(d.x || [d.ref - 50, d.r1 - 50, d.kf - 15, d.rsp - 15, r3(Math.log(Math.max(d.v, 1)) - 8)]), r3(conT(d.u, d.ref) - d.ref)] })) };
  return { ...base, distritos: base.distritos.map(d => { const r = r3(conT(d.u, d.ref)); return { ...d, ref: r, ...(d.x ? { x: [r - 50, ...d.x.slice(1)] } : {}) }; }), paises: base.paises.map(d => ({ ...d, ref: r3(conT(d.u, d.ref)) })) };
}
module.exports = { traspasos, conHipotesis };
