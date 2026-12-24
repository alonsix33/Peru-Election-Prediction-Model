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
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = path.join(__dirname, '..', 'data', 'historico');
const NO_PARTIDO = new Set(['ubigeo', 'mesas', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'sd', 'llegada', 'mesa']);
// Región de cada departamento (código ONPE): Lima, Norte, Centro, Sur, Oriente
const REGION = { '01': 'O', 15: 'O', 21: 'O', 25: 'O', 16: 'S', 23: 'N', 19: 'N', 13: 'N', 12: 'N', '06': 'N', '02': 'C', '09': 'C', 18: 'C', 11: 'C', '08': 'C', 10: 'C', '05': 'C', '04': 'S', 17: 'S', 22: 'S', '07': 'S', 20: 'S', '03': 'S', 14: 'L', 24: 'L' };

/** Lee una elección del archivo histórico: Map(ubigeo → fila) con .partidos. */
function leer(eleccion, dir = DIR) {
  const [cab, ...L] = zlib.gunzipSync(fs.readFileSync(path.join(dir, eleccion + '.csv.gz'))).toString('utf8').trim().split(/\r?\n/).map(l => l.split(','));
  const partidos = cab.filter(c => !NO_PARTIDO.has(c)), M = new Map();
  for (const x of L) { const f = {}; cab.forEach((c, i) => { f[c] = i ? +x[i] : x[i]; }); f.validos = partidos.reduce((s, p) => s + f[p], 0); M.set(f.ubigeo, f); }
  M.partidos = partidos; return M;
}
// Votos válidos de segunda vuelta por cada voto emitido en la primera. Perú: 0.92 (2016), 0.99 (2021), 0.92 (2026).
// Exterior: 0.74 (2016) y 0.75 (2026), pero manda la segunda vuelta anterior, que es muy estable: 350, 333 y 309 mil votos. Quipu corrige el total con el % de actas apenas llegan votos.
const EMITIDOS_A_VALIDOS = { peru: 0.94, exterior: 0.75 };
const r3 = x => Math.round(x * 1000) / 1000, esPais = u => u[0] === '9';
const bilateral = (f, a, b) => 100 * f[a] / (f[a] + f[b]);

/**
 * @param {Object} q
 * @param {string} q.primera      elección de primera vuelta de este año, p. ej. 'r1_2026'
 * @param {string} q.a, q.b       códigos de los dos finalistas en esa primera vuelta (A es el que se proyecta)
 * @param {string} [q.anterior]   segunda vuelta anterior, p. ej. 'r2_2021'
 * @param {string} [q.a_ant], [q.b_ant]  a quién "hereda" cada finalista en la elección anterior
 */
function armarSegunda(q) {
  const P = leer(q.primera), Q = q.anterior ? leer(q.anterior) : null, { a, b, a_ant, b_ant } = q;
  if (!P.partidos.includes(a) || !P.partidos.includes(b)) throw new Error(`Los candidatos ${a} y ${b} no están en ${q.primera}`);
  if (Q && (!Q.partidos.includes(a_ant) || !Q.partidos.includes(b_ant))) throw new Error(`${a_ant} y ${b_ant} no están en ${q.anterior}`);
  const val2 = f => f[a_ant] + f[b_ant];
  // Promedio de la provincia y del departamento (o continente), para lugares sin dato en la elección anterior
  const zona = new Map(), suma = (M, A, B, pre) => { for (const f of M.values()) for (const k of [f.ubigeo.slice(0, 4), f.ubigeo.slice(0, 2), esPais(f.ubigeo) ? '9' : 'P']) { const z = zona.get(pre + k) || [0, 0]; z[0] += f[A]; z[1] += f[A] + f[B]; zona.set(pre + k, z); } };
  suma(P, a, b, 'r'); if (Q) suma(Q, a_ant, b_ant, 'q');
  const cercano = (pre, u) => { for (const k of [u.slice(0, 4), u.slice(0, 2), esPais(u) ? '9' : 'P']) { const z = zona.get(pre + k); if (z && z[1] > 0) return 100 * z[0] / z[1]; } return 50; };
  const distritos = [], paises = [];
  for (const f of P.values()) {
    const u = f.ubigeo, g = Q && Q.get(u), hay = g && val2(g) > 0, r1 = f[a] + f[b] > 0 ? bilateral(f, a, b) : cercano('r', u);
    const ref = hay ? 100 * g[a_ant] / val2(g) : Q ? cercano('q', u) : 50 + 0.75 * (r1 - 50);
    if (esPais(u)) {
      const v = hay ? 0.95 * val2(g) : f.emitidos * EMITIDOS_A_VALIDOS.exterior;
      if (v > 0) paises.push({ u, ref: r3(ref), v: Math.round(v * 10) / 10 }); continue;
    }
    if (!REGION[u.slice(0, 2)]) throw new Error('Departamento desconocido: ' + u);
    const v = f.emitidos > 0 ? f.emitidos * EMITIDOS_A_VALIDOS.peru : hay ? val2(g) : 0;
    distritos.push({ u, reg: REGION[u.slice(0, 2)], ref: r3(ref), r1: r3(r1), kf: r3(100 * f[a] / Math.max(f.validos, 1)), rsp: r3(100 * f[b] / Math.max(f.validos, 1)), v: Math.round(v), sd: hay && g.sd > 0 ? g.sd : 5 });
  }
  return { descripcion: `Línea base de segunda vuelta. A = ${a}, B = ${b} (${q.primera})${Q ? `; referencia ${a_ant} contra ${b_ant} (${q.anterior})` : '; sin segunda vuelta anterior: se parte de la primera'}.`, consulta: q, distritos, paises };
}
module.exports = { leer, armarSegunda, REGION, esPais };
