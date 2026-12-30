import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEleccion } from '../api';
import { actas, cuando, fechaDe, hace, puntos } from '../textos';
import Icono from '../Icono';
import { confianza, leer } from './estado';
import Aguja from './Aguja';
import Cedula from './Cedula';
import Evolucion from './Evolucion';
import Acierto from './Acierto';
import Regiones from './Regiones';
import PorContar from './PorContar';
import Dudas from './Dudas';
import Instalar from '../Instalar';
import Ayuda from '../Ayuda';
import VerEnVivo from '../en_vivo/VerEnVivo';
import Quipu, { conQuipu } from '../Quipu';
import { colorDeArriba } from '../aplicacion';

const QUIETO = 40 * 6e4;   // sin votos nuevos durante este tiempo, se avisa
function Agenda({ e }) {
  return <><h2>Cómo va a ser la noche</h2><ul className="agenda"><li><b>5 p. m.</b>Cierran las mesas y empieza el conteo.</li><li><b>En la noche</b>Llegan los primeros votos. Son solo de algunos lugares, así que todavía no dicen {e.v === 2 ? 'quién gana' : 'quiénes pasan'}.</li><li><b>Cuando haya certeza</b>Aquí vas a leer {e.v === 2 ? 'quién ganó' : 'quiénes pasan a la segunda vuelta'}. Si la diferencia es mínima, puede tomar días.</li></ul></>;
}
/**
 * Al bajar, lo principal se queda arriba: qué se sabe y cuántas actas van contadas. Solo informa, no tiene botones.
 * El % de actas va pegado a su barra: dentro de lo contado si cabe, y si no, justo después. Está dos veces: `lleno` es la parte contada, recortada
 * donde llega el conteo, así el texto siempre contrasta. Si algo falla, la barra pasa a ser un aviso negro, como los demás avisos.
 */
export function Franja({ e, seVe, aqui, aviso }) {
  const k = confianza(e), dato = <span>{actas(e.p)} de actas<i> contadas</i></span>;
  const f = (
    <div className={`franja${e.si ? ' si' : ''}${seVe ? ' ve' : ''}`} aria-hidden="true">
      <div className="fr-dice"><b key={e.corta}>{e.corta}</b>
        <p>{k ? <><strong>{k.texto}</strong> de probabilidad{!k.c.firme && ` de que ${k.que} ${k.c.corto}`}</> : e.fin ? (e.v === 2 ? `Con ${puntos(e.g)} de ventaja` : 'Resultado final') : e.si ? 'Faltan votos por contar' : 'Es muy pronto para saberlo'}</p></div>
      {aviso ? <p className="fr-aviso"><span>{actas(e.p)} de actas</span><span>{aviso}</span></p>
        : <div className="fr-actas" style={{ '--p': `${e.p}%` }}><p>{dato}</p><p className="lleno">{dato}</p></div>}
    </div>);
  return aqui ? f : createPortal(f, document.body);   // fuera de #root: en Safari anteriores, lo fijo dentro de un contenedor con container-type no se queda fijo
}
export function Cabeza({ e, fallas, cambiar }) {
  const caja = useRef(null), [paso, pasar] = useState(false), k = confianza(e);
  useEffect(() => { const o = new IntersectionObserver(([x]) => pasar(!x.isIntersecting && x.boundingClientRect.bottom <= 0)); o.observe(caja.current); return () => o.disconnect(); }, []);
  const [ahora, poner] = useState(Date.now); useEffect(() => { const t = setInterval(() => poner(Date.now()), 30e3); return () => clearInterval(t); }, []);
  const arriba = paso && !e.antes ? (e.si ? 'azul' : 'amarillo') : ''; useEffect(() => { colorDeArriba(arriba); return () => colorDeArriba(); }, [arriba]);   // la barra del teléfono, del color de la franja
  const mudo = e.quieto && !e.antes && !e.fin ? Math.max(0, ahora - +new Date(e.quieto)) : 0, otra = e.vueltas.find(x => x.id !== e.id);
  return (
    <>{!e.antes && <Franja e={e} seVe={paso} aviso={fallas > 1 ? 'Sin conexión' : mudo > QUIETO ? `Nada nuevo hace ${hace(mudo).replace('minutos', 'min')}` : null} />}<section ref={caja} className={`lectura${e.si ? ' si' : ''}`} aria-live={e.inventada ? 'off' : 'polite'}>
      <p className="que">{e.inventada ? <span className="sello"><span className="larga">{e.nombre}</span><span className="corta">Elección inventada</span></span> : <span>{e.nombre}</span>}{otra && <button type="button" aria-label={`Ver la ${otra.nombre.toLowerCase()}`} onClick={() => cambiar(otra.id)}><span className="larga">Ver la {otra.nombre.toLowerCase()}</span><span className="corta"><Icono n="cambiar" />{otra.nombre}</span></button>}</p>
      <h1>{e.titulo}</h1><p>{e.detalle}</p>{k && <p className="prob"><b>{k.texto}</b><span>{k.dice.slice(0, -1).join(' ')} <span className="junto">{k.dice[k.dice.length - 1]}<Ayuda de="este número">No es el porcentaje de votos. Es qué tan seguro está <Quipu />: en 100 noches como esta, {k.haria} en {k.de100}.</Ayuda></span></span></p>}{(e.porque || e.cruce) && <p className="porque">{e.porque && conQuipu(e.porque)}{e.porque && e.cruce && ' '}{e.cruce}</p>}
      {mudo > QUIETO && <p className="quieto">No llegan votos nuevos desde hace {hace(mudo)}. Esto es lo último que se sabe.</p>}
      {fallas > 1 && <p className="quieto">{navigator.onLine ? 'No pudimos actualizar la página. Seguimos intentando.' : 'Estás sin internet.'} Lo que ves es lo último que llegó{e.t ? `, ${cuando(e.t, ahora)}` : ''}.</p>}
      <div className="avance"><div className="barra" role="img" aria-label={`${actas(e.p)} de actas contadas`}><i style={{ transform: `scaleX(${e.p / 100})` }} /></div><p><span><b>{actas(e.p)}</b> de actas contadas</span><span>{e.inventada ? 'Elección inventada' : e.fin ? 'Resultado final' : e.antes ? (e.fecha ? `Empieza el ${fechaDe(e.fecha)}, a las 5 p. m.` : 'Todavía no hay fecha') : `Actualizado ${cuando(e.t, ahora)}`}</span></p></div>
    </section></>
  );
}
export default function Resultados() {
  const [id, cambiar] = useState(() => new URLSearchParams(location.search).get('eleccion') || undefined), { datos, fallas, viejo } = useEleccion(id);
  if (!datos) return <section className="lectura"><h1>{fallas ? 'No pudimos cargar los resultados' : 'Cargando los resultados'}</h1><p>{fallas ? 'Seguimos intentando. Revisa también tu conexión.' : 'Toma unos segundos.'}</p>{fallas > 0 && id && <button type="button" className="final" onClick={() => cambiar(undefined)}>Volver</button>}</section>;
  return <Vista datos={datos} fallas={viejo ? 2 : fallas} cambiar={cambiar} />;
}
/** Todo lo que se ve de una elección. También la usa en_vivo/EnVivo.jsx, con una elección inventada. */
export function Vista({ datos, fallas = 0, cambiar, inventada }) {
  const e = { ...leer(datos), inventada };
  return (
    <><Cabeza e={e} fallas={fallas} cambiar={cambiar} />
      <div className="cols" key={e.id}><section className="uno">{e.v === 2 && e.A && e.B && <Aguja e={e} />}<Cedula e={e} />{!inventada && (e.fin || e.antes) && <VerEnVivo />}</section>
        <section className="dos">{e.antes ? <Agenda e={e} /> : <><h2>{e.v === 2 ? 'Cómo avanzó el conteo' : 'Cómo fue cambiando cada candidato'}</h2><Evolucion e={e} /></>}{e.fin && <Acierto e={e} />}</section></div>
      {e.porContar && <section className="tres"><PorContar e={e} /></section>}
      {!e.antes && !e.porContar && <section className="tres"><h2>Región por región</h2><Regiones e={e} /></section>}{!inventada && <><section className="cuatro"><Dudas e={e} /></section><Instalar />
      <footer>Datos oficiales de ONPE. Página independiente, hecha por Alonso Ternero con Claude.</footer></>}</>
  );
}
