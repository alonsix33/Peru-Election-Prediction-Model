'use strict';
/**
 * Examen P: ¿habría sido más preciso leer acta por acta que distrito por distrito?     node acta_por_acta.js && python3 acta_por_acta.py
 * Aquí se arman las noches (la real del 7 de junio y la misma elección con la llegada de abril) y lo que dice Quipu, que lee por distrito.
 */
const fs = require('fs'), path = require('path'), os = require('os'), R = path.join(__dirname, '..', '..'), W = require('./mundo'), Q = require(R + '/backend/model/quipu'), base = require(R + '/backend/data/linea_base/r2_2026.json');
const X = W.leerMesas('r2_2026'), arm = W.armador(X, '8', '10'), T = arm.final(), QS = [0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.93, 0.95, 0.97, 0.99], real = W.ordenReal(X), abril = W.ordenReal(X, '12a'), out = [], dir = process.env.SALIDA || os.tmpdir();
for (let s = 0; s <= 12; s++) {
  const r = W.azar(9100 + s), D = new Map(), de = (k, z) => { if (!D.has(k)) D.set(k, z * r.n()); return D.get(k); }, f = r.entre(0.1, 0.8), o = Float64Array.from(X.u, (u, i) => (s === 0 ? real[i] : abril[i] + (s > 1 ? 0.4 * f * de('d' + u.slice(0, 2), 1) + 0.15 * f * de(u, 1) + 0.05 * r.n() : 0)));
  const mod = Q.crear(base), est = {}, L = W.porOrden(o, QS).map((sel, i) => { const c = arm.corte(sel), z = mod.proyectar(c, est); return [QS[i], +(c.crudo - T).toFixed(4), +(z.m - T).toFixed(4), +(1.96 * z.sd).toFixed(4)]; });
  fs.writeFileSync(path.join(dir, `orden_${s}.f64`), Buffer.from(o.buffer)); out.push({ noche: s === 0 ? '7 de junio real' : s === 1 ? 'llegada de abril' : 'llegada de abril con variaciones', L });
}
fs.writeFileSync(path.join(dir, 'quipu.json'), JSON.stringify({ T, noches: out })); console.log(out.length, 'noches en', dir);
