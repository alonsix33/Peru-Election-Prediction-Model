/* Lo medido en lab/noches/resultados/ (CRITERIOS.md dice qué es cada examen). Si se corre uno nuevo, se cambia aquí y en ningún otro lugar. */
const segunda = { noches: 7000, fallas: 3, mismosRivales: 2339 };   // examen ZF. Con los mismos rivales de la final anterior no falló ninguna
const primera = { noches: 5000, fallas: 1, disparados: 3000 };      // exámenes W, Y1 y Y4. La falla fue en Y4, con el recolector perdiendo distritos
export const PRACTICAS = {
  reales: { noches: 3400, fallas: 6 },                              // votos de 2011, 2016, 2021 y 2026: exámenes ZA, ZB, ZC, ZE y ZI
  probabilidad: { de: 70, a: 80, gano: 94 },                        // examen ZF: entre los reportes en que daba de 70% a 80%, cuántas veces ganó (medir lo imprime)
  segunda, primera, noches: segunda.noches + primera.noches, fallas: segunda.fallas + primera.fallas,
};
