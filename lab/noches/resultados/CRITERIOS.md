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
