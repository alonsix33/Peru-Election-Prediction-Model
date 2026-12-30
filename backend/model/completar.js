'use strict';
/**
 * Los votos no desaparecen. Si a un corte le falta un departamento, una provincia o un país que ya se había visto, falló la lectura y no el conteo:
 * vale lo último que se vio, con sus votos y su % de actas. Sin esto, Quipu creía que ahí faltaba casi todo por contar y la página mostraba el
 * conteo de ONPE sin esos votos. A 54 de los 127 cortes de junio de 2026 les faltaban departamentos enteros.
 *
 * Los distritos sueltos no se tocan si su provincia sí llegó: el modelo los pone al día con el total de la provincia (`limpiar`, en quipu.js).
 *
 * @param {Object} corte  { distritos, provincias, departamentos, paises }, o con los nombres del laboratorio (district_breakdown...)
 * @param {Object} vistos memoria entre cortes; se modifica. Pasar siempre el mismo objeto, en orden cronológico
 */
const NOMBRES = [['departamentos', 'provincias', 'paises', 'distritos'], ['dept_breakdown', 'province_breakdown', 'pais_breakdown', 'district_breakdown']];
function completar(corte, vistos) {
  const out = { ...corte }, [dep, prov, pais, dist] = NOMBRES[+!NOMBRES[0].some(k => k in corte)], filas = k => (Array.isArray(corte[k]) ? corte[k] : []).filter(x => x && typeof x === 'object');
  const llego = new Set(filas(prov).map(x => String(x.ubigeo).slice(0, 4)));
  for (const k of [dep, prov, pais, dist]) {
    const M = vistos[k] = vistos[k] || new Map(), hoy = new Set(), L = filas(k); for (const x of L) { hoy.add(String(x.ubigeo)); M.set(String(x.ubigeo), x); }
    const faltan = [...M].filter(([u]) => !hoy.has(u) && !(k === dist && llego.has(u.slice(0, 4)))).map(x => x[1]); if (faltan.length) out[k] = [...L, ...faltan];
  }
  return out;
}
module.exports = { completar };
