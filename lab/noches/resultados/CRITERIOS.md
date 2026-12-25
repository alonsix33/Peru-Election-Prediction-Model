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

