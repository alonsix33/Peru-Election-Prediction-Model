'use strict';
/** Base de datos en memoria para probar el servicio sin PostgreSQL. T: cortes guardados; sql: consultas recibidas. */
module.exports = () => {
  const T = [], sql = [];
  return { T, sql, query: async (q, p) => {
    sql.push(q); if (/^INSERT/.test(q)) { T.push({ id: String(T.length + 1), eleccion: p[0], captured_at: p[1], operador: p[2], pct_actas: String(p[3]), actas_total: p[4], corte: JSON.parse(p[5]), observadas: JSON.parse(p[6]), avisos: JSON.parse(p[7]) }); return { rows: [{ id: T.length }] }; }
    if (/WHERE id = \$1/.test(q)) return { rows: T.filter(x => x.id === String(p[0])) }; const L = T.filter(x => x.eleccion === p[0]); if (/ORDER BY captured_at ASC/.test(q)) return { rows: L }; const D = [...L].reverse(); if (/LIMIT 1$/.test(q)) return { rows: D.slice(0, 1) };
    return { rows: D.slice(0, 30).map(x => ({ ...x, distritos: x.corte.distritos.length, departamentos: x.corte.departamentos.length, observadas: x.observadas.length })) };
  } };
};
