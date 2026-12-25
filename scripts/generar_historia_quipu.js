#!/usr/bin/env node
'use strict';
/**
 * Lo que Quipu habría dicho en las elecciones de 2026, para la página. Correr si cambia el modelo.
 * Segunda vuelta: los 127 cortes reales de ONPE. Primera vuelta: los votos reales de cada mesa; el orden en que llegaron no se
 * guardó, así que se usa el de la segunda vuelta.
 */
const fs = require('fs'), path = require('path'), Q = require('../backend/model/quipu'), base = require('../backend/data/linea_base/r2_2026.json'), { cortesConObservadas } = require('../lab/noches/observadas'), { OFICIAL } = require('./pruebas/lib_cortes_r2_2026'), { decidir } = require('../backend/model/llamada');
const C = cortesConObservadas(), r = (x, d = 3) => +x.toFixed(d), suma = (L, k) => L.reduce((s, x) => s + x[k], 0);
const corre = con => { const m = Q.crear(base), e = {}; return C.map(c => { const z = m.proyectar(con ? c : { ...c, observadas: undefined }, e), a = c.keiko_votos + suma(c.ext_breakdown, 'keiko_votos'), b = c.sanchez_votos + suma(c.ext_breakdown, 'sanchez_votos'); return { time: c.hora.replace('Z', ':00Z'), pct_actas: c.pct_actas, crudo: r(100 * a / (a + b)), proy: r(z.m), lo: r(z.lo), hi: r(z.hi), prob: r(z.pw, 4), alerta: z.alerta, ...(con ? { observadas: Math.round(z.observadas) } : {}) }; }); };
const f = path.join(__dirname, '../backend/data/historico/quipu_r2_2026.json'), o = { modelo: 'Quipu 5.6', nota: 'Recreado con los 127 cortes reales de ONPE. con_observadas suma las actas observadas visibles a esa hora.', oficial: OFICIAL, filas: corre(false), con_observadas: corre(true) };
const cuando = L => { const d = decidir(L.map(x => ({ t: +new Date(x.time), p: x.pct_actas, prob: x.prob, alerta: x.alerta }))); if (d.estado !== 'llamada' || d.lado !== 'A' || d.en_duda) throw new Error('la llamada de 2026 salió mal'); return { captured_at: L[d.i].time, pct_actas: L[d.i].pct_actas }; }; o.llamada = { sin_observadas: cuando(o.filas), con_observadas: cuando(o.con_observadas) }; console.log(o.llamada);
fs.writeFileSync(f, JSON.stringify(o)); console.log(f, o.filas.length, 'cortes', Math.round(fs.statSync(f).size / 1024), 'KB');
{
  const PV = require('../lab/noches/primera'), W = require('../lab/noches/mundo'), { filaPrimera } = require('../backend/services/quipu'), z = PV.mundo('2026'), { X } = z, est = {};
  let nv = 0; const orden = Float64Array.from({ length: X.n }, (_, i) => (z.val(i) ? (nv++, z.real[i]) : 99)), QS = [.045, .07, .1, .13, .17, .21, .25, .3, .35, .4, .45, .5, .55, .6, .65, .7, .75, .8, .84, .88, .9, .92, .93, .94, .95, .96, .97, .98, .985, .99, .995, 1];
  const filas = W.porOrden(orden, QS.map(q => q * nv / X.n)).map(sel => { const c = z.corte(sel); return { time: null, ...filaPrimera(r(c.pct_actas, 1), z.mod.proyectar(c, est)) }; });
  const llamada = [...new Set(filas.flatMap(f => f.pasan))].map(codigo => ({ codigo, d: decidir(filas.map(f => ({ t: 0, p: f.pct_actas, prob: f.pasan.includes(codigo) ? 1 : 0.5, alerta: '' }))) })).filter(x => x.d.estado === 'llamada').map(x => ({ codigo: x.codigo, firme: true, pct_actas: filas[x.d.i].pct_actas }));
  const g = path.join(__dirname, '../backend/data/historico/quipu_r1_2026.json'); fs.writeFileSync(g, JSON.stringify({ modelo: 'Quipu 5.6', nota: 'Votos reales por mesa, con el orden de llegada de la segunda vuelta.', filas, llamada })); console.log(g, filas.length, 'cortes', JSON.stringify(llamada));
}
