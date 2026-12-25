import { useEffect, useState } from 'react';
import { alCambiar, esIOS, instalada, instalar, sePuedeInstalar } from './aplicacion';
import Icono from './Icono';
import Quipu from './Quipu';

/** Cómo se instala aquí. Dentro de otra aplicación (Instagram, Facebook) no se puede, y no se ofrece. */
function como() {
  const u = navigator.userAgent; if (instalada() || window.top !== window.self || /FBAN|FBAV|Instagram|Line\/|; wv\)/.test(u)) return null; if (sePuedeInstalar()) return 'boton';
  if (esIOS()) return 'ios'; if (/Macintosh/.test(u) && /Version\/(1[7-9]|[2-9]\d).*Safari/.test(u)) return 'mac'; return /Android.*Firefox/.test(u) ? 'firefox' : null;
}
/** Al final de Resultados. Sin ventanas que salten: quien la quiere, la encuentra. */
export default function Instalar() {
  const [c, poner] = useState(como); useEffect(() => alCambiar(() => poner(como())), []); if (!c) return null;
  return (
    <section className="instalar"><h2>Tenla a la mano</h2><p>Instala <Quipu /> y ábrela como cualquier aplicación. Pesa menos que una foto, no pasa por ninguna tienda y siempre muestra lo último.</p>
      {c === 'boton' && <button type="button" className="final" onClick={instalar}><Icono n="instalar" />Instalar Quipu</button>}
      {c === 'ios' && <ol><li>Toca <b>Compartir</b> <Icono n="compartir" />. Si no lo ves, está en el botón de los tres puntos.</li><li>Baja y elige <b>Agregar a inicio</b> <Icono n="agregar" />.</li></ol>}
      {c === 'mac' && <ol><li>Arriba, en el menú, abre <b>Archivo</b>.</li><li>Elige <b>Agregar al Dock</b>.</li></ol>}
      {c === 'firefox' && <ol><li>Abre el menú de los tres puntos.</li><li>Toca <b>Instalar</b> o <b>Agregar a la pantalla de inicio</b>.</li></ol>}</section>
  );
}
