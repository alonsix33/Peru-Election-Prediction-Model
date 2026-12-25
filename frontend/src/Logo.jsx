import L from './logo.json';

/** La Q de Quipu: el anillo en el color del texto y la aguja con sus nudos en azul, lo que calculamos. Los iconos salen de la misma forma (scripts/generar_iconos.js). */
export default function Logo() {
  return <svg className="logo" viewBox="2 2 60.5 60.5" aria-hidden="true"><path d={L.anillo} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" /><g className="ag"><path d={L.aguja} fill="none" strokeWidth="7" strokeLinecap="round" />{L.nudos.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g></svg>;
}
