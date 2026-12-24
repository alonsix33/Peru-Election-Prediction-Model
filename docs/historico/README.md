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

Código histórico: `backend/model/historico/` (proyector del 7 de junio), `scripts/historico_2026/` (recolección y análisis de ese año). Sus proyecciones, tal como salieron: `backend/data/historico/proyecciones_v2_r2_2026.json` y `GET /api/historico/junio-2026`.
