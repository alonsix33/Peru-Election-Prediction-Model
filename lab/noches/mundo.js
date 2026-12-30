'use strict';
/**
 * Noches electorales con votos reales por mesa y el orden de llegada que uno quiera.
 * Datos: lab/historico/mesas/*.csv.gz (todo dentro del repo).
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = path.join(__dirname, '..', 'historico', 'mesas'), NO = new Set(['mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'llegada']);

/** Generador con semilla: uniforme, normal y gumbel. */
function azar(semilla) {
  let a = (semilla * 2654435761) >>> 0; const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return { u, n, gumbel: () => -Math.log(-Math.log(u() * 0.999998 + 1e-6)), elegir: L => L[Math.floor(u() * L.length)], entre: (a_, b_) => a_ + (b_ - a_) * u() };
}
function leerMesas(e) {
  const [cab, ...L] = zlib.gunzipSync(fs.readFileSync(path.join(M, e + '.csv.gz'))).toString('utf8').trim().split(/\r?\n/).map(l => l.split(','));
  const col = Object.fromEntries(cab.map((c, i) => [c, i])), partidos = cab.filter(c => !NO.has(c));
  const o = { eleccion: e, n: L.length, partidos, mesa: L.map(x => x[0]), u: L.map(x => x[1][0] === '9' ? x[1].slice(0, 4) + '00' : x[1]), votos: {} };
  for (const p of partidos) o.votos[p] = Float64Array.from(L, x => +x[col[p]]);
  o.validos = new Float64Array(L.length); for (const p of partidos) o.votos[p].forEach((v, i) => { o.validos[i] += v; });
  if ('llegada' in col) o.llegada = L.map(x => x[col.llegada]);
  return o;
}
const agrupar = L => { const m = new Map(); L.forEach((k, i) => { if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); return m; };

/**
 * Posición (0 a 1) en que ONPE contó cada mesa el 7 de junio de 2026 (lab/historico/orden_7j.csv.gz, al segundo).
 * A otras elecciones se les traslada: misma zona y mismo lugar en la lista de mesas.
 * noche: '7j' (segunda vuelta) o '12a' (12 de abril de 2026, primera vuelta: Lima al instante y las provincias con un día de atraso).
 */
function ordenReal(X, noche = '7j') {
  const ref = leerMesas('r2_2026'), O = zlib.gunzipSync(fs.readFileSync(path.join(M, '..', `orden_${noche}.csv.gz`))).toString().trim().split('\n').slice(1).map(l => Date.parse(l.split(',')[1])), rnd = azar(7), ruido = O.map(() => rnd.u());
  const ix = O.map((_, i) => i).sort((a, b) => O[a] - O[b] || ruido[a] - ruido[b]), pos = new Float64Array(ref.n); ix.forEach((i, k) => { pos[i] = (k + 0.5) / ref.n; });
  const niveles = [6, 4, 2].map(q => agrupar(ref.u.map(u => u.slice(0, q)))), out = new Float64Array(X.n);
  for (const [u, J] of agrupar(X.u)) { const H = niveles.map((m, i) => m.get(u.slice(0, [6, 4, 2][i]))).find(Boolean) || ix; J.forEach((j, k) => { out[j] = pos[H[Math.floor((k + 0.5) / J.length * H.length)]]; }); }
  return out;
}

/**
 * Prepara una elección de dos para armar cortes rápido.
 * orden: número por mesa; llega primero la de menor valor.
 */
function armador(X, a, b) {
  const us = [...new Set(X.u)].sort(), ux = new Map(us.map((u, i) => [u, i])), ui = Int32Array.from(X.u, u => ux.get(u)), nu = us.length, tot = new Float64Array(nu); for (let i = 0; i < X.n; i++) tot[ui[i]]++;
  const A = X.votos[a], B = X.votos[b];
  /** corte con las mesas marcadas en sel */
  function corte(sel, A_ = A, B_ = B) {
    const ka = new Float64Array(nu), kb = new Float64Array(nu), c = new Float64Array(nu); let n = 0, Ka = 0, Kb = 0;
    for (let i = 0; i < X.n; i++) if (sel[i]) { const j = ui[i]; ka[j] += A_[i]; kb[j] += B_[i]; c[j]++; n++; Ka += A_[i]; Kb += B_[i]; }
    const district_breakdown = [], pais_breakdown = [], dep = new Map(), prov = new Map(), ac = (m, k, j) => { const z = m.get(k) || [0, 0, 0, 0]; z[0] += ka[j]; z[1] += kb[j]; z[2] += c[j]; z[3] += tot[j]; m.set(k, z); };
    us.forEach((u, j) => {
      if (u[0] === '9') { if (c[j]) pais_breakdown.push({ ubigeo: u, keiko_votos: ka[j], sanchez_votos: kb[j], pct_actas: 100 * c[j] / tot[j] }); return; }
      if (ka[j] + kb[j] > 0) district_breakdown.push({ ubigeo: u, keiko_votos: ka[j], sanchez_votos: kb[j] }); ac(dep, u.slice(0, 2) + '0000', j); ac(prov, u.slice(0, 4) + '00', j);
    });
    const f = (m, k) => [...m].map(([u, z]) => ({ ubigeo: u, keiko_votos: z[0], sanchez_votos: z[1], ...(k ? { pct_actas: 100 * z[2] / z[3] } : {}) }));
    return { pct_actas: 100 * n / X.n, crudo: 100 * Ka / (Ka + Kb), district_breakdown, pais_breakdown, dept_breakdown: f(dep, true), province_breakdown: f(prov) };
  }
  const T = (A_ = A, B_ = B) => { let x = 0, y = 0; for (let i = 0; i < X.n; i++) { x += A_[i]; y += B_[i]; } return 100 * x / (x + y); };
  return { corte, final: T, us, ui, A, B };
}
/** Cortes acumulados: a cada fracción q, las mesas con menor puntaje. */
function porOrden(puntaje, qs) {
  const n = puntaje.length, ix = Array.from({ length: n }, (_, i) => i).sort((x, y) => puntaje[x] - puntaje[y]), sel = new Uint8Array(n), out = []; let k = 0;
  for (const q of qs) { const h = Math.round(q * n); while (k < h) sel[ix[k++]] = 1; out.push(Uint8Array.from(sel)); }
  return out;
}
/**
 * Orden que además reproduce el conteo crudo publicado en cada corte: [[fracción, % crudo de A], ...].
 * Entre las mesas que faltan entran las de menor (orden real + λ · tamaño del distrito); λ se despeja en cada corte.
 */
function comoSePublico(X, arm, orden, publicados) {
  const { A, B, ui } = arm, nd = new Map(); X.u.forEach(u => nd.set(u, (nd.get(u) || 0) + 1)); const urb = Float64Array.from(X.u, u => u[0] === '9' ? 1 : Math.log(nd.get(u)) / 6);
  const sel = new Uint8Array(X.n), out = []; let ka = 0, kb = 0, k = 0;
  for (const [q, crudo] of publicados) {
    const h = Math.round(q * X.n) - k, R = []; for (let i = 0; i < X.n; i++) if (!sel[i]) R.push(i);
    // Las h mesas de menor puntaje: se halla el valor de corte ordenando solo números, que es mucho más rápido que ordenar mesas
    const v = new Float64Array(R.length), prueba = l => { for (let j = 0; j < R.length; j++) v[j] = orden[R[j]] + l * urb[R[j]] + R[j] * 1e-12; const lim = h > 0 ? Float64Array.from(v).sort()[Math.min(h, R.length) - 1] : -Infinity, o = []; let a = ka, b = kb; for (let j = 0; j < R.length; j++) if (v[j] <= lim) { o.push(R[j]); a += A[R[j]]; b += B[R[j]]; } return { o, a, b, c: 100 * a / (a + b) }; };
    let r = prueba(0);
    if (crudo !== null) { let x = -12, y = 12, fx = prueba(x).c, fy = prueba(y).c; const sube = fy > fx; for (let t = 0; t < 18; t++) { const m = (x + y) / 2; r = prueba(m); if ((r.c < crudo) === sube) x = m; else y = m; } }
    for (const i of r.o) sel[i] = 1; ka = r.a; kb = r.b; k += h; out.push(Uint8Array.from(sel));
  }
  return out;
}
module.exports = { azar, leerMesas, ordenReal, armador, porOrden, comoSePublico, agrupar };
