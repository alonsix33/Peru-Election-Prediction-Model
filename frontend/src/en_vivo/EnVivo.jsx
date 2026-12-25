import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Vista } from '../resultados/Resultados';
import Icono from '../Icono';
import { actas } from '../textos';
import r1 from './r1.json';
import r2 from './r2.json';

const NOCHES = { r1_9999: r1, r2_9999: r2 }, RITMO = 1200;   // un reporte cada 1.2 segundos: la noche completa toma medio minuto
/**
 * Una elección inventada, contada con la misma página que atiende una de verdad. Los datos los arma scripts/generar_en_vivo.js.
 * "Elección inventada" está sobre el titular, debajo de él y en la barra fija: tiene que leerse en cualquier captura.
 */
export default function EnVivo() {
  const [id, cambiar] = useState('r2_9999'), [i, ir] = useState(0), [corre, correr] = useState(false), { pasos, history } = NOCHES[id], fin = i >= pasos.length - 1, p = pasos[i];
  useEffect(() => { if (!corre) return undefined; if (fin) { correr(false); return undefined; } const t = setTimeout(() => ir(i + 1), RITMO); return () => clearTimeout(t); }, [corre, i, fin]);
  const otra = v => { correr(false); ir(0); cambiar(v); scrollTo(0, 0); };
  return (
    <><Vista datos={{ ...p, history: history.slice(0, p.n) }} cambiar={otra} inventada />
      <footer>Los candidatos, los partidos y los votos de esta página son inventados. <a href="#pruebas">Volver a Nuestras pruebas</a></footer>
      <div className="hueco" />{createPortal(<div className="mando" role="group" aria-label="Controles de la elección inventada"><p><b>Elección inventada</b><span>{i ? `${actas(p.pct_actas)} de actas contadas` : 'Antes del primer voto'}</span></p>
        <button type="button" onClick={() => { if (fin) ir(0); correr(!corre); }}><Icono n={corre ? 'pausar' : fin ? 'repetir' : 'empezar'} /><span>{corre ? 'Pausar' : fin ? 'Repetir' : i ? 'Seguir' : 'Empezar'}</span></button><input type="range" min="0" max={pasos.length - 1} value={i} onChange={ev => { correr(false); ir(+ev.target.value); }} aria-label="Momento de la noche" aria-valuetext={`${actas(p.pct_actas)} de actas contadas`} /></div>, document.body)}</>
  );
}
