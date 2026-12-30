#!/usr/bin/env node
'use strict';
/**
 * La elección inventada que se ve en "Nuestras pruebas" (frontend/src/en_vivo): las dos vueltas, reporte por reporte, ya calculadas.
 * Sale de los mismos servicios que atienden una noche real, así que muestra lo mismo que mostraría la página. Se corre si cambia el
 * modelo o la respuesta de /api/quipu:  node scripts/generar_en_vivo.js     (~15 s)
 *
 * Las semillas se eligieron para que se entienda la página, no para probar a Quipu: el conteo empieza con otro adelante y la
 * diferencia final permite anunciar antes de contar todo. Las pruebas son los exámenes de lab/noches/resultados.
 */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), { preparar } = require('./noche/noche_inventada'), quipu = require('../backend/services/quipu'), cortes = require('../backend/services/cortes'), base = require('./pruebas/lib_base_falsa'), { ELECCIONES } = require('../backend/config/elecciones');
const SEMILLAS = { primera: 9206, segunda: 9120 }, COMUN = { RITMO: 'desde el inicio', LLEGADA: 'como 2026', MAPA: 'normal' }, REPORTES = 28;
const USA = ['status', 'eleccion', 'nombre', 'tipo', 'vueltas', 'en_vivo', 'termino', 'pct_actas', 'llamada', 'lectura', 'pronto', 'candidatos', 'resto', 'regiones', 'por_contar', 'nombres'], corta = o => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)));
/** Lo que queda por contar, con números enteros: es la mitad del archivo y en pantalla no se ven decimales */
const enteros = q => q && JSON.parse(JSON.stringify(q, (k, v) => (typeof v === 'number' ? (v > 99 && v < 100 ? Math.min(99.9, +v.toFixed(1)) : +v.toFixed(v < 1 ? 1 : 0)) : v)));
(async () => {
  const N = preparar(SEMILLAS.primera, { primera: { ...COMUN, MARGEN: [1, 2] }, segunda: { ...COMUN, MARGEN: [2, 4], HISTORIA: 'mismos rivales' } }, SEMILLAS.segunda), db = base(); let colores;
  for (const id of ['r1_9999', 'r2_9999']) {
    if (id === 'r2_9999') ELECCIONES[id].candidatos.forEach((c, i) => { c.color = colores[i]; });   // cada quien conserva su color entre una vuelta y otra
    const L = N[id], ver = new Set(Array.from({ length: REPORTES }, (_, i) => Math.round(i * (L.length - 1) / (REPORTES - 1)))), pasos = [], poner = j => pasos.push({ ...Object.fromEntries(USA.filter(k => k in j).map(k => [k, k === 'por_contar' ? enteros(j[k]) : j[k]])), n: (j.history || []).length }); let t = Date.now() - 864e5, ult;
    poner(await quipu.proyeccionActual(db, id));
    for (const [k, c] of L.entries()) { t += 10 * 6e4; await cortes.guardar(db, { eleccion: id, captured_at: new Date(t).toISOString(), ...c }); if (ver.has(k)) poner(ult = await quipu.proyeccionActual(db, id)); }
    if (id === 'r1_9999') colores = N.P.x.real.slice(0, 2).map(k => ult.candidatos.find(c => c.codigo === k).color);
    const f = path.join(R, 'frontend/src/en_vivo', id.slice(0, 2) + '.json'), s = JSON.stringify(corta({ pasos, history: ult.history.map(({ time, ...h }) => h) })); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s);
    console.log(`${f}: ${pasos.length} momentos, ${Math.round(s.length / 1024)} KB`); let antes; for (const p of pasos) { if (p.lectura.titulo + p.lectura.detalle !== antes) console.log(`  ${Math.round(p.pct_actas)}% ${p.lectura.titulo} | ${p.lectura.detalle}`); antes = p.lectura.titulo + p.lectura.detalle; }
  }
})();
