'use strict';
/**
 * ¿En qué tipo de noche estamos? Corrige la duda de Quipu según lo que se ve en vivo.
 *
 * El motor declara su margen pensando en noches difíciles. En una noche ordenada exagera la duda 2 a 4 veces, y en una
 * rara es casi exacto. Aquí se mide qué tan rara es ESTA noche con siete señales que se conocen en cada corte, y con eso
 * se estima cuánto del margen declarado es real. No toca la proyección: solo la confianza con que se puede llamar.
 *
 * Coeficientes: lab/noches/calibrar.js, ajustados con unas noches y juzgados con otras.
 */
const SENALES = ['contado', 'desorden entre departamentos', 'lo contado contra lo que falta', 'voto en departamentos vacíos', 'distancia al historial', 'datos que contradicen al modelo', 'duda sobre el sesgo de llegada'];
const { cdf } = require('./quipu');
let COEF = null; try { COEF = require('../data/confianza.json'); } catch { /* todavía sin calibrar: factor 1 */ }

function rasgos(z) {
  const D = z.domestico, f = D.deptos.map(d => d.contado), w = D.deptos.map(d => d.votos), W = w.reduce((a, b) => a + b, 0), m = f.reduce((s, x, i) => s + x * w[i], 0) / W, sp = Math.sqrt(f.reduce((s, x, i) => s + w[i] * (x - m) ** 2, 0) / W);
  return [z.contado, sp, Math.hypot(D.sel[0], D.sel[1]), D.vacio, D.t_dist, D.phi, D.s_eta];
}
/** Transformación de las señales: valores comparables entre sí, con 0 = noche ordenada y a mitad del conteo. */
const entradas = r => [1, r[0] - 0.5, (r[0] - 0.5) ** 2, 4 * r[1], Math.log1p(r[2]), 4 * r[3], Math.log(r[4]), Math.log(Math.max(r[5], 1)) * 4, 2.5 * r[6]];
/**
 * Ninguna señal de rareza puede SUBIR la confianza: sus coeficientes no pueden ser negativos. Sin esto el calibrador llegó a
 * aprender lo contrario (menos duda mientras más distinto es lo contado de lo que falta) y llamaba mal al empezar tarde.
 */
const RAREZA = [3, 4, 5, 6, 7, 8];
/** Fracción del margen declarado que es real en una noche así. En una muy rara puede ser más que el declarado. */
function factor(r, C = COEF) { if (!C) return 1; const x = entradas(r); let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * C.b[i]; return Math.min(C.techo || 1.2, Math.max(C.piso, C.colchon * Math.exp(s / 2))); }
const MAX_VACIO = 0.30, MAX_RELLENO = 0.15;
/** Lectura de un corte para decidir la llamada: margen y probabilidad reales de esta noche, y qué lo impide. */
function evaluar(z, C = COEF) {
  const r = rasgos(z), c = factor(r, C), sd = z.sd * c, prob = cdf((z.m - 50) / sd), alerta = z.domestico.relleno > MAX_RELLENO ? 'faltan los votos por distrito' : r[3] >= MAX_VACIO ? 'faltan demasiados departamentos por reportar' : '';
  return { sd, lo: z.m - 1.96 * sd, hi: z.m + 1.96 * sd, prob, alerta, factor: c, noche: c < 0.55 ? 'ordenada' : c < 0.85 ? 'intermedia' : 'rara' };
}
module.exports = { rasgos, entradas, factor, evaluar, SENALES, RAREZA, MAX_VACIO };
