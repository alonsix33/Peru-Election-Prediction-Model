/* Lo medido en lab/noches/resultados/ (CRITERIOS.md dice qué es cada examen). Si se corre uno nuevo, se cambia aquí y en ningún otro lugar. */
const segunda = { noches: 7000, fallas: 1 };                        // examen ZF. La falla: terminó con 0.06 puntos y con un rival nuevo
const primera = { noches: 5000, fallas: 1, disparados: 3000 };      // exámenes W, Y1 y Y4. La falla fue en Y4, con el recolector perdiendo distritos
export const PRACTICAS = {
  reales: { noches: 3400, fallas: 3 },                              // votos de 2011, 2016, 2021 y 2026: exámenes ZA, ZB, ZC, ZE y ZI
  probabilidad: { de: 70, a: 80, gano: 94 },                        // examen ZF: entre los reportes en que daba de 70% a 80%, cuántas veces ganó, sin contar los reportes con alerta
  extremas: { noches: 5000, fallas: 186, anuladas: 121, acierta: 1609, espera: 3205 },   // examen AA: finales de menos de medio punto y, en 6 de cada 10, algo que casi nunca pasa. No se suman a las de arriba
  segunda, primera, noches: segunda.noches + primera.noches, fallas: segunda.fallas + primera.fallas,
};
