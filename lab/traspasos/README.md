# ¿A dónde se fue el voto?

Entre la primera y la segunda vuelta de un mismo año las mesas son las mismas: votan las mismas personas. Con 77,267 mesas de 2016, 76,962 de 2021 y 92,717 de 2026 se calcula qué reparto explica mejor a todas a la vez.

| Archivo | Qué hace |
|---|---|
| `traspaso.py` | Estima el reparto por elección y por departamento → `traspasos.json`, y lo esperado contra lo que pasó en cada mesa → `mesas_<año>.csv.gz` |
| `inclinacion.py` | ¿Dónde saca sus votos un candidato dice a quién se irán? → `inclinacion.json` |
| `noches.js` | ¿Mejora la proyección cuando el rival es nuevo? (examen Q) |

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

## Límites
- **Es inferencia ecológica.** El voto es secreto: se ve cómo cambió cada mesa, no cada persona. Los extremos (0 y 100) exageran: lo cierto es "casi todos".
- **El ± que imprime `traspaso.py` mide cuánto cambia el cálculo con otras mesas**, no ese problema de fondo.
- **La inclinación dice hacia dónde, no cuánto.** Sin asignar a nadie a mano, la correlación con el traspaso es 0.93 en 2021 y 0.91 en 2026. Pero trasladar la receta de una elección a otra empeoró el mapa de 2021 en 15%: es sobreajuste y se descartó.
- Son tres elecciones, y en las tres estuvo Keiko. En 2016 la final fue entre dos candidatos de derecha y la inclinación sirve mucho menos (0.42).
