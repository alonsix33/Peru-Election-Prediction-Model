# Quipu 5.6

Proyecta el resultado final mientras ONPE cuenta. Es determinista: con los mismos votos siempre da lo mismo.

## La idea
El conteo crudo engaña porque lo que llega primero no se parece a lo que falta. Quipu no promedia lo contado: calcula cada distrito por separado.

1. **Punto de partida.** Cómo votó cada distrito la última vez.
2. **Lo que cambió.** Con los distritos que ya reportan mide cuánto se movió el país, cada tipo de distrito, cada región, departamento y provincia. Eso se aplica a los que faltan, y cada nivel pesa según cuánta evidencia tiene.
3. **El sesgo de llegada.** Dentro de un distrito también llega antes un tipo de mesa. Eso solo se ve comparando cortes sucesivos, por eso Quipu necesita verlos en orden.
4. **La duda.** Crece si falta ver una región, si lo contado no se parece a lo que falta o si los datos contradicen al modelo.

Técnicamente: regresión jerárquica bayesiana lineal-gaussiana por distrito (`backend/model/quipu.js`), ~30 ms por corte.

## Primera vuelta
Mismo motor, usado de dos maneras (`backend/model/quipuPrimera.js`):
- **Por candidato**, contra todos los demás: da su porcentaje.
- **Por duelos** entre los que pelean el pase: mide la diferencia directamente, que es lo que decide.

Nadie sabe de antemano a quién heredará un candidato nuevo, así que no se asigna a mano. Cada distrito se describe con su geografía política (componentes principales del voto por partido en la elección anterior) y el modelo aprende esa noche cómo se reparte cada candidato sobre ese mapa.

## Actas observadas
Las actas que van al JEE no se suman al conteo por días, pero **ONPE ya muestra sus votos por mesa**. En la segunda vuelta de 2026 fueron 1,694: sumaban +48,514 votos netos para Keiko y al resolverse contaron +49,239. Quipu las usa si el recolector las manda.

Por eso no hace falta leer las 92,766 actas una por una. **Distrito por distrito durante la noche, y acta por acta solo las observadas.**

| Segunda vuelta 2026 | Sin observadas | Con observadas |
|---|---|---|
| Llama la elección | 14 de junio, 98.55% de actas | 8 de junio a las 10:26 p. m., 95.21% |
| Resultado dentro del margen | 127 de 127 cortes | 127 de 127 |

## Cuándo llama
`llamable` es verdadero si se cumplen las cinco: menos de 15% del voto en departamentos sin contar; detalle por distrito disponible; lo contado parecido a lo que falta; suficientes cortes para medir el sesgo (o 90% contado); y el margen completo a un lado del 50%.

## Lo que se probó
**Segundas vueltas recreadas**, primer reporte que publicó ONPE esa noche:

| Año | Actas | ONPE (Keiko) | Quipu, mediana de 120 órdenes | Final | Dentro del margen |
|---|---|---|---|---|---|
| 2016 | 36.1% | 49.4% | 50.4% ±1.8 | 49.88% | 86% de los órdenes |
| 2021 | 42.0% | 52.9% | 50.1% ±1.9 | 49.88% | 100% |
| 2026 (127 cortes reales) | 4.5% | 53.4% | 50.1% ±3.0 | 50.13% | sí |

En los cortes siguientes el resultado quedó siempre dentro del margen, y no hubo ninguna llamada equivocada.

**Primeras vueltas recreadas**, 40 órdenes de llegada por año. Con qué frecuencia los dos primeros eran los que pasaron:

| Año | 25% de actas: conteo / Quipu | 50% | 90% | 98% | Llamadas equivocadas |
|---|---|---|---|---|---|
| 2016 | 95% / 100% | 98% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2021 | 45% / 100% | 68% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2026 | 18% / 10% | 23% / 18% | 23% / 25% | 45% / 100% | 0 |

En 2026 Quipu asegura a Keiko desde el inicio y trata el segundo lugar como empate: con 90% de actas le da 42% a Sánchez y 58% a López Aliaga; con 98%, 82% y 19%. No nombra a los dos hasta el final. En el ensayo general, sumando actas observadas con 97.5% contado, dio Sánchez 12.02% y López Aliaga 11.91%; terminaron en 12.03% y 11.90%.

**Exámenes con semillas nuevas:**

| Vuelta | Noches | Con llamada equivocada | Dentro del margen de 95% | El conteo señalaba mal |
|---|---|---|---|---|
| Segunda (semilla 1003) | 1,500 | 2 | 99.2% de los cortes | 31% de los cortes |
| Primera (semilla 1002) | 900 | 0 | 99%, en la diferencia entre segundo y tercero | 37% a mitad del conteo |

Las 2 llamadas equivocadas ocurrieron al proyectar 2021 partiendo de 2016, cuando el rival de Keiko era otro. Un examen anterior (semilla 1001) también tuvo 2 de 1,500, por un hueco en los datos del exterior que ya se corrigió.

### Cómo leerlo
- **Los votos son reales, mesa por mesa. El orden de llegada de 2016, 2021 y la primera vuelta de 2026 no se conoce.** En las segundas vueltas se probaron 120 órdenes por año que pasan por las cifras que ONPE publicó esas noches. En las primeras se usó el orden del 7 de junio de 2026 con variaciones.
- En el examen, 6 de cada 10 noches tienen el resultado alterado al azar, y el orden de llegada va de lo normal a lo absurdo. Las semillas del examen no se usaron para ajustar.
- El modelo se ajustó con 2026 y algo de 2021. Al sumar 2016 y 2021 cambió un solo supuesto general: cuánto puede moverse el voto del exterior entre elecciones (de ±4 a ±10 puntos, y de ±4 a ±8 entre países).

## Límites
- **Tres elecciones reales, y Keiko está en las tres.** Una final sin ella es territorio nuevo. Lo más parecido que se pudo probar fue partir de 2016, donde el mapa era otro: más error al inicio y 2 llamadas equivocadas en 1,000 noches.
- Un segundo lugar decidido por 0.13 puntos, como el de 2026, no se puede llamar temprano. Ningún modelo honesto puede.
- Si se anulan actas en bloque, Quipu no lo anticipa: solo reserva 2% de los votos observados como duda.
- Los datos entran por un navegador abierto en la página de ONPE. Si ONPE cambia su página, hay que ajustar el recolector.

## Si se cambia el modelo
1. Editar `backend/model/quipu.js` y `lab/quipu/v32.py` a la vez. `cd lab/quipu && python3 paridad.py` regenera la referencia (necesita `data/real.pkl`, ver su README).
2. `cd backend && npm test`.
3. Examen con **semillas nuevas**: `node lab/noches/examen.js 1500 SEMILLA` y `examen_primera.js 900 SEMILLA`. Con `GUARDAR=lab/noches/resultados/examen_segunda.json.gz` (o `examen_primera.json.gz`) el resultado queda para la página. Ajustar con unas y juzgar con otras.
4. `node scripts/generar_historia_quipu.js && node scripts/generar_datos_pagina.js`.
5. No agregar parches por escenario: si algo se rompe, buscar qué supuesto general está mal.
