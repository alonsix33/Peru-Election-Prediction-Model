/** El nombre, siempre en negrita. En JSX: <Quipu />. En un texto suelto: conQuipu(texto). */
export default function Quipu() { return <b className="quipu">Quipu</b>; }
export const conQuipu = t => (typeof t === 'string' && t.includes('Quipu') ? t.split('Quipu').flatMap((x, i) => (i ? [<Quipu key={i} />, x] : [x])) : t);
