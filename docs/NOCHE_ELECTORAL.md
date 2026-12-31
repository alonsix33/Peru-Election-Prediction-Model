# Guía para la próxima noche electoral

Escrita para 2031, pero sirve para cualquier elección presidencial. Los tiempos son una sugerencia.

## Antes de la primera vuelta

**1. Tres meses antes: ensayo.** Confirma que todo sigue vivo después de años.
```bash
cd backend && npm ci && npm test
```
```bash
DATABASE_URL=postgres://postgres@localhost:5432/ensayo npm run ensayo
```
El ensayo simula la noche completa con votos de 2026: una ONPE falsa que falla a propósito, el recolector, el servidor, la base de datos y Quipu. Necesita un PostgreSQL local con una base vacía.

Para **ver la página** como se vería esa noche, con candidatos y partidos inventados, no hace falta base de datos:
```bash
node scripts/noche/noche_inventada.js 7 4
```
```bash
cd frontend && npm run dev
```
Abre `http://localhost:5173/?eleccion=r1_9999` (primera vuelta) o `r2_9999` (segunda). El 7 es el país inventado: con otro número sale otro. El 4 son los segundos entre reportes. A la mitad ONPE se detiene un rato, como pasa de verdad.

**2. Un mes antes: configurar la elección.** Todo va en un solo archivo, `backend/config/elecciones.js`: fecha, página de ONPE y `estado: 'activa'`. En la primera vuelta los candidatos, sus nombres y sus partidos llegan solos de ONPE. Revisa los apellidos compuestos: para "López Aliaga" la página pondría "Aliaga". Se corrige agregando solo a esa persona en `candidatos`, con `nombre` y `corto`. No uses azul como color de nadie: es el de la proyección.

La línea base ya está generada (`backend/data/linea_base/r1_2031.json`): describe cada distrito con el voto de 2026. No hay que asignar "herederos".

La página cambia sola, también para quien la tiene instalada como aplicación: los votos llegan cada 30 segundos y, si se publica una versión nueva, se pone al día al volver a abrirla. No hay nombres de candidatos escritos en ella, salvo en "Nuestras pruebas", que cuenta 2011, 2016, 2021 y 2026. Antes del primer voto dice que todavía no hay resultados y cómo va a ser la noche.

**3. Una semana antes: revisar la página de ONPE.** Suele estar en línea con datos de prueba. Abre la consola (F12 → Network) y comprueba que existan estas rutas; si cambiaron, se ajustan en `scripts/noche/recolector_onpe.js`. Detalle en `docs/ONPE_API.md`.

| Ruta | Para qué |
|---|---|
| `proceso/proceso-electoral-activo` | Código de la elección |
| `ubigeos/dep-prov-distritos` | Lista de distritos, con los nuevos |
| `resumen-general/totales` y `/participantes` | Actas y votos por lugar |
| `actas` y `actas/buscar/mesa` | Actas observadas |

**4. En Railway:** variables `ELECCION_ACTIVA=r1_2031` y `ADMIN_SECRET` (una clave larga y nueva).

**Antes que nada: un ensayo con una noche real de ONPE.** El recolector de ahora nunca ha corrido contra la página verdadera, solo contra una ONPE falsa (`npm run ensayo`). Las elecciones regionales y municipales de octubre de 2030 son la oportunidad: pegarlo esa noche, con `recolector.descargar()` y sin mandar nada, y ver si trae todos los distritos. Quipu no proyecta esa elección; es solo para probar la lectura. En diciembre de 2026 no se pudo: la página de resultados ya redirigía al portal de ONPE.

**5. Con meses de anticipación: averiguar cómo acreditarse para el "módulo especializado" de ONPE.** En 2026 entregaba en un solo archivo todas las mesas, con sus votos y su local, durante el conteo. Es para personeros técnicos y, en la primera vuelta, también para observadores. Con ese archivo no harían falta las casi 2,000 consultas del recolector y se podría conectar la capa por mesa (`docs/QUIPU.md`, "El tramo final"). No se encontró cómo se pide el acceso. Sin él, todo funciona como hasta ahora.

## La noche

1. Dos personas, dos computadoras, dos conexiones. Enchufadas y sin suspensión.
2. Cada una copia `scripts/noche/recolector_onpe.js`, cambia las cuatro líneas de `CONFIG` (con distinto `OPERADOR`) y lo pega en la consola, dentro de la página de ONPE. **Los valores reales nunca se suben al repo.**
3. **Encenderlo antes del primer reporte.** Quipu aprende comparando cortes: con una sola foto no llama nada.
4. Vigilar desde el celular: `/api/onpe/salud`. Dice hace cuánto llegó el último corte, qué falta y qué operador se cayó.
5. Desde 70% de actas el recolector lee también las **actas observadas**. No apagarlo: en 2026 eso habría adelantado la llamada una semana. En una primera vuelta pueden ser casi 6,000: lee hasta 800 nuevas en cada vuelta y recuerda las que ya vio, así que no cierres la pestaña.

### Cuándo se puede decir que alguien ganó
Cuando el titular de la página pasa de amarillo a azul y nombra a alguien: hasta entonces dice **"Sin favorito claro"**, "Falta confirmar quién gana" (desde 80% de probabilidad) o "Nadie tiene el pase asegurado". En `/api/quipu` eso es `lectura`, y en `llamada` un candidato con `firme: true`. Antes puede aparecer con `firme: false`: se está confirmando, **todavía no se anuncia**. `motivo` dice qué falta.

Con 100% de actas la página dice quién ganó y si la proyección acertó. No hace falta cambiar `estado` a `cerrada`.

Una vez firme no cambia. Si después aparece `en_duda: true`, los datos nuevos la contradicen: no insistir en público y revisar los datos.

**Si ONPE muestra adelante al otro,** debajo del titular sale solo con qué % de actas pasaría adelante quien Quipu calcula que gana, con su margen de error y cuántas actas faltan. En `/api/quipu` es `cruce`. Sale desde 90% de actas y con 80% de seguridad o más. No es un anuncio: no nombrar ganador por eso.

Tabla de qué tan temprano se puede llamar según la diferencia: `docs/QUIPU.md`.

## Entre las dos vueltas

**1. Guardar la primera vuelta.** Los cortes quedan en la tabla `cortes_onpe`. Descarga el último, por distrito y con todos los candidatos, y súbelo al repo:
```bash
curl https://TU_SERVIDOR/api/onpe/resultados/r1_2031.csv | gzip > backend/data/historico/r1_2031.csv.gz
```

**2. Decidir a quién se parece cada finalista** y generar la línea base:
```bash
node scripts/armar_linea_base.js r2_2031 --primera r1_2031 --a CODIGO_A --b CODIGO_B --anterior r2_2026 --a_ant 8 --b_ant 10
```
`a_ant` y `b_ant` son los de 2026 (8 Keiko, 10 Sánchez). 

**Si alguno de los dos no se parece, genera la línea base sin `--anterior`**: parte de la primera vuelta, empieza con más duda, y esa noche aprende a dónde se van los votos de los que quedaron fuera. En 2031 lo más probable es este caso: Keiko no podría postular (sin reelección inmediata, artículo 112 de la Constitución). Usar una final con otro rival hace que el margen falle más y que se equivoque más seguido. Pasó en los tres años probados: 2016 con 2011, 2021 con 2016 y 2026 con 2016 suman 19 llamadas equivocadas en 1,120 noches; sin referencia fue 1 en 840.

El programa imprime un **parecido** entre esa final y la primera vuelta (de -1 a 1) para ayudar a decidir. 2026 con 2021 da 0.95. Con otro rival dio -0.27, 0.23 y 0.39. Es una ayuda y no una regla: en elecciones inventadas también sale bajo en 13% de los casos en que la referencia sí servía. Ante la duda, sin `--anterior`.

**3. Probarla antes de usarla:** `node lab/noches/examen.js 240 1` corre noches al azar en un minuto.

**4.** Completar `r2_2031` en `backend/config/elecciones.js` (dos candidatos, cada uno con el `color` de su partido; el primero es el que se proyecta) y poner `ELECCION_ACTIVA=r2_2031`.

## Si algo sale mal
| Problema | Qué hacer |
|---|---|
| La salud dice "alerta" | Volver a pegar el recolector. Los cortes sin enviar se reenvían solos |
| `No pude leer idEleccion` | Ver `idEleccion=XX` en Network y ponerlo en `CONFIG.ID_ELECCION` |
| Faltan distritos | Quipu los estima con el total de su provincia y ensancha el margen. Si persiste, subir `CADA_MIN` |
| Un corte llega sin un departamento o un país | Nada: la página usa lo último que se vio. La salud lo avisa. Si pasa varias veces seguidas, volver a pegar el recolector |
| Se cayó Railway | `recolector.descargar()` guarda el último corte en la computadora |
| ONPE cambió su página | Es el riesgo más grande. Por eso el paso 3 se hace una semana antes |
