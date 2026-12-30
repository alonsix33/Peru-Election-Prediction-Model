import Icono from '../Icono';

/** La entrada a la elección inventada: en los resultados cuando no se está contando nada, y en Nuestras pruebas. */
export default function VerEnVivo() {
  return <div className="verenvivo"><p>¿Cómo se ve esta página mientras se cuentan los votos? Míralo con una elección inventada, del primer reporte al último.</p><a className="final" href="#en-vivo"><Icono n="empezar" />Ver la elección inventada</a></div>;
}
