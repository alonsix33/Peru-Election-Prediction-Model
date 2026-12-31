'use strict';
/**
 * Noches con elecciones INVENTADAS: candidatos, partidos, mapa del voto, elección anterior y orden de llegada distintos en
 * cada noche. Del Perú real solo quedan los distritos, las mesas y su tamaño.
 *
 * Los otros exámenes parten de 2016, 2021 y 2026 con el resultado movido. Todos comparten a Keiko y tres mapas parecidos.
 * Aquí el modelo no puede haberse acomodado a nada: nadie vio estas elecciones, tampoco quien lo escribió.
 *
 *   node inventadas.js segunda|primera NOCHES SEMILLA salida.json.gz [todas|raras|combinación fija en JSON]
 *     NOCHES puede ser un tramo, 0-1000: así se corre por partes y da lo mismo que de corrido.
 *   node inventadas.js medir archivo.json.gz ...            junta los tramos que se le den
 *   node inventadas.js parecido 40            ¿se parecen a elecciones reales? (para calibrar el generador, no el modelo)
 *
 * Semillas 1 a 99: desarrollo del generador. 7001 a 7004: examen (ver resultados/CRITERIOS.md).
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { fork } = require('child_process'), W = require('./mundo');
const R = path.join(__dirname, '..', '..'), Q = require(R + '/backend/model/quipu'), QP = require(process.env.MODELO_PRIMERA || R + '/backend/model/quipuPrimera'), LB = require(R + '/backend/model/lineaBase'), { decidir } = require(R + '/backend/model/llamada'), { completar } = require(R + '/backend/model/completar');

/* ---------- Las combinaciones ---------- */
const MARGEN = [[0, 0.5], [0.5, 1], [1, 2], [2, 4], [4, 8], [8, 20]];                       // diferencia final, en puntos
const LLEGADA = ['como 2026', 'azar', 'por regiones', 'sesgada', 'provincias en bloque', 'bastiones primero', 'capitales primero', 'extranjero primero', 'un departamento al final', 'grandes primero'];
const HISTORIA = ['mismos rivales', 'cambió un rival', 'cambiaron los dos'];                // segunda vuelta anterior
const MAPA = ['parejo', 'normal', 'partido en dos'];                                        // qué tan distinto vota cada zona
const RITMO = ['desde el inicio', 'desde 10%', 'desde 40%', 'pocos reportes'];              // cuándo y cada cuánto se mira
const CANDIDATOS = [6, 10, 18, 38];                                                         // 2016 tuvo 10, 2021 tuvo 18 y 2026 tuvo 38
const CAIDA = { 6: 0.5, 10: 0.45, 18: 0.24, 38: 0.17 };                                     // con más candidatos el voto se reparte más: así cayó en esas tres
const COMB = { segunda: { MARGEN: MARGEN.length, LLEGADA: LLEGADA.length, HISTORIA: 3, MAPA: 3, RITMO: 4 }, primera: { MARGEN: MARGEN.length, LLEGADA: LLEGADA.length, CANDIDATOS: 4, MAPA: 3, RITMO: 4 } };

/* ---------- Geografía real, política inventada ---------- */
let G = null;
function tierra() {
  if (G) return G;
  const X = W.leerMesas('r2_2026'), us = [...new Set(X.u)].sort(), ux = new Map(us.map((u, i) => [u, i])), ui = Int32Array.from(X.u, u => ux.get(u)), nu = us.length, mesas = new Float64Array(nu), V = new Float64Array(nu);
  for (let i = 0; i < X.n; i++) { mesas[ui[i]]++; V[ui[i]] += X.validos[i]; }
  const tam = Float64Array.from(mesas, m => (Math.log(m) - 3) / 1.5), reg = us.map(u => (u[0] === '9' ? 'X' : LB.REGION[u.slice(0, 2)]));
  return G = { X, us, ui, nu, mesas, V, tam, reg, dep: us.map(u => u.slice(0, 2)), prov: us.map(u => u.slice(0, 4)), ext: us.map(u => u[0] === '9'), real: W.ordenReal(X) };
}
const exp = Math.exp, clip = (x, a, b) => Math.min(b, Math.max(a, x)), logit = p => Math.log(p / (1 - p)), inv = z => 1 / (1 + exp(-z));
/** Un mapa al azar: región, departamento, provincia, distrito y tamaño, con pesos al azar. Media 0 y desvío 1 (por votos). */
function campo(g, r) {
  const w = [r.entre(0, 1), r.entre(0.2, 1), r.entre(0.1, 0.7), r.entre(0.15, 0.7), r.entre(-1, 1)], K = new Map(), por = k => { if (!K.has(k)) K.set(k, r.n()); return K.get(k); }, f = new Float64Array(g.nu), xt = r.n() * 1.2;
  for (let j = 0; j < g.nu; j++) f[j] = g.ext[j] ? xt + 0.4 * r.n() : w[0] * por('r' + g.reg[j]) + w[1] * por('d' + g.dep[j]) + w[2] * por('p' + g.prov[j]) + w[3] * r.n() + w[4] * g.tam[j];
  let s = 0, m = 0, v = 0; for (let j = 0; j < g.nu; j++) { s += g.V[j]; m += g.V[j] * f[j]; } m /= s; for (let j = 0; j < g.nu; j++) v += g.V[j] * (f[j] - m) ** 2; v = Math.sqrt(v / s); return f.map(x => (x - m) / v);
}
/** Primera vuelta por distrito: cada candidato se reparte sobre los mapas del país. Devuelve % por candidato. */
function repartir(g, r, F, N, fuerza, cerca) {
  const base = Array.from({ length: N }, (_, p) => (cerca ? [0.75, 0.32, 0.30, 0.25, 0.1][p] ?? 0.1 - 1.3 * CAIDA[N] * (p - 4) : -CAIDA[N] * p) + 0.12 * r.n()), car = base.map(() => F.map(() => fuerza * r.n())), S = base.map(() => new Float64Array(g.nu)), K = new Map(), por = k => { if (!K.has(k)) K.set(k, r.n()); return K.get(k); };
  for (let j = 0; j < g.nu; j++) { let t = 0; for (let p = 0; p < N; p++) { let z = base[p] + 0.18 * por(p + 'd' + g.dep[j]) + 0.12 * r.n(); for (let k = 0; k < F.length; k++) z += car[p][k] * F[k][j]; S[p][j] = exp(z); t += S[p][j]; } for (let p = 0; p < N; p++) S[p][j] /= t; }
  return S;
}
const nacional = (g, s) => { let a = 0, t = 0; for (let j = 0; j < g.nu; j++) { a += g.V[j] * s[j]; t += g.V[j]; } return 100 * a / t; };
/** Tabla por distrito con el formato del archivo histórico */
function tabla(g, codigos, S, sd) {
  const M = new Map(); M.partidos = codigos; g.us.forEach((u, j) => { const f = { ubigeo: u, mesas: g.mesas[j], electores: Math.round(g.V[j] * 1.35), emitidos: Math.round(g.V[j] * 1.07), blancos: 0, nulos: 0, sd: sd || 0 }; let t = 0; codigos.forEach((c, p) => { f[c] = Math.round(g.V[j] * S[p][j]); t += f[c]; }); f.validos = t; M.set(u, f); }); return M;
}
/** Un país inventado: sus mapas, la elección de hace cinco años y la de ahora. */
function pais(g, r, q) {
  const fuerza = { parejo: 0.22, normal: 0.42, 'partido en dos': 0.75 }[q.MAPA] * r.entre(0.85, 1.15), F = [campo(g, r), campo(g, r), campo(g, r)], deriva = r.entre(0.1, 0.45), F0 = F.map(f => { const n = campo(g, r); return f.map((x, j) => Math.sqrt(1 - deriva ** 2) * x + deriva * n[j]); });
  const N = q.CANDIDATOS || r.elegir(CANDIDATOS), N0 = r.elegir(CANDIDATOS), cod = Array.from({ length: N }, (_, p) => 'c' + (p + 1)), cod0 = Array.from({ length: N0 }, (_, p) => 'v' + (p + 1));
  return { fuerza, F, F0, N, N0, cod, cod0, S: repartir(g, r, F, N, fuerza, true), S0: repartir(g, r, F0, N0, fuerza) };
}
/** Segunda vuelta por distrito (logit de A): lo de la primera, más a dónde van los votos de los que quedaron fuera. */
function final(g, r, P, a, b, mapa) {
  const c = r.entre(0.55, 1), D = P.F.map(() => mapa * 0.9 * r.n()), K = new Map(), por = k => { if (!K.has(k)) K.set(k, r.n()); return K.get(k); };
  return Float64Array.from({ length: g.nu }, (_, j) => c * Math.log(P.S[a][j] / P.S[b][j]) + P.F.reduce((s, f, k) => s + D[k] * f[j], 0) + 0.1 * por(g.dep[j]) + 0.07 * por(g.prov[j]) + 0.08 * r.n() + (g.ext[j] ? 0.35 * por('X') : 0));
}
/** Corre el promedio nacional hasta el resultado pedido */
function centrar(g, L, meta) { let a = -8, b = 8; for (let t = 0; t < 40; t++) { const m = (a + b) / 2; if (nacional(g, L.map(x => inv(x + m))) < meta) a = m; else b = m; } return L.map(x => inv(x + (a + b) / 2)); }

/* ---------- El orden en que llegan las actas ---------- */
function orden(g, r, tipo, sA) {
  const { X, ui } = g, p = new Float64Array(X.n), K = new Map(), por = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); }, f = r.entre(0.15, 0.9), w = [r.n(), r.n(), r.n()], nw = Math.hypot(...w), sg = r.elegir([-1, 1]), e0 = r.elegir([0.2, 0.6, 1]), conc = r.elegir([0, 2, 8]), grandes = ['14', '12', '19', '07', '20', '06', '04', '13', '11'], tarde = r.elegir(grandes), m50 = Float64Array.from(sA, x => 100 * x - 50);
  for (let i = 0; i < X.n; i++) {
    const j = ui[i], d = g.dep[j]; if (g.ext[j]) { p[i] = tipo === 'extranjero primero' ? 0.02 + 0.15 * r.u() : tipo === 'como 2026' ? g.real[i] + 0.05 * r.n() : e0 + por(g.us[j], () => r.entre(0, 0.6)) + 0.2 * r.u(); continue; }
    if (tipo === 'azar' || tipo === 'por regiones') { const z = por('i' + (tipo === 'azar' ? d : g.reg[j]), () => 0.6 * r.u() ** 1.6), v = por('v' + d, () => r.entre(0.15, 1)), t = por('t' + d, () => 0.03 + 0.05 * r.n()); p[i] = z + v / (1 + exp((r.gumbel() - 0.58 + conc * por('c' + j, () => r.n()) + t * m50[j]) / 1.3)); continue; }
    p[i] = g.real[i] + 0.05 * r.n();
    if (tipo === 'sesgada') p[i] += f * (w[0] * g.tam[j] + w[1] * m50[j] / 18 + w[2] * por('d' + d, () => r.n())) / nw;
    else if (tipo === 'provincias en bloque') p[i] = por('p' + g.prov[j], () => r.u()) + 0.3 * f * r.u();
    else if (tipo === 'bastiones primero') p[i] -= sg * f * (m50[j] + 6 * r.n()) / 40;
    else if (tipo === 'capitales primero') p[i] += g.us[j].slice(2, 4) === '01' ? 0 : f;
    else if (tipo === 'un departamento al final') p[i] += d === tarde ? 0.6 + 0.6 * r.u() : 0;
    else if (tipo === 'grandes primero') p[i] -= 0.35 * f * g.tam[j];
  }
  return p;
}
function reportes(ritmo, r) {
  const de = (a, paso) => { const o = []; for (let q = a; q < 0.985; q += paso) o.push(q); return [...o, 0.99, 1]; };
  if (ritmo === 'fino') { const s = r.u() < 0.6 ? 0 : r.entre(0, 0.45), o = []; for (let q = 5; q < 60; q += 5) o.push(q); for (let q = 60; q < 90; q += 2.5) o.push(q); for (let q = 90; q < 97; q++) o.push(q); return [...o, 97, 97.5, 98, 98.5, 99, 99.25, 99.5, 99.75, 100].map(q => +(q / 100).toFixed(4)).filter(q => q >= s); }   // examen AA: un corte por punto al final, y cuatro de cada diez noches se empieza a mirar tarde
  if (ritmo === 'quince') return [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.98, 1];
  return (ritmo === 'desde el inicio' ? de(0.03, 0.025) : ritmo === 'desde 10%' ? de(r.entre(0.06, 0.16), 0.025) : ritmo === 'desde 40%' ? de(r.entre(0.3, 0.48), 0.02) : [r.entre(0.05, 0.45), r.entre(0.46, 0.6), r.entre(0.62, 0.8), 0.86, 0.9, 0.93, 0.95, 0.97, 0.98, 0.99, 1]).map(x => +x.toFixed(4));
}

/* ---------- Lo menos probable, que en el Perú igual puede pasar (examen AA). Cada rareza usa su propio azar: sin RARO, las noches de antes salen idénticas ---------- */
const RARO = {
  // El voto: nada de esto se veía venir en las elecciones anteriores
  'un departamento se voltea': (c, r) => { const d = r.elegir(['14', '12', '19', '07', '20', '06', '04', '13', '11', '02', '10', '05']), k = r.elegir([-1, 1]) * r.entre(0.6, 1.5); c.voto = j => (c.g.dep[j] === d ? k : 0); },
  'extranjero volcado y al final': (c, r) => { const k = r.elegir([-1, 1]) * r.entre(1, 2.5); c.voto = j => (c.g.ext[j] ? k : 0); c.llega = i => (c.g.ext[c.g.ui[i]] ? 5 + r.u() : 0); },
  'provincias casi unánimes': (c, r) => { const P = [...new Set(c.g.prov)].filter(p => p[0] !== '9'), M = new Map(Array.from({ length: 25 }, () => [r.elegir(P), r.elegir([-1, 1]) * r.entre(2, 4)])); c.voto = j => M.get(c.g.prov[j]) || 0; },
  'el campo contra la ciudad': (c, r) => { const k = r.elegir([-1, 1]) * r.entre(0.3, 0.8); c.voto = j => (c.g.ext[j] ? 0 : k * c.g.tam[j]); },
  // Cuántos votan o cuántas actas valen
  'una región casi no va a votar': (c, r) => { const z = r.elegir([...new Set(c.g.reg)].filter(x => x !== 'X')), k = r.entre(0.35, 0.7); c.pesa = i => (c.g.reg[c.g.ui[i]] === z ? k : 1); },
  'mesas que no se instalaron': (c, r) => { const P = [...new Set(c.g.prov)].filter(p => p[0] !== '9'), M = new Set(Array.from({ length: Math.round(r.entre(3, 15)) }, () => r.elegir(P))); c.pesa = i => +!M.has(c.g.prov[c.g.ui[i]]); },
  'queman ánforas y al final cierran de golpe, sin votos': (c, r) => { const P = [...new Set(c.g.prov)].filter(p => p[0] !== '9'), M = new Set(Array.from({ length: Math.round(r.entre(2, 8)) }, () => r.elegir(P))), si = i => M.has(c.g.prov[c.g.ui[i]]); c.pesa = i => +!si(i); c.llega = i => (si(i) ? 4 + r.u() : 0); },
  'anulan actas en el bastión de uno': (c, r) => { const f = r.entre(0.01, 0.04), h = bastion(c, r), n = new Set(h.slice(0, Math.round(3 * f * c.g.X.n)).filter(() => r.u() < 1 / 3)); c.pesa = i => +!n.has(i); c.llega = i => (n.has(i) ? 4 + r.u() : 0); },
  // En qué orden se cuenta
  'la cola es del bastión de uno': (c, r) => { const f = r.entre(0.02, 0.08), h = bastion(c, r), n = new Set(h.slice(0, Math.round(3 * f * c.g.X.n)).filter(() => r.u() < 1 / 3)); c.llega = i => (n.has(i) ? 3 + r.u() : 0); },
  'primero todo lo de uno': (c, r) => { const h = bastion(c, r), k = new Float64Array(c.g.X.n), s = r.entre(0.05, 0.3); h.forEach((i, x) => { k[i] = x / h.length; }); c.orden = i => k[i] + s * r.n(); },
  'dos departamentos no entregan nada hasta el final': (c, r) => { const D = [r.elegir(['14', '12', '19', '07', '20', '06', '04']), r.elegir(['13', '11', '02', '10', '05', '15', '21'])]; c.llega = i => (D.includes(c.g.dep[c.g.ui[i]]) ? 2 + r.u() : 0); },
  // Lo que se lee
  'actas al revés que después corrigen': (c, r) => { const d = r.elegir(['12', '19', '07', '20', '06', '04', '13', '11']), a = r.entre(0.3, 0.8), b = a + r.entre(0.05, 0.19); c.lee = (k, q) => { if (q < a || q > b) return k; const z = L => L.map(x => (x.ubigeo.slice(0, 2) === d ? { ...x, keiko_votos: x.sanchez_votos, sanchez_votos: x.keiko_votos } : x)); return { ...k, district_breakdown: z(k.district_breakdown), dept_breakdown: z(k.dept_breakdown), province_breakdown: z(k.province_breakdown) }; }; },
  'el lector pierde departamentos': (c, r) => { c.lee = k => { const D = k.dept_breakdown.map(x => x.ubigeo.slice(0, 2)), f = new Set(Array.from({ length: Math.floor(r.entre(0, 7)) }, () => r.elegir(D))), z = L => L.filter(x => !f.has(x.ubigeo.slice(0, 2))); return { ...k, district_breakdown: z(k.district_breakdown), dept_breakdown: z(k.dept_breakdown), province_breakdown: z(k.province_breakdown) }; }; },
  'el lector pierde distritos y países': (c, r) => { c.lee = k => ({ ...k, district_breakdown: k.district_breakdown.filter(() => r.u() > 0.2), pais_breakdown: k.pais_breakdown.filter(() => r.u() > 0.2) }); },
  'el lector va atrasado': (c, r) => { let antes = new Map(); c.lee = k => { const d = k.district_breakdown.map(x => (antes.has(x.ubigeo) && r.u() < 0.5 ? antes.get(x.ubigeo) : x)); antes = new Map(k.district_breakdown.map(x => [x.ubigeo, x])); return { ...k, district_breakdown: d }; }; },
  'apagón: no hay dato en medio de la noche': (c, r) => { const a = r.entre(0.35, 0.6), b = r.entre(0.88, 0.95); c.mira = q => q < a || q > b; },
};
/** Las mesas ordenadas de más a menos fuertes de uno de los dos */
function bastion(c, r) { const s = r.elegir([-1, 1]), { ui, X } = c.g; return Array.from({ length: X.n }, (_, i) => i).sort((a, b) => s * (c.L[ui[b]] - c.L[ui[a]]) || a - b); }
/** Junta las rarezas pedidas. Lo que se aplica: { voto, pesa, llega, orden, lee, mira } */
function rarezas(nombres, g, L, semilla) {
  const V = nombres.map((n, k) => { const c = { g, L }; RARO[n](c, W.azar(semilla + 7e8 + 1e8 * k)); return c; }), de = k => V.filter(c => c[k]).map(c => c[k]), F = { voto: de('voto'), pesa: de('pesa'), llega: de('llega'), orden: de('orden'), lee: de('lee'), mira: de('mira') };
  return { voto: j => F.voto.reduce((s, f) => s + f(j), 0), pesa: i => F.pesa.reduce((s, f) => s * f(i), 1), llega: (i, p) => (F.orden.length ? F.orden[0](i) : p) + F.llega.reduce((s, f) => s + f(i), 0), lee: (k, q) => F.lee.reduce((z, f) => f(z, q), k), mira: q => q >= 0.995 || F.mira.every(f => f(q)) };
}

/**
 * Actas observadas, como en 2026: una parte de las actas (más en unas regiones que en otras) llega a su hora, ONPE muestra sus votos y no los suma.
 * Tres de cada cuatro se cuentan recién al final; el resto, de a pocos desde el 90%.
 */
function observar(g, ord, f, r) {
  const n = ord.length, ix = Array.from({ length: n }, (_, i) => i).sort((a, b) => ord[a] - ord[b]), rk = new Float64Array(n); ix.forEach((i, k) => { rk[i] = k / n; });
  const M = new Map(), peso = d => { if (!M.has(d)) M.set(d, exp(0.8 * r.n())); return M.get(d); }, es = Uint8Array.from({ length: n }, (_, i) => +(r.u() < f * peso(g.dep[g.ui[i]]))), sal = Float64Array.from(rk, (x, i) => (!es[i] ? x : Math.max(x, r.u() < 0.75 ? 2 + r.u() : r.entre(0.9, 1))));
  return { ord: sal, ver: (s, q, A, B) => { const L = new Map(); for (let i = 0; i < n; i++) if (es[i] && !s[i] && rk[i] <= q && A[i] + B[i]) { const u = g.us[g.ui[i]], z = L.get(u) || { ubigeo: u, keiko_votos: 0, sanchez_votos: 0, actas: 0 }; z.keiko_votos += A[i]; z.sanchez_votos += B[i]; z.actas++; L.set(u, z); } return [...L.values()]; } };
}

/* ---------- Una noche. ver(x) recibe cada corte (lo usa scripts/noche/noche_inventada.js) ---------- */
const combinacion = (vuelta, r, fija) => { const q = { MARGEN: r.elegir(MARGEN), LLEGADA: r.elegir(LLEGADA), MAPA: r.elegir(MAPA), RITMO: r.elegir(RITMO), ...(vuelta === 'segunda' ? { HISTORIA: r.elegir(HISTORIA) } : { CANDIDATOS: r.elegir(CANDIDATOS) }) }; return { ...q, ...(fija || {}) }; };
function segunda(semilla, fija, ver) {
  const g = tierra(), r = W.azar(semilla), q = combinacion('segunda', r, fija), P = pais(g, r, q), { X, ui } = g, sd = r.entre(4, 7.5), orden1 = P.cod.map((c, p) => [p, nacional(g, P.S[p])]).sort((a, b) => b[1] - a[1]), [a, b] = r.u() < 0.5 ? [orden1[0][0], orden1[1][0]] : [orden1[1][0], orden1[0][0]];
  const L = final(g, r, P, a, b, P.fuerza), meta = 50 + r.elegir([-1, 1]) * r.entre(...q.MARGEN) / 2; let sA = centrar(g, L, meta);
  // La final de hace cinco años. Mismos rivales: casi el mismo mapa (en la realidad, 0.99 de 2021 a 2026). Otro rival: 0.28 de 2016 a 2021.
  const rho = { 'mismos rivales': r.entre(0.95, 0.995), 'cambió un rival': r.entre(0.1, 0.8), 'cambiaron los dos': r.entre(-0.4, 0.5) }[q.HISTORIA], otro = campo(g, r), LA = Float64Array.from(sA, logit); let m = 0, t = 0, v = 0; for (let j = 0; j < g.nu; j++) { m += g.V[j] * LA[j]; t += g.V[j]; } m /= t; for (let j = 0; j < g.nu; j++) v += g.V[j] * (LA[j] - m) ** 2; v = Math.sqrt(v / t);
  const sV = Float64Array.from(LA, (x, j) => inv(rho * (x - m) + Math.sqrt(1 - rho * rho) * v * otro[j] + 0.25 * r.n() * 0.2)), corr = r.n() * 0.12, sV2 = sV.map(x => inv(logit(clip(x, 0.004, 0.996)) + corr));
  // Como indica la guía: con otro rival no se usa la final anterior, se parte solo de la primera vuelta
  const usa = q.USA ?? q.HISTORIA === 'mismos rivales', hip = process.env.TRASPASO ? 'base' : process.env.PISTA ? 'pista' : null, base = (b => (hip ? require('../traspasos/hipotesis').conHipotesis(b, hip) : b))(LB.armarSegunda({ primera: tabla(g, P.cod, q.BASE === 'ninguna' ? P.S.map(s => s.map(() => nacional(g, s) / 100)) : P.S), ...(q.BASE === 'ninguna' ? { componentes: 0 } : {}), a: P.cod[a], b: P.cod[b], ...(process.env.COMPONENTES ? { componentes: +process.env.COMPONENTES } : {}), ...(usa ? { anterior: tabla(g, ['x', 'y'], [sV2, sV2.map(x => 1 - x)], sd), a_ant: 'x', b_ant: 'y' } : {}) })), mod = Q.crear(base);
  const Z = q.RARO && q.RARO.length ? rarezas(q.RARO, g, Float64Array.from(sA, logit), semilla) : null, pesa = Z ? Float64Array.from({ length: X.n }, (_, i) => Z.pesa(i)) : null;
  if (Z) { const V = new Float64Array(g.nu); for (let i = 0; i < X.n; i++) V[ui[i]] += X.validos[i] * pesa[i]; sA = centrar({ ...g, V }, Float64Array.from(sA, (x, j) => logit(clip(x, 1e-6, 1 - 1e-6)) + Z.voto(j)), meta); }   // la sorpresa no está en la base, y el resultado final sigue siendo el pedido
  const A = new Float64Array(X.n), B = new Float64Array(X.n), vuelta = r.entre(0.85, 1.12); for (let i = 0; i < X.n; i++) { const n = Math.round(X.validos[i] * vuelta * (Z ? pesa[i] : 1)); if (!n) continue; A[i] = Math.round(n * clip(sA[ui[i]] + sd / 100 * r.n(), 0, 1)); B[i] = n - A[i]; }
  const Y = { ...X, votos: { a: A, b: B } }, arm = W.armador(Y, 'a', 'b'), T = arm.final(), est = {}, qs = reportes(q.RITMO, r).filter(q_ => !Z || Z.mira(q_)), ord0 = Z ? orden(g, r, q.LLEGADA, sA).map((p, i) => Z.llega(i, p)) : orden(g, r, q.LLEGADA, sA), O = q.OBS ? observar(g, ord0, q.OBS, W.azar(semilla + 3e8)) : null, ord = O ? O.ord : ord0, vistos = {}, out = W.porOrden(ord, qs).map((s, k) => { const c = Z ? completar(Z.lee(arm.corte(s), qs[k]), vistos) : arm.corte(s); if (O) c.observadas = O.ver(s, qs[k], A, B); const y = mod.proyectar(c, est); if (ver) ver({ corte: c, base, a: P.cod[a], b: P.cod[b], mesas: g.mesas, us: g.us, y, q: qs[k], ord, A, B }); return [qs[k], c.crudo - T, y.m - T, 1.96 * y.sd, +y.pw.toFixed(6), +(y.alerta === '' && !y.espera)].map(x => +x.toFixed(6)); });
  return { vuelta: 'segunda', semilla, q, usa, T, out };
}
/** Un recolector con fallas, como el del 7 de junio. Devuelve el corte tal como lo habría leído. */
const FALLAS = ['pierde departamentos', 'pierde distritos', 'va atrasado', 'sin porcentajes'];
function lector(falla, r) {
  if (!falla) return c => c; let antes = new Map();
  return c => {
    if (falla === 'pierde departamentos') { const D = [...new Set(c.departamentos.map(x => x.ubigeo.slice(0, 2)))], f = new Set(Array.from({ length: Math.floor(r.entre(0, 7)) }, () => r.elegir(D))), q = L => L.filter(x => !f.has(x.ubigeo.slice(0, 2))); return { ...c, distritos: q(c.distritos), provincias: q(c.provincias), departamentos: q(c.departamentos) }; }
    if (falla === 'pierde distritos') return { ...c, distritos: c.distritos.filter(() => r.u() > 0.2), paises: c.paises.filter(() => r.u() > 0.2) };
    if (falla === 'va atrasado') { const d = c.distritos.map(x => (antes.has(x.ubigeo) && r.u() < 0.5 ? antes.get(x.ubigeo) : x)); antes = new Map(c.distritos.map(x => [x.ubigeo, x])); return { ...c, distritos: d }; }
    return { ...c, departamentos: c.departamentos.map(({ pct_actas, actas_total, ...x }) => x), paises: c.paises.map(({ pct_actas, ...x }) => x) };
  };
}
function primera(semilla, fija, ver) {
  const g = tierra(), r = W.azar(semilla), q = combinacion('primera', r, fija), P = pais(g, r, q), { X, ui } = g, N = P.N, K = new Map();
  // DISPARO (examen W): el voto de uno de los que pelean se concentra en ciertas zonas, y esas zonas se cuentan al final. Puede terminar pasando o no.
  // Con DISPARO 2 hay otro más: escondido en las mismas zonas, o al revés, inflado al comienzo y que se desinfla
  const tapado = q.DISPARO ? r.elegir([1, 2, 3]) : -1, dv = q.DISPARO ? { conc: r.entre(0.2, 0.9), f: r.entre(0.25, 0.7), ru: r.entre(0.03, 0.15) } : null;
  if (dv) { const f = campo(g, r), a = nacional(g, P.S[tapado]), s = P.S[tapado].map((x, j) => x * exp(dv.conc * f[j])), k = a / nacional(g, s); for (let j = 0; j < g.nu; j++) { const antes = P.S[tapado][j], x = Math.min(0.92, s[j] * k), c = (1 - x) / (1 - antes); for (let h = 0; h < N; h++) P.S[h][j] = h === tapado ? x : P.S[h][j] * c; }
    if (q.DISPARO === 2) { const o2 = r.elegir([0, 1, 2, 3].filter(h => h !== tapado)), sg = r.elegir([-1, 1]) * r.entre(0.3, 0.8), a2 = nacional(g, P.S[o2]), s2 = P.S[o2].map((x, j) => x * exp(sg * f[j])), k2 = a2 / nacional(g, s2); dv.otro = [o2, sg]; for (let j = 0; j < g.nu; j++) { const antes = P.S[o2][j], x = Math.min(0.92, s2[j] * k2), c = (1 - x) / (1 - antes); for (let h = 0; h < N; h++) P.S[h][j] = h === o2 ? x : P.S[h][j] * c; } } }
  // Se acomoda el segundo lugar para que la diferencia con el tercero sea la pedida
  const nac = P.S.map(s => nacional(g, s)), o = nac.map((x, p) => [p, x]).sort((a, b) => b[1] - a[1]).map(x => x[0]), [, p2, p3] = o, dif = r.entre(...q.MARGEN); { let a = -3, b = 3; for (let t = 0; t < 30; t++) { const m = (a + b) / 2; let x = 0, y = 0; for (let j = 0; j < g.nu; j++) { const s2 = P.S[p2][j] * exp(m / 2), s3 = P.S[p3][j] * exp(-m / 2), tt = 1 - P.S[p2][j] - P.S[p3][j] + s2 + s3; x += g.V[j] * s2 / tt; y += g.V[j] * s3 / tt; } const V = g.V.reduce((h, k) => h + k, 0); if (100 * (x - y) / V < dif) a = m; else b = m; } const m = (a + b) / 2; for (let j = 0; j < g.nu; j++) { P.S[p2][j] *= exp(m / 2); P.S[p3][j] *= exp(-m / 2); let t = 0; for (let p = 0; p < N; p++) t += P.S[p][j]; for (let p = 0; p < N; p++) P.S[p][j] /= t; } }
  const L0 = Float64Array.from({ length: g.nu }, (_, j) => Math.log(P.S0[0][j] / P.S0[1][j]) + 0.1 * r.n()), s0 = centrar(g, L0, 50 + 2 * r.n()), base = LB.armarPrimera({ anterior: tabla(g, P.cod0, P.S0), segunda: tabla(g, ['x', 'y'], [s0, s0.map(x => 1 - x)]), a_seg: 'x' }), mod = QP.crear(base);
  const votos = {}; P.cod.forEach(c => { votos[c] = new Float64Array(X.n); }); const ru = r.entre(0.08, 0.2); for (let i = 0; i < X.n; i++) { const n = X.validos[i], j = ui[i]; if (!n) continue; let t = 0; const w = []; for (let p = 0; p < N; p++) { w[p] = P.S[p][j] * exp(ru * r.n()); t += w[p]; } for (let p = 0; p < N; p++) votos[P.cod[p]][i] = Math.round(n * w[p] / t); }
  const T = {}; let s = 0; for (const c of P.cod) { T[c] = votos[c].reduce((h, k) => h + k, 0); s += T[c]; } for (const c of P.cod) T[c] *= 100 / s; const real = Object.entries(T).sort((a, b) => b[1] - a[1]).map(x => x[0]), qs = reportes(q.RITMO, r), est = {}, tira = r.elegir([0, 1, 2]);
  const corte = sel => { const D = new Map(), H = new Map(), E = new Map(), crudo = {}, cu = new Float64Array(g.nu); let n = 0; const a = P.cod.map(() => new Float64Array(g.nu)); for (let i = 0; i < X.n; i++) if (sel[i]) { cu[ui[i]]++; n++; for (let p = 0; p < N; p++) a[p][ui[i]] += votos[P.cod[p]][i]; } const distritos = [], paises = [], suma = (M, k, j) => { let z = M.get(k); if (!z) M.set(k, z = { ubigeo: k, votos: {}, c: 0, t: 0 }); P.cod.forEach((c, p) => { z.votos[c] = (z.votos[c] || 0) + a[p][j]; }); z.c += cu[j]; z.t += g.mesas[j]; };
    for (let j = 0; j < g.nu; j++) { const u = g.us[j]; if (!g.ext[j]) { suma(D, g.dep[j] + '0000', j); suma(H, g.prov[j] + '00', j); } if (!cu[j]) continue; const v = {}; P.cod.forEach((c, p) => { v[c] = a[p][j]; crudo[c] = (crudo[c] || 0) + a[p][j]; }); if (g.ext[j]) paises.push({ ubigeo: u, votos: v, pct_actas: 100 * cu[j] / g.mesas[j] }); else distritos.push({ ubigeo: u, votos: v }); }
    const f = M => [...M.values()].map(z => ({ ubigeo: z.ubigeo, votos: z.votos, pct_actas: 100 * z.c / z.t, actas_total: z.t })); return { pct_actas: 100 * n / X.n, crudo, distritos, paises, departamentos: f(D), provincias: f(H) }; };
  let llegan = null; if (dv) { const ix = Array.from({ length: g.nu }, (_, j) => j).sort((a, b) => P.S[tapado][a] - P.S[tapado][b]), rk = new Float64Array(g.nu), V = g.V.reduce((h, k) => h + k, 0); let ac = 0; for (const j of ix) { ac += g.V[j]; rk[j] = ac / V; } llegan = Float64Array.from({ length: X.n }, (_, i) => dv.f * rk[ui[i]] + (1 - dv.f) * g.real[i] + dv.ru * r.n()); }
  const det = [], vistos = {}, leer = lector(q.LECTOR, W.azar(semilla + 5e8));
  const out = W.porOrden(llegan || orden(g, r, q.LLEGADA, P.S[o[tira]].map(x => clip(0.5 + 2 * (x - nac[o[tira]] / 100), 0.02, 0.98))), qs).map((sel, k) => { const c = q.LECTOR ? completar(leer(corte(sel)), vistos) : corte(sel), y = mod.proyectar(c, est); if (typeof ver === 'function') ver({ corte: c, base }); if (dv) { const t = Object.values(c.crudo).reduce((h, w) => h + w, 0); det.push(y.candidatos.filter(x => real.indexOf(x.codigo) < 5 || x.p_pasa >= 0.005 || x.codigo === P.cod[tapado]).map(x => [real.indexOf(x.codigo), +(100 * (c.crudo[x.codigo] || 0) / t).toFixed(2), +x.m.toFixed(2), +x.sd.toFixed(3), +x.p_pasa.toFixed(4), +x.lo.toFixed(2), +x.hi.toFixed(2)])); } const cr = Object.entries(c.crudo).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]), p2_ = real.slice(0, 2); return [qs[k], y.pasan.join('|'), y.candidatos.filter(x => x.lo <= T[x.codigo] && T[x.codigo] <= x.hi).length, y.candidatos.length, +!cr.every(x => p2_.includes(x)), +!y.candidatos.slice(0, 2).every(x => p2_.includes(x.codigo)), p2_.map(k => { const x = y.candidatos.find(w => w.codigo === k), t = Object.values(c.crudo).reduce((h, w) => h + w, 0); return [+(100 * (c.crudo[k] || 0) / t).toFixed(2), x ? +x.m.toFixed(2) : null]; })]; });
  return { vuelta: 'primera', semilla, q, real: real.slice(0, 3), T: real.slice(0, 3).map(c => +T[c].toFixed(3)), Tt: ver === 'todo' ? T : undefined, dif: T[real[1]] - T[real[2]], out, ...(dv ? { tapado: real.indexOf(P.cod[tapado]), dv, Tr: real.map(c => +T[c].toFixed(3)), det } : {}) };
}

/* ---------- La llamada firme de cada noche ---------- */
function llamada(x) {
  if (x.vuelta === 'segunda') { const d = decidir(x.out.map(o => ({ t: 0, p: 100 * o[0], prob: o[4], alerta: o[5] ? '' : 'x', m: o[2], margen: o[3] }))); return d.estado === 'llamada' ? [{ q: x.out[d.i][0], mal: (d.lado === 'A') !== (x.T > 50) }] : []; }
  return [...new Set(x.out.flatMap(o => o[1].split('|').filter(Boolean)))].map(c => [c, decidir(x.out.map(o => ({ t: 0, p: 100 * o[0], prob: o[1].split('|').includes(c) ? 1 : 0.5, alerta: '' })))]).filter(z => z[1].estado === 'llamada').map(([c, d]) => ({ q: x.out[d.i][0], mal: !x.real.slice(0, 2).includes(c), c }));
}
const dif = x => (x.vuelta === 'segunda' ? 2 * Math.abs(x.T - 50) : x.dif), claseDe = x => MARGEN.findIndex(([a, b]) => dif(x) >= a && dif(x) < b), med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
function medir(S) {
  const mala = x => llamada(x).some(c => c.mal), M = S.filter(mala), dentro = S.reduce((s, x) => { for (const o of x.out) if (o[0] < 1) { if (x.vuelta === 'segunda') { s[0] += Math.abs(o[2]) <= o[3]; s[1]++; } else { s[0] += o[2]; s[1] += o[3]; } } return s; }, [0, 0]);
  return { noches: S.length, combinaciones: new Set(S.map(x => JSON.stringify(x.q))).size, malas: M.length, dentro: +(100 * dentro[0] / dentro[1]).toFixed(1), M };
}
/** Todas las combinaciones posibles, barajadas (siempre igual): 2,160 en segunda vuelta y 2,880 en primera. */
function todas(vuelta) {
  const E = { MARGEN, LLEGADA, MAPA, RITMO, ...(vuelta === 'segunda' ? { HISTORIA } : { CANDIDATOS }) }; let L = [{}]; for (const k in E) L = L.flatMap(q => E[k].map(v => ({ ...q, [k]: v })));
  const r = W.azar(5); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r.u() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L;
}
/** Las más raras, elegidas antes del examen: se repiten 50 veces cada una con otro país y otra suerte. */
const RARAS = {
  segunda: ['bastiones primero', 'provincias en bloque', 'extranjero primero', 'un departamento al final', 'sesgada'].flatMap(LLEGADA => [
    { LLEGADA, MARGEN: [0, 0.5], MAPA: 'partido en dos', RITMO: 'desde 40%', HISTORIA: 'cambiaron los dos' },
    { LLEGADA, MARGEN: [1, 2], MAPA: 'partido en dos', RITMO: 'pocos reportes', HISTORIA: 'mismos rivales' },
    // En contra de la guía: se usa como referencia una final con otros rivales
    { LLEGADA, MARGEN: [1, 2], MAPA: 'normal', RITMO: 'desde 10%', HISTORIA: 'cambiaron los dos', USA: true }]),
  primera: ['bastiones primero', 'provincias en bloque'].flatMap(LLEGADA => [
    { LLEGADA, MARGEN: [0, 0.5], MAPA: 'partido en dos', RITMO: 'desde 40%', CANDIDATOS: 38 }, { LLEGADA, MARGEN: [1, 2], MAPA: 'partido en dos', RITMO: 'pocos reportes', CANDIDATOS: 6 }]),
};
module.exports = { tierra, RARO: Object.keys(RARO), FALLAS, todas, RARAS, segunda, primera, llamada, medir, COMB, MARGEN, LLEGADA, HISTORIA, MAPA, RITMO, CANDIDATOS };

if (process.send && require.main === module) process.on('message', ({ vuelta, L }) => { for (const [s, f] of L) { try { process.send({ segunda, primera }[vuelta](s, f)); } catch (e) { process.send({ error: String(e.stack).slice(0, 400), semilla: s }); } } process.send('fin'); });
else if (require.main === module) {
  const [, , que, n, s0, f, fija] = process.argv, lee = a => JSON.parse(zlib.gunzipSync(fs.readFileSync(a)));
  if (que === 'medir') { const todo = process.argv.slice(3).flatMap(lee); for (const a of ['segunda', 'primera']) {
    const S = todo.filter(x => x.vuelta === a); if (!S.length) continue; const m = medir(S), fila = (n_, L) => { const k = medir(L), q = L.flatMap(x => { const c = llamada(x); return x.vuelta === 'segunda' ? [c[0] ? c[0].q : 1] : [c.length === 2 ? Math.max(...c.map(z => z.q)) : 1]; }); console.log('  ' + n_.padEnd(34), `${String(k.malas).padStart(4)} de ${String(k.noches).padStart(5)}`, `| margen contiene ${k.dentro}%`, `| anuncia con ${med(q) >= 0.995 ? 'todo' : Math.round(100 * med(q)) + '%'} (mediana)`); };
    console.log(`\n${a} vuelta: ${m.noches} noches, ${m.combinaciones} combinaciones. Anuncios equivocados: ${m.malas} (${(100 * m.malas / m.noches).toFixed(2)}%). El margen contiene el resultado en ${m.dentro}%`);
    MARGEN.forEach(([x, y], i) => { const L = S.filter(z => claseDe(z) === i); if (L.length) fila(`diferencia de ${x} a ${y} puntos`, L); }); for (const k of ['LLEGADA', 'HISTORIA', 'MAPA', 'RITMO', 'CANDIDATOS']) for (const v of [...new Set(S.map(x => x.q[k]))].filter(v => v !== undefined)) fila(String(v) + (k === 'CANDIDATOS' ? ' candidatos' : ''), S.filter(x => x.q[k] === v));
    if (a === 'segunda') for (const [d, h] of [[0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 0.95], [0.95, 0.99], [0.99, 1.01]]) { // ¿se cumple la probabilidad que se muestra? Sin contar los reportes con alerta, donde no se muestra
      let k = 0, gana = 0, p = 0; for (const x of S) for (const o of x.out) if (o[0] < 1 && o[5]) { const A = o[4] >= 0.5, v = A ? o[4] : 1 - o[4]; if (v >= d && v < h) { k++; p += v; gana += A === (x.T > 50); } } if (k) console.log(`  probabilidad de ${100 * d}% a ${Math.round(Math.min(100, 100 * h))}%: dice ${(100 * p / k).toFixed(0)}% y gana ${(100 * gana / k).toFixed(0)}% (${k} reportes)`); }
    if (new Set(S.map(x => x.semilla)).size !== S.length) console.log('  OJO: hay noches repetidas'); const rep = new Map(); S.forEach(x => { const k = JSON.stringify(x.q); rep.set(k, [...(rep.get(k) || []), x]); }); if (rep.size <= 40) for (const [k, L] of rep) fila('  ', L), console.log('       ' + k);
    console.log('  el conteo tenía mal al ganador en', (100 * S.reduce((s, x) => s + x.out.filter(o => o[0] < 1 && (x.vuelta === 'segunda' ? (x.T + o[1] > 50) !== (x.T > 50) : o[4])).length, 0) / S.reduce((s, x) => s + x.out.filter(o => o[0] < 1).length, 0)).toFixed(0) + '% de los reportes'); m.M.slice(0, 12).forEach(x => console.log('    mala:', x.semilla, JSON.stringify(x.q), 'dif', dif(x).toFixed(2), JSON.stringify(llamada(x))));
  } } else if (que === 'parecido') {
    // Lo que se sabe de las elecciones reales, contra lo que sale del generador
    const g = tierra(), c = (x, y) => { let w = 0, a = 0, b = 0; for (let j = 0; j < g.nu; j++) { w += g.V[j]; a += g.V[j] * x[j]; b += g.V[j] * y[j]; } a /= w; b /= w; let p = 0, q = 0, s = 0; for (let j = 0; j < g.nu; j++) { p += g.V[j] * (x[j] - a) ** 2; q += g.V[j] * (y[j] - b) ** 2; s += g.V[j] * (x[j] - a) * (y[j] - b); } return s / Math.sqrt(p * q); };
    for (const mapa of MAPA) { const R_ = []; for (let s = 1; s <= +n || s <= 10; s++) { const r = W.azar(s * 31), P = pais(g, r, { MAPA: mapa }), o = P.cod.map((_, p) => [p, nacional(g, P.S[p])]).sort((a, b) => b[1] - a[1]), a = o[0][0], b = o[1][0], sA = centrar(g, final(g, r, P, a, b, P.fuerza), 50), r1 = P.S[a].map((x, j) => x / (x + P.S[b][j])); let e = 0, v = 0, w = 0; for (let j = 0; j < g.nu; j++) { w += g.V[j]; e += g.V[j] * Math.abs(100 * (sA[j] - r1[j])); v += g.V[j] * (100 * (sA[j] - 0.5)) ** 2; } R_.push([o[0][1], o[1][1], o[2][1], Math.sqrt(v / w), e / w, c(sA, r1)]); }
      console.log(mapa.padEnd(16), '1ro, 2do, 3ro:', [0, 1, 2].map(k => med(R_.map(x => x[k])).toFixed(1)).join(', '), '| dispersión entre distritos', med(R_.map(x => x[3])).toFixed(1), '| la 1ra predice la 2da con error de', med(R_.map(x => x[4])).toFixed(1), 'y correlación', med(R_.map(x => x[5])).toFixed(2)); }
    for (const N of CANDIDATOS) { const L = []; for (let s = 1; s <= 12; s++) { const r = W.azar(s * 77), P = pais(g, r, { MAPA: 'normal', CANDIDATOS: N }); L.push(P.S.map(x => nacional(g, x)).sort((a, b) => b - a)); } console.log(`${N} candidatos`.padEnd(16), 'votos del 1ro al 8vo:', Array.from({ length: Math.min(N, 8) }, (_, k) => med(L.map(x => x[k])).toFixed(1)).join(' '), '| con más de 1%:', med(L.map(x => x.filter(v => v > 1).length))); }
    for (const [y, a, b] of [['2016', 'fp', 'ppk'], ['2021', 'fp', 'perulibre'], ['2026', '8', '10']]) { const A = LB.leer('r2_' + y), B = LB.leer('r1_' + y); let w = 0, v = 0, e = 0, m = 0; const L = [...A.values()].filter(x => x[a] + x[b] > 0 && B.get(x.ubigeo) && B.get(x.ubigeo)[a] + B.get(x.ubigeo)[b] > 0); for (const x of L) { const n_ = x[a] + x[b]; w += n_; m += 100 * x[a]; } m /= w; for (const x of L) { const n_ = x[a] + x[b], z = B.get(x.ubigeo); v += n_ * (100 * x[a] / n_ - m) ** 2; e += n_ * Math.abs(100 * x[a] / n_ - 100 * z[a] / (z[a] + z[b])); } console.log(`real ${y}`.padEnd(16), '| dispersión entre distritos', Math.sqrt(v / w).toFixed(1), '| la 1ra predice la 2da con error de', (e / w).toFixed(1)); }
  } else {
    const [de, hasta] = n.includes('-') ? n.split('-').map(Number) : [0, +n], L = [[], [], [], []], res = [], mal = [], t0 = Date.now(), P = +(process.env.PROCESOS || 4), fj = !fija ? null : fija === 'todas' ? todas(que) : fija === 'raras' ? RARAS[que] : JSON.parse(fija); for (let i = de; i < hasta; i++) L[i % P].push([+s0 * 1e6 + i, Array.isArray(fj) ? fj[i % fj.length] : fj]); let v = P;
    L.slice(0, P).forEach(l => { const h = fork(__filename); h.send({ vuelta: que, L: l }); h.on('message', m => { if (m === 'fin') { h.kill(); if (!--v) { res.sort((a, b) => a.semilla - b.semilla); fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(res), { level: 9 })); console.log(res.length, 'noches', Math.round((Date.now() - t0) / 1000), 's', mal.length ? `| ${mal.length} con error: ${mal[0].semilla} ${mal[0].error}` : ''); } } else (m.error ? mal : res).push(m); }); });
  }
}
