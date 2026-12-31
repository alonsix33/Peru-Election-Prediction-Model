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
/** Cuántas actas, como se dice hablando: 987 → "unas 990", 1,684 → "unas 1,700" */
const unas = n => `unas ${num(n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10, 0)}`;
/**
 * El cruce: con qué % de actas pasaría adelante, en el conteo de ONPE, quien Quipu calcula que gana. Es el mensaje de los días en que ONPE muestra
 * adelante a uno y va a ganar el otro. Se prende y se apaga aquí, y en ningún otro lugar:
 *
 *   No sale     antes de 90% de actas (el margen sería de varios puntos), si Quipu no sabe quién gana, si hay una alerta, si quien va a ganar ya va
 *               adelante, y al terminar.
 *   'falta'     ONPE muestra adelante al otro y Quipu está 80% seguro o más. Una vez que sale se queda mientras no baje de 70%, para que no parpadee.
 *   'pronto'    lo mismo, cuando faltan menos de 50 actas.
 *   'final'     lo mismo, si recién pasaría con las últimas actas.
 *   'ya'        acaba de pasar. Se dice durante medio punto de actas o un día, lo que llegue antes, y solo si ya había salido que faltaba.
 *
 * @param {Array} h     el recorrido: { time, pct_actas, crudo, proy, prob, alerta }, del primer candidato
 * @param {Object} x    lo que devuelve model/cruce.js
 * @param {Object} q    { cands: [A, B] en el orden de la configuración, actas: total de actas del país, termino }
 */
function cruce(h, x, { cands, actas, termino }) {
  if (termino || !h.length) return null; let on = 0, paso = null;   // on: a quién se le está diciendo que va a pasar (1 = A, -1 = B)
  for (const [i, f] of h.entries()) {
    const g = f.proy >= 50 ? 1 : -1, va = f.crudo >= 50 ? 1 : -1, seguro = g === 1 ? f.prob : 1 - f.prob, listo = f.pct_actas >= 90 && !f.alerta && seguro >= (on === g ? 0.7 : 0.8);
    if (on && va === on) { const a = h[i - 1], w = (50 - a.crudo) / (f.crudo - a.crudo); paso = { va, t: f.time, p: a.pct_actas + w * (f.pct_actas - a.pct_actas) }; on = 0; }   // el punto exacto, entre los dos reportes
    else if (va !== g && listo) { on = g; paso = null; } else if (on && !listo) on = 0;
  }
  const u = h[h.length - 1], de = v => cands[v === 1 ? 0 : 1], k = v => num(Math.min(99.9, v), 1), base = v => ({ codigo: de(v).codigo, corto: de(v).corto, ahora: u.pct_actas });
  if (paso && u.pct_actas - paso.p <= 0.5 && !(new Date(u.time) - new Date(paso.t) > 864e5)) return { ...base(paso.va), estado: 'ya', titulo: `${de(paso.va).corto} ya pasó adelante en el conteo de ONPE, con ${k(paso.p)}% de las actas.` };
  if (!on || !x || !x.pasa || x.gana !== on || x.va === on) return null; const { p, de: a, a: b } = x.pasa, n = actas ? Math.round((p - u.pct_actas) / 100 * actas) : null, C = base(on), rango = { p, de: a, a: b };
  if (p >= 99.9) return { ...C, ...rango, estado: 'final', titulo: `${C.corto} pasaría adelante en el conteo de ONPE recién al final, con las últimas actas.`, detalle: `Margen de error: desde ${k(a)}% de las actas.` };
  const margen = `Margen de error: de ${k(a)}% ${b >= 99.95 ? 'hasta el final' : `a ${k(b)}%`}.`;
  if (n !== null && n < 50) return { ...C, ...rango, estado: 'pronto', actas: n, titulo: `${C.corto} está por pasar adelante en el conteo de ONPE, con ${k(p)}% de las actas.`, detalle: `${margen} Faltan menos de 50 actas para eso.` };
  return { ...C, ...rango, estado: 'falta', ...(n !== null ? { actas: n } : {}), titulo: `${C.corto} pasaría adelante en el conteo de ONPE con ${k(p)}% de las actas.`, detalle: `${margen}${n !== null ? ` Faltan ${unas(n)} actas para eso.` : ''}` };
}
/**
 * @param {Object} q { cands: los dos, del que va adelante en la proyección al otro, con { nombre, corto, votos, crudo, proy, lo },
 *                     firme: el que ya se anunció (o null), alerta, pct, termino: se contó todo,
 *                     quedan: { votos, para: [[codigo, votos]] }, lo que falta contar según porContar.js }
 * titulo_corto es el mismo titular con apellidos, para la franja que queda arriba al bajar.
 */
function segunda({ cands: [g, o], firme, alerta = '', pct = 0, termino, quedan }) {
  if (termino) { const [a, b] = [g, o].sort((p, q) => q.votos - p.votos); return { estado: 'final', titulo: `Ganó ${a.nombre}`, titulo_corto: `Ganó ${a.corto}`, detalle: `Por ${num(a.votos - b.votos, 0)} votos, con todas las actas contadas.` }; }
  if (firme) {
    const w = firme.codigo === g.codigo ? g : o, r = w === g ? o : g;
    return { estado: 'llamada', titulo: `Gana ${w.nombre}`, titulo_corto: `Gana ${w.corto}`, detalle: w.crudo > 50 ? 'Faltan votos por contar, pero calculamos que ya no cambian quién gana.' : `ONPE todavía muestra adelante a ${r.nombre}. Pero calculamos que la mayoría de los votos que faltan son para ${w.corto}, y que con ellos gana.`, porque: porque(w, r, quedan) };
  }
  const cerca = !alerta && g.prob >= 0.8;   // con 80% ya no se puede decir que no hay favorito, pero tampoco se nombra a nadie en el titular
  const detalle = alerta ? EN_CLARO[alerta] || 'Todavía faltan datos para saberlo.' : cerca || g.lo > 50 ? `${g.nombre} va adelante en la proyección, pero falta confirmarlo con más votos.`
    : 2 * g.proy - 100 < 1 ? 'Van tan parejos que todavía puede ganar cualquiera de los dos.' : pct < 20 ? 'Es muy pronto: con lo contado hasta ahora puede ganar cualquiera de los dos.' : 'Con lo contado hasta ahora, todavía puede ganar cualquiera de los dos.';
  return { estado: 'sin_favorito', titulo: cerca ? 'Falta confirmar quién gana' : 'Sin favorito claro', detalle };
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
module.exports = { segunda, primera, cruce, ANTES };
