'use strict';
/** Resultados por región, provincia, distrito y país, con sus nombres. Sirve para la noche en vivo y para las elecciones cerradas. */
const { leer } = require('../model/lineaBase'), NOMBRE = require('../data/lugares.json');
const CONTINENTE = { 91: 'África', 92: 'América', 93: 'Asia', 94: 'Europa', 95: 'Oceanía' }, EXT = '90';
const regionDe = u => (u[0] === '9' ? EXT : u.slice(0, 2)), nombre = u => NOMBRE[u] || CONTINENTE[u] || 'Distrito nuevo';
const suma = v => { let s = 0; for (const k in v) s += v[k]; return s; };
/** Los más votados: [[codigo, % de los votos válidos]] */
const top = (v, n = 3) => { const t = suma(v); return t ? Object.entries(v).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, x]) => [k, Math.round(1e6 * x / t) / 1e4]) : []; };
const juntar = (M, k, votos) => { const z = M.get(k) || {}; for (const c in votos) z[c] = (z[c] || 0) + votos[c]; M.set(k, z); };

/** Una elección cerrada con la misma forma que un corte: { distritos: [{ ubigeo, votos }], paises } */
const cerradas = new Map();
function corteFinal(id) {
  if (!cerradas.has(id)) { const M = leer(id), L = [...M.values()].map(f => ({ ubigeo: f.ubigeo, votos: Object.fromEntries(M.partidos.map(p => [p, f[p]])) })); cerradas.set(id, { distritos: L.filter(x => x.ubigeo[0] !== '9'), paises: L.filter(x => x.ubigeo[0] === '9') }); }
  return cerradas.get(id);
}
/** Map(region → votos por candidato) */
function porRegion(corte) {
  const M = new Map(), deps = (corte.departamentos || []).filter(x => suma(x.votos) > 0);
  for (const x of [...(deps.length ? deps : corte.distritos || []), ...(corte.paises || [])]) juntar(M, regionDe(x.ubigeo), x.votos); return M;
}
/** Provincias con sus distritos, o continentes con sus países, de una región. Solo lo ya contado. */
function detalle(corte, region) {
  const L = (region === EXT ? corte.paises : corte.distritos) || [], G = new Map(), n = region === EXT ? 2 : 4;
  for (const x of L) { if (regionDe(x.ubigeo) !== region || !suma(x.votos)) continue; const k = x.ubigeo.slice(0, n), g = G.get(k) || { votos: {}, lugares: [] }; for (const c in x.votos) g.votos[c] = (g.votos[c] || 0) + x.votos[c]; g.lugares.push(x); G.set(k, g); }
  const fila = (u, v) => ({ u, nombre: nombre(u), votos: suma(v), top: top(v) }), mas = (a, b) => b.votos - a.votos;
  return { u: region, nombre: nombre(region), grupos: [...G].map(([k, g]) => ({ ...fila(k, g.votos), lugares: g.lugares.map(x => fila(x.ubigeo, x.votos)).sort(mas) })).sort(mas) };
}
const REGIONES = Object.keys(NOMBRE).filter(u => u.length === 2).sort();
module.exports = { REGIONES, EXT, nombre, regionDe, suma, top, corteFinal, porRegion, detalle };
