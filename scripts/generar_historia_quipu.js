#!/usr/bin/env node
'use strict';
/**
 * Lo que Quipu habría dicho en las elecciones de 2026, para la página. Correr si cambia el modelo.   [primera | segunda]
 * Las dos noches son las reales y completas, acta por acta, en el orden en que ONPE las publicó (lab/historico/README.md).
 * Quipu recorre todos los cortes; a la página se le manda uno de cada tantos, más el de la llamada.
 */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), N = require('../lab/noches/completa'), { decidir } = require('../backend/model/llamada'), { OFICIAL } = require('./pruebas/lib_cortes_r2_2026');
const DATOS = path.join(R, 'backend/data/historico'), PRUEBAS = path.join(R, 'frontend/src/pruebas/noches.json'), r = (x, d = 5) => +x.toFixed(d), iso = t => new Date(t).toISOString().slice(0, 19) + 'Z', que = process.argv[2], paso = p => (p < 90 ? 0.3 : 0.12);
/** Índices que se guardan: el primero, uno cada tantos puntos de actas, los obligados y el último. */
function ralear(P, fijos = []) { const o = []; let u = -9; P.forEach((p, i) => { if (i === P.length - 1 || fijos.includes(i) || p - u >= paso(p)) { o.push(i); u = p; } }); return o; }
const guarda = (f, o) => { const g = path.join(DATOS, f); fs.writeFileSync(g, JSON.stringify(o)); console.log(f, Math.round(fs.statSync(g).size / 1024), 'KB'); };

if (que !== 'primera') {
  const Q = require('../backend/model/quipu'), base = require('../backend/data/linea_base/r2_2026.json'), S = N.segunda(), oficiales = S.C.filter(c => c.p >= 0.5).length, C = N.sinSaltos(S.C, S.hora).filter(c => c.p >= 0.5), o = { modelo: 'Quipu 5.6', nota: `Recreado con ${oficiales} cortes nacionales de ONPE, la noche completa acta por acta. con_observadas suma las actas observadas visibles a esa hora.`, cortes: oficiales, oficial: OFICIAL, llamada: {} };
  for (const [k, clave, con] of [['filas', 'sin_observadas', false], ['con_observadas', 'con_observadas', true]]) {
    const m = Q.crear(base), e = {}, L = C.map(({ t, p }) => { const c = S.corte(t), z = m.proyectar(con ? c : { ...c, observadas: undefined }, e); return { time: iso(t), pct_actas: p, crudo: r(c.crudo), proy: r(z.m), lo: r(z.lo), hi: r(z.hi), prob: r(z.pw, 4), alerta: z.alerta, ...(con ? { observadas: Math.round(z.observadas) } : {}) }; });
    const d = decidir(L.map(x => ({ t: Date.parse(x.time), p: x.pct_actas, prob: x.prob, alerta: x.alerta }))); if (d.estado !== 'llamada' || d.lado !== 'A' || d.en_duda) throw new Error('la llamada de 2026 salió mal');
    const firme80 = L.findIndex((x, i) => L.slice(i).every(y => y.prob >= 0.8 && !y.alerta)); o.llamada[clave] = { captured_at: L[d.i].time, pct_actas: L[d.i].pct_actas }; o[k] = ralear(L.map(x => x.pct_actas), [d.i]).map(i => L[i]);
    console.log(clave, `| dentro del margen ${L.filter(x => x.lo <= OFICIAL.share && OFICIAL.share <= x.hi).length} de ${L.length} | error medio ${(L.reduce((a, x) => a + Math.abs(x.proy - OFICIAL.share), 0) / L.length).toFixed(3)} | llama ${N.lima(Date.parse(L[d.i].time))} con ${L[d.i].pct_actas}% | sobre 80% para siempre desde ${L[firme80].pct_actas}% | ${o[k].length} filas`);
  }
  guarda('quipu_r2_2026.json', o);
  // "Nuestras pruebas": en puntos de diferencia a favor de Keiko
  const T = JSON.parse(fs.readFileSync(PRUEBAS, 'utf8')); T['2026'] = { final: r(2 * OFICIAL.share - 100, 3), filas: o.con_observadas.map(x => [x.pct_actas, r(2 * x.crudo - 100, 3), r(2 * x.proy - 100, 3), r(x.hi - x.lo, 3), x.time]) }; fs.writeFileSync(PRUEBAS, JSON.stringify(T)); console.log('noches.json', T['2026'].filas.length, 'filas');
}
if (que !== 'segunda') {
  const { z, C, corte } = N.primera(), { filaPrimera } = require('../backend/services/quipu'), est = {}, L = []; let u = -9;
  // Con 36 candidatos cada corte toma unos 0.3 s: basta uno cada 0.3 puntos de actas o cada 3 horas
  C.forEach(({ t, p }, i) => { if (p < 0.5 || (i < C.length - 1 && p - u < 0.3 && L.length && t - Date.parse(L[L.length - 1].time) < 108e5)) return; u = p; const y = z.mod.proyectar(corte(t), est); if (y.status === 'ok') L.push({ time: iso(t), ...filaPrimera(p, y) }); });
  const D = [...new Set(L.flatMap(f => f.pasan))].map(k => ({ k, d: decidir(L.map(f => ({ t: Date.parse(f.time), p: f.pct_actas, prob: f.pasan.includes(k) ? 1 : 0.5, alerta: '' }))) })).filter(x => x.d.estado === 'llamada');
  const llamada = D.map(({ k, d }) => ({ codigo: k, firme: true, captured_at: L[d.i].time, pct_actas: L[d.i].pct_actas })), top = L[L.length - 1].candidatos.slice(0, 8).map(c => c.codigo), filas = ralear(L.map(f => f.pct_actas), D.map(x => x.d.i)).map(i => ({ ...L[i], candidatos: L[i].candidatos.filter(c => top.includes(c.codigo)) }));   // solo quienes terminaron arriba, desde el primer corte
  guarda('quipu_r1_2026.json', { modelo: 'Quipu 5.6', nota: `La noche completa del 12 de abril de 2026, acta por acta, en el orden en que ONPE la publicó. Quipu recorrió ${L.length} cortes.`, cortes: L.length, filas, llamada }); console.log(filas.length, 'filas', JSON.stringify(llamada));
}
