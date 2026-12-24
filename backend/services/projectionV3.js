'use strict';
/**
 * Servicio del proyector v3. El modelo aprende el sesgo de llegada comparando cortes sucesivos, así que
 * necesita recorrerlos en orden. La memoria vive en el proceso y se reconstruye sola tras un reinicio.
 */
const { crear } = require('../model/projectorV3');
const base = require('../data/linea_base_v3.json');

const PASO_FINAL = 0.2;   // desde 93% de actas basta un corte cada 0.2 puntos para reconstruir el historial
let modelo = null, est = {}, hechos = new Map(), ultimo = null, enCurso = null;

const red = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
const COLS = 'id, captured_at, pct_actas, keiko_votos, sanchez_votos, dept_breakdown, province_breakdown, district_breakdown, ext_breakdown, pais_breakdown';

/** Uno por % de actas distinto, más espaciados al final, y siempre el más reciente. */
function elegir(filas) {
  const visto = new Set(), out = [];
  filas.forEach((f, i) => {
    const p = parseFloat(f.pct_actas), clave = p >= 93 ? 'f' + Math.round(p / PASO_FINAL) : 'p' + p;
    if (i === filas.length - 1 || !visto.has(clave)) { visto.add(clave); out.push(f); }
  });
  return out;
}

async function avanzar(db) {
  modelo = modelo || crear(base);
  const { rows } = await db.query('SELECT id, captured_at, pct_actas FROM onpe_live_snapshots WHERE has_data = true AND pct_actas > 0 ORDER BY captured_at ASC, id ASC');
  if (!rows.length) return null;
  const tUlt = ultimo ? +new Date(ultimo.captured_at) : -Infinity;
  for (const f of elegir(rows)) {
    if (hechos.has(f.id) || +new Date(f.captured_at) < tUlt) continue;
    const { rows: [snap] } = await db.query(`SELECT ${COLS} FROM onpe_live_snapshots WHERE id = $1`, [f.id]);
    if (!snap) continue;
    const z = modelo.proyectar(snap, est);
    hechos.set(f.id, { time: snap.captured_at, pct_actas: parseFloat(snap.pct_actas), kf: red(z.m), lo: red(z.lo), hi: red(z.hi), prob_kf: red(z.pw), llamable: z.llamable });
    ultimo = { captured_at: snap.captured_at, id: f.id, pct_actas: parseFloat(snap.pct_actas), z };
    await new Promise(ok => setImmediate(ok));   // ~30 ms por corte: se cede el turno para no congelar la API
  }
  return ultimo;
}

async function proyeccionActual(db) {
  // Si dos pedidos coinciden comparten el mismo recorrido: la memoria del modelo no admite orden mezclado
  enCurso = enCurso || avanzar(db).finally(() => { enCurso = null; });
  const u = await enCurso;
  if (!u) return { status: 'pre_election' };
  const { z } = u, prob = Math.min(0.99, Math.max(0.01, z.pw));
  return {
    status: 'ok', modelo: 'v3', snapshot_id: u.id, captured_at: u.captured_at, pct_actas: u.pct_actas,
    proj_kf_r2_share: red(z.m), ci_95: { lo: red(z.lo), hi: red(z.hi) }, prob_win_kf: Math.round(prob * 100),
    llamable: z.llamable, motivo: z.motivo,
    diagnostico: { fraccion_contada: red(z.contado), sin_representar: red(z.domestico.vacio), sesgo_llegada: red(z.domestico.eta), ajuste: red(z.domestico.phi) },
    departamentos: z.domestico.deptos.map(d => ({ ubigeo: d.ubigeo, contado: red(d.contado), proyectado: red(d.proyectado, 2), votos: Math.round(d.votos) })),
    exterior: z.exterior.paises.map(d => ({ ubigeo: d.ubigeo, contado: red(d.contado), proyectado: red(d.proyectado, 2), votos: Math.round(d.votos) })),
    history: [...hechos.values()],
  };
}
module.exports = { proyeccionActual, _reiniciar: () => { est = {}; hechos = new Map(); ultimo = null; } };
