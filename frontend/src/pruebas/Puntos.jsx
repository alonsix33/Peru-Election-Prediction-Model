import { num } from '../textos';
import { PRACTICAS } from './cifras';

const { noches: N, fallas } = PRACTICAS, COL = 125, D = 4, FILAS = Math.ceil(N / COL), PASO = 0.6180339887;
/** Una bolita por elección inventada; las rojas son las veces que se anunció a quien no era. Su lugar en el cuadro no significa nada. */
export default function Puntos() {
  const malas = Array.from({ length: fallas }, (_, i) => Math.floor(((i + 1) * PASO % 1) * N));
  return (
    <figure className="puntos"><p><b><em>{fallas}</em> de {num(N, 0)}</b>veces anunciamos a quien no era</p>
      <svg viewBox={`0 0 ${COL * D} ${FILAS * D}`} role="img" aria-label={`${num(N, 0)} puntos, ${fallas} de ellos resaltados`}><path d={Array.from({ length: FILAS }, (_, y) => `M2 ${y * D + 2}H${COL * D}`).join('')} />{malas.map(m => <circle key={m} cx={m % COL * D + 2} cy={Math.floor(m / COL) * D + 2} r="6" />)}</svg>
      <figcaption>Cada bolita es una elección inventada. Las rojas son los errores.</figcaption></figure>
  );
}
