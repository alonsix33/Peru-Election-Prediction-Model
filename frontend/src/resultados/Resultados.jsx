import { useEffect, useState } from 'react';
import { useEleccion } from '../api';
import { actas, cuando, fechaDe, hace } from '../textos';
import { leer } from './estado';
import Aguja from './Aguja';
import Cedula from './Cedula';
import Evolucion from './Evolucion';
import Acierto from './Acierto';
import Regiones, { Faltan } from './Regiones';
import Dudas from './Dudas';

const QUIETO = 40 * 6e4;   // sin votos nuevos durante este tiempo, se avisa
function Agenda({ e }) {
  return <><h2>Cómo va a ser la noche</h2><ul className="agenda"><li><b>5 p. m.</b>Cierran las mesas y empieza el conteo.</li><li><b>En la noche</b>Llegan los primeros votos. Son solo de algunos lugares, así que todavía no dicen {e.v === 2 ? 'quién gana' : 'quiénes pasan'}.</li><li><b>Cuando haya certeza</b>Aquí vas a leer {e.v === 2 ? 'quién ganó' : 'quiénes pasan a la segunda vuelta'}. Si la diferencia es mínima, puede tomar días.</li></ul></>;
}
function Cabeza({ e, fallas, cambiar }) {
  const [ahora, poner] = useState(Date.now); useEffect(() => { const t = setInterval(() => poner(Date.now()), 30e3); return () => clearInterval(t); }, []);
  const mudo = e.quieto && !e.antes && !e.fin ? Math.max(0, ahora - +new Date(e.quieto)) : 0, otra = e.vueltas.find(x => x.id !== e.id);
  return (
    <section className={`lectura${e.si ? ' si' : ''}`} aria-live={e.inventada ? 'off' : 'polite'}>
      <p className="que"><span className={e.inventada ? 'sello' : undefined}>{e.nombre}</span>{otra && <button type="button" onClick={() => cambiar(otra.id)}>Ver la {otra.nombre.toLowerCase()}</button>}</p>
      <h1>{e.titulo}</h1><p>{e.detalle}</p>
      {mudo > QUIETO && <p className="quieto">No llegan votos nuevos desde hace {hace(mudo)}. Esto es lo último que se sabe.</p>}
      {fallas > 1 && <p className="quieto">No pudimos actualizar la página. Seguimos intentando; lo que ves es lo último que llegó.</p>}
      <div className="avance"><div className="barra" role="img" aria-label={`${actas(e.p)} de actas contadas`}><i style={{ transform: `scaleX(${e.p / 100})` }} /></div><p><span><b>{actas(e.p)}</b> de actas contadas</span><span>{e.inventada ? 'Elección inventada' : e.fin ? 'Resultado final' : e.antes ? (e.fecha ? `Empieza el ${fechaDe(e.fecha)}, a las 5 p. m.` : 'Todavía no hay fecha') : `Actualizado ${cuando(e.t, ahora)}`}</span></p></div>
    </section>
  );
}
export default function Resultados() {
  const [id, cambiar] = useState(() => new URLSearchParams(location.search).get('eleccion') || undefined), { datos, fallas } = useEleccion(id);
  if (!datos) return <section className="lectura"><h1>{fallas ? 'No pudimos cargar los resultados' : 'Cargando los resultados'}</h1><p>{fallas ? 'Seguimos intentando. Revisa también tu conexión.' : 'Toma unos segundos.'}</p></section>;
  return <Vista datos={datos} fallas={fallas} cambiar={cambiar} />;
}
/** Todo lo que se ve de una elección. También la usa en_vivo/EnVivo.jsx, con una elección inventada. */
export function Vista({ datos, fallas = 0, cambiar, inventada }) {
  const e = { ...leer(datos), inventada };
  return (
    <><Cabeza e={e} fallas={fallas} cambiar={cambiar} />
      <div className="cols" key={e.id}><section className="uno">{e.v === 2 && e.A && e.B && <Aguja e={e} />}<Cedula e={e} /></section>
        <section className="dos">{e.antes ? <Agenda e={e} /> : <><h2>{e.v === 2 ? 'Cómo avanzó el conteo' : 'Cómo fue cambiando cada candidato'}</h2><Evolucion e={e} /></>}{!e.antes && (e.fin ? <Acierto e={e} /> : <Faltan e={e} />)}</section></div>
      {!e.antes && <section className="tres"><Regiones e={e} /></section>}{!inventada && <><section className="cuatro"><Dudas e={e} /></section>
      <footer>Datos oficiales de ONPE. Página independiente, hecha por Alonso Ternero con Claude.</footer></>}</>
  );
}
