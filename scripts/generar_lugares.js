#!/usr/bin/env node
'use strict';
/** Nombres de regiones, provincias, distritos y países (código ONPE) → backend/data/lugares.json. Correr solo si ONPE crea un distrito. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), lee = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const MENOR = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e']), nombre = s => s.trim().toLowerCase().split(/\s+/).map((w, i) => (i && MENOR.has(w) ? w : w.replace(/(^|[(\-/.])\p{L}/gu, x => x.toUpperCase()))).join(' ');
// Países como los llama la gente (ONPE los escribe distinto)
const PAIS = { 'Estados Unidos de Ámerica': 'Estados Unidos', 'Republica de Corea': 'Corea del Sur', 'República Popular China': 'China', 'República Árabe de Egipto': 'Egipto', 'Gran Ducado de Luxemburgo': 'Luxemburgo', 'Principado de Andorra': 'Andorra' };
const O = {}, D = lee(process.argv[2] || 'frontend/public/r1_districts_flat.json'), P = lee('backend/data/junio_2026/r1_exterior.json').paises;
for (const x of Object.values(D)) { O[x.deptUbigeo.slice(0, 2)] = nombre(x.deptNombre); O[x.provUbigeo.slice(0, 4)] = nombre(x.provNombre); O[x.ubigeo] = nombre(x.nombre); }
for (const x of Object.values(P)) { const n = nombre(x.nombre); O[String(x.ubigeo)] = PAIS[n] || n; } O[90] = 'Extranjero';
const f = path.join(R, 'backend/data/lugares.json'); fs.writeFileSync(f, JSON.stringify(Object.fromEntries(Object.entries(O).sort((a, b) => (a[0] < b[0] ? -1 : 1))))); console.log(f, Object.keys(O).length, 'lugares', Math.round(fs.statSync(f).size / 1024), 'KB');
