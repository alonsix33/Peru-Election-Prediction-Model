/* Lo medido en lab/noches/resultados/ (CRITERIOS.md dice qué es cada examen). Si se corre uno nuevo, se cambia aquí y en ningún otro lugar. */
const segunda = { noches: 7000, fallas: 8, mismosRivales: 2339 };   // examen F. Con los mismos rivales de la final anterior no falló ninguna
const primera = { noches: 3000, fallas: null };                     // examen J1: EN CURSO, completar antes de publicar
export const PRACTICAS = {
  reales: { noches: 3400, fallas: 8 },                              // votos de 2011, 2016, 2021 y 2026: exámenes A, B, C, E e I
  segunda, primera, noches: segunda.noches + primera.noches, fallas: segunda.fallas + primera.fallas,
};
