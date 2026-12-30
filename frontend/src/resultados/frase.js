/* Quién ganó en más distritos de una región, en una frase. Sin React, para poder probarla sola (scripts/pruebas/servicio.js). */
const FIJO = '\u00a0';   // "en 7" no se parte en dos líneas
/** "de Pasco", "en Pasco", y los dos que llevan artículo */
export const deRegion = q => (q.u === '90' ? 'del extranjero' : q.u === '24' ? 'del Callao' : `de ${q.nombre}`);
export const enRegion = q => (q.u === '90' ? 'en el extranjero' : q.u === '24' ? 'en el Callao' : `en ${q.nombre}`);

/**
 * `lugares`: los distritos (o países) con votos, cada uno con su `top`. El primero de la región (q.top) puede no ser quien ganó en más
 * distritos: con López Aliaga primero en Lima, "Keiko ganó en 129 de los 171 distritos" parecía un error. Por eso se dicen las dos cosas.
 */
export function frase({ q, lugares, corto, fin }) {
  const W = new Map(), T = lugares.length, jefe = q.top[0][0], [uno, varios] = q.u === '90' ? ['país', 'países'] : ['distrito', 'distritos']; lugares.forEach(x => W.set(x.top[0][0], (W.get(x.top[0][0]) || 0) + 1));
  const [[k, n], otro] = [...W].sort((a, b) => b[1] - a[1] || (b[0] === jefe) - (a[0] === jefe)), resto = otro ? ` ${corto(otro[0])}, en${FIJO}${otro[1]}.` : '';
  if (k !== jefe) return `${corto(jefe)} ${fin ? 'sacó más votos' : q.proyectado ? 'ganaría' : 'tiene más votos'} ${enRegion(q)}, pero ${fin || !q.proyectado ? '' : 'hasta ahora '}${corto(k)} ${fin ? 'ganó' : 'va adelante'} en más ${varios}: ${n} de${FIJO}${T}.`;
  if (fin) return n === T ? `${corto(k)} ganó en los ${T} ${varios} ${deRegion(q)}.` : `${corto(k)} ganó en ${n} de los ${T} ${varios} ${deRegion(q)}.${resto}`;
  if (T === 1) return `Hasta ahora solo hay votos de un ${uno} ${deRegion(q)}, y ahí ${corto(k)} va adelante.`;
  return `Hasta ahora, ${corto(k)} va adelante en ${n === T ? '' : `${n} de `}los ${T} ${varios} ${deRegion(q)} que ya tienen votos.${resto}`;
}
