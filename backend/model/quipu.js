/**
 * QUIPU 5.6 — proyección de la noche electoral. Este archivo es el motor, para una carrera entre dos.
 * La primera vuelta (quipuPrimera.js) lo usa por candidato y por duelos.
 *
 * Regresión jerárquica bayesiana lineal-gaussiana sobre distritos. Es determinista: no simula ni usa azar.
 *
 *   share final del distrito = referencia + nacional + covariables + espectro + región + depto + provincia + residuo
 *   share ya contado         = share final + rho * dispersión * g(fracción contada) + ruido
 *
 * rho es el sesgo de llegada dentro del distrito. Solo se aprende de la trayectoria entre cortes: con una foto
 * fija, "distrito poco contado" y "distrito distinto" son indistinguibles.
 *
 * Corre igual en Node y en el navegador. Referencia en Python: lab/quipu/v32.py; la paridad se prueba en
 * scripts/pruebas/quipu.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Quipu = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Prioris y ruidos, en puntos porcentuales salvo que se indique. Calibrados en lab/quipu y lab/noches.
  const PARAMS = {
    sa: 8, s_ref: 0.15, s_r1: 0.10, s_kf: 0.10, s_rsp: 0.10, s_tam: 0.7,      // nacional y covariables
    t_esp: 4, l_esp: 18, t_reg: 6, t_dep: 3, t_prov: 1.5, t_dist: 2,           // espectro, región, depto, provincia, distrito
    eta: 0.3, s_eta: 0.4, s_rho: 0.10, s_rho_d: 0.10, s_forma: 0.3, sesgo_dep: 0.25, // sesgo de llegada
    eps: 0.15, deff: 4, crec: 0.05, max_incoh: 0.4,                                           // ruido de conteo y de volumen
    kap: 0.10, dc: 0.8, dc3: 1.6, dd: 1, dd3: 3, piso: 0.02,                   // duda estructural sobre lo que falta
    ext_sd: 10, ext_pais: 8, ext_vol: 0.12, ext_tarde: 1.5,                    // exterior: cambió +18 ±14 entre 2016 y 2021, -1 ±3 entre 2021 y 2026
    grilla: [1, 2, 4, 7],                                                      // dispersión propia de cada distrito que se prueba
    vmesa: 200, binom: 10000, chico: 15000,                                    // votos por acta y ruido de muestreo (4 × varianza máxima)
    obs_acta: 21, obs_anula: 0.02,                                             // actas observadas
    umbral: 0.975, max_vacio: 0.15, max_sel: 8, max_eta: 0.2, vuelco: 40,       // reglas para llamar
  };
  const NUDOS = Array.from({ length: 10 }, (_, i) => 5 + 10 * i);

  // ─── Utilidades numéricas ───────────────────────────────────────────────────
  const clip = (x, a, b) => Math.min(b, Math.max(a, x));
  /** Número positivo finito, o 0 para cualquier basura (null, NaN, texto, negativos). */
  const num = x => { const n = x === null || x === '' || typeof x === 'object' ? NaN : Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };
  const pdf = z => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

  // erfc por ajuste de Chebyshev (precisión ~1e-15)
  const COF = [-1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2, -9.561514786808631e-3, -9.46595344482036e-4,
    3.66839497852761e-4, 4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6, 1.303655835580e-6, 1.5626441722e-8, -8.5238095915e-8,
    6.529054439e-9, 5.059343495e-9, -9.91364156e-10, -2.27365122e-10, 9.6467911e-11, 2.394038e-12, -6.886027e-12, 8.94487e-13, 3.13092e-13,
    -1.12708e-13, 3.81e-16, 7.106e-15, -1.523e-15, -9.4e-17, 1.21e-16, -2.8e-17];
  function erfc(x) {
    const z = Math.abs(x), t = 2 / (2 + z), ty = 4 * t - 2;
    let d = 0, dd = 0;
    for (let j = COF.length - 1; j > 0; j--) { const tmp = d; d = ty * d - dd + COF[j]; dd = tmp; }
    const r = t * Math.exp(-z * z + 0.5 * (COF[0] + ty * d) - dd);
    return x >= 0 ? r : 2 - r;
  }
  const cdf = z => 0.5 * erfc(-z / Math.SQRT2);
  function ppf(p) {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    let x;
    if (p < 0.02425 || p > 1 - 0.02425) {
      const q = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
      x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
      if (p > 0.5) x = -x;
    } else {
      const q = p - 0.5, r = q * q;
      x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    for (let i = 0; i < 2; i++) { const e = (cdf(x) - p) / pdf(x); x -= e / (1 + x * e / 2); }
    return x;
  }
  /** Sesgo esperado del promedio contado cuando llega primero la fracción f más extrema. Vale 0 en f = 1. */
  const g = f => pdf(ppf(1 - f)) / f;

  /**
   * Cholesky inferior de una matriz simétrica n×n por filas.
   * d: tamaño del bloque inicial que es diagonal (las provincias no se cruzan entre sí). Da lo mismo y es unas 10 veces más rápido.
   */
  function chol(M, n, d = 0) {
    const L = new Float64Array(n * n), nz = [];
    for (let i = 0; i < d; i++) { if (!(M[i * n + i] > 0)) throw new Error('matriz no definida positiva'); L[i * n + i] = Math.sqrt(M[i * n + i]); }
    for (let i = d; i < n; i++) {
      const z = []; for (let j = 0; j < d; j++) { const x = M[i * n + j]; if (x !== 0) { L[i * n + j] = x / L[j * n + j]; z.push(j); } } nz.push(z);
    }
    for (let i = d; i < n; i++) for (let j = d; j <= i; j++) {
      let s = M[i * n + j]; const zi = nz[i - d], zj = nz[j - d], z = zi.length < zj.length ? zi : zj;
      for (let a = 0; a < z.length; a++) s -= L[i * n + z[a]] * L[j * n + z[a]];
      for (let k = d; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) { if (!(s > 0)) throw new Error('matriz no definida positiva'); L[i * n + i] = Math.sqrt(s); } else L[i * n + j] = s / L[j * n + j];
    }
    return L;
  }
  function fwd(L, n, b) { const x = Float64Array.from(b); for (let i = 0; i < n; i++) { let s = x[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k]; x[i] = s / L[i * n + i]; } return x; }
  function bwd(L, n, b) { const x = Float64Array.from(b); for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; } return x; }
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

  // ─── Modelo ─────────────────────────────────────────────────────────────────
  /**
   * @param {Object} base   línea base (lineaBase.js): { distritos: [{u, reg, ref, r1, kf, rsp, v, sd}], paises: [{u, ref, v}] }
   *                        o con covariables propias: distritos con x = [...] y base.xs = desviación previa de cada una
   * @param {Object} [opts] { ref: '2021' | 'r1', params }
   */
  function crear(base, opts = {}) {
    const p = { ...PARAMS, ...(base.params || {}), ...(opts.params || {}) };
    const D = base.distritos, n = D.length, paises = base.paises || [];
    const [cA, cB] = opts.campos || ['keiko_votos', 'sanchez_votos'];   // nombre de los votos de A y de B en cada corte
    const U = D.map(x => x.u), ix = new Map(U.map((u, i) => [u, i]));
    const V0 = D.map(x => Math.max(x.v, 50)), sd0 = D.map(x => clip(x.sd, 2, 20)); let sw = sd0;
    const ref = D.map(x => opts.ref === 'r1' ? 50 + 0.75 * (x.r1 - 50) : x.ref);
    const dl = [...new Set(U.map(u => u.slice(0, 2)))].sort(), dIx = new Map(dl.map((d, i) => [d, i])), nd = dl.length;
    const di = U.map(u => dIx.get(u.slice(0, 2)));
    const provs = [...new Set(U.map(u => u.slice(0, 4)))].sort(), pIx = new Map(provs.map((d, i) => [d, i]));
    const regs = [...new Set(D.map(x => x.reg))].sort(), rIx = new Map(regs.map((d, i) => [d, i]));
    const porDep = dl.map(() => []), porProv = new Map(provs.map(q => [q, []]));
    U.forEach((u, i) => { porDep[di[i]].push(i); porProv.get(u.slice(0, 4)).push(i); });

    let escala = 1;   // tamaño del candidato: cuánto puede pesar en él la llegada (solo primera vuelta)
    let votos = null;   // votos finales esperados por distrito, cuando se sabe qué mesas faltan (lab/noches/mesas.js)
    let guia = ref;   // con qué se mide si lo contado se parece a lo que falta; por defecto, la referencia

    // Diseño disperso: filas [columnas, valores]
    const nk = NUDOS.length, Kk = new Float64Array(nk * nk);
    for (let i = 0; i < nk; i++) for (let j = 0; j < nk; j++) Kk[i * nk + j] = Math.exp(-0.5 * ((NUDOS[i] - NUDOS[j]) / p.l_esp) ** 2) + (i === j ? 1e-6 : 0);
    const Lk = chol(Kk, nk);
    // Columnas: provincias primero (bloque diagonal, ver chol), luego constante, covariables, curva, regiones y departamentos
    // Última columna, solo en primera vuelta (s_lleg): si los distritos que recién empiezan votan distinto que los ya contados, los que faltan siguen esa línea
    const xs = [...(base.xs || [p.s_ref, p.s_r1, p.s_kf, p.s_rsp, p.s_tam]), ...(p.s_lleg ? [p.s_lleg] : [])], nx = xs.length, np = provs.length, cI = np, cE = cI + 1 + nx, cR = cE + nk, cD = cR + regs.length, m = cD + nd;
    const k0 = new Float64Array(m);
    k0[cI] = p.sa ** 2; xs.forEach((s, i) => { k0[cI + 1 + i] = s * s; });
    k0.fill(p.t_esp ** 2, cE, cR); k0.fill(p.t_reg ** 2, cR, cD); k0.fill(p.t_dep ** 2, cD, m); k0.fill(p.t_prov ** 2, 0, np);
    const filas = D.map((x, i) => {
      const esp = new Float64Array(nk), r = clip(ref[i], 5, 95);
      for (let a = 0; a < nk; a++) { const h = Math.max(0, 1 - Math.abs(r - NUDOS[a]) / 10); if (h > 0) for (let b = 0; b <= a; b++) esp[b] += h * Lk[a * nk + b]; }
      const v = [1, ...(base.xs ? x.x : [ref[i] - 50, x.r1 - 50, x.kf - 15, x.rsp - 15, Math.log(V0[i]) - 8]), ...(p.s_lleg ? [0] : [])], c = v.map((_, a) => cI + a);
      for (let b = 0; b < nk; b++) if (esp[b] !== 0) { c.push(cE + b); v.push(esp[b]); }
      c.push(cR + rIx.get(x.reg), cD + di[i]); v.push(1, 1); c.unshift(pIx.get(U[i].slice(0, 4))); v.unshift(1);
      return { c, v };
    });

    let previo = null;   // lo que el modelo cree sin ningún voto contado: { m, v }

    /** Normaliza un corte: descarta basura, rellena distritos ausentes y cuadra contra provincias y departamentos. */
    function limpiar(snap, est) {
      const leer = L => { const o = new Map(); for (const x of Array.isArray(L) ? L : []) if (x && typeof x === 'object') o.set(String(x.ubigeo), [num(x[cA]), num(x[cB])]); return o; };
      const cur = new Map([...leer(snap.district_breakdown)].filter(([u, v]) => ix.has(u) && v[0] + v[1] > 0));
      const pv = leer(snap.province_breakdown), last = est.last || {}, d = new Map(cur), suma = new Map(), faltan = new Map();
      const acum = (q, v) => { const a = suma.get(q) || [0, 0]; a[0] += v[0]; a[1] += v[1]; suma.set(q, a); };
      for (const [u, v] of cur) acum(u.slice(0, 4), v);
      for (const u of Object.keys(last)) if (!cur.has(u)) { const q = u.slice(0, 4); if (!faltan.has(q)) faltan.set(q, []); faltan.get(q).push(u); }
      // Distritos que ya se habían visto y hoy no vinieron: último valor, escalado al total de su provincia
      for (const [q, us] of faltan) {
        const t = pv.get(q + '00'), lk = us.reduce((s, u) => s + last[u][0], 0), lr = us.reduce((s, u) => s + last[u][1], 0);
        let fk = 1, fr = 1;
        if (t) { const a = suma.get(q) || [0, 0]; fk = Math.max(t[0] - a[0], lk) / Math.max(lk, 1); fr = Math.max(t[1] - a[1], lr) / Math.max(lr, 1); }
        for (const u of us) { const v = [last[u][0] * fk, last[u][1] * fr]; d.set(u, v); }
      }
      for (const us of faltan.values()) for (const u of us) acum(u.slice(0, 4), d.get(u));
      // Votos que la provincia tiene y sus distritos no. De un distrito fuera de catálogo: van aparte. De una provincia sin ningún distrito: se
      // reparten según lo esperado. El resto queda suelto: la provincia los contó y todavía no se sabe en qué distrito, porque el corte lo trajo
      // atrasado. No se le suman a ninguno: le cambiarían su %, y de ese cambio el modelo aprendía una tendencia que no existe (examen AE)
      const fuera = new Map(); for (const [u, v] of leer(snap.district_breakdown)) if (!ix.has(u)) { const a = fuera.get(u.slice(0, 4)) || [0, 0]; a[0] += v[0]; a[1] += v[1]; fuera.set(u.slice(0, 4), a); }
      const extra = new Map(), suelto = new Map(), supuesto = new Set(); let rell = 0; // rell: votos sin detalle distrital, repartidos por supuesto
      for (const [q6, t] of pv) {
        const q = q6.slice(0, 4), dep = q.slice(0, 2);
        if (!dIx.has(dep)) continue;
        const a = suma.get(q) || [0, 0], xk = Math.max(t[0] - a[0], 0), xr = Math.max(t[1] - a[1], 0), x = xk + xr;
        if (x <= 0 || t[0] + t[1] <= a[0] + a[1]) continue;
        const L = porProv.get(q) || [], libres = L.filter(i => !d.has(U[i]));
        if (L.length && libres.length === L.length) {
          const W = libres.reduce((s, i) => s + V0[i], 0), rm = libres.reduce((s, i) => s + V0[i] * ref[i], 0) / W, c = 100 * xk / x; rell += 0.5 * x;
          for (const i of libres) { const w = V0[i] / W, sh = clip(ref[i] + c - rm, 1, 99) / 100; d.set(U[i], [x * w * sh, x * w * (1 - sh)]); supuesto.add(U[i]); }
        } else {
          const nv = fuera.get(q) || [0, 0], ek = L.length ? Math.min(xk, nv[0]) : xk, er = L.length ? Math.min(xr, nv[1]) : xr;
          if (ek + er > 0) { const e = extra.get(dep) || [0, 0]; e[0] += ek; e[1] += er; extra.set(dep, e); }
          if (x - ek - er > 0) { suelto.set(q, [xk - ek, xr - er]); if (libres.length && x > 0.15 * (t[0] + t[1])) rell += 0.5 * x; }
        }
      }
      est.last = Object.fromEntries([...d].filter(x => !supuesto.has(x[0])));
      const k = new Float64Array(n), r = new Float64Array(n), pct = new Map();
      for (const [u, v] of d) { k[ix.get(u)] = v[0]; r[ix.get(u)] = v[1]; }
      const deps = (Array.isArray(snap.dept_breakdown) ? snap.dept_breakdown : []).filter(x => x && typeof x === 'object');
      for (const x of deps) { const q = num(x.pct_actas); pct.set(String(x.ubigeo).slice(0, 2), q > 0 ? Math.min(q, 100) / 100 : NaN); }
      // Departamento con votos pero sin distritos: se reparten según lo esperado
      for (const x of deps) {
        const i = dIx.get(String(x.ubigeo).slice(0, 2)), a = num(x[cA]), b = num(x[cB]);
        if (i === undefined || a + b <= 0) continue;
        if (porDep[i].reduce((s, j) => s + k[j] + r[j], 0) < 0.02 * (a + b)) {
          const W = porDep[i].reduce((s, j) => s + V0[j], 0), rm = porDep[i].reduce((s, j) => s + V0[j] * ref[j], 0) / W, t = 100 * a / (a + b); rell += a + b;
          for (const j of porDep[i]) { const w = V0[j] / W, sh = clip(ref[j] + t - rm, 1, 99) / 100; k[j] = (a + b) * w * sh; r[j] = (a + b) * w * (1 - sh); }
        }
      }
      let tot = 0; for (let i = 0; i < n; i++) tot += k[i] + r[i]; for (const [a, b] of suelto.values()) tot += a + b;
      return { k, r, pct, extra, suelto, supuesto, relleno: rell / Math.max(tot, 1) };
    }

    /** ¿La relación entre votos y % de actas de un departamento sigue igual mientras su conteo avanza? Un dato corrupto no se sostiene. */
    function sostiene(est, d, f, x) {
      const M = est.actas = est.actas || {}, a = M[d]; if (!a || Math.abs(x - a[1]) > 0.1 || f < a[0] - 0.02) { M[d] = [f, x, 0]; return false; }
      if (f - a[0] >= 0.05 || (f >= 0.999 && a[0] >= 0.999)) a[2] = 1; return a[2] === 1;
    }
    function domestico({ k, r, pct, extra, suelto, supuesto, relleno }, est) {
      // v: los votos de la foto de cada distrito, de donde se aprende. ya, yaA: todo lo ya contado ahí, con su parte de los sueltos de la provincia
      const v = new Float64Array(n), V = Float64Array.from(V0), ya = new Float64Array(n), yaA = Float64Array.from(k), sueltos = Array.from({ length: nd }, () => []);
      for (let i = 0; i < n; i++) ya[i] = v[i] = k[i] + r[i];
      for (const [q, x] of suelto) sueltos[dIx.get(q.slice(0, 2))].push([porProv.get(q), x[0], x[0] + x[1]]);
      // Votos finales esperados: mezcla (por precisión) de lo esperado y de votos / % de actas
      for (let i = 0; i < nd; i++) {
        const J = porDep[i], f = pct.has(dl[i]) ? pct.get(dl[i]) : NaN;
        let vd = 0, t0 = 0; for (const j of J) { vd += v[j]; t0 += V[j]; } for (const x of sueltos[i]) vd += x[2];
        let t = t0;
        // Un % de actas incompatible con los votos (±40%) puede ser un dato corrupto, o que ahí votó mucha menos gente. Al principio se ignora;
        // si se sostiene mientras el conteo avanza, manda sobre lo esperado (examen AA: una región que casi no fue a votar)
        const hay = Number.isFinite(f) && f > 0.02, cuadra = hay && vd > 0 && Math.abs(Math.log(vd / f / t0)) < p.max_incoh, cree = hay && !cuadra && sostiene(est, dl[i], f, vd / f / t0);
        if (cuadra || cree) {
          const s1 = 0.10 * (1 - f) + 0.004, w = cree ? 1 : (1 / s1 ** 2) / (1 / s1 ** 2 + 1 / p.crec ** 2);
          t = vd > 0 ? Math.exp(w * Math.log(vd / f / (1 + 0.05 * (1 - f))) + (1 - w) * Math.log(t0)) : 0;
        }
        t = Math.max(t, vd); const meta = j => (votos ? votos[j] : V[j] * t / t0);
        for (const [L, a, x] of sueltos[i]) { const w = L.map(j => Math.max(meta(j) - v[j], 0.02 * V0[j])), W = w.reduce((p, q) => p + q, 0); L.forEach((j, h) => { ya[j] += x * w[h] / W; yaA[j] += a * w[h] / W; }); }   // caen donde falta más por contar
        if (votos) { for (const j of J) V[j] = Math.max(votos[j], ya[j]); continue; }
        const ff = Number.isFinite(f) ? f : 0, rem = J.map(j => Math.max(V[j] * t / t0 - ya[j], 0.02 * V[j] * (1 - ff))), S = rem.reduce((a, b) => a + b, 0);
        J.forEach((j, a) => { V[j] = ya[j] + (S > 0 ? rem[a] * (t - vd) / S : 0); });
      }
      const f = new Float64Array(n), G = new Float64Array(n), o = new Float64Array(n), R = new Float64Array(n), ob = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        V[i] = Math.max(V[i], ya[i], 1); f[i] = clip(v[i] / V[i], 1e-3, 1); ob[i] = v[i] > 30 ? 1 : 0;
        G[i] = sw[i] * g(clip(f[i], 1e-3, 0.9995)); o[i] = v[i] > 0 ? 100 * k[i] / Math.max(v[i], 1) : 50;
        R[i] = sw[i] ** 2 * p.deff / Math.max(v[i] / p.vmesa, 1) * (1 - f[i]) + (f[i] < 0.995 ? (p.eps * G[i]) ** 2 : 0) + (0.03 * sw[i]) ** 2 + 0.01 + p.binom / Math.max(v[i], 1) * (1 - f[i]);
      }
      if (p.s_lleg) for (let i = 0; i < n; i++) filas[i].v[1 + nx] = escala * (1 - f[i]);
      // Sesgo de llegada OBSERVADO entre distritos de cada departamento
      const rb = new Float64Array(nd);
      for (let i = 0; i < nd; i++) {
        let sV = 0, sv = 0, a = 0, b = 0; for (const j of porDep[i]) { sV += V[j]; sv += ya[j]; a += V[j] * guia[j]; b += ya[j] * guia[j]; }
        if (sv <= 0) continue;
        const mr = a / sV; let q = 0; for (const j of porDep[i]) q += V[j] * (guia[j] - mr) ** 2;
        rb[i] = clip((b / sv - mr) / (Math.max(Math.sqrt(q / sV), 3) * g(clip(sv / sV, 0.005, 0.97))), -1, 1);
      }
      // 1) rho_depto = global + eta * sesgo entre distritos + propio. Solo con la trayectoria entre cortes.
      const nr = nd + 2, Pr = new Float64Array(nr * nr), br = new Float64Array(nr);
      Pr[0] = 1 / p.s_rho ** 2; Pr[nr + 1] = 1 / p.s_eta ** 2; for (let i = 0; i < nd; i++) Pr[(i + 2) * nr + i + 2] = 1 / p.s_rho_d ** 2;
      if (!est.v0) { est.v0 = new Array(n).fill(0); est.o0 = new Array(n).fill(0); }
      for (let i = 0; i < n; i++) {
        if (supuesto.has(U[i])) continue; const v0 = est.v0[i], r0 = p.eta * rb[di[i]];
        if (v0 > 0 && v[i] > v0 * 1.15) {
          const dg = sw[i] * (g(clip(f[i], 1e-3, 0.9995)) - g(clip(v0 / V[i], 1e-3, 0.99))), dz = o[i] - est.o0[i] - dg * r0;
          const Rp = 4 * p.vmesa * sw[i] ** 2 * (1 / Math.max(v0, 100) - 1 / Math.max(v[i], 100)) + (p.eps * dg) ** 2 + 0.05;
          const c = [0, 1, di[i] + 2], w = [dg, dg * rb[di[i]], dg];
          for (let a = 0; a < 3; a++) { br[c[a]] += w[a] * dz / Rp; for (let b = 0; b < 3; b++) Pr[c[a] * nr + c[b]] += w[a] * w[b] / Rp; }
        }
        if (v0 === 0 && v[i] > Math.max(0.04 * V[i], 150)) { est.v0[i] = v[i]; est.o0[i] = o[i]; }
      }
      const Lr = chol(Pr, nr), dr = bwd(Lr, nr, fwd(Lr, nr, br)), e1 = new Float64Array(nr); e1[1] = 1;
      const s_eta = Math.sqrt(dot(fwd(Lr, nr, e1), fwd(Lr, nr, e1)));
      const rho = new Float64Array(n); for (let i = 0; i < n; i++) rho[i] = p.eta * rb[di[i]] + dr[0] + rb[di[i]] * dr[1] + dr[di[i] + 2];

      // 2) Voto por distrito dado rho. La dispersión residual se elige por verosimilitud marginal.
      const O = []; for (let i = 0; i < n; i++) if (ob[i]) O.push(i);
      const z = new Float64Array(n); for (const i of O) z[i] = o[i] - ref[i] - G[i] * rho[i];
      let best = null;
      for (const t of p.grilla) {
        const M = new Float64Array(m * m), bb = new Float64Array(m); let ld = 0, chi = 0;
        for (const i of O) {
          const Dg = t * t + p.chico / V0[i] + R[i], { c, v: x } = filas[i], w = 1 / Dg; ld += Math.log(Dg); chi += z[i] * z[i] * w;
          for (let a = 0; a < c.length; a++) { const xa = x[a] * w; bb[c[a]] += xa * z[i]; const ra = c[a] * m; for (let b = 0; b <= a; b++) M[ra + c[b]] += xa * x[b]; }
        }
        for (let a = 0; a < m; a++) M[a * m + a] += 1 / k0[a];
        const L = chol(M, m, np), y = fwd(L, m, bb), xx = dot(y, y); let lL = 0; for (let a = 0; a < m; a++) lL += Math.log(L[a * m + a]);
        const ll = -0.5 * (ld + 2 * lL + chi - xx) - 0.5 * (Math.log(t / p.t_dist) / 0.7) ** 2;
        if (!best || ll > best.ll) best = { ll, t, L, y, chi: chi - xx };
      }
      const { t: td, L } = best, mu = bwd(L, m, best.y), phi2 = O.length >= 10 ? Math.max(1, best.chi / O.length) : 1;

      // 3) Total nacional y su incertidumbre
      let N = 0; for (let i = 0; i < n; i++) N += V[i];
      const y = new Float64Array(n), sr = new Float64Array(n), rem = new Float64Array(n), q = new Float64Array(m), B = Array.from({ length: nr }, () => new Float64Array(m)), qr = new Float64Array(nr);
      let KK = 0, ve = 0;
      for (let i = 0; i < n; i++) {
        const { c, v: x } = filas[i], te = td * td + p.chico / V0[i], Dg = te + R[i], kap = ob[i] ? te / Dg : 0; let h = 0; for (let a = 0; a < c.length; a++) h += x[a] * mu[c[a]];
        y[i] = ref[i] + h + (ob[i] ? kap * (z[i] - h) : 0); rem[i] = V[i] - ya[i];
        sr[i] = clip(ob[i] ? (f[i] < 0.98 ? (y[i] - f[i] * o[i]) / Math.max(1 - f[i], 0.02) : o[i]) : y[i], 1, 99); KK += yaA[i] + rem[i] * sr[i] / 100;
        const w = (f[i] < 0.98 ? V[i] * (ya[i] > v[i] ? rem[i] / (V[i] - v[i]) : 1) : rem[i]) / N; ve += w * w * te * (1 - kap);
        for (let a = 0; a < c.length; a++) q[c[a]] += w * (1 - kap) * x[a];
        if (ob[i]) {
          const W = [[0, 1], [1, rb[di[i]]], [di[i] + 2, 1]];
          for (const [b, wb] of W) { qr[b] -= w * kap * G[i] * wb; const e = -G[i] * wb / Dg; for (let a = 0; a < c.length; a++) B[b][c[a]] += e * x[a]; }
        }
      }
      const lq = fwd(L, m, q), Cq = bwd(L, m, lq); for (let b = 0; b < nr; b++) qr[b] += dot(Cq, B[b]);
      const lr = fwd(Lr, nr, qr), forma = qr[0] * dr[0] + qr[1] * (p.eta + dr[1]) + dl.reduce((s, _, i) => s + qr[i + 2] * dr[i + 2], 0);
      const varInfo = Math.max(phi2 * (dot(lq, lq) + ve) + dot(lr, lr), 1e-9);   // incertidumbre estadística; lo que se suma después es duda sobre los datos
      let media = 100 * KK / N, varz = varInfo + (p.s_forma * forma) ** 2;
      let contado = 0, remT = 0, sel_d = 0, vacio = 0, cr = 0, rr = 0; const deptos = [];
      for (let i = 0; i < nd; i++) {
        let sv = 0, sV = 0, sR = 0, lev = 0, l2 = 0, a = 0, b = 0, ks = 0;
        for (const j of porDep[i]) { sv += ya[j]; sV += V[j]; sR += rem[j]; lev += rem[j] * (sr[j] - media); l2 += (rem[j] / N) ** 2 * (sr[j] - media) ** 2 * 0.0225; a += ya[j] * guia[j]; b += rem[j] * guia[j]; ks += yaA[j] + rem[j] * sr[j] / 100; }
        varz += (lev / N * 0.03) ** 2 + l2 + ((p.dd + p.dd3 * (sv / sV) ** 3) * sR / N) ** 2;
        if (sv > 0 && sR > 0) sel_d += sR * (a / sv - b / sR) / N;
        contado += sv; remT += sR; cr += a; rr += b; if (sv < 0.03 * sV) vacio += sV / N;
        deptos.push({ ubigeo: dl[i] + '0000', contado: sv / sV, proyectado: 100 * ks / sV, votos: sV });
      }
      const sel_n = contado > 0 && remT > 0 ? (cr / contado - rr / remT) * remT / N : 0, pt = contado / N;
      // La duda por selección crece más que proporcional: mientras más atípico lo contado, más se extrapola.
      // Sin detalle distrital no se ve qué zonas llegaron: se suma el sesgo típico dentro de un departamento.
      const S2 = sel_d ** 2 + sel_n ** 2;
      // Cuánto es "mucho": en segunda vuelta, max_sel puntos. En primera los votos se reparten entre muchos y los distritos varían
      // menos, así que se mide contra esa variación (sel_rel).
      let my = 0, vy = 0; if (p.sel_rel) { for (let i = 0; i < n; i++) my += V[i] * y[i] / N; for (let i = 0; i < n; i++) vy += V[i] * (y[i] - my) ** 2 / N; }
      const tope = p.sel_rel ? Math.max(p.sel_rel * Math.sqrt(vy), 0.05) : p.max_sel;
      varz += (relleno * p.sesgo_dep * 10 * g(clip(pt, 0.005, 0.9995))) ** 2 + (p.kap * td / p.t_dist * (1 + Math.sqrt(S2) / tope)) ** 2 * S2 + ((p.dc + p.dc3 * pt ** 3) * remT / N) ** 2 + p.piso ** 2;
      // Lo contado nunca puede dejarnos sabiendo menos que sin contar nada. Se separa lo que aportan los datos de lo que ya
      // se creía, y la duda sobre los datos (selección, forma, volumen) degrada solo a los datos. Sin votos queda la creencia inicial.
      if (previo) {
        const p0 = 1 / previo.v, pd = 1 / varInfo - p0; let mf = previo.m, vf = previo.v;
        if (pd > 1e-9) { const vd = 1 / pd, w = 1 / (vd + Math.max(varz - varInfo, 0)); vf = 1 / (w + p0); mf = vf * ((media / varInfo - previo.m * p0) * vd * w + previo.m * p0); }
        KK += N * (mf - media) / 100; varz = vf;
      }
      const N0 = N; for (const [d, [a, b]] of extra) { const q0 = pct.get(d), fe = Number.isFinite(q0) ? Math.max(q0, 0.2) : 1; KK += a / fe; N += (a + b) / fe; }
      media = 100 * KK / N;
      return { m: media, var: varz, varInfo, K: KK, N, contado, fraccion: contado / N0, vacio, relleno, sel: [sel_d, sel_n], tope, s_eta, eta: p.eta + dr[1], phi: Math.sqrt(phi2), t_dist: td, deptos, y, V };
    }

    /** Cada país por separado: su referencia, su % de actas y sus votos. Comparten un ajuste común del exterior. */
    function exterior(pais, continentes) {
      const pb = new Map(); for (const x of Array.isArray(pais) ? pais : []) if (x && typeof x === 'object') pb.set(String(x.ubigeo), [num(x[cA]), num(x[cB]), Math.min(num(x.pct_actas), 100) / 100]);
      const F = paises.map(x => { const [k, r, q] = pb.get(x.u) || [0, 0, 0]; return { ...x, k, n: k + r, q }; });
      const nT = F.reduce((s, x) => s + x.n, 0), v0T = F.reduce((s, x) => s + x.v, 0);
      if (nT === 0 && Array.isArray(continentes) && continentes.length) {
        let ck = 0, cr = 0; for (const x of continentes) if (x && typeof x === 'object') { ck += num(x[cA]); cr += num(x[cB]); }
        const T = Math.max(v0T, ck + cr), re = T - ck - cr, rf = F.reduce((s, x) => s + x.ref * x.v, 0) / v0T;
        return { K: ck + re * rf / 100, N: T, var: (p.ext_sd * re / T) ** 2, varVol: (p.ext_vol * re) ** 2, contado: ck + cr, paises: [] };
      }
      let sw_ = 0, swz = 0;
      for (const x of F) {
        let t = x.q > 0.2 ? x.n / Math.max(x.q, 0.01) : Math.max(x.v, x.n); x.tot = x.q >= 0.999 ? x.n : Math.max(t, x.n); x.re = x.tot - x.n;
        const f = clip(x.n / Math.max(x.tot, 1), 0, 1); x.sh = x.n > 0 ? 100 * x.k / Math.max(x.n, 1) : 0;
        const R = p.binom / Math.max(x.n, 1) + (p.ext_tarde * (1 - f)) ** 2; x.t2 = p.ext_pais ** 2 + 30000 / Math.max(x.v, 100);
        const ob = x.n > 30, w = ob ? 1 / (x.t2 + R) : 0; x.ka = ob ? x.t2 / (x.t2 + R) : 0; sw_ += w; swz += w * (x.sh - x.ref);
      }
      const vc = 1 / (1 / p.ext_sd ** 2 + sw_), c = vc * swz; let N = 0, K = 0, a1 = 0, a2 = 0, reT = 0, vol = 0;
      for (const x of F) { x.y = clip(x.ref + c + x.ka * (x.sh - x.ref - c), 1, 99); N += x.tot; K += x.k + x.re * x.y / 100; reT += x.re; vol += (x.q > 0.2 ? 0.05 : p.ext_vol) * x.re; }
      for (const x of F) { const a = x.re / N; a1 += a * (1 - x.ka); a2 += a * a * x.t2 * (1 - x.ka); }
      return { K, N, var: a1 * a1 * vc + a2 + (nT > 0 ? (p.ext_tarde * reT / N) ** 2 : 0), varVol: vol * vol, contado: nT, ajuste: c, paises: F.map(x => ({ ubigeo: x.u, contado: x.tot > 0 ? x.n / x.tot : 0, proyectado: x.y, votos: x.tot })) };
    }

    /**
     * Suma al corte las actas observadas: ONPE ya muestra sus votos por mesa, pero no las cuenta hasta que resuelve el JEE.
     * En junio de 2026 fueron 1,694 y sus votos iniciales difirieron de los finales en 725 votos netos.
     * snap.observadas = [{ ubigeo (distrito o país), keiko_votos, sanchez_votos, actas }]
     */
    function leerObservadas(snap) {
      const O = (Array.isArray(snap.observadas) ? snap.observadas : []).filter(x => x && typeof x === 'object' && num(x[cA]) + num(x[cB]) > 0), S = { votos: 0, actas: 0, lugar: new Map(), dep: new Map(), total: new Map() };
      // Nunca más observadas que actas pendientes en el departamento: evita contar dos veces las que se resolvieron hace un momento
      const deps = Array.isArray(snap.dept_breakdown) ? snap.dept_breakdown.filter(x => x && typeof x === 'object') : [], tope = new Map(), por = new Map();
      for (const x of O) { const d = String(x.ubigeo).slice(0, 2); por.set(d, (por.get(d) || 0) + (num(x.actas) || 1)); }
      for (const x of deps) { const d = String(x.ubigeo).slice(0, 2), t = num(x.actas_total), q = num(x.pct_actas); if (t > 0) S.total.set(d, t); if (t > 0 && q > 0 && por.has(d)) tope.set(d, Math.min(1, Math.max(0, t * (1 - q / 100)) / por.get(d))); }
      const ac = (m, k, a, b, n) => { const z = m.get(k) || [0, 0, 0]; z[0] += a; z[1] += b; z[2] += n; m.set(k, z); };
      for (const x of O) { const u = String(x.ubigeo), d = u.slice(0, 2), f = tope.has(d) ? tope.get(d) : 1, a = f * num(x[cA]), b = f * num(x[cB]), n = f * (num(x.actas) || 1); S.votos += a + b; S.actas += n; ac(S.lugar, u, a, b, n); if (u[0] !== '9') ac(S.dep, d, a, b, n); }
      return S;
    }
    /** Las suma al corte ya limpio: así no se confunden con los distritos que ese corte no trajo. */
    function sumarObservadas(L, S) {
      const antes = new Map(); for (let i = 0; i < n; i++) antes.set(di[i], (antes.get(di[i]) || 0) + L.k[i] + L.r[i]); for (const [q, x] of L.suelto) { const d = dIx.get(q.slice(0, 2)); antes.set(d, (antes.get(d) || 0) + x[0] + x[1]); }
      for (const [u, z] of S.lugar) { if (u[0] === '9') continue; if (ix.has(u)) { L.k[ix.get(u)] += z[0]; L.r[ix.get(u)] += z[1]; } else if (dIx.has(u.slice(0, 2))) { const e = L.extra.get(u.slice(0, 2)) || [0, 0]; L.extra.set(u.slice(0, 2), [e[0] + z[0], e[1] + z[1]]); } }
      for (const [d, z] of S.dep) { const q = L.pct.get(d), v = antes.get(dIx.get(d)) || 0; if (Number.isFinite(q)) L.pct.set(d, Math.min(1, S.total.has(d) ? q + z[2] / S.total.get(d) : v > 0 ? q * (1 + (z[0] + z[1]) / v) : q)); }
      return L;
    }
    const paisesConObservadas = (P, S) => {
      const hay = new Set(), out = (Array.isArray(P) ? P : []).filter(x => x && typeof x === 'object').map(x => { const u = String(x.ubigeo), z = S.lugar.get(u); hay.add(u); if (!z) return x; const v = num(x[cA]) + num(x[cB]); return { ...x, [cA]: num(x[cA]) + z[0], [cB]: num(x[cB]) + z[1], pct_actas: Math.min(100, v > 0 ? num(x.pct_actas) * (1 + (z[0] + z[1]) / v) : 0) }; });
      for (const [u, z] of S.lugar) if (u[0] === '9' && !hay.has(u)) out.push({ ubigeo: u, [cA]: z[0], [cB]: z[1], pct_actas: 0 });
      return out;
    };

    /** Lectura prudente de UN corte ('' = nada impide llamar). La llamada pública la decide llamada.js sobre toda la noche */
    function motivo(pw, D) {
      if (D.vacio >= p.max_vacio) return 'falta representación: hay departamentos grandes sin contar';
      if (D.relleno > 0.15) return 'faltan los votos por distrito';
      if (Math.hypot(D.sel[0], D.sel[1]) > D.tope) return 'lo contado no se parece a lo que falta';
      if (D.s_eta > p.max_eta && D.contado < 0.9 * D.N) return 'faltan cortes: con una sola foto no se distingue el sesgo de llegada';
      return Math.max(pw, 1 - pw) > p.umbral ? '' : 'diferencia dentro del margen';
    }

    /**
     * Lo que impide anunciar, aunque la proyección esté bien: del extranjero no se ha visto casi nada y puede cambiar quién gana. Es el voto que
     * más se mueve de una elección a otra, y nadie sabe cómo vota hasta que llega (examen AA: el extranjero volcado y contado al final).
     */
    const espera = (media, E, T) => (E.contado < 0.03 * E.N && Math.abs(media - 50) < p.vuelco * E.N / T ? 'falta ver el extranjero, y puede cambiar quién gana' : '');

    /**
     * Proyecta un corte.
     * @param {Object} snap  mismo formato que project() del proyector v2
     * @param {Object} [est] memoria entre cortes; se modifica. Pasar SIEMPRE el mismo objeto, en orden cronológico.
     * @param {Object} [aj]   { guia, sd } por distrito, en el orden de U: reemplazan la referencia y la dispersión de la línea base. escala: ver s_lleg. votos: votos finales esperados
     */
    function proyectar(snap, est = {}, aj) {
      guia = (aj && aj.guia) || ref; sw = (aj && aj.sd) || sd0; escala = (aj && aj.escala) || 1; votos = (aj && aj.votos) || null;
      const c = snap || {}, ob = leerObservadas(c), L = limpiar(c, est), hay = ob.actas > 0;
      const D = domestico(hay ? sumarObservadas(L, ob) : L, est), E = exterior(hay ? paisesConObservadas(c.pais_breakdown, ob) : c.pais_breakdown, c.ext_breakdown);
      const T = D.N + E.N, media = 100 * (D.K + E.K) / T;
      // Duda sobre las observadas: 21 votos netos por acta (medido) y 2% de sus votos por posibles anulaciones
      const vOb = (100 / T) ** 2 * (ob.actas * (p.obs_acta / 2) ** 2 + (p.obs_anula * ob.votos / 2) ** 2);
      const sd = Math.sqrt((D.N / T) ** 2 * D.var + (E.N / T) ** 2 * E.var + ((100 * E.K / Math.max(E.N, 1) - media) / T) ** 2 * E.varVol + vOb);
      const pw = cdf((media - 50) / sd), mot = motivo(pw, D);
      return { status: 'ok', m: media, sd, lo: media - 1.96 * sd, hi: media + 1.96 * sd, pw, llamable: mot === '', motivo: mot, espera: espera(media, E, T), alerta: mot === 'diferencia dentro del margen' ? '' : mot, contado: (D.contado + E.contado) / T, observadas: ob.actas, domestico: D, exterior: E };
    }
    { const D0 = domestico(limpiar({}, {}), {}); previo = { m: D0.m, v: D0.varInfo }; }
    return { proyectar, limpiar, U, ref, params: p };
  }
  return { crear, PARAMS, cdf, ppf, g };
});
