'use strict';
/** Recibe, revisa y guarda los cortes que manda el recolector (scripts/noche/recolector_onpe.js). */
const { eleccion } = require('../config/elecciones');
const NIVELES = ['departamentos', 'provincias', 'distritos', 'paises'], DEPTOS = 25;
const error = (m, status = 400) => Object.assign(new Error(m), { status });
const entero = x => { const n = Number(x); return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0; };

function limpiarLugar(x) {
  if (!x || typeof x !== 'object' || !/^\d{6}$/.test(String(x.ubigeo))) return null; const votos = {};
  if (x.votos && typeof x.votos === 'object') for (const k of Object.keys(x.votos).slice(0, 80)) if (/^\w{1,20}$/.test(k)) votos[k] = entero(x.votos[k]);
  const o = { ubigeo: String(x.ubigeo), votos }, p = Number(x.pct_actas); if (x.pct_actas != null && Number.isFinite(p)) o.pct_actas = Math.min(Math.max(p, 0), 100);
  if (x.actas_total != null) o.actas_total = entero(x.actas_total); if (x.actas != null) o.actas = entero(x.actas); return o;
}
const total = L => L.reduce((s, x) => s + Object.values(x.votos).reduce((a, b) => a + b, 0), 0);

/** Devuelve el corte limpio y los avisos para el operador. Lanza error solo si no se puede usar. */
function revisar(b) {
  if (!b || typeof b !== 'object') throw error('El cuerpo debe ser un objeto'); const e = eleccion(b.eleccion);
  if (!b.eleccion) throw error('Falta "eleccion"'); if (e.estado === 'cerrada') throw error(`${e.nombre} está cerrada: no recibe cortes`, 409);
  const p = Number(b.pct_actas), t = new Date(b.captured_at || Date.now()); if (!(p >= 0 && p <= 100)) throw error('pct_actas debe estar entre 0 y 100'); if (isNaN(t)) throw error('captured_at no es una fecha');
  if (+t > Date.now() + 10 * 60e3) throw error('captured_at está en el futuro: revisar el reloj de la computadora');
  const corte = {}; for (const k of NIVELES) corte[k] = (Array.isArray(b[k]) ? b[k] : []).slice(0, 4000).map(limpiarLugar).filter(Boolean);
  // Nombres y partidos que publica ONPE en mayúsculas: { codigo: 'KEIKO SOFIA FUJIMORI HIGUCHI' }
  const MENOR = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'por', 'para', 'en']), titulo = t => t.slice(0, 80).trim().toLowerCase().split(/\s+/).map((w, i) => (i && MENOR.has(w) ? w : w.replace(/(^|-)\p{L}/gu, x => x.toUpperCase()))).join(' ');
  for (const q of ['nombres', 'partidos']) { corte[q] = {}; if (b[q] && typeof b[q] === 'object') for (const k of Object.keys(b[q]).slice(0, 80)) if (/^\w{1,20}$/.test(k) && typeof b[q][k] === 'string') corte[q][k] = titulo(b[q][k]); }
  const observadas = (Array.isArray(b.observadas) ? b.observadas : []).slice(0, 4000).map(limpiarLugar).filter(Boolean), avisos = [], td = total(corte.distritos), tp = total(corte.departamentos);
  if (!td && !tp) throw error('El corte no trae votos');
  if (corte.departamentos.length < DEPTOS) avisos.push(`faltan ${DEPTOS - corte.departamentos.length} departamentos`);
  if (tp > 0 && td < 0.97 * tp) avisos.push(`los distritos suman ${(100 * td / tp).toFixed(1)}% de los votos de sus departamentos`);
  if (!corte.paises.length && p > 80) avisos.push('sin votos del exterior');
  return { eleccion: e.id, captured_at: t.toISOString(), operador: b.operador ? String(b.operador).slice(0, 40) : null, pct_actas: p, actas_total: b.actas_total != null ? entero(b.actas_total) : null, corte, observadas, avisos };
}
async function guardar(db, b) {
  const c = revisar(b), { rows: [u] } = await db.query('SELECT pct_actas FROM cortes_onpe WHERE eleccion = $1 ORDER BY captured_at DESC, id DESC LIMIT 1', [c.eleccion]);
  if (u && c.pct_actas < parseFloat(u.pct_actas) - 0.5) c.avisos.push(`el conteo retrocedió: ${u.pct_actas}% → ${c.pct_actas}%`);
  const { rows: [r] } = await db.query('INSERT INTO cortes_onpe (eleccion, captured_at, operador, pct_actas, actas_total, corte, observadas, avisos) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
    [c.eleccion, c.captured_at, c.operador, c.pct_actas, c.actas_total, JSON.stringify(c.corte), JSON.stringify(c.observadas), JSON.stringify(c.avisos)]);
  return { ok: true, id: Number(r.id), avisos: c.avisos };
}

/** ¿Está llegando la información? Pensado para mirarlo desde el celular durante la noche. */
async function salud(db, id, ahora = Date.now()) {
  const e = eleccion(id); if (e.estado === 'cerrada') return { eleccion: e.id, estado: 'cerrada', mensaje: 'Conteo terminado' };
  const { rows } = await db.query(`SELECT id, captured_at, operador, pct_actas, avisos, jsonb_array_length(corte->'distritos') AS distritos, jsonb_array_length(corte->'departamentos') AS departamentos, COALESCE(jsonb_array_length(observadas), 0) AS observadas
    FROM cortes_onpe WHERE eleccion = $1 ORDER BY captured_at DESC, id DESC LIMIT 30`, [e.id]);
  if (!rows.length) return { eleccion: e.id, estado: 'esperando', mensaje: 'Todavía no llega ningún corte' };
  const min = t => Math.round((ahora - +new Date(t)) / 6e4), u = rows[0], ops = {}; for (const r of rows) { const k = r.operador || 'sin nombre'; if (!(k in ops)) ops[k] = min(r.captured_at); }
  const m = min(u.captured_at), quietos = rows.filter(r => r.pct_actas === u.pct_actas).length, estado = m > 15 ? 'alerta' : m > 8 || (u.avisos || []).length ? 'atencion' : 'bien';
  return { eleccion: e.id, estado, mensaje: m > 15 ? `Sin cortes hace ${m} minutos: revisar el navegador del recolector` : `Último corte hace ${m} min`, ultimo: { id: Number(u.id), hace_min: m, pct_actas: parseFloat(u.pct_actas), distritos: u.distritos, departamentos: u.departamentos, observadas: u.observadas, avisos: u.avisos || [] }, operadores: ops, cortes_iguales_seguidos: quietos };
}
/** Último corte en el formato del archivo histórico (CSV por distrito y país), para armar la línea base de la vuelta siguiente. */
async function csv(db, id) {
  const e = eleccion(id), { rows: [u] } = await db.query('SELECT corte FROM cortes_onpe WHERE eleccion = $1 ORDER BY pct_actas DESC, captured_at DESC, id DESC LIMIT 1', [e.id]); if (!u) throw error('Esa elección no tiene cortes guardados', 404);
  const L = [...u.corte.distritos, ...u.corte.paises].sort((a, b) => (a.ubigeo < b.ubigeo ? -1 : 1)), P = [...new Set(L.flatMap(x => Object.keys(x.votos)))].sort((a, b) => a - b || (a < b ? -1 : 1));
  return ['ubigeo,' + P.join(','), ...L.map(x => [x.ubigeo, ...P.map(p => x.votos[p] || 0)].join(','))].join('\n') + '\n';
}
module.exports = { csv, revisar, guardar, salud };
