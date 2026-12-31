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

**Lo contado no se toca; solo se calcula lo que falta.** Y la base no son los candidatos, son los distritos: cuáles se parecen entre sí. Nadie sabe de antemano a quién heredará un candidato nuevo, así que no se asigna a mano. Cada distrito se describe con su geografía política (componentes principales del voto por partido en la elección anterior) y el modelo aprende esa noche cómo se reparte cada candidato sobre ese mapa.

La noche real del 12 de abril de 2026, con 10% de las actas:

| | Keiko | Sánchez | López Aliaga | Nieto |
|---|---|---|---|---|
| Web de ONPE | 16.7 | 2.5 | 22.1 | 16.1 |
| Quipu con el mapa de 2021 | 17.3 | 9.4 | 12.2 | 12.1 |
| Quipu sin ninguna base | 17.1 | 8.2 | 14.1 | 12.7 |
| Quipu con una base falsa (el mapa de cada distrito, cambiado al azar) | 17.3 | 7.9 | 14.1 | 12.9 |
| Final | 17.2 | 12.0 | 11.9 | 11.0 |

La base ayuda al comienzo, a los 40% de actas ya da lo mismo, y si está equivocada Quipu se comporta como si no tuviera ninguna.

**El riesgo propio de la primera vuelta es quien todavía no aparece.** Un candidato con su fuerza en lugares que se cuentan al final casi no tiene votos durante horas y sube de golpe. Dos piezas se ocupan de eso (examen W):
- **La pendiente de llegada** (`s_lleg`). Si los distritos que recién empiezan votan distinto que los que ya van avanzados, los que faltan siguen esa línea.
- **La duda de lo que falta** (`contraste` y `duda`). Mide qué tan distinta es la parte del país que falta de la ya contada: 0.14 en la noche de junio, 0.57 en la de abril. Mientras más distintas, más ancho el margen de todos. Multiplica en vez de sumar: quien va en 4% puede terminar en 12%, pero no en -4%.

**Se examina a todos los candidatos, siempre.** Hasta diciembre de 2026 solo se miraba a los 8 con más votos en ese momento. Al reconstruir la noche real del 12 de abril se vio el error: Sánchez, que pasó, iba noveno en la web hasta contar un tercio de las actas y Quipu no lo mostraba. No llamó mal, pero callaba a un finalista. Ahora, con 15% de actas y 2.7% en la web, le da 10.6%; terminó en 12.0%.

**Límite conocido.** A alguien extremadamente escondido no se lo ve hasta pasar el 40% de actas. Contando al final justo los distritos fuertes de Sánchez, con 20% de actas Quipu le da 0% (el modelo anterior, 8%). Se probó devolver esa duda y empeora las probabilidades de todos los demás: el puntaje de Brier entre 20% y 60% de actas sube de 0.029 a 0.041. Antes del 20% la página dice que es muy pronto y no usa probabilidades.

**Un promedio puede esconder la falla.** El examen N3 decía "el margen contiene el resultado en 99.2%", pero eran todos los candidatos juntos. Mirando solo al que tenía sus zonas al final, lo contenía menos de la mitad de las veces. Medir siempre también por separado a quien más importa.

| Examen, diciembre de 2026 | Noches | Anuncios equivocados | El margen contiene el resultado |
|---|---|---|---|
| Un candidato que se dispara (W) | 3,000 | 0 | 98.9%; al que se dispara, 98.7% con la mitad de las actas |
| Primeras vueltas comunes (Y1) | 1,000 | 0 | 99.8% |
| Dos sorpresas a la vez y el recolector fallando (Y4) | 1,000 | 0 | 98.8% a 99.0% |

## Actas observadas
Las actas que van al JEE no se suman al conteo por días, pero **ONPE ya muestra sus votos por mesa**. En la segunda vuelta de 2026 fueron 1,694: sumaban +48,514 votos netos para Keiko y al resolverse contaron +49,239. Quipu las usa si el recolector las manda.

**En una primera vuelta importan todavía más.** El 12 de abril fueron 5,813. Entre 96% y 99.5% de actas, sin ellas el margen de Sánchez no contenía su resultado en 8 de 11 cortes; con ellas, en los 11, y lo daría por clasificado seis días antes (`node lab/noches/completa.js observadas`; se asume que los votos que mostraba ONPE eran casi los finales).

Por eso no hace falta leer las 92,766 actas una por una. **Distrito por distrito durante la noche, y acta por acta solo las observadas.** Se comprobó con las noches reales (examen P): entre 10% y 95% de actas el error medio es 0.05 puntos por distrito y 0.17 acta por acta, aun sabiendo cómo votó cada mesa en primera vuelta. Pasado el 90% de actas se invierte (0.00 a 0.03 contra 0.01 a 0.08): es una mejora posible para el tramo final.

| Segunda vuelta 2026 | Sin observadas | Con observadas |
|---|---|---|
| Llama la elección | 15 de junio, 6:36 p. m., 98.93% de actas | 9 de junio, 1:38 a. m., 95.41% |

## Cuándo llama
Una llamada pública no se deshace, así que se mide la **primera** vez que Quipu llama en la noche, no cada corte por separado (`backend/model/llamada.js`). Llama cuando se cumple todo:

1. La probabilidad del motor pasa de 99%.
2. El motor no tiene ninguna alerta: menos de 15% del voto en departamentos sin contar, detalle por distrito, lo contado parecido a lo que falta, y suficientes cortes para medir el sesgo de llegada.
3. Se sostiene, para el mismo candidato, mientras el conteo avanza 2 puntos. Desde 90% de actas también vale que se sostenga 2 horas.
4. La proyección no se salió del margen de error que ella misma dio en los últimos 30 puntos de actas. Si se sorprendió hace un rato, todavía no entiende esa noche.
5. Ya se vio algo del extranjero, si alcanza para cambiar quién gana. Es el voto que más se mueve de una elección a otra.

Las dos últimas salieron de la prueba extrema (diciembre de 2026). Con las 926 actualizaciones reales del 7 de junio no cambian nada: el anuncio sale igual, el 9 de junio a la 1:38 a. m.

**Hasta entonces no se nombra a nadie en el titular.** Dice "Sin favorito claro" y, desde 80% de probabilidad, "Falta confirmar quién gana". No hay un "favorito" intermedio: al probarlo con 95% de probabilidad, se arrepentía en más de 1 de cada 10 noches.

**La probabilidad que se muestra se cumple, y suele quedarse corta.** En las 7,000 segundas vueltas inventadas del examen ZF (sin contar los reportes con alerta, donde no se muestra):

| Quipu decía | Ganó |
|---|---|
| 55% | 65% de las veces |
| 65% | 85% |
| 75% | 94% |
| 85% | 98% |
| 93% | 99% |

En las combinaciones más raras (examen H, siguiendo la guía) se cumple con menos holgura: con 75% ganó 82%, y con 96%, 94%. En primera vuelta, 112 noches de comprobación: con 75% de probabilidad de pasar, pasó 89%.

**Qué tan temprano se puede llamar.** Mediana del porcentaje de actas en el examen A, en las noches seguidas desde el inicio:

| Diferencia final entre candidatos | Llama con | Noches |
|---|---|---|
| Menos de 0.5 puntos | Recién al final | 297 |
| 0.5 a 1 | 96% de actas | 30 |
| 1 a 2 | 90% de actas | 40 |
| 2 a 4 | 74% de actas | 75 |
| 4 a 8 | 48% de actas | 106 |
| Más de 8 | 40% de actas | 67 |

En noches ordenadas y con más de 4 puntos de diferencia puede salir bastante antes, cerca del 20 a 25%, pero son pocas noches para dar un número firme.

Las tres últimas finales se definieron por 0.24 a 0.27 puntos. Esas no se pueden llamar temprano, y Quipu no lo hace.

### El cruce en el conteo de ONPE
Cuando ONPE muestra adelante a uno y Quipu calcula que gana el otro, la pregunta que queda es cuándo se va a ver. La página lo contesta debajo del titular: "Keiko pasaría adelante en el conteo de ONPE con 98.1% de las actas. Margen de error: de 97.6% a 98.6%. Faltan unas 990 actas para eso".

**Cómo se calcula** (`backend/model/cruce.js`). Quipu ya sabe cuántos votos faltan en cada lugar y para quién. Falta el orden en que van a entrar: cada lugar sigue contando al ritmo que lleva, y las actas observadas entran al final, porque las resuelve el Jurado. El margen sale de qué tan seguro está Quipu de la diferencia final.

**Cuándo sale** (`backend/services/lectura.js`, en ningún otro lugar):

| | |
|---|---|
| Sale | ONPE muestra adelante al otro, van 90% de actas o más, y Quipu está 80% seguro o más, sin alertas |
| Se queda | Mientras la seguridad no baje de 70%, para que no parpadee |
| "Está por pasar" | Faltan menos de 50 actas |
| "Ya pasó" | Durante medio punto de actas o un día, lo que llegue antes |
| No sale | Quien va a ganar ya va adelante, nadie sabe quién gana, o se terminó de contar |

**Qué tan bueno es.** En 2,000 finales inventadas que no se usaron para ajustarlo (examen AB), cuando la página lo habría mostrado ocurrió en 98.4% de los reportes, y el margen contuvo el punto exacto en 97.6%. El error típico depende de cuánto falte:

| Actas contadas | Error típico |
|---|---|
| 90% a 95% | 0.30 puntos |
| 95% a 97% | 0.13 |
| 97% a 98% | 0.09 |
| Desde 98% | 0.05 |

En la noche real del 7 de junio, desde 96% de actas decía de 98.1% a 98.3%. Pasó con 98.2%.

**Lo que no se dice.** La hora: con más de 97.5% de actas ONPE avanza a saltos, y calcularla con el ritmo de las últimas 24 horas se equivoca por unas 44 horas. Tampoco que el otro va a pasar adelante por un rato: en elecciones inventadas acierta la mitad de las veces.

### Los exámenes
Los límites para aprobar se escribieron y subieron al repo antes de correrlos (`lab/noches/resultados/CRITERIOS.md`, commits `f536b9b` y `20f1a13`). Cada uno se corrió una sola vez.

| Examen | Noches | Límite | Llamadas equivocadas |
|---|---|---|---|
| **Con la versión actual (diciembre de 2026)** | | | |
| ZA. Votos reales, tipos de llegada conocidos | 1,200 | 6 | 0 |
| ZB. Votos reales, tipos nunca usados para ajustar | 900 | 18 | 3, todas partiendo de una final con otro rival |
| ZC y ZE. 2016 y 2021 en vivo | 480 | 2 y 2 | 0 |
| ZI. 2011, repetida | 820 | 3, 7 y 1 | 0 |
| ZF. Segundas vueltas inventadas, las 2,160 combinaciones | 7,000 | 70 | 1, por 0.06 puntos y con rival nuevo |
| W, Y1 e Y4. Primeras vueltas inventadas | 5,000 | 50 | 0 |
| **Con versiones anteriores** | | | |
| A. Tipos de llegada conocidos, noches nuevas | 1,200 | 6 | 0 |
| B. Tipos de llegada nunca vistos | 900 | 18 | 8 |
| C. 2016 y 2021 desde su primer reporte, con órdenes posibles | 240 | 2 | 0 |
| D. Primera vuelta en vivo | 240 | 2 | 0 |
| E. 2016 y 2021 pasando por cada cifra que publicó ONPE | 240 | 2 | 0 |
| F. Segundas vueltas inventadas, las 2,160 combinaciones | 7,000 | 70 | 8 |
| G. Primeras vueltas inventadas | 750 | detenido | **No aprobado**: 5 de 83 en un tipo de llegada |
| H. Las combinaciones más raras de segunda vuelta, 50 veces cada una | 750 | 2 de 50 (5 si van en contra de la guía) | máximo 2 (y 4) |
| I. **La segunda vuelta de 2011**, que Quipu nunca vio | 820 | 3, 7 y 1 | 0 |
| J. Primera vuelta corregida después de G: 3,000 inventadas, 200 raras y 480 con votos reales | 3,680 | 30; 2 de 50; 2 y 2 | 1; 1; 0 y 0 |
| K. Qué elección anterior sirve de referencia | 2,352 y 200 | ver abajo | la regla automática **no se aprobó**; la primera vuelta de 2016 con 2011, sí (0 de 200) |

El margen de 95% contuvo el resultado en 99.5% de los cortes en A y 97.3% en B: es prudente a propósito.

**C y E no son lo mismo.** En C las noches de 2016 parten del primer reporte de ONPE, pero después se apartan de lo publicado (a mitad del conteo, 50.1% contra 49.4%). E lo corrige: pasa por cada cifra publicada. Para contar cómo fueron esas noches se usa E.

**Con votos reales, versión actual:** ZA, ZB, ZC, ZE y ZI suman 3,400 noches con 3 llamadas equivocadas, todas en ZB. Son las mismas noches de antes, repetidas con las reglas de fines de diciembre: eran 6 en ZB, 3 en ZF y 1 en Y4, y no apareció ninguna nueva (`lab/noches/repetir.js`).

**Las dos noches reales de 2026, completas** (exámenes L y M). En la segunda vuelta, 926 cortes: el resultado queda dentro del margen en todos, con error medio de 0.02 puntos (0.03 sin observadas). En la primera, con la llegada más engañosa que se conoce, ninguna llamada equivocada.

**Lo que se adelantó en 2026.** Con las actas observadas, Quipu habría llamado a Keiko el 9 de junio a la 1:38 a. m., con 95.41% de actas. En ese momento el conteo de ONPE mostraba adelante a Sánchez por 0.21 puntos; mostró adelante a Keiko el 10 de junio a las 10:42 p. m. (98.21%), 45 horas después. A las 9:42 p. m. del 7 de junio, 1,168 distritos del Perú no tenían votos contados: el error mediano de Quipu en ellos fue de 1.8 puntos, contra 3.1 de repetir 2021.

**Las 8 de B** usaban como historial la final de 2016, con otro rival. Con la final anterior correcta, o partiendo solo de la primera vuelta, hubo 0. Seis eran llegadas "bastión", donde entran primero las mesas más favorables a un candidato.

### Lo que se descartó
- **Un calibrador del "tipo de noche".** Estuvo un día en producción. Recortaba la duda del motor con siete señales aprendidas de noches simuladas, y llamaba antes: con 2 a 4 puntos de diferencia, al 20% de actas en una noche ordenada. Pasó una prueba a ciegas (1 error en 1,200) porque esas noches se parecían a las de práctica. Al mirar 2016 en vivo desde su primer reporte, llamaba mal en 17 de 120 órdenes. Era sobreajuste: en promedio acertaba, pero quitaba protección justo en los casos raros.
- **Restringirlo** para que ninguna señal de rareza subiera la confianza. No arregló nada.

### 2011, la prueba a ciegas
Keiko contra Humala. Nadie usó esa elección para ajustar nada, y los límites se subieron antes de correr el modelo sobre ella (`lab/noches/examen_2011.js`). Quipu partió solo de la primera vuelta de ese año.

| 5 de junio de 2011, 10:07 p. m., 75.3% de actas | Humala | Keiko |
|---|---|---|
| Conteo de ONPE | 50.09% | 49.91% |
| Quipu | 51.67% ±0.72 | 48.33% |
| Final | 51.45% | 48.55% |

Habría llamado a Humala con 82% de actas, a esa medianoche. En 820 noches armadas con esa elección, 0 llamadas equivocadas. **Lo que no es real:** no se consiguió el archivo por mesa, así que dentro de cada distrito las mesas se reparten como en 2021. Con 2016, donde sí hay mesas, ese método da casi lo mismo que las mesas propias (error mediano 0.27 contra 0.21).

### Las elecciones inventadas
Candidatos, mapa del voto, elección anterior, resultado y orden de llegada distintos en cada noche; del Perú quedan los distritos, las mesas y su tamaño (`lab/noches/inventadas.js`). Prueban lo que tres elecciones con Keiko no pueden: que el modelo no esté acomodado a ella. Límite: dentro de un distrito las mesas votan parecido y llegan sin orden, así que no miden el sesgo de llegada interno. Eso lo miden los exámenes A a E, con mesas reales.

En F, **con los mismos rivales de la final anterior hubo 0 errores en 2,339 noches; los 8 fueron con rivales nuevos.**

### La prueba extrema
5,000 finales que terminan con 0.01 a 0.5 puntos de diferencia, con candidatos nuevos, sin base o con una base equivocada, y en seis de cada diez una o más cosas que casi nunca pasan: un departamento que se voltea, provincias que no instalan sus mesas, actas anuladas en el bastión de uno, ánforas quemadas, un lector que falla (examen AA, `lab/noches/extrema.js`).

Sin rarezas, cuántas veces iba adelante quien terminó ganando. Entre paréntesis, en el conteo de ONPE:

| Terminó con | 95% de actas | 98% | 99% |
|---|---|---|---|
| 0 a 0.1 puntos | 63% (55%) | 76% (59%) | 86% (64%) |
| 0.1 a 0.2 | 83% (58%) | 95% (62%) | 99.5% (70%) |
| 0.2 a 0.3 | 94% (58%) | 99% (70%) | 100% (83%) |
| 0.3 a 0.4 | 94% (70%) | 99.7% (78%) | 100% (89%) |
| 0.4 a 0.5 | 98% (71%) | 100% (81%) | 100% (92%) |

- **Sin rarezas anunció mal en 0.61% de las noches, y el límite era 0.5%: no aprobó.** Nueve de los 12 errores parten de una base equivocada, en contra de la guía. Siguiéndola son 3 de 1,585.
- **Con rarezas,** 53 de 2,521 (2.1%).
- **Si al final se anulan actas o se cierra sin contar ánforas quemadas,** 121 de 514. Nadie puede saberlo antes de que pase.
- **Anunciar con 95% de actas o más casi no falla** (1 de cada 200). En finales de menos de medio punto, los pocos anuncios anteriores al 85% salen mal entre un tercio y la mitad de las veces.

## Lo que se probó
**Segundas vueltas recreadas**, primer reporte que publicó ONPE esa noche:

| Año | Actas | ONPE (Keiko) | Quipu, mediana de 120 órdenes | Final | Dentro del margen |
|---|---|---|---|---|---|
| 2016 | 36.1% | 49.4% | 50.3% ±1.8 | 49.88% | 100% de los órdenes |
| 2021 | 42.0% | 52.9% | 49.6% ±1.6 | 49.88% | 100% |
| 2026 (noche real) | 4.5% | 53.3% | 50.1% ±2.4 | 50.13% | sí |

2016 y 2021 parten solo de la primera vuelta de ese año, porque el rival de Keiko cambió las dos veces (ver "Qué elección anterior usar"). En ese primer corte el número central de 2016 caía apenas del lado equivocado, y el de 2021 se mueve alrededor del empate hasta el 80% de actas. **Quipu no promete tener siempre adelante al ganador**: con finales de un cuarto de punto, eso solo lo hace un modelo cargado hacia un lado. El de junio de 2026 nunca mostró a Sánchez arriba, pero en 85 noches simuladas donde Sánchez ganaba, también mostró a Keiko arriba en todas.

**Primeras vueltas recreadas**, 40 órdenes de llegada por año. Con qué frecuencia los dos primeros eran los que pasaron:

| Año | 25% de actas: conteo / Quipu | 50% | 90% | 98% | Llamadas equivocadas |
|---|---|---|---|---|---|
| 2016 | 95% / 100% | 98% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2021 | 43% / 100% | 68% / 100% | 100% / 100% | 100% / 100% | 0 |
| 2026 | 18% / 30% | 23% / 50% | 23% / 57% | 50% / 100% | 0 |

En 2026 Quipu asegura a Keiko desde el inicio y trata el segundo lugar como empate: con 90% de actas le da 52% a Sánchez y 48% a López Aliaga; con 98%, 80% y 20% (medianas de 40 órdenes). No nombra a los dos hasta el final. En el ensayo general, sumando actas observadas con 97.5% contado, dio Sánchez 12.02% y López Aliaga 11.91%; terminaron en 12.03% y 11.90%.

**Exámenes anteriores, corte por corte** (regla de 97.5%, sin exigir que se sostenga): 2 equivocadas en 1,500 noches de segunda vuelta (semilla 1003) y 0 en 900 de primera (semilla 1002). En ellas el conteo de ONPE señalaba al perdedor en 3 de cada 10 cortes.

### Cómo leerlo
- **Los votos son reales, mesa por mesa. El orden de llegada de 2016 y 2021 no se conoce; el de las dos vueltas de 2026, sí** (`lab/historico/README.md`). En las segundas vueltas se probaron 120 órdenes por año que pasan por las cifras que ONPE publicó esas noches. En las primeras se usó el orden del 7 de junio de 2026 con variaciones.
- En el examen, 6 de cada 10 noches tienen el resultado alterado al azar, y el orden de llegada va de lo normal a lo absurdo. Las semillas del examen no se usaron para ajustar.
- El modelo se ajustó con 2026 y algo de 2021. Al sumar 2016 y 2021 cambió un solo supuesto general: cuánto puede moverse el voto del exterior entre elecciones (de ±4 a ±10 puntos, y de ±4 a ±8 entre países).

### Cuando el rival es nuevo
Sin una final parecida como referencia, Quipu partía solo de los votos de los dos finalistas. Ahora mira toda la primera vuelta (sus componentes principales) y **aprende esa noche a dónde se van los votos de los que quedaron fuera**, sin suponer nada:

| Examen V | Error con 20% de actas, antes | Ahora | Llamadas equivocadas |
|---|---|---|---|
| 1,500 países inventados | 1.28 | 0.97 | 0 |
| 2016 | 0.64 | 0.58 | 0 |
| 2021 | 1.16 | 0.81 | 0 |
| 2026 | 2.25 | 1.20 | 0 |

Se probó también partir de un patrón aprendido de las cuatro últimas elecciones. Funciona muy bien con Keiko y falla sin ella: `lab/traspasos/README.md`. `armarSegunda` lo hace siempre que no se le da una final anterior. Los exámenes A a T se hicieron sin este cambio.

### Si la próxima elección llega como abril
El 12 de abril ONPE publicó Lima y Callao casi al instante y las provincias con más de un día de atraso. Ese orden se trasladó a otras elecciones, con variaciones al azar:

| Examen | Noches | Llamadas equivocadas |
|---|---|---|
| Segundas vueltas de 2016, 2021 y 2026 (O) | 360 | 0. El margen contiene el resultado en 99.8% de los cortes |
| Primeras vueltas (N1) | 240 | 0. Los dos que pasan están siempre a la vista |
| Primeras vueltas, otras llegadas difíciles (N2) | 240 | 0 |
| Primeras vueltas inventadas, de 6 a 38 candidatos (N3) | 750 | 0. El margen contiene el resultado en 99.2% |

### Qué elección anterior usar
Se corrieron las mismas noches con distintas referencias (`lab/noches/referencia.js`, 2,352 noches, siete tipos de llegada):

| Proyectando | Referencia | Llamadas equivocadas | Con 5% de actas, el margen contiene el resultado en |
|---|---|---|---|
| 2016 | ninguna | 0 de 364 | 95% |
| 2016 | 2011 (Humala) | 1 de 364 | 85% |
| 2021 | ninguna | 0 de 280 | 99% |
| 2021 | 2016 (Kuczynski) | 13 de 560 | 82% |
| 2021 | 2011 (Humala) | 0 de 196 | 90% |
| 2026 | ninguna | 1 de 196 | 98% |
| 2026 | 2016 (Kuczynski) | 5 de 196 | 85% |
| 2026 | 2011 (Humala) | 2 de 196 | 95% |

Con otro rival la proyección puede salir más cerca en promedio, pero **el margen promete más de lo que sabe**, y ahí nacen las llamadas equivocadas. Por eso la guía: si cambió un rival, partir solo de la primera vuelta. Las recreaciones de 2021 no la cumplían (usaban 2016) y se corrigieron el 25 de diciembre de 2026.

Se probó una regla automática (usar la referencia si se parece a la primera vuelta, 0.6 o más de correlación) y **no se aprobó**: en elecciones inventadas rechaza 13% de las referencias que sí sirven. `armar_linea_base.js` muestra ese parecido solo como ayuda.

En **primera vuelta** es distinto: el mapa político anterior siempre ayuda, porque Quipu aprende esa noche cómo se reparte cada candidato sobre él. Con 2011 de base, el error de 2016 con 10% de actas baja de 1.18 a 0.50 puntos.

### El extranjero, cuando el rival es nuevo
Es 2% de los votos y la mayor duda que queda al final. De la ventaja de Keiko en primera vuelta (entre los dos finalistas) conservó afuera 1.07 (2011), -0.07 (2016), 0.73 (2021) y 0.36 (2026). Quipu suponía 0.75, el valor de los distritos del Perú. Desde los exámenes X e Y parte de 0.5 y con más duda (`AFUERA` en `lineaBase.js`): 0 llamadas equivocadas en 4,000 finales reñidas sobre mesas reales y 1 en 1,000 países inventados. No cambia nada si hay una final anterior de referencia, como en 2026.

## El tramo final, mesa por mesa: examinado, sin conectar
`lab/noches/mesas.js`. Las mesas son las mismas en las dos vueltas. Si se sabe cuáles faltan y cómo votó cada una en primera vuelta, se puede contar cuántos votos faltan y corregir lo contado de cada distrito. El motor no cambia.

- **Lo que más pesa al final no es a favor de quién son los votos que faltan, sino cuántos faltan y dónde.** Con 90% de actas, el error por el sesgo dentro de cada distrito es de 0.04 puntos; por contar mal lo que falta, hasta 0.10; por el extranjero, 0.10 a 0.13.
- Con 10% de actas contadas ya se aprende casi todo lo que la primera vuelta de una mesa puede decir de la segunda: 99% de lo explicable en 2016, 58% en 2021 y 73% en 2026. Sirve la mesa completa, no solo los finalistas: en 2021, dentro de un distrito, el voto por Keiko no decía nada (0.04) y el voto por De Soto sí (0.48).
- En la noche real del 7 de junio habría anunciado el 8 a las 3:02 p. m., unas 11 horas antes que la versión vigente. Es una noche conocida: no cuenta como examen. A media noche su número se alejó más (+0.15 contra -0.06).

- Exámenes X e Y3, 4,000 finales: con 98% de actas el error baja 38% (32% leyendo solo la web pública) y anuncia antes del final en 10% más noches. **El costo:** 4 llamadas equivocadas, contra 0 de la versión vigente. Si entran primero las mesas de un candidato, su margen contiene el resultado 86% a 91% de las veces.

**Recomendación:** no usarla para anunciar. Sirve para saber cuántos votos faltan en cada lugar.

**Para usarlo en vivo** hace falta saber qué mesas ya se contaron. ONPE lo entrega completo, con votos y local, en su "módulo especializado", que es [para personeros técnicos](https://www.elperuano.pe/noticia/296899-onpe-mostro-funcionamiento-del-sistema-informatico-a-personeros-de-fuerza-popular) y, en la primera vuelta, [también para observadores](https://rpp.pe/politica/elecciones/elecciones-2026-onpe-entrego-al-jne-la-base-de-datos-de-las-actas-electorales-y-los-informes-de-auditoria-noticia-1687737). Sin él: la lista pública de actas (`actas?pagina=`, de 100 en 100, unas 930 consultas) dice cuáles se contaron, y basta leer los votos de unas 4,000.

## El barrio tiene memoria
`python3 lab/historico/locales.py`. El mismo colegio de votación, cinco años después, con otras mesas, se inclina hacia el mismo lado respecto de su distrito: correlación de 0.79 entre las segundas vueltas de 2021 y 2026 (0.01 si se barajan los colegios). En primera vuelta: Keiko 0.66, López Aliaga 0.57, Castillo contra Sánchez 0.39. Es la única base que se encontró **dentro** de un distrito para una primera vuelta. No se usa todavía: solo 62% de los votos de 2026 está en un colegio con el mismo nombre en 2021.

## Límites
- **Cuatro elecciones reales, y Keiko está en las cuatro.** Una final sin ella solo se ha probado con elecciones inventadas. Los errores aparecen cuando el rival es nuevo: los 8 del examen B partían de una final con otro rival, y los 8 de F también tenían rivales nuevos. **Si el rival cambia, es más seguro partir solo de la primera vuelta.**
- Un segundo lugar decidido por 0.13 puntos, como el de 2026, no se puede llamar temprano. Ningún modelo honesto puede.
- Si se anulan actas en bloque, Quipu no lo anticipa: solo reserva 2% de los votos observados como duda.
- **En una final que termina con menos de 0.1 puntos (unos 18 mil votos), con 98% de las actas Quipu tiene adelante al que gana en 3 de cada 4 noches.** El conteo de ONPE, en 6 de cada 10. Ahí nadie debería anunciar, y Quipu casi nunca lo hace.
- **Lecturas que fallan** (examen AF: 800 noches, 0 anuncios equivocados). Si no llega un departamento, vale lo último que se vio de él (`backend/model/completar.js`). Si un distrito llega atrasado y su provincia no, esos votos se cuentan, pero no le cambian su % a ningún distrito: sumárselos hacía que Quipu aprendiera una tendencia que no existe y anunciara mal. Si el lector nunca lo vio, no hay cómo saberlo: sale la alerta de que falta representación.
- Los datos entran por un navegador abierto en la página de ONPE. Si ONPE cambia su página, hay que ajustar el recolector.

## Si se cambia el modelo
1. Editar `backend/model/quipu.js` y `lab/quipu/v32.py` a la vez. `cd lab/quipu && python3 paridad.py` regenera la referencia (necesita `data/real.pkl`, ver su README).
2. `cd backend && npm test`.
3. Escribir los límites para aprobar **antes** de examinar, y subirlos. Después: `node lab/noches/llamada.js correr 1200 SEMILLA x.json.gz aprender` (y `ciegos`), `node lab/noches/vivo.js 401 520 y.json.gz`, y `node lab/noches/llamada.js medir x.json.gz y.json.gz`.
4. Examen con **semillas nuevas**: `node lab/noches/examen.js 1500 SEMILLA` y `examen_primera.js 900 SEMILLA`. Con `GUARDAR=lab/noches/resultados/examen_segunda.json.gz` (o `examen_primera.json.gz`) el resultado queda guardado. Ajustar con unas y juzgar con otras.
5. `node scripts/generar_historia_quipu.js`, y las cifras de los exámenes en `frontend/src/pruebas/cifras.js`.
6. No agregar parches por escenario: si algo se rompe, buscar qué supuesto general está mal.
