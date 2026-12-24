#!/usr/bin/env node
'use strict';
/** Recorre los 127 cortes reales de la segunda vuelta 2026 con Quipu y guarda el resultado para la página. Correr si cambia el modelo. */
const fs = require('fs'), path = require('path'), Q = require('../backend/model/quipu'), base = require('../backend/data/linea_base/r2_2026.json'), { cortesConObservadas } = require('../lab/noches/observadas'), { OFICIAL } = require('./pruebas/lib_cortes_r2_2026');
const C = cortesConObservadas(), r = (x, d = 3) => +x.toFixed(d), suma = (L, k) => L.reduce((s, x) => s + x[k], 0);
const corre = con => { const m = Q.crear(base), e = {}; return C.map(c => { const z = m.proyectar(con ? c : { ...c, observadas: undefined }, e), a = c.keiko_votos + suma(c.ext_breakdown, 'keiko_votos'), b = c.sanchez_votos + suma(c.ext_breakdown, 'sanchez_votos'); return { time: c.hora.replace('Z', ':00Z'), pct_actas: c.pct_actas, crudo: r(100 * a / (a + b)), proy: r(z.m), lo: r(z.lo), hi: r(z.hi), prob: r(z.pw), llamable: z.llamable, ...(con ? { observadas: Math.round(z.observadas) } : {}) }; }); };
const f = path.join(__dirname, '../backend/data/historico/quipu_r2_2026.json'), o = { modelo: 'Quipu 5.6', nota: 'Recreado con los 127 cortes reales de ONPE. con_observadas suma las actas observadas visibles a esa hora.', oficial: OFICIAL, filas: corre(false), con_observadas: corre(true) };
fs.writeFileSync(f, JSON.stringify(o)); console.log(f, o.filas.length, 'cortes', Math.round(fs.statSync(f).size / 1024), 'KB');
