import Icono from '../Icono';

/** La entrada a la elección inventada. Va debajo de las bolitas, donde ya se contó que inventamos elecciones. */
export default function VerEnVivo() {
  return <div className="verenvivo"><p>¿Cómo se ve esta página mientras se cuentan los votos? Te lo mostramos con una elección inventada, desde el primer reporte hasta el último.</p><a className="final" href="#en-vivo"><Icono n="empezar" />Ver la elección inventada</a></div>;
}
