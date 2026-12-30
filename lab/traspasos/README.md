# ¿A dónde se fue el voto?

Entre la primera y la segunda vuelta de un mismo año las mesas son las mismas: votan las mismas personas. Con 77,267 mesas de 2016, 76,962 de 2021 y 92,717 de 2026 se calcula qué reparto explica mejor a todas a la vez.

| Archivo | Qué hace |
|---|---|
| `traspaso.py` | Estima el reparto por elección y por departamento → `traspasos.json`, y lo esperado contra lo que pasó en cada mesa → `mesas_<año>.csv.gz` |
| `inclinacion.py` | ¿Dónde saca sus votos un candidato dice a quién se irán? → `inclinacion.json` |
| `juntas.py` | Lo mismo aprendiendo de todas las elecciones menos una, y probando en esa → `juntas.json` |
| `hipotesis.js` | La hipótesis aplicada a una línea base. Descartada: solo la usan los exámenes |
| `sin_keiko.py` | ¿Y en finales sin Keiko? 1990, 2001 y 2006 → `sin_keiko.json` |
| `noches.js` | ¿Mejora la proyección cuando el rival es nuevo? (exámenes Q, S y V) |

`mesas_<año>.csv.gz`: `mesa, ubigeo, keiko_1a, rival_1a, esperado_2a, keiko_2a, votos_2a` (porcentajes; `esperado_2a` es lo que habría sacado Keiko si esa mesa se movía como el resto de su departamento).

## Lo que se ve
De cada 100 que votaron por cada uno en primera vuelta, cuántos fueron a Keiko y cuántos a su rival:

| 2026 | Keiko | Sánchez | | 2021 | Keiko | Castillo |
|---|---|---|---|---|---|---|
| López Aliaga | 100 | 0 | | López Aliaga | 100 | 0 |
| Álvarez | 83 | 10 | | De Soto | 98 | 0 |
| Nieto | 56 | 33 | | Acuña | 54 | 29 |
| Belmont | 0 | 100 | | Lescano | 0 | 100 |
| López Chau | 0 | 100 | | Mendoza | 0 | 100 |

El reparto explica entre 85% y 93% de lo que varía Keiko entre mesas. Cambia por región: los de Nieto fueron 60 a 30 con Keiko en Lima, y 41 a 46 en Arequipa.

## Juntar todas las elecciones
A cada candidato se lo cataloga por su **cercanía**: si saca sus votos donde es fuerte un finalista o el otro, en esa misma primera vuelta. No hace falta saber quién es ni haberlo visto antes. Con las otras elecciones se aprende qué parte de sus votantes se va con cada finalista según esa cercanía (una sola curva, dos números).

| Error del mapa por distrito, antes de contar un voto | 2011 | 2016 | 2021 | 2026 |
|---|---|---|---|---|
| Solo los votos de los dos finalistas (hoy) | 4.30 | 7.05 | 5.08 | 4.55 |
| Lo aprendido de las otras tres | 3.90 | 2.65 | 4.38 | 3.26 |
| Con el traspaso verdadero (tope) | 2.54 | 2.19 | 3.30 | 2.39 |

La curva sale casi igual sin importar cuál se deje fuera (-1.2 a -1.5 y 9.0 a 9.5): el patrón es estable desde 2011. En la noche, partiendo de ahí, el error baja 40% con 10% de actas y 50% con 20% (examen S, 360 noches, 0 llamadas equivocadas).

## Y por qué no se usa
En las cuatro estuvo Keiko. Se probó con tres finales sin ella que nadie había usado (`sin_keiko.py`, por departamento, examen U):

| Error del mapa por departamento | Hoy | Con la curva |
|---|---|---|
| 1990, Vargas Llosa y Fujimori | 9.94 | **11.45** |
| 2001, Toledo y García | 2.53 | 2.51 |
| 2006, García y Humala | 5.31 | 2.86 |

En 1990 los apristas se fueron con Fujimori aunque sacaban sus votos donde ganaba Vargas Llosa. En 600 países inventados donde el patrón no se cumple, suponerlo sube el error 12 a 14% (examen T). El patrón es, en buena parte, cómo se mueve el voto a favor o en contra del fujimorismo, y en 2031 Keiko no podría postular (artículo 112 de la Constitución: sin reelección inmediata).

Quedó en `hipotesis.js`, fuera de producción, para poder repetir los exámenes.

**Lo que sí se adoptó** (examen V) es no suponer nada: Quipu mira toda la primera vuelta y aprende esa noche a dónde se van los votos. Baja el error 24% con 20% de actas en 1,500 países inventados, y mejora en 2016, 2021 y 2026 por separado.

## Límites
- **Es inferencia ecológica.** El voto es secreto: se ve cómo cambió cada mesa, no cada persona. Los extremos (0 y 100) exageran: lo cierto es "casi todos".
- **El ± que imprime `traspaso.py` mide cuánto cambia el cálculo con otras mesas**, no ese problema de fondo.
- **Aprender de una sola elección no sirve** (examen Q): con la inclinación según la final anterior se acierta hacia dónde (correlación 0.93 en 2021 y 0.91 en 2026), pero no cuánto, y empeoró el mapa de 2021 en 15%. Juntarlas todas lo corrige.
- Son cuatro elecciones, y en las cuatro estuvo Keiko. En 2016 la final fue entre dos candidatos de derecha y la inclinación sirve mucho menos (0.42).
