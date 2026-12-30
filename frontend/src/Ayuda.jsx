import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * El "?" al final de un texto. Al tocarlo sale un globo con su flechita, como un mensaje, y se va al bajar, al tocar fuera o con Escape.
 * El globo se dibuja fuera de #root y fijo: dentro del titular quedaría cortado.
 */
export default function Ayuda({ de, children }) {
  const boton = useRef(null), globo = useRef(null), [en, poner] = useState(null), cerrar = () => poner(null);
  const abrir = () => { if (en) { cerrar(); return; } const b = boton.current.getBoundingClientRect(), x = b.left + b.width / 2, W = document.documentElement.clientWidth, ancho = Math.min(340, W - 32), left = Math.min(W - 16 - ancho, Math.max(16, x - ancho / 2)); poner({ left, width: ancho, top: b.top + b.height / 2 + 24, '--x': `${x - left}px` }); };
  useEffect(() => {
    if (!en) return undefined; const fuera = ev => { if (!boton.current.contains(ev.target) && !(globo.current && globo.current.contains(ev.target))) cerrar(); }, tecla = ev => { if (ev.key === 'Escape') cerrar(); };
    addEventListener('scroll', cerrar, { passive: true }); addEventListener('resize', cerrar); addEventListener('pointerdown', fuera); addEventListener('keydown', tecla);
    return () => { removeEventListener('scroll', cerrar); removeEventListener('resize', cerrar); removeEventListener('pointerdown', fuera); removeEventListener('keydown', tecla); };
  }, [en]);
  return <><button type="button" ref={boton} className="ayuda" aria-label={`Qué significa ${de}`} aria-expanded={!!en} onClick={abrir}><i aria-hidden="true">?</i></button>{en && createPortal(<div ref={globo} className="globo" role="status" style={en}>{children}</div>, document.body)}</>;
}
