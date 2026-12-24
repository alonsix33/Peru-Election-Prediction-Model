# Archivo histórico: seis elecciones, mesa por mesa

Resultados presidenciales del Perú de 2016, 2021 y 2026, primera y segunda vuelta. Todo está dentro del repo: no hace falta volver a descargar nada.

| Archivo | Qué es |
|---|---|
| `mesas/<eleccion>.csv.gz` | Una fila por mesa: `mesa, ubigeo, electores, emitidos, blancos, nulos, impugnados, <votos por organización>` |
| `../../backend/data/historico/<eleccion>.csv.gz` | Lo mismo sumado por distrito, y por país en el exterior (ubigeo `91`–`95`) |
| `mesas/r2_2026.csv.gz`, columna `llegada` | Hora UTC en que cada mesa apareció contabilizada, del 7 al 29 de junio de 2026 |
| `llegada_7j.csv.gz` | Esa misma hora, suelta |

`<eleccion>` es `r1_2016`, `r2_2016`, `r1_2021`, `r2_2021`, `r1_2026` o `r2_2026`.

## Códigos
- **Ubigeo de ONPE** (Lima 14, Callao 24), no el de INEI.
- 2016 y 2021 usan siglas (`fp` Keiko, `ppk`, `perulibre` Castillo, `rp` López Aliaga, `avpais` De Soto…).
- 2026 usa el código de ONPE: `8` Keiko, `10` Sánchez, `35` López Aliaga, `16` Nieto, `14` Belmont, `23` Álvarez, `2` López Chau. Lista completa en `backend/data/historico/partidos_2026.json`.

## Comprobación contra el total oficial
| Elección | Mesas | Diferencia |
|---|---|---|
| 2016, ambas vueltas | 77,307 | 0 votos |
| 2021 segunda vuelta | 86,488 | 1,148 de 17.6 millones |
| 2026 primera vuelta | 92,766 | menos de 100 por candidato |
| 2026 segunda vuelta | 92,766 | 17 votos |
| 2021 primera vuelta | 86,488 | **Incompleta por mesa**: 10,285 mesas sin votos (Lima y exterior). Por distrito sí está completa en el Perú; el exterior no |

`armar.py` repite la comprobación y se detiene si algo no cuadra.

## Fuentes (repos públicos, datos de ONPE)
- 2016: `anpicasso/dataEleccionesPeru2016`. Su README describe mal el orden: `blancos` y `nulos` van antes de los partidos.
- 2021: `jmcastagnetto/2021-elecciones-generales-peru-datos-de-onpe` y `jmcastagnetto/2021-segunda-vuelta-eleccion-presidencial-peru` (mesas recopiladas por ronderos.pe).
- 2026: `oscarzamora/onpeescraper` (primera) y `oscarzamora/onpe-scraper-2026-2` (segunda, licencia MIT). La hora de llegada sale del historial de git del segundo con `llegada.py`: 64 fotos, cada 5 a 10 minutos la primera noche.
