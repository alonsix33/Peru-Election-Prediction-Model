#!/usr/bin/env node
'use strict';
/**
 * Una elección inventada, corriendo en vivo contra la página real. Candidatos, partidos, mapa y resultado son ficticios.
 * No toca ninguna base de datos ni a producción: todo vive en memoria.
 *
 *   node scripts/noche/noche_inventada.js [semilla] [segundos por corte]
 *   cd frontend && npm run dev        y abrir http://localhost:5173/?eleccion=r1_9999  (o r2_9999)
 *
 * A mitad de cada noche ONPE se queda sin publicar, como pasa de verdad. GET /control?corte=N adelanta hasta el corte N.
 */
const path = require('path'), R = path.join(__dirname, '..', '..'), I = require(R + '/lab/noches/inventadas'), W = require(R + '/lab/noches/mundo'), { ELECCIONES } = require(R + '/backend/config/elecciones'), cortes = require(R + '/backend/services/cortes'), express = require(R + '/backend/node_modules/express');
/* Nada de esto puede sonar a alguien real ni a una indirecta: ningún apellido de candidato o de presidente, ninguno que hable de una región o de un grupo
 * (el usuario pidió sacar "Serrano"), y partidos que son objetos: un nombre con verbo, camino, pueblo o causa siempre termina pareciéndose a uno real.
 * Los colores salen de PALETA (backend/services/quipu.js), lejos de los de los partidos peruanos. scripts/pruebas/servicio.js lo revisa. */
const NOMBRES = ['Ana', 'Bruno', 'Carla', 'Darío', 'Elsa', 'Fabio', 'Gala', 'Héctor', 'Irma', 'Joel', 'Karen', 'Lalo', 'Mara', 'Nilo', 'Olga', 'Paco', 'Rita', 'Saúl', 'Tina'], APELLIDOS = ['Marín', 'Robles', 'Ibarra', 'Lozano', 'Bernal', 'Ferrer', 'Lara', 'Varela', 'Ayala', 'Beltrán', 'Sandoval', 'Mena', 'Esteves', 'Lira', 'Quintana', 'Arroyo', 'Nogales', 'Vidal', 'Solano'];
const PARTIDOS = ['Partido del Faro', 'Partido de la Brújula', 'Partido del Puente', 'Partido del Reloj', 'Partido de la Cometa', 'Partido del Molino', 'Partido del Ancla', 'Partido de la Linterna', 'Partido del Trompo', 'Partido del Muelle'];
/** Nombres distintos para cada código: c1, c2, ... */
const quien = i => ({ nombre: `${NOMBRES[i % 19]} ${APELLIDOS[(i * 7 + 3) % 19]}`, partido: PARTIDOS[i % 10] + (i >= 10 ? ` ${Math.floor(i / 10) + 1}` : '') });

/** Todos los cortes de una noche, en el formato que manda el recolector. */
function noche(vuelta, semilla, fija) {
  const L = []; let base, dos = null;
  const x = I[vuelta](semilla, fija, z => { base = z.base; if (vuelta === 'segunda') dos = [z.a, z.b]; L.push(z); });
  const f = (M, ab) => M.map(d => ({ ubigeo: d.ubigeo, votos: ab ? { [ab[0]]: d.keiko_votos, [ab[1]]: d.sanchez_votos } : d.votos, ...(d.pct_actas != null ? { pct_actas: d.pct_actas } : {}) }));
  return { x, base, dos, cortes: L.map(({ corte: c }) => (vuelta === 'segunda' ? { pct_actas: c.pct_actas, distritos: f(c.district_breakdown, dos), provincias: f(c.province_breakdown, dos), departamentos: f(c.dept_breakdown, dos), paises: f(c.pais_breakdown, dos) } : { pct_actas: c.pct_actas, distritos: f(c.distritos), provincias: f(c.provincias), departamentos: f(c.departamentos), paises: f(c.paises) })) };
}
/** Como pasa de verdad: desde 96% casi todo lo que falta son actas observadas, que ONPE ya muestra pero todavía no suma. Una de cada diez no se ve. */
function conObservadas(L) {
  const fin = L[L.length - 1], lugares = [...fin.distritos, ...fin.paises], suma = v => { let s = 0; for (const k in v) s += v[k]; return s; }, POR_ACTA = 200, actas_total = Math.round(lugares.reduce((s, x) => s + suma(x.votos), 0) / POR_ACTA);
  return L.map(c => {
    if (c.pct_actas < 96 || c.pct_actas >= 100) return { ...c, actas_total }; const ya = new Map([...c.distritos, ...c.paises].map(x => [x.ubigeo, x.votos]));
    return { ...c, actas_total, observadas: lugares.flatMap((x, i) => { const a = ya.get(x.ubigeo) || {}, votos = {}; for (const k in x.votos) { const d = x.votos[k] - (a[k] || 0); if (d > 0) votos[k] = d; } const s = suma(votos); return s && i % 10 ? [{ ubigeo: x.ubigeo, votos, actas: Math.max(1, Math.round(s / POR_ACTA)) }] : []; }) };
  });
}
/** Registra las dos vueltas de un año ficticio en la configuración, solo en este proceso. Quienes pasan la primera son los de la segunda. */
function preparar(semilla, fija = {}, semilla2 = semilla) {
  const P = noche('primera', semilla, { CANDIDATOS: 38, RITMO: 'desde el inicio', MARGEN: [0.5, 1], ...fija.primera }), S = noche('segunda', semilla2, { RITMO: 'desde el inicio', MARGEN: [0.5, 1], ...fija.segunda }), cod = k => +k.slice(1) - 1, pasan = P.x.real.slice(0, 2).map(k => quien(cod(k)));
  ELECCIONES.r1_9999 = { tipo: 'primera', nombre: 'Primera vuelta inventada', anio: 9999, fecha: null, estado: 'activa', candidatos: [], base: P.base }; ELECCIONES.r2_9999 = { tipo: 'segunda', nombre: 'Segunda vuelta inventada', anio: 9999, fecha: null, estado: 'activa', candidatos: S.dos.map((k, i) => ({ codigo: k, ...pasan[i], corto: pasan[i].nombre.split(' ')[1] })), base: S.base };
  const nombres = {}, partidos = {}; for (let i = 0; i < 38; i++) { nombres['c' + (i + 1)] = quien(i).nombre; partidos['c' + (i + 1)] = quien(i).partido; }
  return { r1_9999: conObservadas(P.cortes).map(c => ({ ...c, nombres, partidos })), r2_9999: conObservadas(S.cortes), P, S };
}
module.exports = { noche, preparar, quien, APELLIDOS, PARTIDOS };

if (require.main === module) (async () => {
  const semilla = +process.argv[2] || 1, cada = (+process.argv[3] || 4) * 1e3, N = preparar(semilla), db = require('../pruebas/lib_base_falsa')(), app = express(), ids = ['r1_9999', 'r2_9999']; let k = 0;
  const total = Math.max(...ids.map(i => N[i].length)), mitad = Math.floor(total / 2), mandar = async () => { for (const id of ids) if (N[id][k]) await cortes.guardar(db, { eleccion: id, operador: 'inventada', captured_at: new Date().toISOString(), ...N[id][k] }); k++; };
  app.use((q, r, s) => { r.header('Access-Control-Allow-Origin', '*'); s(); }); app.get('/control', async (q, r) => { while (k < Math.min(+q.query.corte || 0, total)) await mandar(); r.json({ corte: k, total }); }); app.use('/api', require(R + '/backend/api/noche')(db));
  app.listen(+process.env.PORT || 3000, () => console.log(`Noche inventada ${semilla}: ${total} cortes, uno cada ${cada / 1e3} s. Se detiene un rato en el ${mitad}.`));
  if (cada > 0) setInterval(async () => { if (k < total && !(k === mitad && Math.random() < 0.9)) { await mandar(); console.log(`corte ${k} de ${total}`); } }, cada);
})();
