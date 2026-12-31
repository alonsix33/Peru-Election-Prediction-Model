'use strict';
/**
 * Único lugar donde se escriben nombres, códigos y fechas de cada elección.
 *
 * estado: 'cerrada' (resultado oficial), 'activa' (recibe cortes) o 'preparacion'.
 * anio: junta las dos vueltas para el botón de la página. en_vivo: Quipu proyectó esa noche (no fue recreada después).
 * candidatos: corto es como lo llama la gente. En la primera vuelta los nombres llegan de ONPE; aquí se pone solo a quien haya que
 * corregir (por ejemplo, { codigo: '35', nombre: 'Rafael López Aliaga', corto: 'López Aliaga' }).
 * color: el de su partido, verificado con su ficha, su logo o la prensa, y movido lo mínimo para que se lea y no se confunda con otro:
 *   Fuerza Popular          naranja, #e9511b en su logo. Un punto más oscuro, para que con daltonismo se distinga del verde de su rival
 *   Juntos por el Perú      verde, #5cbe12 en su logo. Tal cual
 *   Renovación Popular      celeste, #0b76a0 en su logo. Más claro, lejos del azul de Quipu
 *   Partido del Buen Gobierno  amarillo, #f9d502 (un sol rojo sobre fondo amarillo). Más oscuro, para que se vea sobre blanco
 *   Partido Cívico Obras    verde oscuro, #006100 en su logo. Tal cual
 * Llevan color los que alguna vez estuvieron entre los tres primeros; el resto va en gris. País para Todos también es amarillo (#ffcc00) y Ahora
 * Nación es rojo (#f80000): no se distinguirían de Buen Gobierno ni de Fuerza Popular.
 * El azul no se usa para candidatos: es el color de la proyección.
 * La elección que muestra la página es ELECCION_ACTIVA (variable de Railway) o, si no está, POR_DEFECTO.
 */
const POR_DEFECTO = 'r2_2026';

const ELECCIONES = {
  r2_2026: {
    tipo: 'segunda', nombre: 'Segunda vuelta 2026', anio: 2026, fecha: '2026-06-07', estado: 'cerrada',
    onpe: { sitio: 'https://resultadosegundavuelta.onpe.gob.pe', idEleccion: 10 },
    // El orden importa: el primero es el que Quipu proyecta (A) y el segundo su rival (B)
    candidatos: [
      { codigo: '8', nombre: 'Keiko Fujimori', corto: 'Keiko', partido: 'Fuerza Popular', color: '#dc4a0d' },
      { codigo: '10', nombre: 'Roberto Sánchez', corto: 'Sánchez', partido: 'Juntos por el Perú', color: '#5cbe12' },
    ],
    lineaBase: 'r2_2026', oficial: { 8: 9223396, 10: 9173755 }, tablaAntigua: true,   // sus cortes están en onpe_live_snapshots
  },
  r1_2026: {
    tipo: 'primera', nombre: 'Primera vuelta 2026', anio: 2026, fecha: '2026-04-12', estado: 'cerrada', onpe: { sitio: null, idEleccion: null },
    candidatos: [
      { codigo: '8', nombre: 'Keiko Fujimori', corto: 'Keiko', partido: 'Fuerza Popular', color: '#dc4a0d' },
      { codigo: '10', nombre: 'Roberto Sánchez', corto: 'Sánchez', partido: 'Juntos por el Perú', color: '#5cbe12' },
      { codigo: '35', nombre: 'Rafael López Aliaga', corto: 'López Aliaga', partido: 'Renovación Popular', color: '#1595c9' },
      { codigo: '16', nombre: 'Jorge Nieto', corto: 'Nieto', partido: 'Partido del Buen Gobierno', color: '#e8c400' },
      { codigo: '14', nombre: 'Ricardo Belmont', corto: 'Belmont', partido: 'Partido Cívico Obras', color: '#006100' },
      { codigo: '23', nombre: 'Carlos Álvarez', corto: 'Álvarez', partido: 'País para Todos' },
      { codigo: '2', nombre: 'Alfonso López Chau', corto: 'López Chau', partido: 'Ahora Nación' },
    ],
    oficial: { 8: 2877678, 10: 2015114, 35: 1993905, 16: 1837517, 14: 1698903 },   // los demás se suman de sus distritos
    catalogo: 'partidos_2026.json', lineaBase: 'ensayo_r1_2026',
  },
  r1_2031: {
    tipo: 'primera', nombre: 'Primera vuelta 2031', anio: 2031, en_vivo: true, fecha: null, estado: 'preparacion',   // la fecha sale con la convocatoria
    onpe: { sitio: null, idEleccion: null }, candidatos: [], lineaBase: 'r1_2031',        // los candidatos los trae el recolector
  },
  // Al conocerse los finalistas: node scripts/armar_linea_base.js r2_2031 ... y completar candidatos (ver docs/NOCHE_ELECTORAL.md)
  r2_2031: { tipo: 'segunda', nombre: 'Segunda vuelta 2031', anio: 2031, en_vivo: true, fecha: null, estado: 'preparacion', onpe: { sitio: null, idEleccion: null }, candidatos: [], lineaBase: 'r2_2031' },
};
// Ensayo general (scripts/noche/ensayo_noche.js): la noche del 7 de junio y la primera vuelta de 2026, como si fueran en vivo.
if (process.env.ENSAYO === '1') {
  ELECCIONES.ensayo_r2 = { ...ELECCIONES.r2_2026, nombre: 'ENSAYO segunda vuelta', estado: 'activa', tablaAntigua: false, oficial: null };
  ELECCIONES.ensayo_r1 = { ...ELECCIONES.r1_2031, nombre: 'ENSAYO primera vuelta', estado: 'activa', lineaBase: 'ensayo_r1_2026' };
}
function eleccion(id) {
  const k = id || process.env.ELECCION_ACTIVA || POR_DEFECTO, e = Object.prototype.hasOwnProperty.call(ELECCIONES, k) ? ELECCIONES[k] : null;
  if (!e) throw Object.assign(new Error(`Elección desconocida: ${k}`), { status: 404 }); return { id: k, ...e };
}
module.exports = { ELECCIONES, eleccion, POR_DEFECTO };
