# Brand book de Quipu

**Para verlo:** abre `brandbook.html` con doble clic. Es un solo archivo, funciona sin internet y no se carga con el sitio.

| Aquí adentro | Qué es |
|---|---|
| `brandbook.html` | El libro, con las piezas reales de la página |
| `logo/` | El logo en SVG y PNG: solo, con el nombre, sobre azul, claro (sin fondo, para fondos oscuros) y en una tinta. Ya trae su espacio libre |
| `letras/` | Sofia Sans y Sofia Sans Extra Condensed, con su licencia libre (OFL). La página usa estos mismos archivos |
| `colores.json` | Los colores, para usarlos en otra herramienta |

Nada de esto se edita a mano. Se cambia donde vive cada cosa y se corre `node scripts/generar_brandbook.js`. `npm test` avisa si quedó desactualizado.

## Las siete reglas
1. **Primero, lo que la persona vino a saber.** Quién va ganando y qué tan seguro es.
2. **Cada color significa algo.** Nada se pinta para decorar.
3. **Un número va pegado a lo que mide.** Ninguno flota.
4. **Lo que va lado a lado mide lo mismo.** Misma altura, letra y esquina.
5. **Si no hace falta, se quita.**
6. **Nada se sale, se corta ni se monta.** De 320 a 1,536 píxeles, y con el apellido más largo.
7. **Se entiende en una captura.** Cada pedazo dice de qué elección es y si es inventada.

## Dónde se cambia cada cosa
| Qué | Dónde se cambia |
|---|---|
| Colores, letras, esquinas, movimiento | `frontend/src/marca.css` |
| Forma del logo | `frontend/src/logo.json` |
| Iconos de la app, pestaña e imagen al compartir | `node scripts/generar_iconos.js` (salen de `logo.json`) |
| Iconos dentro de la página | `frontend/src/Icono.jsx` |
| Colores de candidatos | `backend/config/elecciones.js`; si no tienen, `PALETA` en `backend/services/quipu.js` |

## Logo
Una Q que también es la aguja de la página y una cuerda de quipu con sus nudos.
- **Suelto**, anillo en tinta y aguja en azul: junto al nombre, sobre blanco. Desde 20 píxeles.
- **Sobre azul**, anillo blanco y aguja amarilla: iconos e imagen al compartir. Desde 16 píxeles.
- **Una tinta**, si solo hay un color.
- Alrededor va libre, como mínimo, el ancho del nudo de la punta.
- No se cambia de color, no se gira y no se cierra el anillo: cerrado parece una lupa.

## Colores
Los que tienen significado no se usan para decorar.

| Nombre | Variable | Valor | Para qué |
|---|---|---|---|
| Azul Quipu | `--azul` | `#1d3fd1` | Lo que calculamos: proyección, aguja, anuncio |
| Amarillo espera | `--amarillo` | `#ffe98a` | Todavía no se sabe: sin anuncio, empate técnico |
| Tinta | `--tinta` | `#111` | Texto, y todo lo que viene de ONPE |
| Rojo error | `--rojo` | `#c8102e` | Las veces que nos equivocamos |
| Apagado | `--apagado`, `--apagado-barra` | `#717171`, `#bdbdb9` | Quien ya no pasa o ya no gana |
| Papel | `--papel` | `#fff` | Fondo |
| Arena | `--arena` | `#f4f4f1` | Fondo de la historia de cada año |
| Pista | `--pista` | `#ececea` | Lo que falta llenar de una barra, y el mapa |
| Línea | `--linea` | `#d6d6d2` | Separa filas |

**Candidatos sin color propio** (y los de la elección inventada): café `#6b4220`, rosado `#d066b1`, oliva `#8c8438`, petróleo `#4a7278`, en ese orden. Ninguno se parece al de un partido que haya postulado, para que nadie lo lea como una indirecta. **Un candidato real lleva el color de su partido**, verificado y movido lo mínimo para que se lea y no se confunda con otro; la lista y las fuentes, en `backend/config/elecciones.js`. Cada quien conserva su color en las dos vueltas. Nunca el azul de Quipu. Si el partido es amarillo, un tono más oscuro que el de espera; si es rojo, más oscuro que el de error, y siempre con su nombre al lado.

## Letras
Dos. **Sofia Sans Extra Condensed** en 800 (`--titular`) para titulares, nombres y números grandes. **Sofia Sans** (`--texto`) para lo demás.
Titular 42 a 84 píxeles, sección 34, nombre 27, texto 17 a 19, secundario 15, mínimo 14. Dentro de los gráficos, 13.

## Piezas
- **Titular:** amarillo mientras no se sabe, azul cuando ya se anunció. **Franja:** lo principal, al bajar.
- **La franja** solo informa: lo que se sabe, y las actas contadas escritas dentro de su barra. No lleva botones ni líneas que dividan. Lo contado va en tinta, porque es de ONPE. Si ONPE se detiene o no hay internet, la barra entera pasa a ser un aviso negro.
- **Un número va pegado a lo que mide.** Si hay una barra, dentro o al borde de la barra.
- **Botones:** un solo botón azul por pantalla, el que más importa; los demás, con borde. Miden 46 píxeles de alto (`--alto`).
- **Lo que va lado a lado mide lo mismo:** misma altura, letra y esquina. Etiqueta y botón, 38 píxeles (`--alto-chico`). El área para el dedo nunca baja de 44, aunque se vea más chico.
- **Un número grande con su texto** va centrado con él, tenga una línea o dos.

## Iconos
De [Phosphor](https://phosphoricons.com), en trazo `bold` (`fill` para empezar y pausar). Van con su palabra. Se quedan solos nada más en pantallas de 380 píxeles o menos y si todos los reconocen, siempre con `aria-label` o texto oculto. El menú va con texto.

## Cómo hablamos
Para alguien que no sabe nada de estadística ni de este proyecto. Todo número dice de qué es. Se dice "margen de error" y "probabilidad de ganar"; nunca "intervalo" ni "confianza". Los errores se cuentan, no se esconden. **Quipu** va siempre en negrita.
