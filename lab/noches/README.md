# Noches electorales

Todo corre con los datos del repo, sin descargar nada.

| Archivo | Qué responde |
|---|---|
| `recrear.js [n]` | ¿Qué habría dicho Quipu en las segundas vueltas de 2016 y 2021? `n` órdenes de llegada que pasan por lo que ONPE publicó |
| `recrear_primera.js [n]` | ¿Habría señalado a los dos finalistas en 2016, 2021 y 2026? |
| `observadas.js` | ¿Cuánto antes se sabía 2026 leyendo las actas observadas? 127 cortes reales |
| `examen.js n semilla` | Segunda vuelta: noches al azar sobre seis combinaciones de elección y referencia |
| `examen_primera.js n semilla` | Primera vuelta: lo mismo, con todos los candidatos |
| `llamada.js` | ¿Qué tan temprano se puede llamar sin retractarse? Simula noches de 52 cortes y compara reglas |
| `calibrar.js` | Enseña a reconocer el tipo de noche y lo examina con noches nuevas |
| `primera.js año` | Una primera vuelta, corte por corte |
| `mundo.js` | Herramientas: leer mesas, ordenar la llegada, armar cortes |

Lo medido queda en `resultados/`. Semillas de examen: 1001 (antes de corregir el volumen del exterior) y 1003 en segunda vuelta; 1002 en primera. Para la llamada: 51 para aprender y 2001 para examinar (`resultados/noches_*.json.gz`). Las demás menores de 100 se usaron para ajustar.

Cortes publicados de 2016 y 2021 (en `recrear.js`): prensa de esas fechas citando a ONPE. La República, El Comercio, La Prensa y TV Perú para 2016; RPP, Gestión y Canal N para 2021.
