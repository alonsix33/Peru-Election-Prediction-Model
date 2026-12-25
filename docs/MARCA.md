# La marca de Quipu

Para verla con las piezas reales: `cd frontend && npm run dev` y abrir `/marca.html`. No se publica con el sitio.
Los valores viven en un solo lugar cada uno: aquí está qué significan y cuándo se usan.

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

**Candidatos:** naranja `#ea6a14`, verde `#0f6b45`, morado `#7b3fa0`, turquesa `#0e7c86`, en ese orden. Cada quien conserva el suyo en las dos vueltas. Nunca azul ni amarillo.

## Letras
Dos. **Sofia Sans Extra Condensed** en 800 (`--titular`) para titulares, nombres y números grandes. **Sofia Sans** (`--texto`) para lo demás.
Titular 42 a 84 píxeles, sección 34, nombre 27, texto 17 a 19, secundario 15, mínimo 14. Dentro de los gráficos, 13.

## Piezas
- **Titular:** amarillo mientras no se sabe, azul cuando ya se anunció. **Franja:** lo principal, al bajar.
- **La franja** tiene tres partes y ninguna flota: lo que se sabe; el botón para subir, en su propia casilla y separado por una línea, como en la cédula; y las actas contadas, escritas dentro de su barra. Lo contado va en tinta, porque es de ONPE. Si ONPE se detiene o no hay internet, la barra entera pasa a ser un aviso negro.
- **Un número va pegado a lo que mide.** Si hay una barra, dentro o al borde de la barra.
- **Botones:** un solo botón azul por pantalla, el que más importa; los demás, con borde. Miden 46 píxeles de alto (`--alto`).
- **Lo que va lado a lado mide lo mismo:** misma altura, letra y esquina. Etiqueta y botón, 38 píxeles (`--alto-chico`). El área para el dedo nunca baja de 44, aunque se vea más chico.
- **Un número grande con su texto** va centrado con él, tenga una línea o dos.

## Iconos
De [Phosphor](https://phosphoricons.com), en trazo `bold` (`fill` para empezar y pausar). Van con su palabra. Se quedan solos nada más en pantallas de 380 píxeles o menos y si todos los reconocen, siempre con `aria-label` o texto oculto. El menú va con texto.

## Cómo hablamos
Para alguien que no sabe nada de estadística ni de este proyecto. Todo número dice de qué es. Se dice "margen de error" y "probabilidad de ganar"; nunca "intervalo" ni "confianza". Los errores se cuentan, no se esconden. **Quipu** va siempre en negrita.
