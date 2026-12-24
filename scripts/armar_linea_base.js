#!/usr/bin/env node
'use strict';
/**
 * Genera la línea base de una segunda vuelta desde el archivo histórico.
 *   node scripts/armar_linea_base.js r2_2026 --primera r1_2026 --a 8 --b 10 --anterior r2_2021 --a_ant fp --b_ant perulibre
 * Sin --anterior parte solo de la primera vuelta. Escribe backend/data/linea_base/<nombre>.json
 */
const fs = require('fs'), path = require('path'), { armarSegunda } = require('../backend/model/lineaBase');
const [nombre, ...r] = process.argv.slice(2), q = {}; for (let i = 0; i < r.length; i += 2) q[r[i].replace(/^--/, '')] = r[i + 1];
if (!nombre || !q.primera || !q.a || !q.b) { console.error('Uso: node scripts/armar_linea_base.js NOMBRE --primera r1_AÑO --a CODIGO --b CODIGO [--anterior r2_AÑO --a_ant CODIGO --b_ant CODIGO]'); process.exit(1); }
const L = armarSegunda(q), f = path.join(__dirname, '../backend/data/linea_base', nombre + '.json'); fs.writeFileSync(f, JSON.stringify(L));
console.log(`${f}\n${L.descripcion}\n${L.distritos.length} distritos, ${L.paises.length} países, ${Math.round(L.distritos.reduce((s, d) => s + d.v, 0) + L.paises.reduce((s, d) => s + d.v, 0)).toLocaleString('es-PE')} votos esperados`);
