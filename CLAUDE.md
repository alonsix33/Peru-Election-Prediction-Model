# CLAUDE.md — Modelo electoral del Perú

Contexto para trabajar en este repo. El mapa de carpetas está en `README.md`; aquí va lo que no se deduce del código.
Actualizar cuando un hallazgo cambie la calibración o la arquitectura.

## Estado
- **Quipu 5.6** es el proyector vigente de la noche electoral, para primera y segunda vuelta. Explicación y límites: `docs/QUIPU.md`.
- El proyector que corrió el 7 de junio de 2026 (v2) es histórico: `backend/model/historico/`. No se modifica. Las proyecciones de `backend/data/historico/proyecciones_v2_r2_2026.json` **no son lo que se vio esa noche**: se recalcularon con el modelo ya corregido (`re-project-all`). Lo que dijo en vivo, con su prueba: `docs/historico/README.md`.
- El modelo de encuestas 2026 está congelado: `docs/MODELO_ENCUESTAS.md`. Ya no aparece en la página.
- **La página** (`frontend/src`) tiene dos partes: Resultados y Nuestras pruebas. No lleva nombres de candidatos: todo llega de `/api/quipu`. Diseño aprobado por el usuario como "El marcador".
- **También es una aplicación instalable** (PWA) en iPhone, Android y computadora. Al abrir pide lo último a internet; sin internet muestra lo último que llegó y lo dice. `frontend/src/sw.js` y `aplicacion.js`.
- Próxima elección: guía completa en `docs/NOCHE_ELECTORAL.md`. Ya están generadas la configuración (`r1_2031`, `r2_2031` en `backend/config/elecciones.js`) y la línea base de la primera vuelta.
- Las notas de trabajo de 2026, completas: `docs/historico/CLAUDE_junio_2026.md`.

## Despliegue
| Parte | Dónde | Cuándo |
|---|---|---|
| Backend | Railway (`railway.toml`, `nixpacks.toml`) | Cada merge a `main` |
| Frontend | Cloudflare Pages | Cada merge a `main` |
| Base | PostgreSQL en Railway | `startup.js` crea lo que falte, sin borrar |

**Un merge a `main` va directo a producción.** Antes: `npm test`, `npm run ensayo`, `npm run build` del frontend, `node scripts/pruebas/pantallas.js` y `node scripts/pruebas/aplicacion.js`.
Variables en Railway: `DATABASE_URL`, `ADMIN_SECRET`, `ELECCION_ACTIVA` (opcional). En el frontend, `VITE_API_URL`.

## Comandos
```bash
cd backend && npm test            # ~1 min: backtest, servicio, tres elecciones
cd backend && npm run backtest    # solo los 127 cortes reales
DATABASE_URL=postgres://postgres@localhost:5432/ensayo npm run ensayo   # noche completa; base local y vacía
node scripts/pruebas/pantallas.js [320,412]  # si cambia la página: textos que se salen, se cortan o se montan, en 15 anchos (~1 min; antes, npm run build)
node scripts/pruebas/aplicacion.js          # si cambia sw.js, aplicacion.js, api.js o vite.config.js: instalar, sin internet, versión nueva, falla de Cloudflare (~30 s)
node lab/noches/examen.js 240 1             # noches al azar, segunda vuelta (~1 min)
node lab/noches/examen_primera.js 48 1      # primera vuelta (~1 min)
node lab/noches/llamada.js correr 1200 SEMILLA x.json.gz ciegos && node lab/noches/llamada.js medir x.json.gz   # la llamada (~8 min)
node lab/noches/vivo.js 401 520 y.json.gz   # 2016 y 2021 en vivo (~3 min)
node lab/noches/completa.js segunda         # las noches reales de 2026, completas (también: primera, observadas, ceros)
node lab/noches/recrear.js 120              # 2016 y 2021
node lab/noches/recrear_primera.js 40       # primeras vueltas
node lab/noches/referencia.js 12 1 2021     # ¿conviene partir de la final anterior? (~1 min)
node lab/noches/finales.js 0-150 SEMILLA x.json.gz && node lab/noches/finales.js medir x.json.gz   # finales reñidas, por distrito y por mesa (~1 min)
node lab/noches/extrema.js 0-1000 SEMILLA x.json.gz [cruce|lector] && node lab/noches/extrema.js medir x.json.gz   # finales de 0.01 a 0.5 puntos con cosas raras, Quipu y el cruce (~9 min)
node lab/noches/regionales.js reales        # municipales 2026: las 196 provincias esa noche (~15 s; también: ver 140100 | lima 60 1)
node lab/noches/repetir.js examen_ZF_0.json.gz ...   # si cambia el modelo: las mismas noches de un examen guardado, antes y ahora
node scripts/armar_linea_base.js            # sin argumentos muestra ejemplos
node scripts/generar_historia_quipu.js      # si cambia el modelo: recorrido de 2026 para la página (~2 min; por separado: segunda | primera)
node scripts/generar_en_vivo.js            # si cambia el modelo o /api/quipu: la elección inventada de la página (#en-vivo)
node scripts/noche/noche_inventada.js 7 4   # ver la página en vivo con candidatos ficticios (con npm run dev en frontend)
node lab/noches/inventadas.js segunda 100 1 x.json.gz && node lab/noches/inventadas.js medir x.json.gz   # elecciones inventadas
```

## Datos: todo está en el repo
| Qué | Dónde |
|---|---|
| Seis elecciones, mesa por mesa (2016, 2021, 2026) | `lab/historico/mesas/` |
| Lo mismo por distrito y país, y 2011 solo así | `backend/data/historico/*.csv.gz` |
| 127 cortes reales de ONPE del 7 al 28 de junio de 2026 | `lab/quipu/data/real/` (leer con `scripts/pruebas/lib_cortes_r2_2026.js`) |
| **Las dos noches de 2026 completas**: por acta, distrito, provincia, departamento y país | `lab/historico/noches/` (ver una hora: `python3 lab/historico/agrupar.py ver r1_2026 distrito "13/04 22:00"`) |
| A qué hora se vio cada acta en la web | `lab/historico/orden_7j.csv.gz` y `orden_12a.csv.gz` |
| El local de votación de cada mesa, 2021 y 2026 | `lab/historico/locales_*.csv.gz` |
| A dónde se fue el voto de primera a segunda vuelta | `lab/traspasos/` |
| Actas observadas, con sus votos y fechas | `lab/historico/observadas_7j.csv.gz` |
| Regionales y municipales 2010, 2014, 2022 y 2026, por mesa, y la noche del 4 de octubre de 2026 | `lab/historico/regionales/` (su `README.md` trae huecos y hallazgos) |
| Resultados de los exámenes | `lab/noches/resultados/` |

Fuentes y verificación contra los totales oficiales: `lab/historico/README.md`.

## Trampas conocidas
- **Ubigeo de ONPE ≠ INEI.** Lima 14, Callao 24, Puno 20, Cusco 07. Exterior: 91 a 95, el país son los 4 primeros dígitos.
- **ONPE solo responde desde su propia página.** A un servidor externo le devuelve HTML con código 200. Por eso existe el recolector en el navegador. `ONPE_POLLING_ENABLED` nunca funcionó.
- **ONPE frena tras ~1,500 consultas seguidas.** El recolector reintenta y rota el orden; el de junio perdía siempre los departamentos del final (54 de 127 cortes).
- **`llegada` en `mesas/r2_2026.csv.gz` no es la hora de ONPE** en la primera noche: es cuándo la leyó otro recolector que iba atrasado. Para el orden real usar `orden_7j.csv.gz`.
- **Los 127 cortes propios no son la verdad completa.** Se detuvieron de 1:02 a 5:56 a.m., a 54 les faltan departamentos enteros y cada distrito va 2 a 10 minutos atrasado. Leer "no hay dato" como "cero votos" llevó a publicar que el Callao no tenía votos a las 9:42 p. m. (tenía 1,034 de 1,316 actas). Para cualquier afirmación, usar `lab/historico/noches/`.
- **En primera vuelta, la hora en que ONPE contó un acta no es la hora en que la publicó.** El 12 de abril hubo hasta un día de diferencia fuera de Lima. Probar siempre con lo publicado (`orden_12a.csv.gz`), nunca con `contada`.
- **La primera vuelta de 2021 por mesa está incompleta**: 10,285 mesas sin votos (Lima y exterior). Por distrito sí está completa en el Perú.
- **Los votos no desaparecen.** Si a un corte le falta un departamento, falló la lectura: `backend/model/completar.js` lo completa con lo último que se vio, antes de que lo use nadie. Sin eso, perder Lima y Puno en una lectura mostraba a ONPE en 44.8% en vez de 50.2%, y Quipu creía que ahí faltaba casi todo por contar.
- **Un distrito atrasado no se completa con votos ajenos.** Lo que la provincia ya contó y sus distritos no traen queda "suelto": se cuenta y se descuenta de lo que falta (`limpiar` y `domestico`, en `quipu.js`). Repartirlo entre los distritos les cambiaba su %, movía la proyección 3 o 4 puntos y anunciaba mal con 20% de actas (examen AE).
- En `onpe_live_snapshots`, `keiko_votos` y `sanchez_votos` **no** incluyen el exterior, y `captured_at` exportado a los CSV está en hora de Lima.
- **Redondear una sola vez, al mostrar.** El servidor manda 5 decimales; con 3, el 50.1349 de Keiko salía 50.14%.
- **Los dos primeros minutos después de un merge**, Cloudflare puede entregar la página nueva sin sus archivos (devuelve HTML con código 200). `index.html` lo detecta y recarga sola. No desplegar en plena noche electoral. Por lo mismo: `sw.js` revisa cada archivo antes de guardarlo, y en `_headers` **no** se marca `/assets/` como permanente (guardaría un HTML malo por un año).
- **Si la aplicación instalada se rompe**, publicar `sw.js` con las dos líneas que están en su comentario: se apaga sola en todos los teléfonos.
- Una coma de más en `backend/package.json` tumba el despliegue. `npm test` no lo detecta si se corre con `node` directo.

## Hallazgos que no hay que volver a descubrir
- "Lima reporta primero" fue **falso en 2026**: con 16.9% nacional, Lima iba en 11.6%. El sesgo está dentro de cada departamento, donde llega antes lo urbano.
- La segunda vuelta de 2021 predice la de 2026 mucho mejor que la primera vuelta: 2.4 puntos de error por distrito contra 8.5.
- Entre 2021 y 2026 el mapa casi no cambió (correlación 0.99 por distrito, 98% del voto con el mismo ganador). Entre 2016 y 2021 sí (0.28), porque cambió el rival. **Una mala referencia es el mayor riesgo para 2031:** con otro rival, 19 llamadas equivocadas en 1,120 noches; sin referencia, 1 en 840. Si cambia un rival, partir solo de la primera vuelta. Detalle: `docs/QUIPU.md`, "Qué elección anterior usar".
- El sesgo de llegada dentro de un distrito **no se puede aprender de una foto**: "poco contado" y "distinto" se ven igual. Solo de la trayectoria entre cortes (`est`).
- La duda sobre ese sesgo es común al país. Tratarla por departamento la promedia y la borra.
- **En primera vuelta los % de los 38 candidatos suman más de 100** (117 al inicio, 101 al 90%): a los muy chicos el motor les pone 1% por distrito. Los de arriba están bien. Al repartir lo que falta no hay que escalar para que cuadre: le quitaba votos a los primeros (`backend/services/porContar.js`).
- **"Quedan X votos por contar"** (`PorContar.jsx`): entre 18 y 20 de los 20 lugares con más votos por contar salen bien en segunda vuelta. Suele poner de más (1.56 millones contra 1.37 con 90% de actas). Se ordena por votos, no por %: con 97% contado, a Lima le quedaban 201 mil.
- **El cruce** (`backend/model/cruce.js`, `Cruce.jsx`): con qué % de actas pasaría adelante, en el conteo de ONPE, quien Quipu calcula que gana. Qué dice y cuándo sale o se va lo decide solo `backend/services/lectura.js`. Ocurre en 98.4% de los reportes; error típico de 0.13 puntos con 95% a 97% de actas y 0.05 desde 98% (examen AB). No se dice la hora (se equivoca por unas 44 horas) ni que el otro pasaría adelante por un rato (acierta la mitad de las veces).
- **Finales de menos de 0.1 puntos:** con 98% de actas Quipu tiene adelante al que gana en 76% de las noches, y ONPE en 59% (examen AA, `docs/QUIPU.md`, "La prueba extrema"). Si al final se anulan actas o se cierra sin contar ánforas quemadas, nadie puede saberlo.
- **Quien gana una región puede no ser quien gana en más distritos** (10 de 52 veces en 2026: en Lima, primera vuelta, López Aliaga sacó más votos y Keiko ganó en 129 de 171 distritos). La frase de cada región dice las dos cosas (`frontend/src/resultados/frase.js`); decir solo una parecía un error.
- El exterior se mueve mucho entre elecciones (Keiko: 49%, 66%, 63%) y vota tarde. Definió 2026: sin él, Keiko perdía por 32 mil votos.
- El modelo de junio acertaba a mitad del conteo porque sus errores se cancelaban (+2.6 y −2.2). Detalle: `lab/quipu/visual_como_piensa/`.
- Las actas observadas ya muestran sus votos antes de contarse. Con ellas, al 97.7% de actas el error de 2026 era de unos cientos de votos, y la llamada sale una semana antes. En la primera vuelta fueron 5,813: sin ellas, al final del conteo el margen de Sánchez no contenía su resultado.
- **La llamada es irreversible, y se mide por noche, no por corte.** Tiene que sostenerse, no haberse salido hace poco de su propio margen (`REGLA.mira`), y haber visto algo del extranjero si puede cambiar quién gana (`espera`). Hasta entonces la lectura es "Sin favorito claro".
- **No volver a recortar la duda del motor.** Se probó un calibrador por tipo de noche: pasó un examen a ciegas y aun así llamaba mal 2016 en vivo en 17 de 120 órdenes. Las noches de examen se parecían a las de práctica. Detalle: `docs/QUIPU.md`, "Lo que se descartó".
- **En primera vuelta el peligro es quien todavía no aparece** (zonas fuertes que se cuentan al final). No comparar solo a los que hoy van arriba, y no confiar en la duda de una resta: se cancela. Detalle: examen G en `CRITERIOS.md`. Por lo mismo **se examina a todos los candidatos, sin mínimo ni puesto**: Sánchez iba noveno en la web con un tercio contado y pasó (examen M).
- **Por distrito es mejor que acta por acta** hasta el 90% de actas (examen P). Lo mejor es la mezcla: Quipu por distrito, sabiendo qué mesas faltan (`lab/noches/mesas.js`, exámenes X e Y3). Está examinada y **sin conectar**: pide que el recolector lea la lista de actas. Detalle: `docs/QUIPU.md`, "El tramo final".
- **Un promedio puede esconder la falla.** "El margen contiene el resultado en 99.2%" (N3) juntaba a todos los candidatos; al que se dispara lo contenía menos de la mitad de las veces. En primera vuelta medir siempre aparte al tapado (`DISPARO` en `inventadas.js`).
- **Lo que más pesa al final es cuántos votos faltan y el extranjero**, no el sesgo dentro de cada distrito. Con rival nuevo, el extranjero casi no se puede anticipar: de la ventaja de Keiko conservó 1.07, -0.07, 0.73 y 0.36 en cuatro elecciones.
- **El barrio tiene memoria:** el mismo colegio se inclina hacia el mismo lado cinco años después (correlación 0.79 dentro del distrito, `lab/historico/locales.py`). El número de mesa, en cambio, no sirve entre elecciones.
- Probado y descartado: corregir con las sorpresas de los cortes anteriores, la pendiente de llegada en segunda vuelta (`s_lleg` es solo de primera) y sumarle duda pareja a todos.
- **El patrón de traspaso de votos es estable desde 2011, pero es del fujimorismo.** Suponerlo baja el error a la mitad si está Keiko (examen S) y lo empeora en 1990 y en países inventados (U y T). No se usa como punto de partida. Lo que sí generaliza es **aprenderlo esa noche** (`componentes` en la línea base, examen V: 24% menos error, 0 equivocadas en 1,860); se prende solo al armar una línea base sin `--anterior`. Un examen aprobado solo con elecciones donde estuvo Keiko no prueba nada para 2031: probar también con 1990, 2001 y 2006 (`lab/traspasos/sin_keiko.py`) y con inventadas.
- 2011 ya se usó como examen a ciegas (0 de 820). Está vista: no vuelve a servir de prueba a ciegas.
- **Municipales:** en Lima el motor de primera vuelta sirve tal cual (4 de octubre de 2026, 63.8% de actas: ONPE 0.17 de ventaja, Quipu 0.99, final 0.87). En provincias chicas no le gana al conteo y su margen se queda corto. Es exploración, no examen. **El usuario decidió no publicarlo ni usarlo** (diciembre de 2026): solo se guarda la data. En Argentina aporta poco: en 2025 el primer dato oficial salió ya con 90.8% de las mesas.
- Los cortes que publicó la prensa están muy separados y esconden llamadas apresuradas. Probar siempre con un corte por punto y empezando tarde (`lab/noches/vivo.js`).
- "Nunca mostró arriba al perdedor" no es mérito si el modelo está cargado hacia un lado: el de junio también habría mostrado a Keiko arriba perdiendo.

## Reglas
- Nunca commitear `ADMIN_SECRET` ni la URL real en el recolector.
- Ajustar con unas semillas y juzgar con otras, y que el examen incluya tipos de noche que no se usaron para ajustar. Escribir los límites para aprobar **antes** de correrlo, en `lab/noches/resultados/CRITERIOS.md`.
- Entre dos reglas parecidas, la más simple. Un parámetro aprendido nuevo necesita una razón muy buena.
- `quipu.js` y `lab/quipu/v32.py` deben dar lo mismo (diferencia menor a 1e-6): cambiar los dos.
- Si algo se rompe en un escenario, buscar qué supuesto general está mal. Sin parches por caso.
- Nombres, códigos y fechas de una elección van solo en `backend/config/elecciones.js`.
- **Textos de la página: para alguien que no sabe de estadística.** Todo número dice de qué es ("0.5 puntos de ventaja", "42% de las actas contadas"). Se dice "margen de error", nunca intervalo. Nada interno ni técnico. En la elección inventada, "inventada" tiene que leerse en cualquier captura. El titular vive solo en `backend/services/lectura.js`. **Primero qué se hizo, después el número, y lo importante al comienzo de la frase** ("veces acertó al ganador / antes de terminar el conteo"): el usuario rechazó soltar resultados sin decir qué se probó.
- **Desde 80% de probabilidad** el titular pasa de "Sin favorito claro" a "Falta confirmar quién gana", y la aguja dice quién va adelante. Sin nombrar a nadie en el titular hasta la llamada. La probabilidad se muestra (titular, cédula y franja) salvo con alerta, y está comprobada: `inventadas.js medir` imprime qué tan seguido se cumple. Suele quedarse corta.
- **Marca:** antes de tocar el diseño, leer `brandbook/README.md` (las siete reglas) y ver `brandbook/brandbook.html`. Si cambia, `node scripts/generar_brandbook.js`. Los colores se escriben solo en `frontend/src/marca.css` y se usan por su nombre (`var(--azul)`). Con significado: azul = lo que calculamos; tinta o círculo hueco = ONPE; amarillo = todavía no se sabe o empate técnico; rojo = errores; apagado = quien ya no pasa. Iconos de Phosphor (`Icono.jsx`), con su palabra. "Quipu", siempre en negrita (`Quipu.jsx`). El logo sale de `logo.json` y los iconos de la app, de `scripts/generar_iconos.js`.
- **La elección inventada no puede sonar a nadie.** Ningún apellido de candidato, presidente, región o grupo (el usuario pidió sacar "Serrano"), partidos que son objetos ("Partido del Faro"), y colores lejos de los de los partidos reales: `PALETA` en `backend/services/quipu.js`, que también usan los candidatos reales sin color propio. `servicio.js` lo revisa.
- **Un candidato real lleva el color de su partido**, verificado (ficha, logo o prensa) y movido lo mínimo para que se lea y se distinga con daltonismo. La lista y el porqué de cada tono: `backend/config/elecciones.js`; los años pasados, `col` en `Pruebas.jsx`. En 2031, ponerlo ahí apenas se conozcan los candidatos: sin eso salen con los colores de reserva.
- **Una explicación corta va en un globo** (`Globo.jsx`), no en más texto: el "?" de la probabilidad y los círculos de los distritos. Dentro de una región: la frase, los círculos solo en primera vuelta, y provincias y distritos plegados (`Distritos.jsx`). "¿Cuándo se equivoca?" (`Extremos.jsx`) es lo único en negro de borde a borde, y sus casos van como pregunta ("¿Y si queman las ánforas?"): en afirmación, una captura suelta parecería una confesión. El usuario rechazó repetir los dos nombres en cada distrito y el buscador de distrito.
- Lo que va fijo en la pantalla se dibuja fuera de `#root` (`createPortal`): dentro, en Safari anteriores no se queda fijo.
- Documentación en español. No afirmar 100% de probabilidad con actas pendientes.
