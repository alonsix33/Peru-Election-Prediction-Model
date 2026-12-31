import { useEffect, useRef, useState } from 'react';
import { num } from '../textos';
import { PRACTICAS } from './cifras';
import Quipu from '../Quipu';

const { reales: RE, extremas: EX } = PRACTICAS, error = d => { const x = 100 * d.fallas / d.noches; return `Es un error de ${num(x, x < 1 ? 2 : 1)}%.`; };
/* Lo que se probó en el examen AA: cada frase es una rareza de RARO, en lab/noches/inventadas.js, y están las 16. Van como pregunta a propósito:
 * "Quemamos ánforas", en una captura suelta, parecería que lo hicimos de verdad. */
const CASOS = ['queman las ánforas', 'anulan actas', 'no instalan las mesas', 'media región no va a votar', 'un departamento cambia de lado', 'provincias votan por uno solo', 'el campo vota contra la ciudad', 'el extranjero lo cambia todo', 'dos regiones no entregan nada', 'cuentan primero todo lo de uno', 'y al final todo lo del otro', 'cargan los votos al revés', 'se corta la señal', 'la data llega tarde', 'se pierden distritos enteros', 'la data nunca llega'];

/** Las frases, una por línea, cada una tan grande como entra. Caen una tras otra cuando se llega a ellas; con movimiento reducido ya están puestas. */
function Golpes() {
  const ref = useRef(null), [caen, caer] = useState(null);
  useEffect(() => {
    const u = ref.current, ajustar = () => { const W = u.firstElementChild.clientWidth; if (W < 50) return; for (const li of u.children) { li.style.fontSize = '100px'; li.style.fontSize = `${Math.min(86, 100 * W / li.firstElementChild.offsetWidth - 0.2)}px`; } };
    let ancho = 0, vivo = true; const ro = new ResizeObserver(() => { if (u.clientWidth !== ancho) { ancho = u.clientWidth; ajustar(); } }); ro.observe(u); document.fonts.ready.then(() => vivo && ajustar());
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => { vivo = false; ro.disconnect(); };
    caer(false); const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { caer(true); io.disconnect(); } }, { threshold: 0.05 }); io.observe(u);
    return () => { vivo = false; ro.disconnect(); io.disconnect(); };
  }, []);
  return <ul ref={ref} className={`golpes${caen === null ? '' : caen ? ' caen' : ' faltan'}`}>{['¿Y si…', ...CASOS, '…o tres a la vez?'].map((t, i) => <li key={t} style={{ '--i': i }}><span>{t}</span></li>)}</ul>;
}
const Paso = ({ titulo, de, children }) => <div className="prueba"><h3>{titulo}</h3><p>{children}</p>{de && <p className="falla"><b>{de.fallas}</b><span><strong>de {num(de.noches, 0)} veces anunció a quien no era.</strong>{error(de)}</span></p>}</div>;

/** "¿Cuándo se equivoca?": las tres pruebas, de menos a más difícil. Primero qué hicimos y después cuánto falló; el que lee no sabe nada de esto. */
export default function Extremos() {
  return (
    <><p>Para saberlo, lo pusimos a prueba de tres maneras. Cada una más difícil que la anterior.</p>
      <div className="dos-pruebas"><Paso titulo="Primero, con elecciones que ya pasaron" de={RE}>Tomamos los votos reales de 2011, 2016, 2021 y 2026, y los volvimos a contar {num(RE.noches, 0)} veces, siempre con las actas en otro orden. No le dijimos a <Quipu /> cómo terminaban.</Paso>
        <Paso titulo="Después, con elecciones que nunca existieron" de={PRACTICAS}>Inventamos {num(PRACTICAS.noches, 0)}, con otros candidatos, otros votos y otros resultados. Así no podía reconocer a nadie.</Paso></div>
      <Paso titulo="Y al final, con casos extremos">Cosas que casi nunca pasan. Y varias a la vez.</Paso>
      <div className="extremo"><h3>En el Perú puede pasar de todo. Así que probamos con todo.</h3><Golpes />
        <div className="cierre"><p>Es muy difícil que pase algo así. Igual quisimos saber qué haría <Quipu />. Inventamos {num(EX.noches, 0)} elecciones más, casi todas definidas por menos de medio punto, y en la mayoría le pusimos encima una, dos o tres de estas cosas.</p>
          <h3>Y aun así, solo se equivocó en {EX.fallas} de {num(EX.noches, 0)}.</h3>
          <ul className="franjas"><li><b>{num(EX.acierta, 0)}</b><span><strong>veces acertó al ganador</strong>antes de terminar el conteo.</span></li><li><b>{num(EX.espera, 0)}</b><span><strong>veces no se arriesgó</strong>y esperó hasta el final.</span></li><li><b>{EX.fallas}</b><span><strong>veces se equivocó</strong>{error(EX)}</span></li></ul>
          <p>En {EX.anuladas} de esos errores, al final se anularon actas o se quemaron ánforas. Eso nadie lo puede saber antes de que pase.</p></div></div></>
  );
}
