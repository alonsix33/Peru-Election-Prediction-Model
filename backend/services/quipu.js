'use strict';
/**
 * Servicio de Quipu. El modelo aprende el sesgo de llegada comparando cortes sucesivos, así que los recorre en orden.
 * La memoria vive en el proceso y se reconstruye sola después de un reinicio.
 */
const fs = require('fs'), path = require('path');
const { crear } = require('../model/quipu'), { crear: crearPrimera } = require('../model/quipuPrimera'), { eleccion } = require('../config/elecciones'), { decidir, lectura } = require('../model/llamada');
const MODELO = 'Quipu 5.6', DATOS = path.join(__dirname, '..', 'data'), PASO_FINAL = 0.2;   // desde 93% basta un corte cada 0.2 puntos para reconstruir el historial
const ESPERA = { estado: 'esperando', titulo: 'Todavía no hay conteo', detalle: 'La primera lectura sale con los primeros votos de ONPE.' };
const S = new Map(), red = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d, leerJson = f => JSON.parse(fs.readFileSync(path.join(DATOS, f), 'utf8'));

/** Uno por % de actas distinto, más espaciados al final, y siempre el más reciente. */
function elegir(filas) {
  const visto = new Set(), out = [];
  filas.forEach((f, i) => { const p = parseFloat(f.pct_actas), k = p >= 93 ? 'f' + Math.round(p / PASO_FINAL) : 'p' + p; if (i === filas.length - 1 || !visto.has(k)) { visto.add(k); out.push(f); } });
  return out;
}
/** Corte guardado → formato de carrera entre dos (A contra B). */
function aDos(c, observadas, A, B) {
  const f = L => (L || []).map(x => ({ ubigeo: x.ubigeo, a: x.votos[A] || 0, b: x.votos[B] || 0, ...(x.pct_actas != null ? { pct_actas: x.pct_actas } : {}), ...(x.actas_total != null ? { actas_total: x.actas_total } : {}), ...(x.actas != null ? { actas: x.actas } : {}) }));
  return { district_breakdown: f(c.distritos), province_breakdown: f(c.provincias), dept_breakdown: f(c.departamentos), pais_breakdown: f(c.paises), observadas: f(observadas) };
}
function estado(e) {
  if (!S.has(e.id)) {
    const base = leerJson(`linea_base/${e.lineaBase}.json`), mod = e.tipo === 'primera' ? crearPrimera(base) : crear(base, { campos: ['a', 'b'] });
    S.set(e.id, { mod, est: {}, hechos: new Map(), ultimo: null, enCurso: null });
  } return S.get(e.id);
}
async function avanzar(db, e) {
  const s = estado(e), { rows } = await db.query('SELECT id, captured_at, pct_actas FROM cortes_onpe WHERE eleccion = $1 AND pct_actas > 0 ORDER BY captured_at ASC, id ASC', [e.id]);
  const tUlt = s.ultimo ? +new Date(s.ultimo.captured_at) : -Infinity;
  for (const f of elegir(rows)) {
    if (s.hechos.has(String(f.id)) || +new Date(f.captured_at) < tUlt) continue;
    const { rows: [c] } = await db.query('SELECT id, captured_at, pct_actas, corte, observadas FROM cortes_onpe WHERE id = $1', [f.id]); if (!c) continue;
    const p = parseFloat(c.pct_actas), k = e.candidatos.map(x => x.codigo), corte = e.tipo === 'primera' ? { ...c.corte, observadas: c.observadas } : aDos(c.corte, c.observadas, k[0], k[1]), z = s.mod.proyectar(corte, s.est), t = c.captured_at;
    if (z.status !== 'ok') continue;
    s.hechos.set(String(c.id), e.tipo === 'primera' ? { time: t, pct_actas: p, candidatos: z.candidatos.slice(0, 6).map(x => ({ codigo: x.codigo, crudo: red(x.crudo), proy: red(x.m), p_pasa: red(x.p_pasa) })), pasan: z.pasan, motivo: z.motivo } : { time: t, pct_actas: p, crudo: red(crudoDe(corte)), proy: red(z.m), lo: red(z.lo), hi: red(z.hi), prob: red(z.pw, 4), alerta: z.alerta });
    s.ultimo = { id: Number(c.id), captured_at: t, pct_actas: p, z, corte, nombres: c.corte.nombres }; await new Promise(ok => setImmediate(ok));   // se cede el turno para no congelar la API
  }
  return s;
}
const crudoDe = c => { let a = 0, b = 0; const L = c.dept_breakdown.length ? c.dept_breakdown : c.district_breakdown; for (const x of [...L, ...c.pais_breakdown]) { a += x.a; b += x.b; } return a + b ? 100 * a / (a + b) : 50; };

/**
 * La llamada pública. Se decide sobre todo el recorrido y no cambia: una vez firme, los cortes siguientes no la mueven.
 * en_duda avisa al operador si los datos posteriores la contradicen (en las pruebas casi nunca pasa).
 */
function llamadaDe(e, hechos) {
  const h = [...hechos.values()], paso = (d, cod) => (d.estado === 'sin_llamar' ? null : { codigo: cod, firme: d.estado === 'llamada', desde: h[d.desde].time, ...(d.estado === 'llamada' ? { captured_at: h[d.i].time, pct_actas: h[d.i].pct_actas, en_duda: d.en_duda } : {}) });
  if (e.tipo === 'segunda') { const d = decidir(h.map(x => ({ t: +new Date(x.time), p: x.pct_actas, prob: x.prob, alerta: x.alerta }))); return [paso(d, e.candidatos[d.lado === 'A' ? 0 : 1].codigo)].filter(Boolean); }
  return [...new Set(h.flatMap(x => x.pasan))].map(k => paso(decidir(h.map(x => ({ t: +new Date(x.time), p: x.pct_actas, prob: x.pasan.includes(k) ? 1 : 0.5, alerta: '' }))), k)).filter(Boolean);
}
/** Proyección vigente de una elección, con la misma forma para las dos vueltas. */
async function proyeccionActual(db, id) {
  const e = eleccion(id), cab = { modelo: MODELO, eleccion: e.id, nombre: e.nombre, tipo: e.tipo };
  if (e.estado === 'cerrada') { const h = historial(e.id), T = Object.values(e.oficial).reduce((s, x) => s + x, 0); return { status: 'ok', ...cab, cerrada: true, pct_actas: 100, llamable: true, motivo: '', candidatos: e.candidatos.map(c => ({ ...c, votos: e.oficial[c.codigo], crudo: red(100 * e.oficial[c.codigo] / T), proy: red(100 * e.oficial[c.codigo] / T) })), llamada: [{ codigo: e.candidatos[0].codigo, firme: true, ...h.llamada.con_observadas, sin_observadas: h.llamada.sin_observadas }], lectura: lectura({ tipo: e.tipo, firmes: [e.candidatos.reduce((a, b) => (e.oficial[b.codigo] > e.oficial[a.codigo] ? b : a)).nombre], cerrada: true }), history: h.filas }; }
  if (e.estado !== 'activa') return { status: 'pre_election', ...cab, lectura: ESPERA };
  const s = estado(e); s.enCurso = s.enCurso || avanzar(db, e).finally(() => { s.enCurso = null; });   // pedidos simultáneos comparten el recorrido
  await s.enCurso; const u = s.ultimo; if (!u) return { status: 'pre_election', ...cab, lectura: ESPERA };
  const { z } = u, base = { status: 'ok', ...cab, corte_id: u.id, captured_at: u.captured_at, pct_actas: u.pct_actas, observadas: Math.round(z.observadas || 0), llamada: llamadaDe(e, s.hechos), history: [...s.hechos.values()] };
  const nom = k => e.candidatos.find(c => c.codigo === k) || { codigo: k, nombre: (u.nombres || {})[k] || null };
  base.llamable = e.tipo === 'primera' ? base.llamada.filter(x => x.firme).length === 2 : base.llamada.some(x => x.firme);
  base.motivo = base.llamable ? '' : e.tipo === 'primera' ? z.motivo || 'por confirmar en los próximos cortes' : z.alerta || (base.llamada.length ? 'por confirmar en los próximos cortes' : 'diferencia dentro del margen');
  const F = base.llamada.filter(x => x.firme);
  base.lectura = lectura({ tipo: e.tipo, firmes: F.map(x => nom(x.codigo).nombre || `el candidato ${x.codigo}`), confirmando: base.llamada.length > F.length, motivo: base.motivo, cruza: !(z.lo > 50 || z.hi < 50), pct: F.length ? F[0].pct_actas : u.pct_actas });
  if (e.tipo === 'primera') return { ...base, pasan: z.pasan, segundo_vs_tercero: z.segundo_vs_tercero, candidatos: z.candidatos.map(x => ({ ...nom(x.codigo), crudo: red(x.crudo), proy: red(x.m), lo: red(x.lo), hi: red(x.hi), prob_pasa: red(Math.min(x.p_pasa, 0.99), 2), prob_primero: red(Math.min(x.p_primero, 0.99), 2) })) };
  const pw = Math.min(0.99, Math.max(0.01, z.pw)), cr = crudoDe(u.corte);
  return { ...base, candidatos: [{ ...e.candidatos[0], crudo: red(cr), proy: red(z.m), lo: red(z.lo), hi: red(z.hi), prob: red(pw, 2) }, { ...e.candidatos[1], crudo: red(100 - cr), proy: red(100 - z.m), lo: red(100 - z.hi), hi: red(100 - z.lo), prob: red(1 - pw, 2) }],
    departamentos: z.domestico.deptos.map(d => ({ ubigeo: d.ubigeo, contado: red(d.contado), proyectado: red(d.proyectado, 2), votos: Math.round(d.votos) })), exterior: z.exterior.paises.map(d => ({ ubigeo: d.ubigeo, contado: red(d.contado), proyectado: red(d.proyectado, 2), votos: Math.round(d.votos) })) };
}
const H = new Map();
/** Recorrido de Quipu y del modelo anterior en una elección cerrada (archivos generados, no toca la base de datos). */
function historial(id) {
  if (!H.has(id)) { const q = leerJson(`historico/quipu_${id}.json`), j = leerJson(`historico/proyecciones_v2_${id}.json`), v = new Map(); for (const f of j.filas) v.set(f[1], f);   // el último de cada % de actas
    H.set(id, { oficial: q.oficial, filas: q.filas, con_observadas: q.con_observadas, llamada: q.llamada, junio: { modelo: j.modelo, filas: [...v.values()].map(f => ({ time: f[0], pct_actas: f[1], crudo: f[2], proy: f[3], lo: f[4], hi: f[5] })) } }); }
  return H.get(id);
}
module.exports = { proyeccionActual, historial, aDos, MODELO, _reiniciar: () => S.clear() };
