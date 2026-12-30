'use strict';
/**
 * Arma la línea base de Quipu a partir del archivo histórico (backend/data/historico/*.csv.gz).
 *
 *   ref   % del candidato A en la segunda vuelta anterior, por distrito
 *   r1    % de A contra B en la primera vuelta de este año        (solo los dos)
 *   a, b  % de votos válidos de A y de B en esa primera vuelta     (contra todos)
 *   v     votos válidos que se esperan en la segunda vuelta
 *   sd    dispersión del voto entre mesas del mismo distrito
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { propios } = require('./numerica');
const DIR = path.join(__dirname, '..', 'data', 'historico');
const NO_PARTIDO = new Set(['ubigeo', 'mesas', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'sd', 'llegada', 'mesa']);
// Región de cada departamento (código ONPE): Lima, Norte, Centro, Sur, Oriente
const REGION = { '01': 'O', 15: 'O', 21: 'O', 25: 'O', 16: 'S', 23: 'N', 19: 'N', 13: 'N', 12: 'N', '06': 'N', '02': 'C', '09': 'C', 18: 'C', 11: 'C', '08': 'C', 10: 'C', '05': 'C', '04': 'S', 17: 'S', 22: 'S', '07': 'S', 20: 'S', '03': 'S', 14: 'L', 24: 'L' };

/** Lee una elección del archivo histórico: Map(ubigeo → fila) con .partidos. Si ya viene en memoria, la devuelve igual. */
function leer(eleccion, dir = DIR) {
  if (eleccion instanceof Map) return eleccion;
  const [cab, ...L] = zlib.gunzipSync(fs.readFileSync(path.join(dir, eleccion + '.csv.gz'))).toString('utf8').trim().split(/\r?\n/).map(l => l.split(','));
  const partidos = cab.filter(c => !NO_PARTIDO.has(c)), M = new Map();
  for (const x of L) { const f = {}; cab.forEach((c, i) => { f[c] = i ? +x[i] : x[i]; }); f.validos = partidos.reduce((s, p) => s + f[p], 0); M.set(f.ubigeo, f); }
  M.partidos = partidos; return M;
}
// Votos válidos de segunda vuelta por cada voto emitido en la primera. Perú: 0.92 (2016), 0.99 (2021), 0.92 (2026).
// Exterior: 0.74 (2016) y 0.75 (2026), pero manda la segunda vuelta anterior, que es muy estable: 350, 333 y 309 mil votos. Quipu corrige el total con el % de actas apenas llegan votos.
const EMITIDOS_A_VALIDOS = { peru: 0.94, exterior: 0.75 };
// Un país con muchas mesas y casi sin votos es un hueco de la fuente (le pasa a la primera vuelta de 2021), no abstención
const VOTOS_POR_MESA_EXT = 120, incompleto = f => f.mesas > 0 && f.emitidos < 40 * f.mesas;
// Los cortes propios no traen emitidos: ahí se parte de los válidos (la segunda vuelta tuvo 1.12, 1.21 y 1.10 veces los de la primera)
const VALIDOS_1A_2A = 1.12;
const r3 = x => Math.round(x * 1000) / 1000, esPais = u => u[0] === '9';
const bilateral = (f, a, b) => 100 * f[a] / (f[a] + f[b]);

/**
 * @param {Object} q
 * @param {string} q.primera      elección de primera vuelta de este año, p. ej. 'r1_2026'
 * @param {string} q.a, q.b       códigos de los dos finalistas en esa primera vuelta (A es el que se proyecta)
 * @param {string} [q.anterior]   segunda vuelta anterior, p. ej. 'r2_2021'
 * @param {string} [q.a_ant], [q.b_ant]  a quién "hereda" cada finalista en la elección anterior
 */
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
function armarSegunda(q) {
  const P = leer(q.primera, q.carpeta), Q = q.anterior ? leer(q.anterior) : null, { a, b, a_ant, b_ant } = q;
  if (!P.partidos.includes(a) || !P.partidos.includes(b)) throw new Error(`Los candidatos ${a} y ${b} no están en ${q.primera}`);
  if (Q && (!Q.partidos.includes(a_ant) || !Q.partidos.includes(b_ant))) throw new Error(`${a_ant} y ${b_ant} no están en ${q.anterior}`);
  const val2 = f => f[a_ant] + f[b_ant];
  // Promedio de la provincia y del departamento (o continente), para lugares sin dato en la elección anterior
  const zona = new Map(), suma = (M, A, B, pre) => { for (const f of M.values()) for (const k of [f.ubigeo.slice(0, 4), f.ubigeo.slice(0, 2), esPais(f.ubigeo) ? '9' : 'P']) { const z = zona.get(pre + k) || [0, 0]; z[0] += f[A]; z[1] += f[A] + f[B]; zona.set(pre + k, z); } };
  suma(P, a, b, 'r'); if (Q) suma(Q, a_ant, b_ant, 'q');
  const cercano = (pre, u) => { for (const k of [u.slice(0, 4), u.slice(0, 2), esPais(u) ? '9' : 'P']) { const z = zona.get(pre + k); if (z && z[1] > 0) return 100 * z[0] / z[1]; } return 50; };
  // A dónde van los votos de quienes no pasaron se aprende esa noche, sobre el mapa de toda la primera vuelta (examen Q)
  const cu = q.traspaso || q.pista, T = cu ? traspasos(P, a, b, Array.isArray(cu) ? cu : undefined) : null, conT = (f, r) => { let x = 0, n = 0; for (const c of P.partidos) { x += f[c] * T[c]; n += f[c]; } return n ? 100 * x / n : r; };
  const distritos = [], paises = [], cols = q.componentes ? componentes(P, q.componentes) : [];
  for (const f of P.values()) {
    const u = f.ubigeo, g = Q && Q.get(u), hay = g && val2(g) > 0, r1 = f[a] + f[b] > 0 ? bilateral(f, a, b) : cercano('r', u);
    const ref = hay ? 100 * g[a_ant] / val2(g) : Q ? cercano('q', u) : q.traspaso ? conT(f, 50 + 0.75 * (r1 - 50)) : 50 + 0.75 * (r1 - 50);
    if (esPais(u)) {
      const v = hay ? 0.95 * val2(g) : incompleto(f) ? VOTOS_POR_MESA_EXT * f.mesas : f.emitidos > 0 ? f.emitidos * EMITIDOS_A_VALIDOS.exterior : f.validos;
      if (v > 0) paises.push({ u, ref: r3(ref), v: Math.round(v * 10) / 10 }); continue;
    }
    if (!REGION[u.slice(0, 2)]) throw new Error('Departamento desconocido: ' + u);
    const v = f.emitidos > 0 ? f.emitidos * EMITIDOS_A_VALIDOS.peru : f.validos > 0 ? f.validos * VALIDOS_1A_2A : hay ? val2(g) : 0;
    const d = { u, reg: REGION[u.slice(0, 2)], ref: r3(ref), r1: r3(r1), kf: r3(100 * f[a] / Math.max(f.validos, 1)), rsp: r3(100 * f[b] / Math.max(f.validos, 1)), v: Math.round(v), sd: hay && g.sd > 0 ? g.sd : 5 };
    // La pista: cuánto cambiaría este distrito si el voto se trasladara como en otras elecciones. Esa noche se aprende cuánto creerle
    if (cols.length || q.pista) d.x = [d.ref - 50, d.r1 - 50, d.kf - 15, d.rsp - 15, r3(Math.log(Math.max(v, 1)) - 8), ...cols.map(z => (f.validos > 0 ? r3(z(f)) : 0)), ...(q.pista ? [r3(conT(f, d.ref) - d.ref)] : [])]; distritos.push(d);
  }
  return { descripcion: `Línea base de segunda vuelta. A = ${a}, B = ${b} (${q.primera})${Q ? `; referencia ${a_ant} contra ${b_ant} (${q.anterior})` : '; sin segunda vuelta anterior: se parte de la primera'}.`, consulta: q, ...(cols.length || q.pista ? { xs: [0.15, 0.1, 0.1, 0.1, 0.7, ...cols.map((_, i) => (i ? 3 : 5)), ...(q.pista ? [0.6] : [])] } : {}), distritos, paises };
}
/** Geografía política: los componentes principales del voto por partido. Cada uno es una función de una fila, con varianza 1. */
function componentes(P, nc) {
  const T = [...P.values()].filter(f => !esPais(f.ubigeo) && f.validos > 0), W = T.reduce((s, f) => s + f.validos, 0), parts = P.partidos.filter(x => T.reduce((s, f) => s + f[x], 0) > 0.01 * W);
  const vec = f => parts.map(x => 100 * f[x] / f.validos), mu = parts.map((x) => 100 * T.reduce((s, f) => s + f[x], 0) / W), K = parts.map(() => parts.map(() => 0));
  for (const f of T) { const v = vec(f).map((x, i) => x - mu[i]); for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) K[i][j] += f.validos / W * v[i] * v[j]; }
  return propios(K).slice(0, nc).map(e => f => { let s = 0; vec(f).forEach((x, i) => { s += (x - mu[i]) * e.v[i]; }); return s / Math.sqrt(e.l); });
}
/**
 * Línea base de una PRIMERA vuelta. Nadie sabe a quién heredará cada candidato nuevo, así que no se asigna a mano:
 * cada distrito se describe con la geografía política de la elección anterior (componentes principales del voto por
 * partido, más la segunda vuelta) y Quipu aprende esa noche cómo se reparte cada candidato sobre ese mapa.
 * @param {Object} q { anterior: 'r1_2026', segunda: 'r2_2026', a_seg, catalogo?: 'r1_2026', componentes? }
 */
function armarPrimera(q) {
  const P = q.anterior ? leer(q.anterior) : null, S = q.segunda ? leer(q.segunda) : null, C = leer(q.catalogo || q.anterior), nc = P ? q.componentes || 5 : 0;
  const filas = [...C.values()].filter(f => !esPais(f.ubigeo)), hist = u => (P && P.get(u) && P.get(u).validos > 0 ? P.get(u) : null);
  const cols = P ? componentes(P, nc) : [];
  // Un distrito nuevo toma el promedio de su provincia
  const media = (u, g) => { for (const k of [4, 2]) { const L = [...P.values()].filter(f => f.ubigeo.slice(0, k) === u.slice(0, k) && f.validos > 0 && !esPais(f.ubigeo)); if (L.length) { const W = L.reduce((s, f) => s + f.validos, 0); return L.reduce((s, f) => s + f.validos * g(f), 0) / W; } } return 0; };
  const seg = u => { const g = S && S.get(u), o = S && S.partidos.find(x => x !== q.a_seg), n = g ? g[q.a_seg] + g[o] : 0; return n > 0 ? (100 * g[q.a_seg] / n - 50) / 18 : null; };
  const distritos = filas.map(f => {
    const u = f.ubigeo, h = hist(u), v = h ? h.validos : f.validos || f.emitidos * 0.8, x = [Math.log(Math.max(v, 50)) - 8];
    if (P) { cols.forEach(g => x.push(r3(h ? g(h) : media(u, g)))); if (S) x.push(r3(seg(u) ?? 0)); }
    return { u, reg: REGION[u.slice(0, 2)], ref: 50, v: Math.round(v), sd: 5, x: x.map(r3) };
  });
  // Votos del exterior: la primera vuelta trajo 0.76 (2016) y 1.00 (2026) de los de la segunda
  const volExt = f => { const g = S && S.get(f.ubigeo), h = P && P.get(f.ubigeo); return g && g.validos > 0 ? 0.88 * g.validos : h && h.validos > 0 && !incompleto(h) ? h.validos : f.validos > 0 && !incompleto(f) ? f.validos : VOTOS_POR_MESA_EXT * f.mesas; };
  const paises = [...C.values()].filter(f => esPais(f.ubigeo)).map(f => ({ u: f.ubigeo, ref: 50, v: Math.round(volExt(f)) })).filter(x => x.v > 0);
  return { descripcion: `Línea base de primera vuelta: geografía política de ${q.anterior || 'ninguna elección anterior'}.`, consulta: q, xs: [1, ...cols.map((_, i) => (i ? 3 : 5)), ...(P && S ? [3] : [])], distritos, paises };
}
module.exports = { armarPrimera, leer, armarSegunda, traspasos, REGION, esPais };
