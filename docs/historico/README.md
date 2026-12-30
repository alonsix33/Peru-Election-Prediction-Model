# Histórico 2026

Documentos y modelos que ya cumplieron su función. Se conservan para entender qué se decidió y por qué.

| Documento | Qué es |
|---|---|
| `POST_MORTEM_2026.md` | Primera vuelta: qué falló en el modelo de encuestas |
| `POST_MORTEM_R2_2026.md` | Segunda vuelta: la noche del 7 de junio y el conteo hasta el 100% |
| `ELECTION_NIGHT_PLAN.md` | Diseño del proyector que corrió esa noche |
| `BACKTESTING_2021.md`, `BACKTESTING_HISTORICO.md` | Modelo de encuestas probado en elecciones pasadas |
| `POST_ELECTION_EVALUATION.md`, `PERU_ELECTION_MODEL_2026_MASTER_PLAN_v2.md` | Plan original y pauta de evaluación |
| `CLAUDE_junio_2026.md` | Notas de trabajo de 2026, completas |

Código histórico: `backend/model/historico/` (proyector del 7 de junio), `scripts/historico_2026/` (recolección y análisis de ese año). Sus proyecciones, recalculadas con el modelo ya corregido: `backend/data/historico/proyecciones_v2_r2_2026.json` y `GET /api/historico/junio-2026`.

## Qué dijo la primera versión, en vivo
Es lo único que se puede afirmar sobre esa noche. La página lo cuenta en "¿Ya trabajó en una noche de verdad?". Las proyecciones guardadas no sirven de prueba: se borraron y se volvieron a calcular después de cada corrección (`re-project-all`). La hora la pone GitHub.

| Cuándo (Lima) | Qué dijo | Qué pasó | Prueba |
|---|---|---|---|
| 7 de junio, hasta las 10:13 p. m. | Sánchez adelante, con 55% a 57% | Ganó Keiko. Era un error: Lima salía del cálculo a mitad del conteo | PR 156 a 158; `POST_MORTEM_R2_2026.md`, "Los Tres Bugs" |
| 8 de junio, 6:00 a. m., 92.1% de actas | Gana Keiko, con 50.09% a 50.11% | Terminó con 50.13% | Commit `fc296a3`, de las 7:33 a. m. En ese momento ONPE también mostraba adelante a Keiko |
| 10 de junio, 10:35 a. m., 97.7% de actas, Sánchez adelante por 8 mil votos en el conteo de ONPE | Keiko lo pasa con 98.1% (entre 97.9% y 98.4%) | Lo pasó a las 10:42 p. m., con 98.2% | PR 186 |

Entre una y otra también falló: la madrugada del 10 de junio mostró 2% de probabilidad para Keiko por un error en el extranjero (corregido a las 12:55 a. m., PR 176). Por eso no se puede decir que "nunca cambió de opinión".
