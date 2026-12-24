# Investigación original de Quipu (Python)

Cómo se llegó al modelo. **No forma parte de producción.** Lo vigente: `backend/model/quipu.js`; los exámenes actuales, en `lab/noches/`. Aquí "v3" y "v3.2" son los nombres de trabajo de Quipu.

## Datos guardados aquí
| Archivo | Contenido |
|---|---|
| `data/real/{a,b,c}.csv.gz` | 127 cortes reales de ONPE (7–28 jun 2026) con votos por distrito, provincia, departamento, continente y país. Exportados de `onpe_live_snapshots` con `export_*.sql` |
| `data/live_projection_final.json.gz` | Respuesta de `/api/live-projection` al 100% de actas |

Formato de las columnas `dist`, `prov`, `dept`, `pais`: `ubigeo:votos_KF:votos_RSP[:pct_actas[:actas_total]]`, separados por `;`. `leer.py` los abre y falla si el archivo está truncado.

## Reproducir
Necesita Python con numpy, scipy, pandas, matplotlib y los dos repos públicos de `jmcastagnetto` con ONPE 2021 (carpeta en `JMC_DIR`).
```bash
python3 build.py && python3 e2.py && python3 twin.py && python3 chk.py && python3 realfeed.py && python3 examen.py
```
Orden de lectura: `e1`/`e2` (qué predice la 2da vuelta) → `e3` (sesgo de llegada) → `lite` (v3 por depto) → `twin` (gemelo por mesa) → `gp` (v3 distrital) → `examen` (modelo congelado antes de ver los datos reales) → `minis` (calibración) → `cut21` (corte real 2021) → `gp31` (v3.1) → `v31` (ablaciones).

## Etapa 3: a prueba de estrés (v3.2, `v32.py`)
| Script | Qué hace |
|---|---|
| `estres.py N semilla [v32\|gp31] [b]` | Fotos sueltas: 25 formas extremas de llegada × 5 mundos. `b` corre las 10 familias de examen |
| `noches.py N semilla [procesos] [x]` | Noches completas de 24 cortes con orden propio. `x` = sesgo extremo |
| `examen_final.py` | Junta el examen en `data/examen.json` |
| `paridad.py` | Valores de referencia para la prueba de paridad con JavaScript |

Las noches usan los votos reales por distrito y, en 4 de cada 5, un resultado alterado al azar o el de 2021.
