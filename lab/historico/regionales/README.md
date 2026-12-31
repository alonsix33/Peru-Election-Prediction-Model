# Elecciones regionales y municipales: 2010, 2014, 2022 y 2026

Votos mesa por mesa y, de 2026, cómo avanzó el conteo. Todo está aquí: no hace falta volver a descargar nada. **Falta 2018**, que no apareció en el portal de datos abiertos.

| Archivo | Qué es |
|---|---|
| `mesas/provincial_<año>.csv.gz` | Alcalde provincial, una fila por mesa. Lima es la provincia `1401`; el Callao, `2401` |
| `mesas/distrital_<año>.csv.gz` | Alcalde distrital. El distrito capital de cada provincia no elige uno propio |
| `mesas/gobernador_<año>.csv.gz` | Gobernador regional: 2010, 2014 y 2022. **De 2026 no hay por mesa** |
| `oficial_2026.csv.gz` | Los totales de ONPE al 100% (23 de noviembre de 2026): 25 regiones, 196 provincias y 1,696 distritos. `provincial_en_lima` es la alcaldía de Lima en cada uno de sus 43 distritos |
| `segunda_vuelta_2026.csv.gz` | Las 15 segundas vueltas de gobernador, al 100%. Solo porcentajes, con un decimal |
| **`noche_2026/`** | **El conteo del 4 al 7 de octubre de 2026**, una fila cada vez que un lugar cambió: `gobernador` (por región), `provincial` (por provincia), `provincial_por_distrito` y `distrital` |
| `partidos.csv.gz`, `noche_2026/partidos.csv.gz` | Nombre de cada código, por lugar. El segundo tiene los códigos como estaban esa noche |
| `locales_2026.csv.gz` | Nombre del colegio de cada código de local |

Los votos van como `137:83 98:82 94:38` (código del partido y votos, de más a menos). Horas en hora de Lima. `cuadra` es 1 si los votos por partido suman el total que ONPE daba en esa misma foto.

```bash
python3 -I lab/historico/regionales/armar.py verificar      # comprueba lo guardado (unos segundos)
node lab/noches/regionales.js ver 140100                    # la noche de Lima, con Quipu al costado
```

## Qué tan completo está
| | |
|---|---|
| Actas de 2026 | 157,159 de 157,159: 89,935 provinciales y 67,224 distritales |
| Sin votos por mesa | 5,127 que estaban observadas al bajarlas, en octubre. Sí están en `oficial_2026` |
| Contra el total oficial de 2026 | Se apartan 0.12% (provincial) y 0.21% (distrital), por esas actas. En 5 lugares, reñidos o con muchas observadas, cambian al ganador: para saber quién ganó, usar siempre `oficial_2026` |
| Lima 2022 | 52,902 votos de ventaja, igual que la cifra de ONPE |
| Lima esa noche | 68 fotos distintas por distrito (mediana), y hasta 130 |
| Resto del país | Cada provincia, 23 fotos distintas en promedio. Sus distritos, pocas: suelen ir atrasados respecto de su provincia |

**Huecos.** La alcaldía distrital empieza a las 9:31 a. m. del 5 de octubre, con 90% contado: antes, quien guardaba estos datos leía por error la provincial (está en su fe de erratas). En `distrital_2022` se dejaron fuera 6 filas dañadas de La Esperanza (Trujillo), que ya vienen así del portal.

## Trampas
- **Un partido puede cambiar de código después de la noche.** En cinco provincias de Puno, Somos Perú pasó de 94 a 161. Unir siempre por nombre: por código, Moho parecía tener otro ganador.
- El portal mezcla dos codificaciones de tildes, y en 2010 el nombre de un partido trae un salto de línea en medio.
- Los códigos de partido de un año no sirven para otro.
- Las fuentes traen el DNI de cada candidato. Aquí se dejó fuera.

## Qué enseñan
**Decisión de diciembre de 2026: se guarda la data, y Quipu no se publica ni se usa en municipales.** Ayuda al comienzo y a la mitad, pero no al final, y en Lima 2026 ONPE tuvo adelante al ganador en todos los cortes revisados. Lo que sigue queda como referencia.

- **Lima es buen terreno para Quipu.** El 4 de octubre, con 63.8% de actas, el conteo de ONPE daba 0.17 puntos de ventaja y Quipu 0.99. Terminó en 0.87. En 240 noches armadas con los votos de 2010, 2014, 2022 y 2026, y el ritmo real de llegada de 2026, no anunció a nadie que no ganara, y a mitad del conteo se equivocaba entre 0.2 y 1.1 puntos (ONPE, entre 1.3 y 2.6).
- **En las provincias chicas no aporta.** En las 196 noches reales tampoco se equivocó de ganador, pero a mitad del conteo su error es igual al de ONPE (2.5 puntos), y su margen contiene el resultado en 80% a 92% de los casos, cuando debería ser 95%. **Antes de usarlo fuera de Lima hay que ampliar ese margen.**
- **En una distrital casi no hay nada que proyectar**: la mediana son 12 actas. 354 de 1,693 se definieron por menos de 50 votos, y Conima (Puno) empató 671 a 671.
- **La regla del anuncio es demasiado lenta para una ciudad.** La alerta "faltan cortes" se pensó para un país con miles de distritos. En el Callao, que se ganó por 37 puntos, espera hasta las 8 a. m.; sin ella habría anunciado a las 11:45 p. m. Sin esa alerta tampoco hubo equivocadas, pero falta un examen con los límites escritos antes.
- **La segunda vuelta regional es el caso ideal**, dos candidatos y muchos distritos: 7 de 15 regiones dieron la vuelta a la primera, y 4 terminaron entre 50.1% y 50.4%.

Todo esto es exploración: las noches se vieron antes de fijar límites, así que no cuenta como examen. En las noches armadas, el sesgo de llegada dentro de cada distrito es un supuesto. Resultados: `lab/noches/resultados/regionales_*.txt`.

## Fuentes (datos de ONPE)
- 2010, 2014 y 2022: `datosabiertos.gob.pe/sites/default/files/ERM<año>_{Municipal_Provincial,Municipal_Distrital,Gobernador_Vicegobernador}.zip`. En diciembre de 2026 sí se dejó descargar con un programa.
- Mesas y totales finales de 2026: `cmucching/dashboard-erm-2026` (sin licencia declarada; los datos son de ONPE).
- La noche de 2026: `fastestShipper/erm2026` (datos CC BY 4.0). Cada foto sale de su historial de git, con las respuestas originales de ONPE.
- Segunda vuelta de 2026: `mango-sphere/quien-gano` (licencia MIT). Avisa que desde diciembre ONPE también bloquea a los lectores automáticos, y que lo resolvió leyendo desde el propio navegador.
