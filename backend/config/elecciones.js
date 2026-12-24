'use strict';
/**
 * Único lugar donde se escriben nombres, códigos y fechas de cada elección.
 *
 * estado: 'cerrada' (resultado oficial), 'activa' (recibe cortes) o 'preparacion'.
 * La elección que muestra la página es ELECCION_ACTIVA (variable de Railway) o, si no está, POR_DEFECTO.
 */
const POR_DEFECTO = 'r2_2026';

const ELECCIONES = {
  r2_2026: {
    tipo: 'segunda', nombre: 'Segunda vuelta 2026', fecha: '2026-06-07', estado: 'cerrada',
    onpe: { sitio: 'https://resultadosegundavuelta.onpe.gob.pe', idEleccion: 10 },
    // El orden importa: el primero es el que Quipu proyecta (A) y el segundo su rival (B)
    candidatos: [
      { codigo: '8', nombre: 'Keiko Fujimori', partido: 'Fuerza Popular', color: '#F97316' },
      { codigo: '10', nombre: 'Roberto Sánchez Palomino', partido: 'Juntos por el Perú', color: '#16A34A' },
    ],
    lineaBase: 'r2_2026', oficial: { 8: 9223396, 10: 9173755 }, tablaAntigua: true,   // sus cortes están en onpe_live_snapshots
  },
  r1_2031: {
    tipo: 'primera', nombre: 'Primera vuelta 2031', fecha: null, estado: 'preparacion',   // la fecha sale con la convocatoria
    onpe: { sitio: null, idEleccion: null }, candidatos: [], lineaBase: 'r1_2031',        // los candidatos los trae el recolector
  },
  // Al conocerse los finalistas: node scripts/armar_linea_base.js r2_2031 ... y completar candidatos (ver docs/NOCHE_ELECTORAL.md)
  r2_2031: { tipo: 'segunda', nombre: 'Segunda vuelta 2031', fecha: null, estado: 'preparacion', onpe: { sitio: null, idEleccion: null }, candidatos: [], lineaBase: 'r2_2031' },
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
