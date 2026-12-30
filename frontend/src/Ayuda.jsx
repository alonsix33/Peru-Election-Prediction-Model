import { useRef, useState } from 'react';
import Globo from './Globo';

/** El "?" al final de un texto. Al tocarlo sale el globo que lo explica. */
export default function Ayuda({ de, children }) {
  const signo = useRef(null), [ver, poner] = useState(false);
  return <><button type="button" className="ayuda" aria-label={`Qué significa ${de}`} aria-expanded={ver} onClick={() => poner(!ver)}><i ref={signo} aria-hidden="true">?</i></button>{ver && <Globo ancla={signo.current} zona={signo.current.parentElement} cerrar={() => poner(false)}>{children}</Globo>}</>;
}
