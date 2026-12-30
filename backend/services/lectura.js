'use strict';
/**
 * Lo que lee el público, en una frase. Es el único lugar donde se escriben el titular y su explicación.
 *
 * Nombra a alguien una sola vez: cuando la llamada es firme (ver model/llamada.js). No hay "favorito" intermedio porque en
 * las pruebas se arrepentía en 1 de cada 10 noches.
 */
const num = (x, d = 1) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const y = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '');
/** Las alertas del motor, dichas para el público. */
const EN_CLARO = {
  'falta representación: hay departamentos grandes sin contar': 'Es muy pronto: todavía faltan regiones grandes por contar.',
  'faltan los votos por distrito': 'Todavía no llega el detalle de cada distrito.',
  'lo contado no se parece a lo que falta': 'Lo contado hasta ahora viene de lugares que votan muy distinto a los que faltan.',
  'faltan cortes: con una sola foto no se distingue el sesgo de llegada': 'Es muy pronto: recién empiezan a llegar los votos.',
};
const ANTES = { estado: 'esperando', titulo: 'Todavía no hay resultados', detalle: 'Las mesas cierran a las 5 p. m. Los primeros votos se conocen en la noche.' };

/** Por qué ya se puede anunciar: qué parte de los votos que quedan necesitaría el otro para ganar, y cuánta sacaría. */
function porque(w, r, quedan) {
  if (!quedan || !(quedan.votos >= 1000)) return undefined; const F = quedan.votos, pide = 50 * (1 + (w.votos - r.votos) / F), saca = 100 * ((quedan.para.find(x => x[0] === r.codigo) || [0, 0])[1]) / F;
  if (pide >= 100) return `Aunque ${r.corto} sacara todos los votos que quedan, ya no le alcanza.`;
  if (pide - saca < 0.5) return undefined; const k = Math.round(pide) === Math.round(saca) ? 1 : 0;
  return `Para ganar, ${r.corto} necesitaría ${num(pide, k)}% de los votos que quedan. Quipu calcula que sacaría ${num(saca, k)}%.`;
}
/**
 * Con qué % de actas pasaría adelante en el conteo de ONPE quien Quipu calcula que gana. Antes del 90% el rango es demasiado ancho para servir.
 * `x` viene de cruce.js: { p, de, a }. Con decimal solo al final, cuando un punto de actas ya es mucho.
 */
function cuandoPasa(w, r, x, pct) {
  if (!x || w.crudo >= r.crudo || pct < 90) return undefined; const k = pct >= 98 ? 1 : 0, f = v => num(v, k), a = Math.min(x.a, k ? 99.9 : 99), de = Math.min(x.de, a);
  if (x.p >= 99.7) return `En el conteo de ONPE, ${w.corto} recién pasaría adelante al final, con casi todas las actas contadas.`;
  return `En el conteo de ONPE, ${w.corto} pasaría adelante ${f(de) === f(a) || a - de <= (k ? 0.4 : 1) ? `con cerca de ${f(x.p)}%` : `entre el ${f(de)}% y el ${f(a)}%`} de las actas.`;
}
/**
 * @param {Object} q { cands: los dos, del que va adelante en la proyección al otro, con { nombre, corto, votos, crudo, proy, lo },
 *                     firme: el que ya se anunció (o null), alerta, pct, termino: se contó todo,
 *                     quedan: { votos, para: [[codigo, votos]] }, lo que falta contar según porContar.js, paso: cruce.js }
 * titulo_corto es el mismo titular con apellidos, para la franja que queda arriba al bajar.
 */
function segunda({ cands: [g, o], firme, alerta = '', pct = 0, termino, quedan, paso }) {
  if (termino) { const [a, b] = [g, o].sort((p, q) => q.votos - p.votos); return { estado: 'final', titulo: `Ganó ${a.nombre}`, titulo_corto: `Ganó ${a.corto}`, detalle: `Por ${num(a.votos - b.votos, 0)} votos, con todas las actas contadas.` }; }
  if (firme) {
    const w = firme.codigo === g.codigo ? g : o, r = w === g ? o : g;
    return { estado: 'llamada', titulo: `Gana ${w.nombre}`, titulo_corto: `Gana ${w.corto}`, detalle: w.crudo > 50 ? 'Faltan votos por contar, pero calculamos que ya no cambian quién gana.' : `ONPE todavía muestra adelante a ${r.nombre}. Pero calculamos que la mayoría de los votos que faltan son para ${w.corto}, y que con ellos gana.`, porque: porque(w, r, quedan), cruce: cuandoPasa(w, r, paso, pct) };
  }
  const cerca = !alerta && g.prob >= 0.8;   // con 80% ya no se puede decir que no hay favorito, pero tampoco se nombra a nadie en el titular
  const detalle = alerta ? EN_CLARO[alerta] || 'Todavía faltan datos para saberlo.' : cerca || g.lo > 50 ? `${g.nombre} va adelante en la proyección, pero falta confirmarlo con más votos.`
    : 2 * g.proy - 100 < 1 ? 'Van tan parejos que todavía puede ganar cualquiera de los dos.' : pct < 20 ? 'Es muy pronto: con lo contado hasta ahora puede ganar cualquiera de los dos.' : 'Con lo contado hasta ahora, todavía puede ganar cualquiera de los dos.';
  return { estado: 'sin_favorito', titulo: cerca ? 'Falta confirmar quién gana' : 'Sin favorito claro', detalle, cruce: cerca ? cuandoPasa(g, o, paso, pct) : undefined };
}
/**
 * @param {Object} q { cands, firmes: los que ya se anunciaron, pelea: los que siguen peleando un pase, casi: uno muy cerca de asegurarlo,
 *                     favoritos: quienes tienen 80% o más de los pases que quedan (vacío si alguno de esos pases sigue abierto),
 *                     empate: bool, pronto: bool, termino }
 */
function primera({ firmes = [], pelea = [], favoritos = [], casi, empate, pronto, termino }) {
  const N = L => y(L.map(c => c.nombre)), K = L => y(L.map(c => c.corto)), cerca = casi || (pelea.length === 1 ? pelea[0] : null);
  if (firmes.length >= 2) return { estado: termino ? 'final' : 'llamada', titulo: `${N(firmes)} pasan a la segunda vuelta`, titulo_corto: `Pasan ${K(firmes)}`, detalle: termino ? 'Con todas las actas contadas.' : 'Faltan votos por contar, pero calculamos que ya nadie los alcanza.' };
  if (firmes.length) return { estado: 'parcial', titulo: `${firmes[0].nombre} pasa a la segunda vuelta`, titulo_corto: `Pasa ${firmes[0].corto}`, detalle: favoritos.length ? `${favoritos[0].nombre} está cerca del otro pase, pero falta confirmarlo.` : pelea.length > 1 ? (empate ? `Empate técnico por el otro pase: ${N(pelea)}.` : `El otro pase lo pelean ${N(pelea)}.`) : cerca ? `${cerca.nombre} está muy cerca del otro pase, pero falta confirmarlo.` : 'Falta saber quién se queda con el otro pase.' };
  return { estado: 'sin_favorito', titulo: 'Nadie tiene el pase asegurado', titulo_corto: 'Nadie tiene el pase', detalle: pronto ? 'Es muy pronto: recién empiezan a llegar los votos.' : favoritos.length ? ((L => `${N(L)} ${L.length > 1 ? 'están' : 'está'} cerca de pasar, pero falta confirmarlo.`)([...(casi ? [casi] : []), ...favoritos])) : casi ? `${casi.nombre} está muy cerca, pero falta confirmarlo.${pelea.length > 1 ? ` El otro pase lo pelean ${N(pelea)}.` : ''}` : pelea.length > 1 ? `Lo pelean ${N(pelea)}.` : 'Todavía faltan datos para saberlo.' };
}
module.exports = { segunda, primera, ANTES };
