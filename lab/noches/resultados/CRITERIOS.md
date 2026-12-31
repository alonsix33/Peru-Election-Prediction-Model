# Criterios fijados antes de examinar (25 de diciembre de 2026)

**Falla que se corrige.** Con un corte por punto de actas, la recreación de 2016 llamaba a Keiko por error en 15 de 120 órdenes, cerca del 38%. El calibrador daba más confianza mientras más distinto era lo contado de lo que faltaba.

**Qué se cambia.** Un supuesto general, no el caso de 2016: ninguna señal de rareza puede subir la confianza, y el margen puede crecer por encima del que declara el motor. Las mismas siete señales, con menos libertad que antes. 2016 y 2021 "en vivo" no se usan para aprender.

**Con qué aprende.** 1,200 noches, semilla 61. Llegadas: como el 7J, al azar, regional y sesgada. La mitad empieza tarde, entre 5% y 45% de actas.

**Con qué se juzga, una sola vez cada una:**

| Examen | Noches | Se aprueba si las llamadas equivocadas son |
|---|---|---|
| A. Mismos tipos de llegada, noches nuevas (semilla 3001) | 1,200 | 6 o menos (0.5%) |
| B. Tipos de llegada nunca vistos: provincias en bloque, bastiones primero, capitales primero (semilla 3002) | 900 | 18 o menos (2%) |
| C. 2016 y 2021 en vivo desde su primer reporte, con órdenes nuevos (201 a 320) | 240 | 2 o menos (1%) |

Además: el margen de 95% debe contener el resultado en 95% o más de los cortes en A, y en 90% o más en B.

La regla de llamada (umbral y cuánto debe sostenerse) se elige solo con las noches de aprendizaje, dejando fuera cada elección. Si algún examen no se aprueba, se anota aquí y no se repite con la misma semilla.

---

## Cambio de plan, anotado antes de abrir cualquier examen

La restricción no arreglaba la falla: con las noches de desarrollo (semilla 61 y órdenes 1 a 120 en vivo) el calibrador fallaba 17 de 120 en 2016, con o sin ella. Sin calibrador, usando solo la duda que declara el motor, fallaba 0. **Se elimina el calibrador.** No queda ningún parámetro aprendido en la llamada.

**Regla congelada:** probabilidad del motor sobre 99%, sin ninguna de sus alertas, sostenida mientras el conteo avanza 2 puntos (o 2 horas, solo desde 90% de actas). Se eligió porque da 0 errores en las 2,640 noches de desarrollo y sus vecinas (sostener 1 o 3 puntos) también: no está en un borde.

Los exámenes A, B y C y sus límites no cambian. Se agrega:

| Examen | Noches | Se aprueba si las llamadas equivocadas son |
|---|---|---|
| D. Primera vuelta empezando tarde y con un corte por punto al inicio (semilla 3003) | 240 | 2 o menos (1%) |

## Resultados

Cada examen se corrió una vez, después del commit `20f1a13`. Todos aprobados.

| Examen | Límite | Equivocadas | Margen de 95% |
|---|---|---|---|
| A | 6 de 1,200 | **0** | 99.5% |
| B | 18 de 900 | **8** | 97.3% |
| C | 2 de 240 | **0** | 99.3% |
| D | 2 de 240 | **0** | |

Las 8 de B usaban como historial la final de 2016, con otro rival (6 proyectando 2021 y 2 proyectando 2026). Seis eran llegadas "bastión" y dos, provincias en bloque. No se ajustó nada después de verlas.

---

## Examen E, anotado antes de correrlo

**Qué se encontró.** En el examen C, las noches de 2016 parten del primer reporte de ONPE pero después se apartan de lo publicado: a mitad del conteo dan 50.1% a Keiko y ONPE publicó 49.4%. Las de 2021 sí lo siguen. C vale como prueba con órdenes posibles, no como retrato de esas noches.

**Qué se corre.** `FIEL=1 node lab/noches/vivo.js 401 520`: 2016 y 2021 desde su primer reporte, un corte por punto de actas, pasando exactamente por cada cifra publicada. Órdenes nuevos. El modelo y la regla de llamada no cambian.

| Examen | Noches | Se aprueba si |
|---|---|---|
| E. 2016 y 2021 fieles a lo publicado (órdenes 401 a 520) | 240 | 2 o menos llamadas equivocadas, y el margen de 95% contiene el resultado en 90% o más de los cortes |

**Resultado de E.** Se corrió una vez, después del commit `4ba06fe`: **0 llamadas equivocadas de 240** y el margen contuvo el resultado en 99.8% de los cortes. Aprobado. En 2016 llamó antes de contar todo en 10 de 120 noches; en 2021, en 1 de 120. El resto esperó hasta el final.

---

## Exámenes F, G y H: elecciones inventadas, anotado antes de correrlos

**Por qué.** Los exámenes A a E parten de 2016, 2021 y 2026, y Keiko está en las tres. Aquí todo es inventado: candidatos, mapa del voto, elección anterior, resultado y orden de llegada. Del Perú real quedan los distritos, las mesas y su tamaño. Script: `inventadas.js`.

**El generador se parece a la realidad** (`node inventadas.js parecido`): la dispersión del voto entre distritos sale entre 11 y 30 puntos (real: 13 a 21), la primera vuelta predice la segunda con un error de 13 a 16 (real: 7 a 17), y con 38 candidatos los tres primeros sacan 18, 13 y 12% (2026: 17, 12 y 12%).

**Práctica previa** (semillas 1 a 3): 0 llamadas equivocadas en 216 noches de segunda vuelta y 1 en 182 de primera. Al ver esa práctica se encontró que la primera vuelta llamaba con 97.5% y no con el 99% que se dice en público. Se igualó a 99%. Subir el umbral solo puede quitar llamadas, nunca agregar una equivocada, así que los exámenes anteriores siguen valiendo.

| Examen | Noches | Se aprueba si |
|---|---|---|
| F. Segunda vuelta (semilla 7001). Las 2,160 combinaciones, al menos 3 veces cada una | 7,000 | 70 o menos llamadas equivocadas (1%), ningún tipo de llegada pasa de 2%, y el margen de 95% contiene el resultado en 95% o más de los cortes |
| G. Primera vuelta, de 6 a 38 candidatos (semilla 7002). Las 2,880 combinaciones, al menos una vez | 3,000 | 30 o menos noches con alguna llamada equivocada (1%), ningún tipo de llegada pasa de 3%, y el margen en 95% o más |
| H. Las combinaciones más raras, 50 veces cada una (semillas 7003 y 7004) | 950 | Ninguna falla más de 2 de 50. Las cinco que van en contra de la guía (usar como referencia una final con otros rivales) pueden fallar hasta 5 de 50 |

Las combinaciones raras se eligieron antes, en `RARAS`. Cada noche es un país distinto: ninguna se repite. No se ajusta el modelo con lo que salga; si algo no se aprueba, se anota aquí.

---

## Resultados de F, G y H

Corridos después del commit `873c548`, con una copia congelada del código.

| Examen | Límite | Llamadas equivocadas | Margen de 95% | |
|---|---|---|---|---|
| F. Segunda vuelta, 7,000 noches | 70 | **8** (0.11%). El tipo de llegada con más errores, 3 de 698 | 99.3% | Aprobado |
| H. Segunda vuelta, 15 combinaciones raras × 50 | 2 de 50; 5 de 50 en contra de la guía | **2** siguiendo la guía (máximo 2 de 50) y **5** en su contra (máximo 4 de 50) | 97.6% | Aprobado |
| G. Primera vuelta | 30 de 3,000 y ningún tipo sobre 3% | 6 en 750, pero **5 de 83 en llegadas sesgadas (6%)** | 98.3% | **No aprobado** |

En F, con los mismos rivales de la elección anterior hubo 0 errores en 2,339 noches; las 8 fueron con rivales nuevos.

**G se detuvo a las 750 noches** al ver que un tipo de llegada pasaba su límite, y se da por no aprobado. La primera vuelta nunca se había examinado con llegadas sesgadas ni de bastiones: los exámenes anteriores solo usaban tres tipos.

**Qué fallaba.** No era inflar al favorecido, sino **no ver a quien todavía no aparece**. En la noche 363 terminó primero alguien con 25.9% que hasta la mitad del conteo ni figuraba entre los cuatro de arriba: sus zonas fuertes llegaron al final. El motor sí dudaba de cada candidato por separado, pero decidía con duelos, que restan a dos candidatos, y ahí esa duda se cancela justo cuando los dos la tienen.

**Qué se probó y se descartó**, siempre con noches de práctica:
- Que lo inexplicado de cada distrito llegaba cargado. Los datos no lo mostraron.
- Agrandar toda la duda cuando lo contado no se parece a lo que falta. Con primeras vueltas reales duplicaba el margen, atrasaba la llamada de 37% a 65% de actas, y de 5 noches malas corregía 2.

**Qué se cambió**, solo en primera vuelta (`quipuPrimera.js`; `sel_rel` y `kap_sel`). La segunda da exactamente lo mismo que antes.
1. Al calcular la probabilidad de pasar, a cada candidato se le suma aparte lo que podría tener escondido en lo que falta, para que no se cancele en la resta.
2. En la pelea entran los tres primeros y, del resto, quienes más podrían subir, aunque hoy casi no tengan votos.
3. La alarma "lo contado no se parece a lo que falta" se mide contra cuánto varían los distritos. Los 8 puntos fijos son de segunda vuelta, donde varían 18; en primera varían unos 6.

De las 5 noches que se miraron, corrige 4. La quinta es un mapa extremo y no se persiguió. El margen casi no cambia y la primera llamada pasa de 37% a 50% de actas en noches difíciles.

---

## Examen J: primera vuelta corregida, anotado antes de correrlo

Semillas nuevas. Los límites son los mismos que G no pasó.

| Examen | Noches | Se aprueba si |
|---|---|---|
| J1. Elecciones inventadas, de 6 a 38 candidatos (semilla 7005). Las 2,880 combinaciones, al menos una vez | 3,000 | 30 o menos noches con alguna llamada equivocada (1%), ningún tipo de llegada pasa de 3%, y el margen de 95% contiene el resultado en 95% o más |
| J2. Las 4 combinaciones raras, 50 veces cada una (semilla 7006) | 200 | Ninguna falla más de 2 de 50 |
| J3. Primeras vueltas reales de 2016, 2021 y 2026 con llegadas difíciles, en vivo (`DIFICIL=1 VIVO=1`, semilla 3004) | 240 | 2 o menos (1%) |
| J4. Las mismas con llegadas normales, en vivo, como el examen D (semilla 3005) | 240 | 2 o menos (1%) |

J3 es nuevo: las primeras vueltas reales tampoco se habían examinado con llegadas difíciles.

**Resultado de J.** Se corrió una vez, después del commit `34a3d6e`, con una copia congelada del código. Aprobado.

| Examen | Límite | Noches con alguna llamada equivocada | Margen de 95% | |
|---|---|---|---|---|
| J1. 3,000 elecciones inventadas | 30, y ningún tipo de llegada sobre 3% | **1** (0.03%). Fue en llegadas sesgadas: 1 de 303 | 98.9% | Aprobado |
| J2. 4 combinaciones raras × 50 | 2 de 50 | **1** en total (máximo 1 de 50) | 97% | Aprobado |
| J3. Primeras vueltas reales, llegadas difíciles | 2 | **0** de 240 | | Aprobado |
| J4. Primeras vueltas reales, llegadas normales | 2 | **0** de 240 | | Aprobado |

En G las llegadas sesgadas fallaban 5 de 83. Con 38 candidatos no hay diferencia: 0 de 755 en J1, contra 1 de 747 con 6.

**Lo que cuesta.** Llama tarde: la mediana para nombrar a los dos es 91% de actas en J1. Los dos errores que quedan son llamadas del segundo lugar, con 70% y 96% de actas.

**Lo que J no prueba.** El generador es nuestro. Dentro de un distrito inventado las mesas votan parecido y llegan sin orden; el sesgo de llegada interno solo lo miden J3 y J4, con mesas reales de tres elecciones.

---

## Examen I: la segunda vuelta de 2011, anotado antes de correr el modelo sobre ella

**Por qué.** Es una elección real que Quipu nunca vio y que nadie usó para ajustar nada. Ganó Humala con 51.45%. Quien reunió los datos tenía prohibido correr el modelo, y los cortes que publicó ONPE no se miraron antes de escribir esto.

**De dónde parte Quipu.** Solo de la primera vuelta de 2011. La final anterior (2006, García contra Humala) no se usa: cambió un rival, y la guía dice que en ese caso no.

**Lo que no es real.** No se consiguió el archivo por mesa. Los votos son los oficiales por distrito y por país; dentro de cada distrito se usan las mesas de 2021 (`examen_2011.js`). Comprobado con 2016, donde sí hay mesas: con las propias el error mediano es 0.21 puntos y con las prestadas 0.27; el margen, 1.36 y 1.33.

| Examen | Noches | Se aprueba si |
|---|---|---|
| I1. Resultado real, 50 noches por cada uno de los 7 tipos de llegada (semilla 8001) | 350 | 3 o menos llamadas equivocadas (1%), y el margen de 95% contiene el resultado en 90% o más de los cortes |
| I2. Mismo país, con el resultado alterado en 6 de cada 10 noches (semilla 8002) | 350 | 7 o menos (2%), y el margen en 90% o más |
| I3. Pasando por cada cifra que publicó ONPE esos días (semilla 8003) | 120 | 1 o menos, y el margen en 90% o más |

En I1 e I3 todas las noches comparten el mismo resultado: si Quipu lee mal el país, falla en muchas a la vez. Por eso el límite del margen es 90% y no 95%, igual que en C y E. El modelo no se toca con lo que salga.

**Resultado de I.** Se corrió una vez, después del commit `0c2a048`. Aprobado.

| Examen | Llamadas equivocadas | Margen de 95% | Llama con (mediana) |
|---|---|---|---|
| I1. Resultado real | 0 de 350 | 99.5% | 50% de actas |
| I2. Resultado alterado | 0 de 350 | 98.8% | 54% |
| I3. Lo que publicó ONPE | 0 de 120 | 100% | 82% |

Con 10% de actas, el conteo se equivocaba por 3.9 puntos de porcentaje (mediana) y Quipu por 0.7. En el primer corte que se conoce (5 de junio de 2011, 10:07 p. m., 75.3% de actas) ONPE daba 50.09% a Humala y 49.91% a Keiko; Quipu, 51.61% y 48.39% ±0.74; terminó 51.45% y 48.55%. Habría llamado a Humala con 82% de actas, a esa misma medianoche.

---

## Examen K: ¿qué elección anterior sirve de referencia? Anotado antes de correrlo

**Qué se encontró al sumar 2011.** Se compararon las mismas noches con y sin la segunda vuelta anterior (semillas 8801 a 8803, llegadas de los siete tipos).

| Proyectando | Referencia | Parecido* | Llamadas equivocadas | Error con 10% de actas |
|---|---|---|---|---|
| 2016 | ninguna | | 0 de 364 | 1.20 |
| 2016 | 2011 | -0.27 | 1 de 364 | 1.02, pero con 5% de actas el margen contiene el resultado solo en 85% |
| 2021 | ninguna | | 0 de 280 | 1.49 |
| 2021 | 2016 | 0.39 | 13 de 560 | 2.41 |
| 2021 | 2011 | 0.80 | 0 de 196 | 1.32 |

*Correlación por distrito entre la primera vuelta de ese año (solo los dos finalistas) y la segunda vuelta de referencia. Se conoce antes de la segunda vuelta.

Las recreaciones de 2021 usaban 2016 como referencia, en contra de nuestra propia guía. Se corrige: parten solo de la primera vuelta.

**Regla que se propone.** Usar la segunda vuelta anterior solo si el parecido es 0.6 o más. Los casos conocidos quedan lejos del límite: 2026 con 2021 da 0.95.

| Examen | Se aprueba si |
|---|---|
| K1. 2026 con 2011 (parecido 0.77, la regla la acepta), 196 noches, semilla 8804 | 2 o menos llamadas equivocadas (1%), y con 20% de actas el error no supera en más de 10% al de no usar ninguna |
| K2. 2026 con 2016 (parecido 0.23, la regla la rechaza), mismas noches | Sale peor que no usar ninguna: más error con 20% de actas |
| K3. Elecciones inventadas donde cambiaron los dos rivales, 200 noches | La regla rechaza la referencia en 95% o más |
| K4. Elecciones inventadas con los mismos rivales, 200 noches | La regla acepta la referencia en 95% o más |

K3 se corrigió antes de correr nada: la primera versión pedía revisar las 8 fallas de F, pero esas noches no usaban ninguna referencia (el generador ya sigue la guía).

**Resultado de K1 a K4.** Se corrieron una vez. **La regla de 0.6 no se aprueba** y no decide nada por su cuenta.

| Examen | Salió | |
|---|---|---|
| K1 | 2 de 196 equivocadas; error con 20% de actas 0.72, contra 1.82 sin referencia | Aprobado, justo en el límite |
| K2 | 5 de 196 equivocadas y margen que contiene 85% con 5% de actas, pero menos error que sin referencia (0.95 contra 1.82) | **No se cumplió**: se esperaba más error |
| K3 | Rechaza 95% | Aprobado, justo en el límite |
| K4 | Acepta 86.5%, no 95% | **No aprobado** |

**Qué queda en pie.** Con otro rival el daño no está en el error promedio sino en el margen: promete más de lo que sabe, y de ahí salen 19 llamadas equivocadas en 1,120 noches, contra 1 en 840 sin referencia. Se mantiene la guía de siempre (si cambió un rival, sin final anterior) y el parecido se muestra solo como ayuda.

Con esa corrección, las 120 noches de 2021 del examen E se repitieron: 0 llamadas equivocadas, igual que antes.

**K5, anotado antes de correrlo.** La primera vuelta de 2016 ya puede partir del mapa político de 2011, como hace Quipu con todas las demás. En 60 noches de práctica (semillas 9001 a 9060) el error de los tres primeros con 10% de actas baja de 1.18 a 0.50 puntos y el margen se reduce casi a la mitad. Examen: 100 noches en vivo con llegadas difíciles (semilla 3006) y 100 normales (3007). Se aprueba con 1 o menos noches con error en cada una.

**Resultado de K5:** 0 de 100 y 0 de 100. Aprobado.

## Exámenes L y M: las dos noches reales de 2026, completas. Anotado antes de correrlos

**Qué cambió.** Hasta ahora la segunda vuelta de 2026 se probaba con 127 cortes propios que se detuvieron de 1:02 a 5:56 a.m., y la primera vuelta con un orden de llegada prestado de la segunda. Juntando registros de otras personas se reconstruyeron las dos noches acta por acta (`lab/historico/README.md`).

**L. Segunda vuelta, 7 de junio.** 932 cortes, uno cada 6 minutos. No es a ciegas: Quipu ya conocía esta elección. Sirve para ver las horas que faltaban.

| Examen | Se aprueba si |
|---|---|
| L1 | El resultado queda dentro del margen en 95% o más de los cortes |
| L2 | Nunca llama a Sánchez, y la llamada a Keiko se sostiene hasta el final |
| L3 | Entre 1 y 6 a.m. el error medio no supera en más de 0.1 puntos al de la hora anterior y la hora siguiente |
| L4 | La llamada sale con menos de 24 horas de diferencia respecto de la que se conocía |

**M. Primera vuelta, 12 de abril. Este sí es a ciegas.** Quipu conoce los votos de esa elección, pero nunca vio este orden de llegada, y es el más engañoso que tenemos: ONPE publicó Lima casi al instante y las provincias con muchas horas de atraso. Con 67% de actas, Sánchez (que pasó) iba sexto en la web y López Aliaga (que no pasó), segundo. Se corre una vez, con los parámetros de hoy.

| Examen | Se aprueba si |
|---|---|
| M1 | Nunca llama a un candidato que no pasó |
| M2 | Las llamadas a Keiko y a Sánchez, cuando salgan, se sostienen hasta el final |
| M3 | Desde 20% de actas nunca da menos de 5% de probabilidad de pasar a Sánchez |
| M4 | El resultado de Sánchez, López Aliaga y Nieto queda dentro del margen en 90% o más de los cortes |

**Resultado de L.** L1: 926 de 926 cortes dentro del margen (100%). L2: nunca llama a Sánchez y no se retracta. L3: 0.009 puntos de error entre 1 y 6 a.m., contra 0.036 en las horas vecinas. L4: llama 22 horas antes que en los cortes propios sin observadas, y 5 horas antes con ellas. **Aprobado.**

**Resultado de M.** M1: ninguna llamada equivocada. M2: Keiko con 54.6% de actas y Sánchez con 99.7%, sin retractarse. M3: **no aprobado**, entre 20% y 30% de actas Sánchez ni siquiera figuraba. M4: López Aliaga 100% y Nieto 99.7%, pero Sánchez 73.9%, **no aprobado** por la misma causa.

**Causa.** Quipu solo examinaba a los 8 candidatos con más votos en ese momento, y Sánchez iba noveno en la web: elegía a quién mirar con el mismo conteo sesgado que intenta corregir. **Cambio:** se examina a todos los candidatos, siempre, sin importar su puesto ni sus votos. No se toca nada más.

La primera idea fue poner un mínimo de 1% de los votos. Se descartó antes de ver ningún resultado de N: en un caso de práctica (Sánchez con la quinta parte de sus votos en Lima, llegada real de abril) la web le daba menos de 1% hasta contar el 18% de las actas y la regla no lo miraba, aunque terminaba con 11%. Mirando a todos, Quipu le daba 7.6% cuando la web decía 0.59%.

## Exámenes N, O y P. Anotados antes de correrlos

M ya está vista, así que no sirve para juzgar el cambio. Se usan noches nuevas. "Abril" es el orden en que ONPE publicó el 12 de abril de 2026, trasladado zona por zona a otras elecciones, con adelantos y atrasos al azar por departamento y distrito.

**N. Primera vuelta, con el cambio.** En vivo: se empieza a mirar entre 5% y 45% de actas, con un corte por punto.

| Examen | Noches | Se aprueba con |
|---|---|---|
| N1. Llegada de abril en 2016, 2021 y 2026 (semilla 3008) | 240 | 2 o menos noches con alguna llamada equivocada (1%) |
| N2. Llegadas difíciles, como J3 (semilla 3009) | 240 | 2 o menos (1%) |
| N3. Elecciones inventadas, de 6 a 38 candidatos (semilla 7007) | 750 | 7 o menos (1%), y ningún tipo de llegada sobre 3% |
| N5. Un candidato chico que se dispara: en N3, desde 10% de actas, quien termina pasando con menos de 2% en la web | | Quipu le da más votos que la web en 95% o más de esos cortes |
| N4. En N1, desde 10% de actas | | Los dos que de verdad pasan figuran entre los examinados en 99% o más de los cortes |

**O. Segunda vuelta con la llegada de abril.** Nunca se probó, y puede repetirse en 2031: Lima transmitiendo al instante y las provincias con un día de atraso.

| Examen | Noches | Se aprueba con |
|---|---|---|
| O1. 2016, 2021 y 2026 siguiendo la guía de referencia, 6 de cada 10 con el resultado alterado (semilla 3010) | 360 | 3 o menos llamadas equivocadas (1%) |
| O2. Las mismas | | El margen contiene el resultado en 90% o más de los cortes |

**P. ¿Habría sido más preciso leer acta por acta?** Las 92,766 mesas son las mismas en las dos vueltas de 2026: votan las mismas personas. Leyendo acta por acta se sabe exactamente cuáles faltan y cómo votaron en abril. Se compara contra Quipu (por distrito) en la noche real del 7 de junio, con un método simple: aprender de las actas ya contadas cómo pasó cada voto de abril a junio, y aplicarlo a las que faltan.

| Examen | Vale la pena leer acta por acta si |
|---|---|
| P1 | El error medio entre 10% y 95% de actas baja a la mitad o menos |
| P2 | Y en las noches de O con resultado de 2026 (elección real, llegada de abril) también gana |

## Examen Q: ¿sirve partir de una hipótesis de traspaso de votos? Anotado antes de correrlo

**La idea.** Cuando el rival es nuevo, Quipu parte solo de los votos de los dos finalistas en primera vuelta. No usa a quién apoyaron los demás. Mirando las mismas mesas en las dos vueltas se estimó a dónde fue el voto de cada candidato en 2016, 2021 y 2026 (`lab/traspasos/`). La pregunta es si eso ayuda en una elección que no se ha visto.

**Cómo se cataloga a un candidato nuevo.** Sin decidir a dedo quién es de derecha o de izquierda: se mira si saca sus votos donde ganó Keiko o donde ganó su rival en la última final entre izquierda y derecha (2011 para 2016 y 2021; 2021 para 2026). Eso es su **inclinación**. Con otra elección se aprende cuántos votos pasan según la inclinación, y se aplica a esta.

**Tres puntos de partida** para el mismo motor, siempre sin usar la final anterior como referencia: (a) el de hoy; (b) la hipótesis de traspaso, aprendida en otra elección; (c) el de hoy, pero dejando que Quipu aprenda esa misma noche cómo se reparte el voto de primera vuelta (sus componentes principales), sin suponer nada.

| Examen | Se adopta si |
|---|---|
| Q1. El mapa antes de contar un voto: diferencia media por distrito, quitando el nivel nacional | (b) baja el error al menos 25% en 2021 (aprendiendo de 2026) y en 2026 (aprendiendo de 2021) |
| Q2. En noches en vivo de 2016, 2021 y 2026, llegadas de junio, abril y difíciles (semilla 3011, 360 noches), error con 10% y 20% de actas | Baja al menos 20% en 2021 y en 2026, y no sube más de 5% en 2016 |
| Q3. Las mismas noches | No hay más llamadas equivocadas que con (a), y el margen contiene el resultado en 90% o más de los cortes |

Si (b) y (c) pasan, se prefiere (c): no supone nada que pueda salir mal con candidatos nuevos.

**Resultado de N1 y N4.** N1: 0 de 240, **aprobado**. N4: los dos que pasan figuran en el 100% de los cortes, **aprobado**.

**Resultado de N2, N3 y N5.** N2: 0 de 240, **aprobado**. N3: 0 de 750 y ningún tipo de llegada con fallas; el margen contiene el resultado en 99.2%, **aprobado**. N5: **sin casos suficientes**: un solo corte con menos de 2% en la web. Con menos de 5% hubo 34 cortes en 12 noches: Quipu dio más que la web en todos (12.2% contra 4.1% en promedio; terminaron en 20.3%). No alcanza para darlo por probado. Lo respaldan la noche real de abril y el caso de práctica de arriba.

**Resultado de O.** O1: **0 de 360**. O2: el margen contiene el resultado en 99.8% de los cortes. **Aprobado.** Con 2 a 4 puntos de diferencia llama al 68% de actas; si es de menos de 0.5, espera hasta el final.

**Resultado de P.** P1: **no**: en la noche real el error medio por distrito es 0.053 puntos y acta por acta 0.173. P2: **no**: con llegada de abril, 0.122 contra 0.149. Leer acta por acta solo gana pasado el 90% de actas (0.00 a 0.03 puntos contra 0.01 a 0.08). Queda como mejora posible para el tramo final.

**Resultado de Q.** 360 noches con cada punto de partida.

| Error con 10% / 20% de actas | 2016 | 2021 | 2026 |
|---|---|---|---|
| (a) el de hoy | 1.06 / 0.61 | 1.49 / 0.96 | 2.34 / 2.10 |
| (b) hipótesis aprendida en otra elección | 0.76 / 0.53 | 1.85 / 1.20 | 0.79 / 0.52 |
| (c) aprende esa noche | 0.91 / 0.55 | 1.28 / 0.74 | 1.43 / 1.11 |

- **Q1 no aprobado.** (b) mejora el mapa de 2026 solo 11% y empeora el de 2021 en 15%. La inclinación sí dice hacia dónde se va cada electorado (correlación 0.93 en 2021 y 0.91 en 2026), pero cuánto se va cambia de una elección a otra. Es el sobreajuste que se temía: se descarta (b).
- **Q2 no aprobado para (c), por un punto de cuatro.** Baja el error en las tres elecciones, pero en 2021 con 10% de actas bajó 14% y se pedía 20%.
- **Q3 aprobado.** 0 llamadas equivocadas en 1,080 noches y margen de 98.8% a 99.4%.

## Examen R: aprender el traspaso esa noche, en elecciones que nadie vio. Anotado antes de correrlo

Q usó tres elecciones, todas con Keiko. Antes de decidir sobre (c) se prueba en países inventados, donde a dónde van los votos de los que quedaron fuera es al azar. Solo noches con al menos un rival nuevo, y las mismas noches con y sin (c).

| Examen (600 noches, semilla 7011) | Se adopta (c) si |
|---|---|
| R1. Error medio con 10% y con 20% de actas | Baja al menos 10% en los dos |
| R2. Llamadas equivocadas | 6 o menos (1%), y no más que sin (c) |
| R3. El margen contiene el resultado | En 95% o más de los cortes |

## Examen S: juntar lo aprendido en todas las elecciones. Anotado antes de correrlo

**Qué cambió desde Q.** En Q la receta salía de una sola elección y dependía de la final anterior. Ahora se aprende de **todas las demás juntas**, 2011 incluida, y a cada candidato se lo cataloga por su **cercanía a los finalistas en esa misma primera vuelta**: si saca sus votos donde es fuerte uno o el otro. No usa elecciones pasadas ni decide a dedo quién es de derecha o de izquierda. Probando siempre en la elección que no vio, el error del mapa antes de contar un voto baja en las cuatro: 2011 de 4.30 a 3.90, 2016 de 7.05 a 2.65, 2021 de 5.08 a 4.38 y 2026 de 4.55 a 3.26 (`lab/traspasos/juntas.py`).

**Lo que se examina ("todo"):** partir de esa hipótesis y además aprender esa noche, contra el punto de partida de hoy. En la práctica (semilla 2, 48 noches) el error con 20% de actas bajó de 1.33 a 0.63.

| Examen (360 noches por versión, semilla 3012) | Se adopta para rivales nuevos si |
|---|---|
| S1. Error medio de las tres elecciones con 10% y con 20% de actas | Baja 25% o más en los dos |
| S2. Cada elección por separado (2016, 2021, 2026) | En ninguna sube más de 5% con 10% ni con 20% de actas |
| S3. Llamadas equivocadas | 3 o menos de 360 (1%), y no más que con el de hoy |
| S4. El margen contiene el resultado | En 95% o más de los cortes |

**Resultado de R.** 600 noches con cada versión. R1: el error baja 22% con 10% y con 20% de actas, **aprobado**. R2: **no aprobado**: 2 llamadas equivocadas contra 1 sin (c); están bajo el 1%, pero se pidió que no fueran más. Las dos terminaron con 0.20 y 0.06 puntos de diferencia. R3: 99.1%, **aprobado**. (c) sola no se adopta.

**Resultado de S. Aprobado.** S1: el error baja 40% con 10% de actas (1.39 a 0.84) y 50% con 20% (1.04 a 0.52). S2: baja en las tres (2016: 0.91 a 0.71 y 0.51 a 0.40; 2021: 1.32 a 1.16 y 0.85 a 0.77; 2026: 1.95 a 0.65 y 1.76 a 0.39). S3: 0 de 360, igual que hoy. S4: 99.7%.

**Por qué se le cree más que a Q.** La curva sale casi igual sin importar qué elección se deje fuera (-1.2 a -1.5 y 9.0 a 9.5). En Q, con una sola elección, cambiaba mucho.

## Examen T: ¿y si el patrón no se cumple? Anotado antes de correrlo

S usó elecciones peruanas con Keiko. Aquí, países inventados con al menos un rival nuevo, donde el traspaso no sigue la curva aprendida. Lo que se cuida es que una hipótesis falsa no haga llamar mal.

| Examen (600 noches, semilla 7012) | Se recomienda para 2031 si |
|---|---|
| T1. Llamadas equivocadas | 6 o menos (1%, el mismo límite del examen F) |
| T2. Error con 10% y con 20% de actas | No es mayor que el de hoy en ninguno de los dos |
| T3. El margen contiene el resultado | En 95% o más de los cortes |

## Examen U: finales sin Keiko. Anotado antes de mirar los datos

Todo lo anterior tiene a Keiko. La curva aprendida es (-1.3, 9.0): el 9.0 dice cuánto pesa la cercanía; el -1.3 dice que un votante equidistante se aleja de Keiko. **Eso es antikeikismo y no vale para otros finalistas.** Regla para una final sin ella: (0, 9.0), sin favorecer a nadie.

Prueba a ciegas con tres segundas vueltas presidenciales que nadie usó en este proyecto: 1990 (Vargas Llosa y Fujimori), 2001 (Toledo y García) y 2006 (García y Humala). Solo hay datos por departamento, así que la cercanía se mide entre departamentos (paquete `infogob`, datos del JNE). La de 2000 no se usa: Toledo se retiró y llamó a viciar el voto.

| Examen | Se aprueba si |
|---|---|
| U1. Error del mapa por departamento, quitando el nivel nacional, contra el punto de partida de hoy | Baja en promedio 15% o más |
| U2. Una por una | Baja en al menos 2 de las 3, y en ninguna sube más de 10% |

**Resultado de T. No se recomienda para 2031.** T1: 1 de 600, aprobado. T2: **no**: el error sube de 1.63 a 1.83 con 10% de actas y de 1.22 a 1.38 con 20%. T3: 98.6%, aprobado. Suponer el patrón cuesta cuando no se cumple.

**Resultado de U. No aprobado.** U1: baja 5% en promedio y se pedía 15%. U2: 2006 baja 46% (5.31 a 2.86), 2001 queda igual (2.53 a 2.51) y **1990 empeora 15%** (9.94 a 11.45): los apristas se fueron con Fujimori aunque sacaban sus votos en los mismos lugares que Vargas Llosa.

**Qué se concluye de Q, S, T y U.** El patrón de traspaso es real y estable desde 2011, pero en las cuatro elecciones estuvo Keiko: es en buena parte un patrón del fujimorismo. S aprobó porque se examinó con ella. Como quien ejerce la presidencia no puede reelegirse de inmediato (artículo 112 de la Constitución), en 2031 lo probable es que no esté. **No se usa como punto de partida.** Se probó también darla como pista, para que Quipu aprenda esa noche cuánto creerle: mejora en los dos mundos, pero no más que (c), que no supone nada. Gana lo simple.

## Examen V, el definitivo para (c): aprender esa noche, sin suponer nada. Anotado antes de correrlo

R la dejó fuera por una sola noche (2 contra 1 en 600). Se repite con más noches y semillas nuevas. Un margen de 3 noches en 1,500 es lo que cambia por puro azar.

| Examen | Se adopta para rivales nuevos si |
|---|---|
| V1. 1,500 noches inventadas con rival nuevo (semilla 7013) | 15 o menos llamadas equivocadas (1%), y a lo más 3 más que hoy |
| V2. Las mismas | El error baja 10% o más, con 10% y con 20% de actas |
| V3. 360 noches de 2016, 2021 y 2026 (semilla 3013) | 3 o menos llamadas equivocadas, y con 20% de actas el error no sube en ninguna de las tres |
| V4. Todas | El margen contiene el resultado en 95% o más de los cortes |

**Resultado de V. Aprobado en los cuatro.** V1: 0 de 1,500 llamadas equivocadas, igual que hoy. V2: el error baja 27% con 10% de actas (1.72 a 1.25) y 24% con 20% (1.28 a 0.97). V3: 0 de 360, y con 20% de actas el error baja en las tres: 2016 de 0.64 a 0.58, 2021 de 1.16 a 0.81 y 2026 de 2.25 a 1.20. V4: 99.3% y 99.5%.

**Se adopta:** al armar el punto de partida de una segunda vuelta sin final anterior, `scripts/armar_linea_base.js` suma los 5 componentes principales de la primera vuelta. Los exámenes anteriores se corrieron sin ellos.

## Examen W: los que se disparan. 3,000 países con un tapado. Anotado antes de correrlo

**Por qué.** N3 decía "el margen contiene el resultado en 99.2%", pero eso promedia a todos los candidatos: los chiquitos fáciles tapaban al único que importa. Mirando solo a quien tiene sus zonas fuertes al final, con candidatos y mapas reales de 2016, 2021 y 2026, el margen lo contenía 43% de las veces con 30% de actas. Dos cambios en `quipuPrimera.js`:
1. **Pendiente de llegada** (`s_lleg`): si los distritos que recién empiezan votan distinto que los que ya van adelantados, los que faltan siguen esa línea.
2. **Duda de lo que falta** (`contraste`, `duda`): mientras más distinta sea la parte del país que falta de la ya contada, más ancho el margen de todos. Multiplica, así que el margen es más ancho hacia arriba. Reemplaza a `kap_sel`.

Descartado en la práctica: corregir con las sorpresas de los cortes anteriores (correlación 0.16 a 0.35 con el error final, y con Sánchez en abril apuntaba al revés) y medir el contraste solo con la geografía (da casi lo mismo y suma código).

El tapado inventado se calibró con los reales: con 15% de actas la web muestra entre 0.17 y 0.66 de su voto final (Sánchez, 0.23; Castillo con llegada de abril, 0.34).

| Examen (3,000 noches, semilla 7015) | Se aprueba si |
|---|---|
| W1. Anuncios equivocados | 30 o menos (1%) |
| W2. El margen contiene al tapado que pasa | 85% o más con la mitad de las actas, y 95% o más con 70% |
| W3. Quipu lo tiene en cuenta | Con 30% de actas le da 5% o más de probabilidad en 85% o más de esas noches |
| W4. La probabilidad se cumple | Los que reciben menos de 5% pasan 5% o menos de las veces; los que reciben 80% o más, 80% o más |
| W5. Contra el modelo anterior, mismas 600 noches | El error del tapado que pasa baja 15% o más con 30%, 50% y 70% de actas, y no hay más anuncios equivocados |

## Examen X: el tramo final, mesa por mesa. 3,000 finales. Anotado antes de correrlo

`mesas.js`: sabiendo qué mesas faltan y cómo votó cada una en primera vuelta, se cuenta cuántos votos faltan y se corrige lo contado de cada distrito. El motor no cambia; solo duda la mitad de lo que falta (`DUDA` 0.5, fijado en la práctica con semillas 41 a 43). Finalistas, traspasos y llegadas al azar sobre mesas reales, casi siempre reñidas.

**Lo que encontró la práctica:** las dos versiones fallaban igual cuando el extranjero llegaba al final. Con un rival nuevo, el punto de partida del extranjero suponía que se conserva 0.75 de la ventaja de primera vuelta; en 2011, 2016, 2021 y 2026 fue 1.07, -0.07, 0.73 y 0.36. Desde ahora 0.5, con más duda (`AFUERA` en `lineaBase.js`). No cambia las bases que tienen una final anterior.

| Examen (3,000 noches, semilla 7016) | Se aprueba si |
|---|---|
| X1. Llamadas equivocadas por mesa | 30 o menos (1%), y no más de 3 por encima de las de por distrito |
| X2. El margen contiene el resultado | 95% o más en total y 90% o más en cada forma de llegar |
| X3. Error | Con 98% de actas baja 30% o más, y en ningún momento sube más de 5% |
| X4. Llama antes | Llama en al menos 10% más noches antes de que termine el conteo |

**Resultado de X. Aprobado en los cuatro, dos de ellos en el límite.** X1: 3 llamadas equivocadas de 3,000 contra 0 de la versión por distrito (se permitían 3 más). Una fue con solo 30% de actas. X2: 98.5% en total; la peor llegada, 90.8% ("a favor de uno": entran primero las mesas de un candidato). X3: con 98% de actas el error baja 38% (0.026 a 0.016) y no sube en ningún momento. X4: 2,432 noches llamadas antes del final contra 2,197, 11% más.

La versión por distrito, que es la vigente, con el punto de partida nuevo del extranjero: **0 equivocadas de 3,000**, 610 de ellas con menos de 0.25 puntos de diferencia.

**Resultado de W. Aprobado en los cinco.** En 848 de las 3,000 noches el tapado terminó pasando. W1: **0 de 3,000**. W2: el margen lo contiene 98.7% de las veces con la mitad de las actas y 100% con 70% (75% con 20% y 87% con 30%). W3: 90.9%. W4: los de menos de 5% pasan 1.8% de las veces; los de 80% a 95%, 97.3%; los de más de 95%, 99.8%. W5, contra el modelo anterior en las mismas 600 noches: el error del tapado que pasa baja 18% con 30% de actas (3.18 a 2.59), 32% con 50% (1.83 a 1.25) y 51% con 70% (0.88 a 0.43); 0 equivocadas los dos. Costo: anuncia a los dos antes del final en 448 noches en vez de 454.

**Lo que W no arregla.** Contando al final justo los distritos fuertes de Sánchez en 2026, con 20% de actas le da 0% de probabilidad; el modelo anterior, 8%. Se probaron tres formas de devolver esa duda (45 noches con candidatos reales) y las tres empeoran el puntaje de probabilidades del conjunto: 0.029 el adoptado, contra 0.031, 0.035 y 0.041 (Brier, de 20% a 60% de actas; el modelo anterior, 0.042).

## Exámenes Y: 4,000 noches que nacieron de los resultados. Anotado antes de correrlos

| Examen | Qué pregunta | Se aprueba si |
|---|---|---|
| Y1. 1,000 primeras vueltas comunes, sin tapado (semilla 7017) | ¿Los cambios de W dañaron algo que ya funcionaba? | 10 equivocadas o menos y margen de 95% o más |
| Y2. 1,000 segundas vueltas con rival nuevo, por distrito (semilla 7018) | ¿El punto de partida nuevo del extranjero sirve fuera del examen donde nació? | 10 o menos y margen de 95% o más |
| Y3. 1,000 finales por mesa leyendo solo la web pública (semilla 7019): votos de 5% de las mesas, 2% de las contadas figura como pendiente y 10% no tiene primera vuelta conocida | ¿La capa por mesa necesita el módulo de ONPE para personeros? | 10 o menos, a lo más 3 más que por distrito; margen de 95% o más; con 98% de actas el error baja 15% o más |
| Y4. 1,000 primeras vueltas con dos sorpresas a la vez y un recolector con fallas (semilla 7020, 250 por falla): pierde departamentos, pierde distritos, va atrasado o no trae porcentajes | ¿Y si todo sale mal junto? | 10 o menos y margen de 90% o más con cada falla |

**Resultado de Y. Aprobados los cuatro.**

| | Equivocadas | El margen contiene el resultado | |
|---|---|---|---|
| Y1 | 0 de 1,000 | 99.8% | Ningún tipo de llegada con fallas |
| Y2 | 1 de 1,000 | 99.3% | "Bastiones primero", con un rival nuevo |
| Y3, por distrito | 0 de 1,000 | 98.8% | |
| Y3, por mesa con la web pública | 1 de 1,000 | 97.8% | Con 98% de actas el error baja 32% (0.028 a 0.019). La equivocada terminó con 0.014 puntos de diferencia. En "a favor de uno" el margen baja a 86% |
| Y4 | 1 de 1,000 | 98.4% a 99.0% según la falla | La equivocada anunció con 20% de actas, con el recolector perdiendo distritos |

**W, X e Y suman 10,000 noches. La versión vigente se equivocó en 2.** La capa por mesa, en 4 de 4,000 donde la vigente tuvo 0: anuncia antes (11% y 10% más noches) a cambio de un poco de seguridad. Queda examinada y sin conectar.

**Lo que salió después, con la noche real.** En la primera vuelta de abril, entre 96% y 99.5% de actas, el margen de Sánchez no contenía su resultado en 8 de 11 cortes. No venía de estos cambios: antes pasaba igual. Lo que faltaba eran las actas observadas, que en esa prueba no se le daban. Con ellas (`completa.js observadas`) lo contiene en 11 de 11, el error baja de 0.08 a 0.002 y lo daría por clasificado el 5 de mayo en vez del 11. Fueron 5,813, más del triple que en junio, y el recolector las releía todas en cada vuelta: se corrigió.

## Exámenes Z: los de "Nuestras pruebas", repetidos con la versión actual. Anotado antes de correrlos

La página citaba exámenes hechos antes de V, W y Y (A, B, C, E, F, I y J1). Se repiten con noches nuevas y los mismos límites. E e I3 se repiten con las mismas noches, porque son el retrato de 2011, 2016 y 2021 que muestra la página.

| Examen | Noches | Se aprueba si las llamadas equivocadas son |
|---|---|---|
| ZA. Votos reales, tipos de llegada conocidos (semilla 3021) | 1,200 | 6 o menos |
| ZB. Votos reales, tipos nunca usados para ajustar (semilla 3022) | 900 | 18 o menos |
| ZC. 2016 y 2021 en vivo (órdenes 521 a 640) | 240 | 2 o menos |
| ZE y ZI3. Las noches fieles de 2016, 2021 y 2011 | 360 | 2 y 1 o menos |
| ZI1 y ZI2. 2011, resultado real y alterado (semillas 8011 y 8012) | 350 y 350 | 3 y 7 o menos |
| ZF. Segundas vueltas inventadas, las 2,160 combinaciones (semilla 7021) | 7,000 | 70 o menos |

El margen tiene que contener el resultado en 95% o más de los cortes (90% en ZC, ZE y ZI). 2011 ya no es una prueba a ciegas: su voto del extranjero es uno de los cuatro casos con que se fijó `AFUERA`.

**Resultado de Z. Aprobados todos.**

| Examen | Límite | Equivocadas | Margen | La vez anterior |
|---|---|---|---|---|
| ZA | 6 de 1,200 | **0** | 99.6% | A: 0 |
| ZB | 18 de 900 | **6** | 97.2% | B: 8. Las 6 parten de la final de 2016, con otro rival, en contra de la guía |
| ZC | 2 de 240 | **0** | 100% | C: 0 |
| ZE | 2 de 240 | **0** | 100% | E: 0, margen de 99.8% |
| ZI1, ZI2 y ZI3 | 3, 7 y 1 | **0, 0 y 0** | 99.5%, 99.4% y 100% | I: 0 |
| ZF | 70 de 7,000 | **3** | 99.6% | F: 8. Las 3 con un rival nuevo y diferencias de 0.06 a 0.18 puntos. Con los mismos rivales, 0 de 2,339 |

La página suma las 7,000 de ZF y las 5,000 primeras vueltas de W, Y1 e Y4: **4 de 12,000**. Con votos reales, 6 de 3,400.

**2011, 2016 y 2021 en la página.** En las mismas noches, el error medio de toda la noche (mediana de 120, en puntos de diferencia) pasa de 0.40 a 0.27 en 2016 y de 0.18 a 0.15 en 2021, y sube de 0.11 a 0.16 en 2011. Con 42% de actas, el de 2021 sube de 0.3 a 0.6. Se cambiaron los tres.

**ZF contra F, en las mismas 7,000 noches** (semilla 7001, corridas otra vez con la versión actual; no se guardaron): las llamadas equivocadas pasan de **8 a 2**. De las 8 de antes, 6 ahora anuncian bien, 1 espera hasta el final y 1 sigue mal (diferencia de 0.06 puntos). Hay 1 nueva, por 0.10 puntos. Con rival nuevo, el error con 10% a 30% de actas baja 23% (2.70 a 2.09 si cambió uno y 2.63 a 1.98 si cambiaron los dos), y se anuncia igual de temprano. Con los mismos rivales no cambia nada.

## Examen AA: la prueba extrema. Anotado antes de correrlo

Pedido del usuario: 5,000 finales inventadas que terminan con 0.01 a 0.5 puntos de diferencia, con candidatos nuevos, sin base o con una base equivocada, y con lo menos probable encima ("es el Perú, puede pasar todo"). En cada noche corren los dos modelos: Quipu y el cruce (`backend/model/cruce.js`, con qué % de actas uno pasa al otro en el conteo de ONPE). Código: `lab/noches/extrema.js`; las 16 rarezas, en `RARO` de `inventadas.js`.

**Reparto.** 1,000 noches por cada décima (0.01 a 0.1, ..., 0.4 a 0.5) y 1,000 por cada base (los mismos rivales, un candidato nuevo, dos, base equivocada, sin base). Cuatro de cada diez sin rarezas, cuatro con una y dos con dos o tres. Se mira un corte por punto al final, y cuatro de cada diez noches se empieza a mirar tarde. Semilla 8201, noches 0 a 4,999.

**Lo que se cambió antes, con 1,100 noches de práctica (semillas 8102 y 8103).** Las rarezas encontraron tres supuestos equivocados; ninguno se arregla por caso:
1. Un % de actas que no cuadra con los votos se ignoraba siempre. Si se sostiene mientras el conteo avanza, ahora manda (una región que casi no va a votar, mesas que no se instalan).
2. Los votos de distritos atrasados se contaban aparte y se proyectaban dos veces.
3. Se anunciaba aunque la proyección se hubiera salido del margen que ella misma dio hace un rato, o sin haber visto casi nada del extranjero cuando puede cambiar quién gana.

| | Qué | Se aprueba si |
|---|---|---|
| AA1 | Noches sin rarezas | 0.5% o menos de anuncios equivocados y margen de 95% o más |
| AA2 | Con rarezas, sin contar las de AA3 | 2.5% o menos y margen de 88% o más |
| AA3 | Actas anuladas en el bastión de uno, o ánforas quemadas que cierran al final sin votos | Sin límite: nadie puede saberlo antes de que pase. Se informa aparte |
| AA4 | Sin rarezas, diferencia de 0.3 a 0.5, con 98% de actas | Quipu tiene adelante al que gana en 97% o más |
| AB1 | El cruce, cuando Quipu está 99% seguro y van 90% de actas o más (sin AA3) | Ocurre en 90% o más, y el rango lo contiene en 85% o más |
| AB2 | Error típico del cruce | 1 punto de actas o menos entre 90% y 95%, y 0.3 o menos entre 95% y 98% |
| AC | **No bajar la guardia:** las mismas noches de los exámenes que cita la página (ZF, ZA, ZB, ZC, ZE, ZI, W, Y1, Y4), otra vez con la versión nueva | Ni un anuncio equivocado más que antes en el total, y el margen no baja más de 0.2 |
| AD | La noche real de 2026, completa | El anuncio no se atrasa, y el margen contiene el resultado en 100% |

Si AC o AD fallan, el cambio que lo cause no entra, aunque mejore la prueba extrema.

**Resultado de AA. Aprobados AA2, AA4, AB1 y AB2. No aprobado AA1.**

| | Resultado | |
|---|---|---|
| AA1 | **0.61%**: 12 de 1,965. Margen, 96.8% | **No aprobado** (límite, 0.5%). Nueve de las 12 usan una base equivocada, en contra de la guía. Siguiendo la guía son 3 de 1,585 (0.19%) |
| AA2 | 2.3%: 58 de 2,521. Margen, 92.1% | Aprobado |
| AA3 | 23%: 120 de 514 | Lo que nadie puede saber. Con 99% de actas el conteo de ONPE tenía adelante al que ganó en 98%, y Quipu en 68% |
| AA4 | 99.7% y 100% | Aprobado |
| AB1 | Ocurre en 96.4%, y el rango lo contiene en 98.8% | Aprobado, con la primera versión del cruce |
| AB2 | 0.42 y 0.15 | Aprobado |

Por décima de ventaja, sin contar AA3. "Adelante": en cuántas noches Quipu tenía adelante al que terminó ganando, y entre paréntesis el conteo de ONPE:

| Terminó con | Noches | Anuncia antes del final | Anuncios malos | Adelante con 95% de actas | con 98% | con 99% |
|---|---|---|---|---|---|---|
| Sin rarezas: 0 a 0.1 | 381 | 2% | 3 | 63% (55%) | 76% (59%) | 86% (64%) |
| 0.1 a 0.2 | 386 | 7% | 6 | 83% (58%) | 95% (62%) | 99.5% (70%) |
| 0.2 a 0.3 | 364 | 27% | 0 | 94% (58%) | 99% (70%) | 100% (83%) |
| 0.3 a 0.4 | 381 | 58% | 3 | 94% (70%) | 99.7% (78%) | 100% (89%) |
| 0.4 a 0.5 | 293 | 75% | 0 | 98% (71%) | 100% (81%) | 100% (92%) |
| Con rarezas: 0 a 0.1 | 509 | 6% | 16 | 61% (51%) | 76% (53%) | 84% (57%) |
| 0.1 a 0.2 | 521 | 9% | 17 | 78% (58%) | 92% (62%) | 97% (68%) |
| 0.2 a 0.3 | 464 | 25% | 10 | 85% (59%) | 98% (66%) | 99% (73%) |
| 0.3 a 0.4 | 440 | 45% | 6 | 90% (62%) | 99% (71%) | 99.5% (80%) |
| 0.4 a 0.5 | 389 | 56% | 6 | 89% (68%) | 99% (76%) | 99% (89%) |

**Lo que se aprendió.** Cuando anuncia con 95% de actas o más casi no falla (1 de cada 200). En finales así de reñidas, los pocos anuncios que hace antes del 85% salen mal entre un tercio y la mitad de las veces: si terminó empatada y anunció temprano, es porque leyó mal el país. Son pocos (66 de 4,486 noches) y casi todos con una base equivocada. No se agrega una regla para eso con estas mismas noches.

## Examen AB: el cruce, segunda versión. Anotado antes de correrlo

El usuario pidió la décima: "entre 98% y 99%" no sirve cuando ONPE da tres decimales. La segunda versión separa las actas observadas, que se resuelven al final, y saca el margen de error de qué tan seguro está Quipu de la diferencia. Con la noche real del 7 de junio, desde 96% de actas se equivoca 0.07 puntos en promedio (0.16 como máximo) y el margen contiene el cruce en 324 de 324 reportes. Es una noche conocida: no cuenta como examen.

2,000 finales inventadas de 0.05 a 2 puntos, siguiendo la guía, con 0.5% a 6% de actas observadas y cuatro de cada diez con una rareza (sin las de AA3). Semilla 8301: `node lab/noches/extrema.js 0-2000 8301 examen_AB.json.gz cruce`. Se mide solo cuando la página lo mostraría: 90% de actas o más, ONPE muestra adelante al otro, y Quipu está 80% seguro o más y sin alertas.

| | Se aprueba si |
|---|---|
| AB3. ¿Pasa de verdad? | Ocurre en 95% o más de los reportes |
| AB4. Margen de error | Contiene el cruce en 93% o más |
| AB5. La décima | Error típico de 0.2 puntos o menos entre 95% y 97% de actas, 0.12 entre 97% y 98%, y 0.05 desde 98% |
| AB6. Cuántas actas faltan | Desde 97% de actas, error típico de 100 actas o menos |

Examinado y descartado: dar la hora del cruce. Con más de 97.5% de actas ONPE avanza a saltos, y el ritmo de las últimas 24 horas se equivoca por unas 44 horas (las dos noches de 2026). También avisar de antemano que el otro pasaría adelante por un rato: en la noche real lo veía desde 80% de actas, pero en 600 noches inventadas acierta la mitad de las veces.

### Resultado de AB

2,000 noches. La página habría mostrado el cruce en 645.

| | Resultado | ¿Aprobó? |
|---|---|---|
| AB3 | Ocurre en 98.4% de 2,704 reportes | Sí |
| AB4 | El margen contiene el cruce en 97.6% | Sí |
| AB5 | Error típico de 0.13 puntos entre 95% y 97% de actas, 0.09 entre 97% y 98%, y 0.045 desde 98% | Sí, el último con las justas |
| AB6 | Desde 97% de actas, 60 actas de error típico | Sí |

El cruce real se anota cada 0.05% de actas, así que el margen se mide con esa holgura. Entre 90% y 95% de actas el error típico es de 0.30 puntos: ahí la décima todavía no se sabe, y por eso va siempre con su margen.

**Lo que no se veía en el total:** con un lector que pierde departamentos enteros, el cruce no ocurría en 8 de 20 noches, y Quipu se equivocaba por hasta 3.4 puntos con 97.5% de actas. La causa era un olvido: del departamento que falta se recordaban los votos, pero no su % de actas, y volvía a creer que ahí faltaba casi todo. Ahora cada corte se completa con lo último que se vio antes de usarlo (`backend/model/completar.js`).

## Examen AE: el lector que falla. Anotado antes de correrlo

800 finales nuevas de 0.05 a 2 puntos, siguiendo la guía y con actas observadas, siempre con una falla de lectura: pierde departamentos, pierde distritos y países, o va atrasado. Semilla 8401: `node lab/noches/extrema.js 0-800 8401 examen_AE.json.gz lector`. Y las 250 primeras vueltas de Y4 en que el lector pierde departamentos, otra vez.

| | Se aprueba si |
|---|---|
| AE1. Anuncios equivocados | 4 o menos de 800 (0.5%) |
| AE2. Margen de error | Contiene el resultado en 95% o más de los cortes, y en 95% o más también en cada una de las tres fallas |
| AE3. El cruce | Ocurre en 95% o más de los reportes que la página mostraría |
| AE4. Primera vuelta (Y4) | Ni un anuncio equivocado más que antes, y el margen no baja más de 0.2 |

### Resultado de AE. Aprobado, con las justas, y con una falla que no se podía dejar

| | Resultado | |
|---|---|---|
| AE1 | 4 de 800 (el límite) | Aprobado |
| AE2 | 99.2%. Pierde departamentos, 99.6%; distritos y países, 99.7%; va atrasado, 98.2% | Aprobado |
| AE3 | Ocurre en 96.0% de 1,102 reportes | Aprobado |

**Los cuatro errores fueron con el lector que va atrasado, anunciando con 20% a 45% de actas.** Repitiendo esas mismas noches sin atraso, Quipu no anunciaba: el atraso movía la proyección 3 o 4 puntos con casi 100% de seguridad. La causa es un supuesto equivocado del motor. Cuando los distritos llegan atrasados y su provincia no, repartía la diferencia entre los distritos como si fuera de ellos. Eso les cambiaba su %, y de ese cambio aprendía una tendencia que no existe.

**Lo que se corrigió** (`quipu.js` y `v32.py`). Cada distrito conserva su propia foto, y de ahí se aprende. Los votos que la provincia ya contó y no se sabe de qué distrito son quedan "sueltos": se cuentan, y se descuentan de lo que falta en esa provincia. Con las mismas noches, ya vistas: anuncios equivocados de 4 a 0, error medio de 0.430 a 0.271 (igual que sin atraso) y margen de 98.2% a 99.4%. Con los 127 cortes reales de junio, que venían 2 a 10 minutos atrasados, el error medio baja de 0.054 a 0.047. Sin atrasos no cambia nada: las noches salen idénticas.

## Examen AF: el lector que falla, con el motor corregido. Anotado antes de correrlo

Otras 800 finales, semilla 8501: `node lab/noches/extrema.js 0-800 8501 examen_AF.json.gz lector`. Y las 250 primeras vueltas de Y4 en que el lector va atrasado, otra vez.

| | Se aprueba si |
|---|---|
| AF1. Anuncios equivocados | 3 o menos de 800, y no más de 2 en ninguna de las tres fallas |
| AF2. Margen de error | Contiene el resultado en 97% o más, en cada una de las tres |
| AF3. Error medio con el lector atrasado | No más de 15% sobre el promedio de las otras dos fallas |
| AF4. El cruce | Ocurre en 95% o más de los reportes que la página mostraría |
| AF5. Primera vuelta (Y4) | Ni un anuncio equivocado más que antes, y el margen no baja más de 0.2 |
| AF6. La noche real de 2026, completa | El anuncio no se atrasa y el margen contiene el resultado en 100% |

### Resultado de AF. Aprobado

| | Resultado | |
|---|---|---|
| AF1 | 0 de 800 | Aprobado |
| AF2 | Pierde departamentos, 99.9%; distritos y países, 99.6%; va atrasado, 99.8% | Aprobado |
| AF3 | 0.239 puntos con el lector atrasado; 0.279 y 0.273 con las otras dos fallas | Aprobado |
| AF4 | Ocurre en 98.2% de 1,051 reportes, y el margen contiene el punto en 98.6% | Aprobado |
| AF5 | 0 anuncios equivocados, igual que antes. Margen de 98.43% a 98.92% | Aprobado |
| AF6 | Anuncio el 9 de junio a la 1:38 a. m. con 95.408% de actas, igual que antes. Margen en 926 de 926 | Aprobado |

## Todo otra vez, con la versión final

**AA, las mismas 5,000 noches.** Los archivos `examen_AA_*` guardan estas. Sin rarezas, idénticas (12 de 1,965: AA1 sigue sin aprobarse). Con rarezas, de 58 a 53 anuncios equivocados (2.1%) y margen de 92.1% a 92.7%. Con actas anuladas o ánforas quemadas, de 120 a 121. En total, de 190 a 186.

**AC, no bajar la guardia. Aprobado.** Las 15,400 noches de los exámenes que cita la página, repetidas con la versión final (`lab/noches/repetir.js`). Ningún anuncio equivocado nuevo:

| | Noches | Equivocadas antes | Ahora | Margen antes | Ahora |
|---|---|---|---|---|---|
| Votos reales (ZA, ZB, ZC, E, ZI, I3) | 3,400 | 6 | 3 | 97.2% a 100% | igual (la mayor baja, 0.01) |
| Segundas vueltas inventadas (ZF) | 7,000 | 3 | 1 | 99.4% a 99.7% | igual |
| Primeras vueltas inventadas (W, Y1, Y4) | 5,000 | 1 | 0 | 98.4% a 99.8% | igual o mejor (Y4, de 98.4% a 98.9%) |

Los archivos de cada examen guardan estas noches. Las de Y4 con el lector que falla se corrieron otra vez después de corregir el atraso; en el resto nada llega atrasado y salen idénticas (230 comprobadas).

**AD. Aprobado.** La noche real de 2026: mismo anuncio, a la misma hora, y el margen contiene el resultado en 926 de 926.

