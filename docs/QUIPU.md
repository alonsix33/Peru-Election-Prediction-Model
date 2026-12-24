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
| Llama la elección | 9 de junio, 7:06 a. m., 95.69% de actas | 8 de junio, 2:18 p. m., 94.27% |
| Resultado dentro del margen de 95% | 127 de 127 cortes | 124 de 127 |

## Cuándo llama
Una llamada pública no se deshace, así que se mide la **primera** vez que Quipu llama en la noche, no cada corte por separado. Llama cuando se cumple todo:

1. La probabilidad pasa de 99.5%, **ya corregida por el tipo de noche**.
2. Se sostiene, para el mismo candidato, mientras el conteo avanza al menos 1 punto (o 2 horas, en la cola).
3. Menos de 30% del voto está en departamentos sin contar, y hay detalle por distrito.

**El tipo de noche** (`backend/model/confianza.js`). El motor calcula su margen pensando en noches difíciles: en una ordenada exagera la duda 2 a 4 veces. Siete señales visibles en vivo dicen qué tan rara es esta noche (cuánto va contado, desorden entre departamentos, lo contado contra lo que falta, departamentos vacíos, distancia al historial, datos que contradicen al modelo y duda sobre el sesgo de llegada). Con eso se corrige la confianza, no la proyección.

**Qué tan temprano se puede llamar.** Mediana del porcentaje de actas, en la prueba a ciegas:

| Diferencia final entre candidatos | Noche como la del 7 de junio | Todo tipo de noches |
|---|---|---|
| Menos de 0.5 puntos | 97% | 98% |
| 0.5 a 1 | 88% | 92% |
| 1 a 2 | 60% | 80% |
| 2 a 4 | 20% | 48% |
| 4 a 8 | 8% | 26% |
| Más de 8 | 8% | 24% |

El 7 de junio, 8% fue a las 7:43 p. m. y 20% a las 8:18 p. m. Las tres últimas finales se definieron por 0.24 a 0.27 puntos: esas no se pueden llamar temprano.

**Cuánto cuesta apurarse.** Llamadas equivocadas en las mismas 1,200 noches ciegas:

| Regla | Equivocadas |
|---|---|
| Fija: 95%, sostenida | 3 |
| Dinámica: 98% | 8 |
| Dinámica: 99% | 2 |
| **Dinámica: 99.5% (la que se usa)** | **1** |
| Dinámica: 99.9% | 0, pero 4 a 8 puntos de actas más tarde en finales de 1 a 4 puntos |

La regla se eligió con unas noches (semilla 51) y se juzgó una sola vez con otras (semilla 2001). Antes se comprobó dejando fuera cada elección: el margen de 95% contuvo el resultado entre 92% y 99.7% de las veces en elecciones que no había visto al aprender.

La primera vuelta usa reglas fijas más prudentes (97.5%, sostenida).

## Lo que se probó
**Segundas vueltas recreadas**, primer reporte que publicó ONPE esa noche:

| Año | Actas | ONPE (Keiko) | Quipu, mediana de 120 órdenes | Final | Dentro del margen |
|---|---|---|---|---|---|
| 2016 | 36.1% | 49.4% | 50.4% ±1.2 | 49.88% | 86% de los órdenes |
| 2021 | 42.0% | 52.9% | 50.1% ±1.2 | 49.88% | 100% |
| 2026 (127 cortes reales) | 4.5% | 53.4% | 50.1% ±2.0 | 50.13% | sí |

En los cortes siguientes el resultado quedó dentro del margen en 99% o más de los órdenes, y no hubo ninguna llamada equivocada.

**Primeras vueltas recreadas**, 40 órdenes de llegada por año. Con qué frecuencia los dos primeros eran los que pasaron:

| Año | 25% de actas: conteo / Quipu | 50% | 90% | 98% | Llamadas equivocadas |
|---|---|---|---|---|---|
| 2016 | 95% / 100% | 98% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2021 | 45% / 100% | 68% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2026 | 18% / 10% | 23% / 18% | 23% / 25% | 45% / 100% | 0 |

En 2026 Quipu asegura a Keiko desde el inicio y trata el segundo lugar como empate: con 90% de actas le da 42% a Sánchez y 58% a López Aliaga; con 98%, 82% y 19%. No nombra a los dos hasta el final. En el ensayo general, sumando actas observadas con 97.5% contado, dio Sánchez 12.02% y López Aliaga 11.91%; terminaron en 12.03% y 11.90%.

**Exámenes con semillas nuevas:**

| Vuelta | Noches | Con llamada equivocada | Dentro del margen de 95% |
|---|---|---|---|
| Segunda, llamada dinámica (semilla 2001, 52 cortes por noche) | 1,200 | 1 | 97.7% de los cortes |
| Segunda, lectura prudente corte por corte (semilla 1003) | 1,500 | 2 | 99.2% |
| Primera (semilla 1002) | 900 | 0 | 99%, en la diferencia entre segundo y tercero |

Las 2 de la semilla 1003 ocurrieron al proyectar 2021 partiendo de 2016, cuando el rival de Keiko era otro; exigir que la llamada se sostenga las elimina. Un examen anterior (semilla 1001) también tuvo 2 de 1,500, por un hueco en los datos del exterior que ya se corrigió. En los exámenes el conteo de ONPE señalaba al perdedor en 3 de cada 10 cortes.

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
3. Volver a aprender el tipo de noche: `node lab/noches/llamada.js correr 1200 SEMILLA noches.json.gz` y `node lab/noches/calibrar.js aprender noches.json.gz`; después `examinar` con otra semilla.
4. Examen con **semillas nuevas**: `node lab/noches/examen.js 1500 SEMILLA` y `examen_primera.js 900 SEMILLA`. Con `GUARDAR=lab/noches/resultados/examen_segunda.json.gz` (o `examen_primera.json.gz`) el resultado queda para la página. Ajustar con unas y juzgar con otras.
5. `node scripts/generar_historia_quipu.js && node scripts/generar_datos_pagina.js`.
6. No agregar parches por escenario: si algo se rompe, buscar qué supuesto general está mal.
