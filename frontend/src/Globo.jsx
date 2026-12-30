import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Un globo con su flechita, como un mensaje, que sale de lo que se tocó (`ancla`). Se va al bajar, al tocar fuera o con Escape; tocar
 * dentro de `zona` lo decide quien lo abrió. Si abajo no cabe, sale arriba. Se dibuja fuera de #root y fijo: dentro quedaría cortado.
 */
export default function Globo({ ancla, zona = ancla, cerrar, children }) {
  const caja = useRef(null), fin = useRef(cerrar), [en, poner] = useState({ visibility: 'hidden' }); fin.current = cerrar;
  useLayoutEffect(() => {
    const b = ancla.getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = caja.current, x = b.left + b.width / 2, W = document.documentElement.clientWidth, left = Math.min(W - 16 - w, Math.max(16, x - w / 2)), abajo = b.bottom + 13 + h < innerHeight - 8;
    poner({ left, top: abajo ? b.bottom + 13 : b.top - 13 - h, '--x': `${x - left}px`, arriba: !abajo });
  }, [ancla]);
  useEffect(() => {
    const ir = () => fin.current(), fuera = ev => { if (!zona.contains(ev.target) && !caja.current.contains(ev.target)) ir(); }, tecla = ev => { if (ev.key === 'Escape') ir(); }, O = [['scroll', ir, { passive: true }], ['resize', ir], ['pointerdown', fuera], ['keydown', tecla]];
    O.forEach(o => addEventListener(...o)); return () => O.forEach(o => removeEventListener(...o));
  }, [zona]);
  const { arriba, ...estilo } = en; return createPortal(<div ref={caja} className={`globo${arriba ? ' arriba' : ''}`} role="status" style={estilo}>{children}</div>, document.body);
}
