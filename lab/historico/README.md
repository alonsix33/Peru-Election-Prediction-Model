# Archivo histórico: seis elecciones mesa por mesa, y 2011 por distrito

Resultados presidenciales del Perú de 2011, 2016, 2021 y 2026, primera y segunda vuelta. Todo está dentro del repo: no hace falta volver a descargar nada. Las regionales y municipales tienen su propia carpeta: [`regionales/`](regionales/README.md).

| Archivo | Qué es |
|---|---|
| `mesas/<eleccion>.csv.gz` | Una fila por mesa: `mesa, ubigeo, electores, emitidos, blancos, nulos, impugnados, <votos por organización>` |
| `locales_2021.csv.gz` y `locales_2026.csv.gz` | El local de votación de cada mesa: `mesa, local`. `locales.py` compara el voto de un mismo colegio entre las dos elecciones |
| `../../backend/data/historico/<eleccion>.csv.gz` | Lo mismo sumado por distrito, y por país en el exterior (ubigeo `91`–`95`) |
| `mesas/r2_2026.csv.gz`, columna `llegada` | Hora UTC en que cada mesa apareció contabilizada, del 7 al 29 de junio de 2026 |
| `llegada_7j.csv.gz` | Esa misma hora, suelta |
| `../../backend/data/historico/r1_2011.csv.gz` y `r2_2011.csv.gz` | 2011, solo por distrito y país: las columnas `mesas` y `sd` están vacías |
| **`noches/r1_2026/` y `noches/r2_2026/`** | **Las dos noches de 2026 completas**, listas para usar: por acta, distrito, provincia, departamento y país (ver abajo) |
| `orden_7j.csv.gz`, `orden_12a.csv.gz` | A qué hora se vio cada acta en la web de ONPE, en segunda y primera vuelta |
| `cortes_nacionales_7j.csv`, `cortes_nacionales_12a.csv.gz` | Los totales oficiales del país cada 6 minutos: 932 y 726 cortes. Sirven para verificar |
| `linea_12a.csv.gz` | Primera vuelta: hora oficial en que cada oficina de ONPE digitalizó, contó u observó cada acta, y el motivo |
| `cortes_onpe_2011.csv` | Lo que ONPE fue publicando del 5 al 17 de junio de 2011, con hora y fuente de cada cifra. No hay nada antes del 75% de actas |

`<eleccion>` es `r1_2016`, `r2_2016`, `r1_2021`, `r2_2021`, `r1_2026` o `r2_2026`.

## Las dos noches de 2026, sin huecos
Ningún registro estaba completo. El propio (127 cortes) se detuvo de 1:02 a 5:56 a.m. y a 54 cortes les faltaban departamentos. Se armaron juntando lo que guardaron varias personas en repos públicos.

```bash
python3 lab/historico/agrupar.py ver r1_2026 departamento "13/04 22:00"     # cómo iba el conteo a esa hora de Lima
python3 lab/historico/agrupar.py ver r2_2026 distrito "08/06 03:00"         # niveles: acta, distrito, provincia, departamento, nacional
```
Los archivos de `noches/` tienen una fila cada vez que un lugar cambió, con todos los candidatos (36 en primera vuelta), blancos, nulos y actas. `actas.csv.gz` trae las 92,766 con su hora.

**7 de junio (`rompecabezas_7j.py`).** La hora de cada acta sale del código del PDF que ONPE creó al contarla (los primeros 8 caracteres son la fecha), de 21 descargas oficiales mesa por mesa y de los 127 cortes propios.

| Contra los votos nacionales oficiales, que no se usaron para armar | Antes | Ahora |
|---|---|---|
| 1 a 6 a.m., cuando el registro propio estaba detenido | 1.000 puntos de error | **0.006** |
| 10:50 p.m. a 1 a.m. | 0.179 | **0.018** |
| 8 a 10:50 p.m. | 0.148 | **0.101** |

En 550 lecturas por región de ese hueco, de otro recolector, el error medio es 0.03 puntos. A las 9:54 p.m. había 1,152 distritos sin votos según ONPE: los mismos 1,152 que aquí.

**12 de abril (`rompecabezas_12a.py`).** ONPE no publicó en el orden en que contó: Lima y Callao transmitían directo y aparecían al instante; el resto esperaba en una cola que llegó a durar más de un día. A las 4:26 a.m. ya había 60,640 actas contadas y solo 45,461 en la web. Se reconstruye lo **publicado**, que es lo que un modelo habría podido leer.
- **Desde las 10 p.m. del 13 de abril** hay 41 fotos por distrito: 98% de 85,132 lecturas cuadran exactas en los 36 candidatos a la vez.
- **Antes de eso es una estimación**: el avance de cada departamento se despeja de los votos nacionales de los 36 candidatos. Escondiéndole las 10 primeras fotos, ubicó bien al 97% de las actas por departamento y acertó 92% de los votos por distrito.

Para rehacerlo se necesitan los repos de "Fuentes" en una carpeta (`FUENTES=...`). `verificar_7j.py` repite la comprobación.

## Códigos
- **Ubigeo de ONPE** (Lima 14, Callao 24), no el de INEI.
- 2016 y 2021 usan siglas (`fp` Keiko, `ppk`, `perulibre` Castillo, `rp` López Aliaga, `avpais` De Soto…).
- 2011 usa `gp` Humala, `fp` Keiko, `pp_kuczynski`, `toledo`, `castaneda` y otros. Dos distritos cambiaron de código después: Putumayo (`150107`, hoy `150901`) y Teniente Manuel Clavero (`150114`, hoy `150903`).
- 2026 usa el código de ONPE: `8` Keiko, `10` Sánchez, `35` López Aliaga, `16` Nieto, `14` Belmont, `23` Álvarez, `2` López Chau. Lista completa en `backend/data/historico/partidos_2026.json`.

## Comprobación contra el total oficial
| Elección | Mesas | Diferencia |
|---|---|---|
| 2011, ambas vueltas | sin dato por mesa | 0 votos contra las actas de proclamación del JNE, en el país y en cada departamento |
| 2016, ambas vueltas | 77,307 | 0 votos |
| 2021 segunda vuelta | 86,488 | 1,148 de 17.6 millones |
| 2026 primera vuelta | 92,766 | menos de 100 por candidato |
| 2026 segunda vuelta | 92,766 | 17 votos |
| 2021 primera vuelta | 86,488 | **Incompleta por mesa**: 10,285 mesas sin votos (Lima y exterior). Por distrito sí está completa en el Perú; el exterior no |

`armar.py` repite la comprobación y se detiene si algo no cuadra.

## Fuentes (repos públicos, datos de ONPE)
- 2011: `CAP-CoyunturasCriticas/BookMaps2011` (licencia MIT). Coincide distrito por distrito con otras dos extracciones. Los votos de Fuerza Social, que renunció, van en `nulos`, como los contó el JNE. El archivo por mesa existe en datosabiertos.gob.pe, pero entonces ese sitio no dejaba descargar a programas. En diciembre de 2026 sí dejó (así se bajaron las municipales).
- 2016: `anpicasso/dataEleccionesPeru2016`. Su README describe mal el orden: `blancos` y `nulos` van antes de los partidos.
- 2021: `jmcastagnetto/2021-elecciones-generales-peru-datos-de-onpe` y `jmcastagnetto/2021-segunda-vuelta-eleccion-presidencial-peru` (mesas recopiladas por ronderos.pe).
- 2026, las dos noches: `noamlv/segunda_vuelta_escenarios` (21 descargas oficiales mesa por mesa), `julioperalta333/EleccionesPeru2026` (totales nacionales cada 6 minutos, las dos vueltas), `cztpe/conteoONPE` (41 fotos por distrito, primera vuelta), `malexandersalazar/onpe-eleccion-presidente-2026-database-backup` (línea de tiempo oficial de cada acta, primera vuelta) y `LeInS-dev/onpe-segunda-vuelta-2026` (regiones, para verificar).
- 2026: `oscarzamora/onpeescraper` (primera) y `oscarzamora/onpe-scraper-2026-2` (segunda, licencia MIT). La hora de llegada sale del historial de git del segundo con `llegada.py`: 64 fotos, cada 5 a 10 minutos la primera noche.
