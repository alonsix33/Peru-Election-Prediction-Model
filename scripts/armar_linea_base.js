#!/usr/bin/env node
'use strict';
/**
 * Genera la línea base de una elección desde el archivo histórico.
 * Segunda vuelta:
 *   node scripts/armar_linea_base.js r2_2026 --primera r1_2026 --a 8 --b 10 --anterior r2_2021 --a_ant fp --b_ant perulibre
 * Primera vuelta (no hay que asignar candidatos: usa la geografía política anterior):
 *   node scripts/armar_linea_base.js r1_2031 --tipo primera --anterior r1_2026 --segunda r2_2026 --a_seg 8
 * Rival nuevo, sin --anterior: parte de la primera vuelta y esa noche aprende a dónde se van los votos de los que quedaron fuera (examen V).
 * Escribe backend/data/linea_base/<nombre>.json
 */
const fs = require('fs'), path = require('path'), { armarSegunda, armarPrimera } = require('../backend/model/lineaBase');
const [nombre, ...r] = process.argv.slice(2), q = {}; for (let i = 0; i < r.length; i += 2) q[r[i].replace(/^--/, '')] = r[i + 1];
const primera = q.tipo === 'primera'; delete q.tipo; if (!primera && !q.anterior) q.componentes = +(q.componentes ?? 5);
if (!nombre || (primera ? !q.anterior : !q.primera || !q.a || !q.b)) { console.error('Faltan datos. Los ejemplos están al inicio de este archivo.'); process.exit(1); }
const L = primera ? armarPrimera(q) : armarSegunda(q), f = path.join(__dirname, '../backend/data/linea_base', nombre + '.json'); fs.writeFileSync(f, JSON.stringify(L));
console.log(`${f}\n${L.descripcion}\n${L.distritos.length} distritos, ${L.paises.length} países, ${Math.round(L.distritos.reduce((s, d) => s + d.v, 0) + L.paises.reduce((s, d) => s + d.v, 0)).toLocaleString('es-PE')} votos esperados`);
if (!primera && q.anterior) { // ¿La final de referencia se parece a lo que ya dijo la primera vuelta de este año? Correlación por distrito, pesada por votos
  const D = L.distritos, W = D.reduce((s, d) => s + d.v, 0), m = k => D.reduce((s, d) => s + d.v * d[k], 0) / W, a = m('ref'), b = m('r1'), c = (i, x, j, y) => D.reduce((s, d) => s + d.v * (d[i] - x) * (d[j] - y), 0), r = c('ref', a, 'r1', b) / Math.sqrt(c('ref', a, 'ref', a) * c('r1', b, 'r1', b));
  console.log(`Parecido entre ${q.anterior} y ${q.primera}: ${r.toFixed(2)}. ${r >= 0.6 ? 'Se parecen.' : 'OJO, se parecen poco: si cambió un rival, genérala sin --anterior (docs/NOCHE_ELECTORAL.md).'}`);
}
