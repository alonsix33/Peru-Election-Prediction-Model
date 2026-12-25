import { num } from '../textos';
import { PRACTICAS as P } from './cifras';

const COL = 86, D = 4, FILAS = Math.ceil(P.noches / COL), PASO = 0.6180339887;
/** Una bolita por práctica; las rojas son las veces que se anunció a quien no era. Su lugar en el cuadro no significa nada. */
export default function Puntos() {
  const malas = Array.from({ length: P.fallas }, (_, i) => Math.floor(((i + 1) * PASO % 1) * P.noches));
  return (
    <figure className="puntos"><p><b><em>{P.fallas}</em> de {num(P.noches, 0)}</b>veces dijimos un ganador que no era</p>
      <svg viewBox={`0 0 ${COL * D} ${FILAS * D}`} role="img" aria-label={`${num(P.noches, 0)} puntos, ${P.fallas} de ellos resaltados`}><path d={Array.from({ length: FILAS }, (_, y) => `M2 ${y * D + 2}H${COL * D}`).join('')} />{malas.map(m => <circle key={m} cx={m % COL * D + 2} cy={Math.floor(m / COL) * D + 2} r="4.6" />)}</svg>
      <figcaption>Cada bolita es una práctica. Las rojas son los errores.</figcaption></figure>
  );
}
