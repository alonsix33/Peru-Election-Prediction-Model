# Noches electorales

Todo corre con los datos del repo, sin descargar nada.

| Archivo | Qué responde |
|---|---|
| `recrear.js [n]` | ¿Qué habría dicho Quipu en las segundas vueltas de 2016 y 2021? `n` órdenes de llegada que pasan por lo que ONPE publicó |
| `recrear_primera.js [n]` | ¿Habría señalado a los dos finalistas en 2016, 2021 y 2026? |
| `observadas.js` | ¿Cuánto antes se sabía 2026 leyendo las actas observadas? 127 cortes reales |
| `examen.js n semilla` | Segunda vuelta: noches al azar sobre seis combinaciones de elección y referencia |
| `examen_primera.js n semilla` | Primera vuelta: lo mismo, con todos los candidatos |
| `llamada.js` | ¿Cuántas veces se equivoca la llamada, y a qué altura sale? `correr` simula noches de 52 cortes, `medir` las evalúa |
| `vivo.js` | 2016 y 2021 desde su primer reporte, con un corte por punto de actas. Con `FIEL=1` pasa por cada cifra que publicó ONPE |
| `primera.js año` | Una primera vuelta, corte por corte |
| `completa.js` | Las dos noches reales de 2026, sin huecos. `segunda` y `primera` son los exámenes L y M; `ceros`, los distritos que aún no tenían votos |
| `acta_por_acta.js` y `.py` | ¿Sería más preciso leer cada acta? (examen P) |
| `tramo_final.js` y `.py` | Exploración: pasado el 88% de actas, ¿cuánto se gana sabiendo cuáles faltan? |
| `finales.js` | Finales inventadas sobre mesas reales: Quipu por distrito contra Quipu sabiendo qué mesas faltan (exámenes X e Y3) |
| `mesas.js` | La capa por mesa que usa `finales.js`. Examinada, sin conectar a la página |
| `inventadas.js` | Elecciones inventadas: otros candidatos, otro mapa y otra llegada en cada noche. Trae también las cosas raras (`RARO`) |
| `extrema.js` | La prueba extrema (AA), el examen del cruce (AB) y el del lector que falla (AE) |
| `regionales.js` | Municipales: Lima, Callao y las 196 provincias con las fotos reales del 4 de octubre de 2026. Exploración |
| `repetir.js` | Corre otra vez las mismas noches de un examen guardado, con el modelo de ahora, y compara. Es la prueba de que un cambio no empeora lo anterior |
| `mundo.js` | Herramientas: leer mesas, ordenar la llegada, armar cortes |

Lo medido queda en `resultados/`. Semillas de examen: 1001 (antes de corregir el volumen del exterior) y 1003 en segunda vuelta; 1002 en primera. Para la llamada: desarrollo 61 y órdenes 1 a 120; examen 3001, 3002, 3003 y órdenes 201 a 320 (`resultados/CRITERIOS.md`). Las menores de 100 se usaron para ajustar.

Cortes publicados de 2016 y 2021 (en `recrear.js`): prensa de esas fechas citando a ONPE. La República, El Comercio, La Prensa y TV Perú para 2016; RPP, Gestión y Canal N para 2021.
