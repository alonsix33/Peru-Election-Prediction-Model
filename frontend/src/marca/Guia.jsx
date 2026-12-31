/* El brand book, con las piezas reales de la página: si una cambia, cambia aquí. No se publica con el sitio.
 * El archivo que se abre con doble clic es brandbook/brandbook.html y lo arma scripts/generar_brandbook.js. Mientras se edita: npm run dev y /marca.html */
import { Fragment, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../estilo.css';
import './guia.css';
import L from '../logo.json';
import Logo from '../Logo';
import Icono from '../Icono';
import Evolucion from '../resultados/Evolucion';
import Quipu from '../Quipu';
import Aguja from '../resultados/Aguja';
import Cedula from '../resultados/Cedula';
import { Cabeza, Franja } from '../resultados/Resultados';
import { leer } from '../resultados/estado';
import r1 from '../en_vivo/r1.json';
import r2 from '../en_vivo/r2.json';

const en = (N, i) => ({ ...leer({ ...N.pasos[i], history: N.history.slice(0, N.pasos[i].n) }), inventada: true }), DUDA = en(r2, 11), GANA = en(r2, 20), PRIMERA = en(r1, 14), nada = () => {};
/** La misma franja con lo que le puede tocar en una noche. Los tres con `con` cambian a mano lo que en la elección inventada no pasa. */
const con = (e, prob, corto, x) => ({ ...e, ...x, cands: e.cands.map((c, i) => ({ ...c, prob: i ? 1 - prob : prob, corto: i ? c.corto : corto || c.corto })) });
const FRANJAS = [['Recién empieza', en(r2, 2)], ['Van parejos', con(DUDA, 0.54, null, { corta: 'Sin favorito claro', p: 41.6 })], ['Uno va adelante', DUDA], ['Se anunció', GANA], ['Falta muy poco', { ...GANA, p: 97.7 }], ['Terminó', en(r2, 28)], ['Primera vuelta, al inicio', en(r1, 2)], ['Un pase asegurado', en(r1, 14)], ['Los dos pases', en(r1, 23)], ['ONPE se detuvo', DUDA, 'Nada nuevo hace 53 min'], ['Sin internet', GANA, 'Sin conexión'], ['Apellido largo', con(DUDA, 0.87, 'Santisteban Goicochea')]];
/** La marca con otros colores o alterada, para los ejemplos */
const Marca = ({ t = 'currentColor', a = 'var(--azul)', anillo = L.anillo, giro = 0 }) => <svg viewBox="-3 -3 70 70" aria-hidden="true"><g transform={`rotate(${giro} 32 32)`}><path d={anillo} fill="none" stroke={t} strokeWidth="10" strokeLinecap="round" /><path d={L.aguja} stroke={a} strokeWidth="7" strokeLinecap="round" />{L.nudos.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={a} />)}</g></svg>;

const COLORES = [
  ['Con significado', 'No se usan para decorar. Si algo es azul, es porque lo calculamos nosotros.', [
    ['Azul Quipu', 'azul', 'Lo que calculamos: la proyección, la aguja, un anuncio.'], ['Amarillo espera', 'amarillo', 'Todavía no se sabe: sin anuncio, empate técnico.'], ['Tinta', 'tinta', 'El texto, y todo lo que viene de ONPE.'], ['Rojo error', 'rojo', 'Las veces que nos equivocamos. Nada más.'], ['Apagado', 'apagado', 'Quien ya no pasa o ya no gana.']]],
  ['Fondos y líneas', 'Sostienen lo demás sin llamar la atención.', [
    ['Papel', 'papel', 'El fondo.'], ['Arena', 'arena', 'Fondo de la historia de cada año.'], ['Pista', 'pista', 'Lo que falta llenar de una barra, y el mapa.'], ['Línea', 'linea', 'Separa filas.'], ['Apagado en barras', 'apagado-barra', 'Lo mismo que Apagado, en barras y bolitas.']]],
];
const CANDIDATOS = [['Naranja', '#ea6a14'], ['Verde', '#0f6b45'], ['Morado', '#7b3fa0'], ['Turquesa', '#0e7c86']];
const luz = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, sobre = h => (luz(h) > 0.4 ? '#111111' : '#ffffff');
function Color({ nombre, v, uso, hex }) {
  const [h, poner] = useState(hex || '#000000'); useEffect(() => { if (hex) return; const x = getComputedStyle(document.documentElement).getPropertyValue(`--${v}`).trim(); poner(x.length === 4 ? '#' + [...x.slice(1)].map(c => c + c).join('') : x); }, [v, hex]);
  return <li><span className="muestra" style={{ background: h, color: sobre(h) }}>{h}</span><b>{nombre}</b>{v && <code>var(--{v})</code>}{uso && <p>{uso}</p>}</li>;
}
const LETRAS = [['Titular', 'g-t1', '42 a 84', 'Falta confirmar quién gana'], ['Sección', 'g-t2', '34', 'Cómo avanzó el conteo'], ['Nombre', 'g-t3', '27', 'Ana Campos'], ['Texto', 'g-t4', '17 a 19', 'Todavía puede ganar cualquiera de los dos.'], ['Secundario', 'g-t5', '15', '42% de actas contadas'], ['Mínimo', 'g-t6', '14', 'votos contados']];
const REGLAS = [
  ['Primero, lo que la persona vino a saber', 'Quién va ganando y qué tan seguro es. Todo lo demás viene después.'],
  ['Cada color significa algo', 'Azul es lo que calculamos. Negro, lo que dice ONPE. Amarillo, lo que todavía no se sabe. Nada se pinta para decorar.'],
  ['Un número va pegado a lo que mide', 'Dentro de su barra, al borde de su barra o al costado de su nombre. Ninguno flota.'],
  ['Lo que va lado a lado mide lo mismo', 'Misma altura, misma letra, misma esquina.'],
  ['Si no hace falta, se quita', 'La franja tuvo un botón y una línea. Sin ellos se entiende mejor.'],
  ['Nada se sale, se corta ni se monta', 'De 320 a 1,536 píxeles de ancho, y también con el apellido más largo.'],
  ['Se entiende en una captura', 'La gente comparte pedazos. Cada pedazo dice de qué elección es y si es inventada.'],
];
const ESTADOS = [
  ['espera', 'Antes del conteo', 'Todavía no hay resultados', 'Hasta que llega el primer voto.'],
  ['espera', 'No se sabe', 'Sin favorito claro', 'Menos de 80% de probabilidad. En primera vuelta: "Nadie tiene el pase asegurado".'],
  ['espera', 'Casi', 'Falta confirmar quién gana', 'Desde 80%. Todavía no se nombra a nadie en el titular.'],
  ['anuncio', 'Anuncio', 'Gana Ana Campos', 'Más de 99%, y sostenido. Ya no se retira.'],
  ['anuncio', 'Final', 'Ganó Ana Campos', 'Con todas las actas contadas.'],
  ['aviso', 'Algo falla', 'Nada nuevo hace 53 min', 'ONPE se detuvo o no hay internet. Se suma a lo anterior, no lo reemplaza.'],
];
const MEDIDAS = [['8 píxeles', 'Esquina de botones, avisos y campos', '--esquina'], ['3 píxeles', 'Esquina de las barras', '--esquina-chica'], ['3 píxeles', 'Trazo negro de la cédula', '--borde'], ['46 píxeles', 'Alto de los botones', '--alto'], ['38 píxeles', 'Alto de etiqueta y botón lado a lado', '--alto-chico'], ['44 píxeles', 'Lo mínimo para el dedo, aunque se vea más chico'], ['16 y 48 píxeles', 'Margen a los lados, en celular y en computadora'], ['1,184 píxeles', 'Lo más ancho que llega a ser el contenido'], ['820 píxeles', 'Desde aquí hay dos columnas']];
const NUMEROS = [['51.2% de los votos', 'Un decimal.'], ['2.4 puntos de ventaja', 'Un decimal. Si es menos de 1 punto, dos: 0.27.'], ['87% de probabilidad de que gane', 'Sin decimales. Lo máximo es "Más de 99%": nunca 100% si faltan actas.'], ['28% de actas contadas', 'Sin decimales si es redondo. 99.96% se escribe 99.9%, no 100%.'], ['390 mil, 5.8 millones', 'Para votos que faltan. Los contados van completos: 9,223,396.'], ['9:42 p. m.', 'Hora de Lima, y el día si no es hoy.']];
const HABLA = [['Ganaría con 0.5 puntos de ventaja', '+0.5', 'Todo número dice de qué es.'], ['Su margen de error es de 2 puntos para cada lado', 'IC 95%: ±2', 'Nada de palabras de estadística.'], ['Todavía puede ganar cualquiera de los dos', 'Resultado incierto', 'Como se lo dirías a alguien en la calle.'], ['Falló 8 veces de 7,000', 'Precisión de 99.9%', 'Los errores se cuentan, no se esconden.'], ['87% de probabilidad de que gane', '87% de confianza', 'La palabra sola no dice de qué.']];
const ICONOS = [['empezar', 'Empezar'], ['pausar', 'Pausar'], ['repetir', 'Repetir'], ['cambiar', 'Cambiar de vuelta'], ['instalar', 'Instalar'], ['compartir', 'Compartir, en iPhone'], ['agregar', 'Agregar a inicio']];

function Guia() {
  return (
    <div className="A G">
      <header className="top"><span className="marca"><Logo />Quipu</span><span>Brand book</span></header>
      <nav className="g-indice" aria-label="Contenido">{[['logo', 'Logo'], ['reglas', 'Reglas'], ['colores', 'Colores'], ['letras', 'Letras'], ['medidas', 'Medidas'], ['estados', 'Estados'], ['piezas', 'Piezas'], ['iconos', 'Iconos'], ['palabras', 'Palabras'], ['usar', 'Para cambiar algo']].map(([h, t]) => <a key={h} href={`#${h}`}>{t}</a>)}</nav>
      <main>
        <section id="logo"><h1>Una Q, una aguja y una cuerda con nudos</h1><p className="g-intro">El logo junta las tres cosas que es <Quipu />: la letra de su nombre, la aguja que dice quién va adelante y el quipu, la cuerda donde los incas llevaban las cuentas.</p>
          <div className="g-logos"><figure className="papel"><Marca t="var(--tinta)" /><figcaption><b>Suelto</b>Junto al nombre, sobre blanco.</figcaption></figure><figure className="azul"><Marca t="var(--papel)" a="var(--amarillo)" /><figcaption><b>Sobre azul</b>Iconos y la imagen al compartir.</figcaption></figure><figure className="papel"><Marca t="var(--tinta)" a="var(--tinta)" /><figcaption><b>Una tinta</b>Si solo hay un color.</figcaption></figure></div>
          <h3>Tamaño y espacio</h3><p>Alrededor va libre, como mínimo, el ancho del nudo de la punta. Suelto, no baja de 20 píxeles; como icono, llega a 16.</p><p className="g-tam">{[64, 40, 28, 20].map(n => <span key={n} style={{ width: n, height: n }}><Marca t="var(--tinta)" /></span>)}{[48, 32, 16].map(n => <span key={n} className="g-app" style={{ width: n, height: n }}><Marca t="var(--papel)" a="var(--amarillo)" /></span>)}</p>
          <h3>Así no</h3><ul className="g-no"><li><Marca t="var(--tinta)" a="#ea6a14" /><span>Otros colores. El naranja es de un candidato.</span></li><li><Marca t="var(--tinta)" anillo="M32 9A23 23 0 1 1 31.99 9" /><span>El anillo cerrado. Parece una lupa.</span></li><li><Marca t="var(--tinta)" giro={-90} /><span>Girado. Deja de ser una Q.</span></li><li className="azul"><Marca t="var(--tinta)" a="var(--tinta)" /><span>Negro sobre azul. No se ve.</span></li></ul></section>
        <section id="reglas"><h2>Las siete reglas</h2><p>Si una decisión de diseño no está escrita en ningún lado, se resuelve con estas.</p><ol className="g-reglas">{REGLAS.map(([a, x]) => <li key={a}><b>{a}</b><p>{x}</p></li>)}</ol></section>
        <section id="colores"><h2>Colores</h2>{COLORES.map(([t, x, C]) => <div key={t}><h3>{t}</h3><p>{x}</p><ul className="g-colores">{C.map(([n, v, u]) => <Color key={v} nombre={n} v={v} uso={u} />)}</ul></div>)}
          <h3>Candidatos</h3><p>Cada quien toma uno, en este orden, y lo conserva en las dos vueltas. Nunca azul ni amarillo: esos ya significan otra cosa.</p><ul className="g-colores">{CANDIDATOS.map(([n, h]) => <Color key={h} nombre={n} hex={h} />)}</ul></section>
        <section id="letras"><h2>Letras</h2><p>Dos, y ninguna más. <b>Sofia Sans Extra Condensed</b>, siempre en negrita, para lo que se lee de lejos. <b>Sofia Sans</b> para todo lo demás.</p><ul className="g-letras">{LETRAS.map(([n, k, px, t]) => <li key={n}><span>{n}<small>{px} píxeles</small></span><p className={k}>{t}</p></li>)}</ul></section>
        <section id="medidas"><h2>Medidas</h2><p>Unas pocas, siempre las mismas. Todo lo que se mueve frena igual y toma entre 0.2 y 0.3 segundos. Si alguien pidió menos movimiento en su teléfono, no se mueve nada.</p><ul className="g-tabla">{MEDIDAS.map(([n, x, v]) => <li key={x}><b>{n}</b><span>{x}{v && <code>var({v})</code>}</span></li>)}</ul></section>
        <section id="estados"><h2>Estados</h2><p>La página cambia de color solo cuando cambia lo que se sabe.</p><ul className="g-estados">{ESTADOS.map(([k, n, t, x]) => <li key={n}><span className={k}>{t}</span><b>{n}</b><p>{x}</p></li>)}</ul></section>
        <section id="piezas"><h2>Piezas</h2><p>Se arman una vez y se usan igual en toda la página. Estas son las de verdad.</p>
          <h3>El titular</h3><p>Amarillo mientras no se sabe. Azul cuando ya se anunció.</p><div className="g-dos"><div className="g-marco"><Cabeza e={DUDA} fallas={0} cambiar={nada} /></div><div className="g-marco"><Cabeza e={GANA} fallas={0} cambiar={nada} /></div></div>
          <h3>La franja</h3><p>Lo principal, cuando ya bajaste: lo que se sabe, y las actas contadas escritas dentro de su barra. Solo informa, no tiene botones.</p><ul className="g-dos g-franjas">{FRANJAS.map(([n, e, aviso]) => <li key={n}><span>{n}</span><Franja e={e} aviso={aviso} seVe aqui /></li>)}</ul>
          <h3>La aguja y la cédula</h3><p>La aguja dice la ventaja. La cédula, quién es quién y con qué probabilidad.</p><div className="g-dos"><Aguja e={DUDA} /><div><Cedula e={DUDA} /></div></div>
          <h3>El gráfico</h3><p>Punteado negro, el conteo de ONPE. Azul grueso, la proyección. La sombra azul es el margen de error. El eje siempre dice de qué es.</p><div className="g-dos"><Evolucion e={GANA} /><Evolucion e={PRIMERA} /></div>
          <h3>Botones y avisos</h3><p>Un solo botón azul por pantalla: el que más importa. Los demás, con borde. Para el dedo, ninguno baja de 44 píxeles de alto, aunque se vea más chico.</p><div className="g-fila"><span className="verenvivo"><button type="button" className="final"><Icono n="empezar" />Ver la elección inventada</button></span><button type="button" className="final">Ir a los resultados</button></div><p>Lo que va al costado de otra cosa mide lo mismo: misma altura, misma letra, misma esquina.</p><p className="g-fila que"><span className="sello">Elección inventada</span><button type="button">Ver la primera vuelta</button></p><p className="quieto">No llegan votos nuevos desde hace 53 minutos. Esto es lo último que se sabe.</p></section>
        <section id="iconos"><h2>Iconos</h2><p>De Phosphor, en trazo grueso, para que peguen con las letras. Van con su palabra. Solo se quedan solos en pantallas muy angostas, y cuando todos los reconocen, como empezar y pausar. El menú siempre va con texto.</p><ul className="g-iconos">{ICONOS.map(([n, t]) => <li key={n}><Icono n={n} />{t}</li>)}</ul></section>
        <section id="palabras"><h2>Cómo hablamos</h2><p>Para alguien que no sabe nada de estadística ni de este proyecto.</p><ul className="g-habla">{HABLA.map(([si, no, p]) => <li key={si}><b>{si}</b><s>{no}</s><p>{p}</p></li>)}</ul><p><Quipu /> va siempre en negrita, para que el nombre se quede.</p>
          <h3>Los números</h3><ul className="g-tabla">{NUMEROS.map(([n, x]) => <li key={n}><b>{n}</b><span>{x}</span></li>)}</ul></section>
        <section id="usar"><h2>Para cambiar algo</h2><p>Cada cosa vive en un solo lugar. Las carpetas <code>logo</code> y <code>letras</code> están junto a este archivo, listas para usar.</p><ul className="g-tabla">{[['Un color o una medida', 'frontend/src/marca.css'], ['La forma del logo', 'frontend/src/logo.json'], ['Los iconos del teléfono y la pestaña', 'scripts/generar_iconos.js'], ['Un icono dentro de la página', 'frontend/src/Icono.jsx'], ['Los colores de los candidatos', 'backend/config/elecciones.js'], ['Un titular', 'backend/services/lectura.js']].map(([n, f]) => <li key={n}><b>{n}</b><span><code>{f.split('/').map((x, i) => (i ? <Fragment key={x}>/<wbr />{x}</Fragment> : x))}</code></span></li>)}</ul>
          <h3>Antes de publicar</h3><ol className="g-pasos"><li>Mirarlo en un celular chico y en computadora, en amarillo y en azul.</li><li>Correr <code>node scripts/pruebas/pantallas.js</code>: revisa que nada se salga, se corte ni se monte.</li><li>Si cambió la marca, correr <code>node scripts/generar_brandbook.js</code> para que este libro quede al día.</li></ol></section>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<Guia />);
