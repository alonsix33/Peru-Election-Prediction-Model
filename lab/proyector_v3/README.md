# Laboratorio del proyector v3

Investigación y pruebas del modelo de noche electoral v3. **No forma parte de producción.**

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
