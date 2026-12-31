'use strict';
/**
 * QUIPU 5.6 — primera vuelta: ¿qué dos candidatos pasan?
 *
 * Usa el mismo motor de segunda vuelta (quipu.js) de dos maneras:
 *   1. Por candidato: sus votos contra los de todos los demás. Da el porcentaje de cada uno.
 *   2. Por duelos: entre los que pelean el pase, los votos del resto se reparten por mitades. El que pasa de 50 va adelante.
 *      Mide la DIFERENCIA directamente, que es lo que decide, y es más preciso que restar dos porcentajes.
 * Con eso arma la probabilidad de cada candidato de quedar entre los dos primeros. Es determinista.
 */
const { crear: motor, cdf } = require('./quipu'), { covValida } = require('./numerica');

const COMUN = { crec: 0.10, t_esp: 0.01, t_reg: 4, t_dep: 3, t_prov: 1.5, t_dist: 1.5, grilla: [0.5, 1, 2, 4], binom: 4000, chico: 6000, dc: 0.5, dc3: 0.8, dd: 0.6, dd3: 1.5, ext_vol: 0.3, sel_rel: 0.44, s_lleg: 20 };   // 0.44 = 8 puntos sobre los 18 que varían los distritos en segunda vuelta
const PARAMS = { individual: { ...COMUN, sa: 12, ext_sd: 12, ext_pais: 8 }, duelo: { ...COMUN, sa: 8, ext_sd: 10, ext_pais: 6 }, n_duelo: 5, umbral: 0.99, duda: 0.4 };
const num = x => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };

/** Normales fijas (Box-Muller sobre una secuencia de baja discrepancia): mismo corte, mismo resultado. */
const N_SIM = 4096, PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let Zs = null;
const normales = () => { if (!Zs) { Zs = []; for (let k = 0; k < 6; k++) { const a = new Float64Array(N_SIM), b = new Float64Array(N_SIM); for (let i = 0; i < N_SIM; i++) { const u = halton(i + 20, PRIMOS[2 * k]), v = halton(i + 20, PRIMOS[2 * k + 1]), r = Math.sqrt(-2 * Math.log(u)); a[i] = r * Math.cos(2 * Math.PI * v); b[i] = r * Math.sin(2 * Math.PI * v); } Zs.push(a, b); } } return Zs; };

function resolver(A, b) { // Gauss con pivote, sistemas de 5×5
  const n = b.length, M = A.map((f, i) => [...f, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; } return x;
}
function cholesky(S) { const n = S.length, L = S.map(() => new Array(n).fill(0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = S[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) L[i][i] = Math.sqrt(Math.max(s, 1e-10)); else L[i][j] = s / L[j][j]; } return L; }

/**
 * @param {Object} base línea base de lineaBase.armarPrimera
 * opts.detalle: devuelve también cada duelo (lo usa lab/noches/regionales.js, donde gana uno solo)
 * Corte: { distritos: [{ ubigeo, votos: { codigo: n } }], provincias, departamentos: [{ ..., pct_actas, actas_total }], paises: [{ ..., pct_actas }], observadas: [{ ubigeo, votos, actas }] }
 */
function crear(base, opts = {}) {
  const P = { ...PARAMS, ...(opts.params || {}) }, campos = ['a', 'b'], refs = r => ({ ...base, distritos: base.distritos.map(d => ({ ...d, ref: r })), paises: base.paises.map(d => ({ ...d, ref: r })) });
  const MI = motor(refs(12), { campos, params: P.individual }), MD = motor(refs(50), { campos, params: P.duelo }), n = MI.U.length;
  const V0 = base.distritos.map(d => d.v), VT = V0.reduce((s, v) => s + v, 0), escala = y => { let q = 0; for (let i = 0; i < n; i++) q += y[i] * V0[i] / VT; q = Math.min(50, Math.max(q, 0.5)) / 100; return Math.sqrt(q * (1 - q)); };
  const lista = L => (Array.isArray(L) ? L : []).filter(x => x && typeof x === 'object' && x.votos && typeof x.votos === 'object');

  function preparar(c) {
    const f = L => lista(L).map(x => { let t = 0; for (const k in x.votos) t += num(x.votos[k]); return { ...x, t }; });
    return { district_breakdown: f(c.distritos), province_breakdown: f(c.provincias), dept_breakdown: f(c.departamentos), pais_breakdown: f(c.paises), observadas: f(c.observadas) };
  }
  /** Convierte el corte en una carrera de dos: a(votos) contra el resto. */
  const carrera = (z, a) => { const o = {}; for (const k in z) o[k] = z[k].map(({ votos, t, ...x }) => { const v = a(votos, t); return { ...x, a: v, b: t - v }; }); return o; };
  const sdMesa = y => Float64Array.from(y, q => { const s = Math.min(Math.max(q, 0.5), 95) / 100; return Math.max(100 * (0.085 + 0.1 * s) * Math.sqrt(s * (1 - s)), 0.6); });

  /**
   * Cuánto cambia un candidato cualquiera entre lo contado y lo que falta, en logaritmo: 0.1 si llega parejo (7 de junio de 2026), 0.6 si llega
   * por zonas (12 de abril). Mientras más distintas sean las dos partes del país, más hay que dudar de todos: alguien puede tener sus votos en la que falta.
   */
  function contraste(ind, distritos) {
    const con = new Map(distritos.map(x => [String(x.ubigeo), x.t])), V = ind[0].r.domestico.V, f = MI.U.map((u, i) => Math.min(1, (con.get(u) || 0) / V[i]));
    const L = ind.filter(x => x.m > 2).map(x => { let a = 0, b = 0; x.r.domestico.y.forEach((q, i) => { a += q * V[i] * f[i]; b += q * V[i] * (1 - f[i]); }); return [a, b]; }), A = L.reduce((s, x) => s + x[0], 0), B = L.reduce((s, x) => s + x[1], 0);
    return A > 0 && B > 0 ? Math.sqrt(L.reduce((s, [a, b]) => s + Math.log(Math.max(b / B, 1e-4) / Math.max(a / A, 1e-4)) ** 2, 0) / L.length) : 0;
  }
  /** est: memoria entre cortes, igual que en segunda vuelta. */
  function proyectar(corte, est = {}) {
    const z = preparar(corte || {}), tot = new Map(); est.i = est.i || {}; est.d = est.d || {}; est.y = est.y || {};
    for (const x of [...(z.dept_breakdown.length ? z.dept_breakdown : z.district_breakdown), ...z.pais_breakdown]) for (const k in x.votos) tot.set(k, (tot.get(k) || 0) + num(x.votos[k]));
    const T = [...tot.values()].reduce((s, x) => s + x, 0); if (!(T > 0)) return { status: 'sin_datos', candidatos: [], pasan: [], motivo: 'sin votos' };
    // Se examina a todos, sin importar su puesto ni cuántos votos lleven: el orden de llegada puede esconder a un finalista.
    // El 12 de abril de 2026, con 20% de actas, Sánchez iba noveno con 3% y terminó pasando (examen M en CRITERIOS.md).
    const con = [...tot].filter(x => x[1] > 0), cods = (con.length > 2 ? con : [...tot]).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).map(x => x[0]);
    const ind = cods.map(k => {
      const s = carrera(z, v => num(v[k])), e = est.i[k] = est.i[k] || {}; let y = est.y[k], r;
      if (!y) y = MI.proyectar(s, JSON.parse(JSON.stringify(e)), { sd: sdMesa(new Array(n).fill(100 * tot.get(k) / T)) }).domestico.y;   // primera vez: una pasada para conocer su geografía
      r = MI.proyectar(s, e, { guia: Float64Array.from(y), sd: sdMesa(y), escala: escala(y) }); est.y[k] = Array.from(r.domestico.y, q => Math.round(q * 100) / 100);
      return { codigo: k, m: r.m, sd: r.sd, crudo: 100 * tot.get(k) / T, r };
    }).sort((x, y) => y.m - x.m);
    // Dos dudas por candidato: la del cálculo (sd) y la de lo que falta, que multiplica: quien va en 4% puede terminar en 12%, pero no en -4%
    const d0 = ind[0].r, s = P.duda * contraste(ind, z.district_breakdown), avance = d0.contado; for (const x of ind) x.falta = Math.max(0, x.m - x.crudo * avance);
    const arriba = (x, k) => Math.hypot(k * x.sd, x.falta * (Math.exp(k * s) - 1)), abajo = (x, k) => Math.hypot(k * x.sd, x.falta * (1 - Math.exp(-k * s)));
    // En la pelea: los tres primeros y, del resto, quienes más podrían subir. Alguien cuyas zonas fuertes faltan casi no se ve en el conteo
    const seg = ind[1] || ind[0], techo = x => x.m + arriba(x, 2.5), C = [...ind.slice(0, 3), ...ind.slice(3).filter(x => techo(x) > seg.m - 2.5 * seg.sd).sort((x, y) => techo(y) - techo(x)).slice(0, P.n_duelo - 3)], nc = C.length; est.pelea = C.map(x => x.codigo);

    // Duelos: diferencia entre cada par, en puntos del total de votos válidos
    const dif = C.map(() => C.map(() => null)), motivos = new Map();
    for (let i = 0; i < nc; i++) for (let j = i + 1; j < nc; j++) {
      const [x, y] = C[i].codigo < C[j].codigo ? [C[i], C[j]] : [C[j], C[i]], key = x.codigo + '|' + y.codigo, yx = est.y[x.codigo], yy = est.y[y.codigo], sx = sdMesa(yx), sy = sdMesa(yy);
      const r = MD.proyectar(carrera(z, (v, t) => (t + num(v[x.codigo]) - num(v[y.codigo])) / 2), est.d[key] = est.d[key] || {}, { guia: Float64Array.from(yx, (q, a) => 50 + (q - yy[a]) / 2), sd: Float64Array.from(sx, (q, a) => 0.55 * Math.hypot(q, sy[a])), escala: Math.hypot(escala(yx), escala(yy)) / 2 });
      const sg = x === C[i] ? 1 : -1, o = { d: sg * (2 * r.m - 100), sd: 2 * r.sd }; dif[i][j] = o; dif[j][i] = { d: -o.d, sd: o.sd }; motivos.set(i + '|' + j, r.motivo === 'diferencia dentro del margen' ? '' : r.motivo);
    }
    // Medias que mejor reconcilian porcentajes y duelos (mínimos cuadrados ponderados)
    const A = C.map((x, i) => C.map((_, j) => (i === j ? 1 / x.sd ** 2 : 0))), b = C.map(x => x.m / x.sd ** 2);
    for (let i = 0; i < nc; i++) for (let j = i + 1; j < nc; j++) { const w = 1 / dif[i][j].sd ** 2; A[i][i] += w; A[j][j] += w; A[i][j] -= w; A[j][i] -= w; b[i] += w * dif[i][j].d; b[j] -= w * dif[i][j].d; }
    const mu = resolver(A, b), S = C.map((x, i) => C.map((y, j) => { if (i === j) return x.sd ** 2; const c = (x.sd ** 2 + y.sd ** 2 - dif[i][j].sd ** 2) / 2, t = 0.98 * x.sd * y.sd; return Math.min(Math.max(c, -t), t); }));
    const L = cholesky(covValida(S)), Z = normales(), pasa = new Array(nc).fill(0), prim = new Array(nc).fill(0);
    // La duda de lo que falta va por candidato y no por duelo: en una resta se cancela, justo cuando los dos la tienen
    for (let q = 0; q < N_SIM; q++) { let a = -1, c = -1, va = -1e9, vc = -1e9; for (let i = 0; i < nc; i++) { let v = mu[i] + C[i].falta * (Math.exp(s * Z[P.n_duelo + i][q]) - 1); for (let k = 0; k <= i; k++) v += L[i][k] * Z[k][q]; if (v > va) { c = a; vc = va; a = i; va = v; } else if (v > vc) { c = i; vc = v; } } prim[a]++; pasa[a]++; if (c >= 0) pasa[c]++; }
    const cand = ind.map(x => { const i = C.indexOf(x), m = i < 0 ? x.m : mu[i]; return { codigo: x.codigo, m, sd: x.sd, lo: Math.max(0, m - abajo(x, 1.96)), hi: m + arriba(x, 1.96), crudo: x.crudo, p_pasa: i < 0 ? 0 : pasa[i] / N_SIM, p_primero: i < 0 ? 0 : prim[i] / N_SIM }; }).sort((x, y) => y.m - x.m);

    // Un candidato "pasa" cuando le gana con seguridad a todos menos a uno, y esos duelos no tienen ninguna alerta
    const orden2 = C.map((_, i) => i).sort((x, y) => mu[y] - mu[x]), pasan = []; let motivo = '';
    for (const i of orden2.slice(0, 2)) {
      const rivales = orden2.filter(j => j !== i).map(j => ({ j, p: cdf(dif[i][j].d / dif[i][j].sd), mo: motivos.get(Math.min(i, j) + '|' + Math.max(i, j)) })).sort((x, y) => x.p - y.p).slice(orden2.indexOf(i) === 0 && nc > 2 ? 1 : 0).filter((x, k, l) => nc <= 2 || orden2.indexOf(x.j) >= 2 || l.length === 1);
      const al = rivales.find(x => x.mo); if (al) { motivo = motivo || al.mo; continue; }
      if (rivales.every(x => x.p > P.umbral) && pasa[i] / N_SIM > P.umbral) pasan.push(C[i].codigo); else motivo = motivo || 'el pase todavía se pelea';
    }
    // Cada región y país: votos que se esperan al final y % de cada candidato ahí
    const uno = f => { const L = f(ind[0].r); return L.map((q, i) => ({ ubigeo: q.ubigeo, votos: q.votos, por: Object.fromEntries(ind.map(x => [x.codigo, f(x.r)[i].proyectado])) })); };
    const donde = { deptos: uno(r => r.domestico.deptos), paises: uno(r => r.exterior.paises), exterior: uno(r => [{ votos: r.exterior.N, proyectado: r.exterior.N ? 100 * r.exterior.K / r.exterior.N : 0 }])[0] };
    const [i1, i2, i3] = orden2, corteD = i3 === undefined ? null : dif[i2][i3];
    return { status: 'ok', candidatos: cand, pasan, llamable: pasan.length === 2, motivo: pasan.length === 2 ? '' : motivo, contado: C[0].r.contado, observadas: C[0].r.observadas, segundo_vs_tercero: corteD && { segundo: C[i2].codigo, tercero: C[i3].codigo, ventaja: corteD.d, margen: 1.96 * corteD.sd }, lugares: donde, ...(opts.detalle ? { detalle: { codigos: C.map(x => x.codigo), mu, dif, motivos } } : {}) };
  }
  return { proyectar, U: MI.U };
}
module.exports = { crear, PARAMS };
