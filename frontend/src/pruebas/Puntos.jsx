import { num } from '../textos';

const COL = 200, D = 4, dentro = (x, ancho) => Math.min(ancho - 8, Math.max(8, x));   // que ninguna roja se corte en el borde
/** "6 de 3,400": los errores, siempre junto a cuántas veces se probó y qué porcentaje es. */
export const Errores = ({ de }) => <><p><b><em>{de.fallas}</em> de {num(de.noches, 0)}</b>veces anunciamos a quien no era. Es un error de <strong>{num(100 * de.fallas / de.noches, 2)}%</strong>.</p></>;
/** Una bolita por prueba; las rojas son las veces que se anunció a quien no era. Su lugar en el cuadro no significa nada. */
export default function Puntos({ de, que }) {
  const { noches: N, fallas } = de, FILAS = Math.ceil(N / COL), malas = Array.from({ length: fallas }, (_, i) => [Math.floor((0.13 + i * 0.7549) % 1 * COL), Math.floor((0.31 + i * 0.5698) % 1 * FILAS)]);   // repartidas parejo
  return (
    <figure className="puntos"><Errores de={de} />
      <svg viewBox={`0 0 ${COL * D} ${FILAS * D}`} role="img" aria-label={`${num(N, 0)} puntos, ${fallas} de ellos resaltados`}><path d={Array.from({ length: FILAS }, (_, y) => `M2 ${y * D + 2}H${Math.min(COL, N - y * COL) * D}`).join('')} />{malas.map(([x, y]) => <circle key={`${x} ${y}`} cx={dentro(x * D + 2, COL * D)} cy={dentro(y * D + 2, FILAS * D)} r="8" />)}</svg>
      <figcaption>Cada bolita es {que}. {fallas === 1 ? 'La roja es el error.' : 'Las rojas son los errores.'}</figcaption></figure>
  );
}
