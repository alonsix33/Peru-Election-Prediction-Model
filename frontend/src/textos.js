/* Cómo se escriben los números en toda la página. Cada función devuelve texto listo para leer. */
export const num = (x, k = 1) => Number(x).toLocaleString('en-US', { minimumFractionDigits: k, maximumFractionDigits: k });
export const pct = (x, k = 1) => (x == null ? 'Sin datos' : num(x, k) + '%');
export const veces = n => (n === 0 ? 'ninguna vez' : n === 1 ? '1 vez' : `${num(n, 0)} veces`);
export const lista = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '');
/** % de actas: sin decimal cuando es redondo. Nunca dice 100% si todavía falta algo. */
export const actas = p => { const t = num(p, 1); return (t === '100.0' && p < 100 ? '99.9' : t.replace('.0', '')) + '%'; };
/** 350,400 → "350 mil"; 1,234,567 → "1.2 millones" */
export const mil = v => (v >= 1.05e6 ? `${num(v / 1e6, 1).replace('.0', '')} millones` : v >= 995e3 ? '1 millón' : v >= 9500 ? `${num(Math.round(v / 1e4) * 10, 0)} mil` : v >= 1000 ? `${num(v / 1000, 0)} mil` : 'menos de mil');
/** Votos calculados, siempre en miles para comparar de un vistazo: 2,071,063 → "2,071 mil". Con espacio fijo, para que no se parta en dos líneas */
export const miles = v => (v >= 950 ? `${num(Math.max(1, v / 1000), 0)}\u00a0mil` : v >= 10 ? num(Math.round(v / 10) * 10, 0) : v >= 1 ? 'casi 0' : '0');
/** Lo mismo dentro de una oración: "1.1 millones", "687 mil", "mil" */
export const cuantos = v => (v >= 1.05e6 ? `${num(v / 1e6, 1).replace('.0', '')}\u00a0millones` : miles(v) === '1\u00a0mil' ? 'mil' : miles(v));
export const votosDe = v => mil(v).replace(/(millones|millón)/, '$1 de') + ' votos';
/** Ventaja en puntos. Desde 1 punto sale de los porcentajes redondeados que se ven en la tabla, para que la resta cuadre; debajo de 1 muestra dos decimales. */
export const puntos = g => { const a = Math.abs(g), t = a < 1 ? num(a, 2) : num(2 * Math.round(10 * (50 + a / 2)) / 10 - 100, 1); return `${t} ${t === '1.0' || t === '1.00' ? 'punto' : 'puntos'}`; };
export const probabilidad = p => (p >= 0.99 ? '99%' : p < 0.01 ? 'menos de 1%' : `${Math.round(100 * p)}%`);

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
/** Hora de Lima, sin depender de dónde esté quien mira. */
const lima = t => new Date(+new Date(t) - 5 * 3600e3);
export const hora = t => { const d = lima(t), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
export const dia = t => { const d = lima(t); return `${DIA[d.getUTCDay()]} ${d.getUTCDate()} de ${MES[d.getUTCMonth()]}`; };
const mismoDia = (a, b) => lima(a).toISOString().slice(0, 10) === lima(b).toISOString().slice(0, 10);
/** "a las 9:42 p. m." si es de hoy; si no, también el día. */
export const cuando = (t, ahora = Date.now()) => `a las ${hora(t)}${mismoDia(t, ahora) ? '' : ` del ${dia(t)}`}`;
export const fechaDe = iso => dia(iso + 'T12:00:00-05:00');
export const hace = ms => { const m = Math.round(ms / 6e4), h = Math.round(m / 60), d = Math.round(h / 24); return m < 90 ? `${m} minutos` : h < 48 ? `${h} horas` : `${d} días`; };
