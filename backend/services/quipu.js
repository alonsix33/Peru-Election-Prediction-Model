'use strict';
/**
 * Servicio de Quipu. El modelo aprende el sesgo de llegada comparando cortes sucesivos, así que los recorre en orden.
 * La memoria vive en el proceso y se reconstruye sola después de un reinicio.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { crear } = require('../model/quipu'), { crear: crearPrimera } = require('../model/quipuPrimera'), { ELECCIONES, eleccion } = require('../config/elecciones'), { decidir } = require('../model/llamada'), lectura = require('./lectura'), lugares = require('./lugares'), { porContar } = require('./porContar'), cruce = require('../model/cruce'), { completar } = require('../model/completar');
const MODELO = 'Quipu 5.6', DATOS = path.join(__dirname, '..', 'data'), PASO = 0.2;   // basta un corte cada 0.2 puntos de actas: con 36 candidatos, reconstruir la noche tras un reinicio toma unos 0.3 s por corte
const MOSTRAR = 6, FRESCO = 10e3;                                                          // candidatos en la tabla de primera vuelta; ms que se reutiliza una respuesta
/* Para candidatos sin color en la configuración: café, rosado, oliva y petróleo. Nadie debe heredar por accidente el color de un partido: hasta diciembre de 2026
 * el primero salía en naranja (Fuerza Popular) y el segundo en verde (casi igual al de Perú Posible). Se eligieron midiendo la distancia a los colores de los
 * partidos que postularon desde 2006, a los de Quipu y entre ellos, también con daltonismo. */
const PALETA = ['#6b4220', '#d066b1', '#8c8438', '#4a7278'];
// La página redondea una sola vez, al mostrar. Aquí se mandan decimales de sobra: con 3, un 50.1349 salía 50.14.
const S = new Map(), red = (x, d = 5) => Math.round(x * 10 ** d) / 10 ** d, leerJson = f => JSON.parse(fs.readFileSync(path.join(DATOS, f), 'utf8'));

/** Uno cada 0.2 puntos de actas, y siempre el más reciente. */
function elegir(filas) {
  const visto = new Set(), out = [];
  filas.forEach((f, i) => { const p = parseFloat(f.pct_actas), k = Math.round(p / PASO); if (i === filas.length - 1 || !visto.has(k)) { visto.add(k); out.push(f); } });
  return out;
}
/** Corte guardado → formato de carrera entre dos (A contra B). */
function aDos(c, observadas, A, B) {
  const f = L => (L || []).map(x => ({ ubigeo: x.ubigeo, a: x.votos[A] || 0, b: x.votos[B] || 0, ...(x.pct_actas != null ? { pct_actas: x.pct_actas } : {}), ...(x.actas_total != null ? { actas_total: x.actas_total } : {}), ...(x.actas != null ? { actas: x.actas } : {}) }));
  return { district_breakdown: f(c.distritos), province_breakdown: f(c.provincias), dept_breakdown: f(c.departamentos), pais_breakdown: f(c.paises), observadas: f(observadas) };
}
function estado(e) {
  if (!S.has(e.id)) {
    const base = e.base || leerJson(`linea_base/${e.lineaBase}.json`), mod = e.tipo === 'primera' ? crearPrimera(base) : crear(base, { campos: ['a', 'b'] });
    S.set(e.id, { mod, est: {}, vistos: {}, hechos: new Map(), ritmo: [], ultimo: null, enCurso: null, desde: null });
  } return S.get(e.id);
}
async function avanzar(db, e) {
  const s = estado(e), { rows } = await db.query('SELECT id, captured_at, pct_actas FROM cortes_onpe WHERE eleccion = $1 AND pct_actas > 0 ORDER BY captured_at ASC, id ASC', [e.id]);
  // Desde cuándo no entran actas nuevas: el primer corte con el mismo % que el último
  for (let i = rows.length - 1; i >= 0 && rows[i].pct_actas === rows[rows.length - 1].pct_actas; i--) s.desde = rows[i].captured_at;
  const tUlt = s.ultimo ? +new Date(s.ultimo.captured_at) : -Infinity;
  for (const f of elegir(rows)) {
    if (s.hechos.has(String(f.id)) || +new Date(f.captured_at) < tUlt) continue;
    const { rows: [c] } = await db.query('SELECT id, captured_at, pct_actas, actas_total, corte, observadas FROM cortes_onpe WHERE id = $1', [f.id]); if (!c) continue; c.corte = completar(c.corte, s.vistos);   // si una lectura falló, vale lo último que se vio
    const p = parseFloat(c.pct_actas), k = e.candidatos.map(x => x.codigo), corte = e.tipo === 'primera' ? { ...c.corte, observadas: c.observadas } : aDos(c.corte, c.observadas, k[0], k[1]), z = s.mod.proyectar(corte, s.est), t = c.captured_at;
    if (z.status !== 'ok') continue;
    s.hechos.set(String(c.id), e.tipo === 'primera' ? { time: t, ...filaPrimera(p, z) } : { time: t, pct_actas: p, crudo: red(crudoDe(corte)), proy: red(z.m), lo: red(z.lo), hi: red(z.hi), prob: red(z.pw, 4), alerta: z.alerta, ...(z.espera ? { espera: z.espera } : {}) });
    if (e.tipo === 'segunda') { const L = s.ritmo; L.push({ p, sd: z.sd, L: cruce.lugares(corte, z, ['a', 'b']) }); while (L.length > 2 && p - L[1].p >= cruce.PARAMS.ventana) L.shift(); }   // solo hace falta lo de los últimos puntos de actas
    s.ultimo = { id: Number(c.id), captured_at: t, pct_actas: p, z, corte: c.corte, total: c.actas_total || null, actas: c.actas_total ? { faltan: Math.round(c.actas_total * (1 - p / 100)), observadas: (c.observadas || []).reduce((n, x) => n + (x.actas || 0), 0) } : null }; await new Promise(ok => setImmediate(ok));   // se cede el turno para no congelar la API
  }
  return s;
}
/** Una fila del recorrido de primera vuelta, con todos los candidatos: quien hoy es chico puede estar mañana en la pelea. La usa también scripts/generar_historia_quipu.js */
const filaPrimera = (p, z) => ({ pct_actas: p, candidatos: z.candidatos.map(x => ({ codigo: x.codigo, crudo: red(x.crudo), proy: red(x.m), lo: red(x.lo), hi: red(x.hi), p_pasa: red(x.p_pasa) })), pasan: z.pasan });
const crudoDe = c => { let a = 0, b = 0; const L = c.dept_breakdown.length ? c.dept_breakdown : c.district_breakdown; for (const x of [...L, ...c.pais_breakdown]) { a += x.a; b += x.b; } return a + b ? 100 * a / (a + b) : 50; };

/**
 * La llamada pública. Se decide sobre todo el recorrido y no cambia: una vez firme, los cortes siguientes no la mueven.
 * en_duda avisa al operador si los datos posteriores la contradicen (en las pruebas casi nunca pasa).
 */
function llamadaDe(e, h) {
  const paso = (d, cod) => (d.estado === 'sin_llamar' ? null : { codigo: cod, firme: d.estado === 'llamada', desde: h[d.desde].time, ...(d.estado === 'llamada' ? { captured_at: h[d.i].time, pct_actas: h[d.i].pct_actas, en_duda: d.en_duda } : {}) });
  if (e.tipo === 'segunda') { const d = decidir(h.map(x => ({ t: +new Date(x.time), p: x.pct_actas, prob: x.prob, alerta: x.alerta || x.espera, m: x.proy, margen: x.hi - x.proy }))); return [paso(d, e.candidatos[d.lado === 'A' ? 0 : 1].codigo)].filter(Boolean); }
  return [...new Set(h.flatMap(x => x.pasan))].map(k => paso(decidir(h.map(x => ({ t: +new Date(x.time), p: x.pct_actas, prob: x.pasan.includes(k) ? 1 : 0.5, alerta: '' }))), k)).filter(Boolean);
}

/* ---------- Nombres y colores ---------- */
const MENOR = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'por', 'para', 'en']);
/** Apellido con el que se conoce a alguien: "Jorge Nieto Montesinos" → Nieto. Lo que salga mal se corrige en la configuración. */
function apellido(nombre) { const w = String(nombre).trim().split(/\s+/); let i = w.length >= 3 ? w.length - 2 : w.length - 1; const fin = i; while (i > 1 && MENOR.has(w[i - 1].toLowerCase())) i--; return w.slice(i, fin + 1).join(' '); }
const catalogos = new Map();
function fichas(e, corte) {
  if (e.catalogo && !catalogos.has(e.catalogo)) catalogos.set(e.catalogo, leerJson(`historico/${e.catalogo}`));
  const cat = catalogos.get(e.catalogo) || {}, N = (corte && corte.nombres) || {}, P = (corte && corte.partidos) || {}, titulo = s => String(s).toLowerCase().split(/\s+/).map((w, i) => (i && MENOR.has(w) ? w : w.replace(/(^|-)\p{L}/gu, x => x.toUpperCase()))).join(' ');
  return k => {
    const c = e.candidatos.find(x => x.codigo === k) || {}, q = cat[k] || {}, deOnpe = N[k] && (N[k].split(' ').length > 2 ? `${N[k].split(' ')[0]} ${apellido(N[k])}` : N[k]), nombre = c.nombre || deOnpe || q.candidato || (q.partido ? titulo(q.partido) : `Candidato ${k}`);
    return { codigo: k, nombre, corto: c.corto || (N[k] ? apellido(N[k]) : q.candidato ? apellido(q.candidato) : nombre), partido: c.partido || P[k] || (q.partido ? titulo(q.partido) : null), color: c.color || null };
  };
}
/** Color fijo por candidato: los que alguna vez estuvieron entre los tres primeros, en el orden en que aparecieron. El resto va en gris. */
function pintar(e, h) {
  const color = {}, usados = new Set(), poner = (k, c) => { color[k] = c; usados.add(c); };
  for (const x of e.candidatos) if (x.color) poner(x.codigo, x.color);
  for (const f of h) for (const x of (f.candidatos || []).slice(0, 3)) if (!color[x.codigo] && usados.size < PALETA.length) { const libre = PALETA.find(c => !usados.has(c)); if (libre) poner(x.codigo, libre); }
  for (const c of e.tipo === 'segunda' ? e.candidatos : []) if (!color[c.codigo]) poner(c.codigo, PALETA.find(x => !usados.has(x)));
  return color;
}

/* ---------- Lo que recibe la página ---------- */
const suma = lugares.suma, totalDe = M => { const v = {}; for (const x of M.values()) for (const k in x) v[k] = (v[k] || 0) + x[k]; return v; };
/** Cada región: % de actas, votos que se esperan al final y quién va adelante. En segunda vuelta, lo que se proyecta. */
function regiones(e, { corte, pct, z, termino, quedan }) {
  const M = lugares.porRegion(corte), D = new Map((corte.departamentos || []).map(x => [lugares.regionDe(x.ubigeo), x.pct_actas])), P = corte.paises || [], T = P.reduce((s, x) => s + (x.actas_total || 0), 0);
  if (T) D.set(lugares.EXT, P.reduce((s, x) => s + (x.actas_total || 0) * (x.pct_actas || 0), 0) / T);
  const F = new Map(quedan ? quedan.regiones.map(x => [x.u, x.faltan]) : []), doms = z && e.tipo === 'segunda' ? new Map([...z.domestico.deptos.map(d => [d.ubigeo.slice(0, 2), d]), [lugares.EXT, (L => { const v = L.reduce((s, d) => s + d.votos, 0) || 1; return { votos: v, contado: L.reduce((s, d) => s + d.votos * d.contado, 0) / v, proyectado: L.reduce((s, d) => s + d.votos * d.proyectado, 0) / v }; })(z.exterior.paises)]]) : null;
  return lugares.REGIONES.map(u => {
    const v = M.get(u) || {}, n = suma(v), d = doms && doms.get(u), p = termino ? 100 : !n ? 0 : D.get(u) ?? (d ? 100 * d.contado : pct), base = { u, nombre: lugares.nombre(u), pct: red(p), contados: n };
    if (d && !termino && p < 100) { const a = red(d.proyectado), [A, B] = e.candidatos; return { ...base, votos: n + (F.get(u) || 0), proyectado: true, top: n ? [[A.codigo, a], [B.codigo, red(100 - a)]].sort((x, w) => w[1] - x[1]) : [] }; }
    return { ...base, votos: n + (F.get(u) || 0), proyectado: false, top: lugares.top(v) };
  });
}
/** Arma la respuesta igual para una noche en vivo y para una elección cerrada. */
function armar(e, { h, corte, pct, z, termino, llamada, extra = {} }) {
  const ficha = fichas(e, corte), color = pintar(e, h), con = k => ({ ...ficha(k), color: color[k] || null }), V = { ...totalDe(lugares.porRegion(corte)), ...(termino && e.oficial) }, T = suma(V) || 1,   // al cierre manda el total oficial: por distritos faltan unos pocos votos
     firmes = llamada.filter(x => x.firme).map(x => x.codigo), u = h[h.length - 1];
  const quedan = termino ? null : porContar(e, { corte, z }), R = regiones(e, { corte, pct, z, termino, quedan }), nombres = {}, usa = k => { const f = con(k); nombres[k] = { corto: f.corto, color: f.color }; }; R.forEach(r => r.top.forEach(([k]) => usa(k))); if (quedan) for (const x of [quedan, ...quedan.regiones, ...quedan.paises]) for (const [k] of [...(x.van || []), ...(x.para || [])]) usa(k);
  const base = { status: 'ok', modelo: MODELO, eleccion: e.id, nombre: e.nombre, tipo: e.tipo, fecha: e.fecha, vueltas: vueltas(e), en_vivo: !!e.en_vivo, termino, pct_actas: pct, llamada, ...extra };
  let candidatos, resto = [], q;
  if (e.tipo === 'segunda') {
    candidatos = e.candidatos.map(({ codigo: k }, i) => { const cr = 100 * (V[k] || 0) / T, m = termino ? cr : i ? 100 - z.m : z.m, pw = Math.min(0.99, Math.max(0.01, z ? z.pw : 0.5)); return { ...con(k), votos: V[k] || 0, crudo: red(cr), proy: red(m), lo: red(termino ? cr : i ? 100 - z.hi : z.lo), hi: red(termino ? cr : i ? 100 - z.lo : z.hi), prob: red(termino ? +(cr > 50) : i ? 1 - pw : pw, 2) }; });
    const cands = [...candidatos].sort((a, b) => b.proy - a.proy), firme = candidatos.find(c => firmes.includes(c.codigo)) || null; q = { alerta: termino || firme ? '' : u.alerta || '' };
    base.lectura = lectura.segunda({ cands, firme, alerta: q.alerta, pct, termino, quedan }); q = { pronto: !!q.alerta };
  } else {
    // Al terminar pasan los dos con más votos; antes, los que ya se anunciaron
    const orden = Object.entries(V).sort((a, b) => b[1] - a[1]).map(x => x[0]), pasan = termino ? orden.slice(0, 2) : firmes, P = termino ? orden.map(k => ({ codigo: k, m: 100 * V[k] / T })) : z.candidatos;
    const todos = P.map(x => { const cr = 100 * (V[x.codigo] || 0) / T, firme = pasan.includes(x.codigo); return { ...con(x.codigo), votos: V[x.codigo] || 0, crudo: red(cr), proy: red(termino ? cr : x.m), lo: red(termino ? cr : x.lo), hi: red(termino ? cr : x.hi), prob: termino ? +firme : red(Math.min(x.p_pasa, 0.99)), firme }; });
    const pronto = pct < 20 && !pasan.length; if (!pronto) todos.sort((a, b) => b.firme - a.firme || b.prob - a.prob || b.proy - a.proy);   // por probabilidad de pasar; al inicio manda la proyección
    candidatos = todos.slice(0, MOSTRAR); const ya = pasan.length >= 2, pelea = ya ? [] : candidatos.filter(c => !c.firme && c.prob >= 0.05 && c.prob < 0.99), d = z && z.segundo_vs_tercero, casi = ya ? null : candidatos.find(c => !c.firme && c.prob >= 0.99),
      libres = 2 - pasan.length - (casi ? 1 : 0), claro = !pronto && libres > 0 && pelea.length >= libres && pelea[libres - 1].prob >= 0.8,   // desde 80% ya no es un empate, igual que en la segunda vuelta
      favoritos = claro ? pelea.slice(0, libres) : [], empate = !pronto && !claro && pelea.length > 1 && !!d && Math.abs(d.ventaja) < d.margen;
    candidatos.forEach(c => { c.empate = empate && pelea.includes(c); }); const vistos = new Set(candidatos.map(c => c.codigo)); resto = orden.filter(k => !vistos.has(k) && V[k] > 0).map(k => { const { nombre, partido } = ficha(k); return { codigo: k, nombre, partido, votos: V[k], crudo: red(100 * V[k] / T) }; });
    base.lectura = lectura.primera({ firmes: candidatos.filter(c => c.firme), pelea, favoritos, casi, empate, pronto, termino }); q = { pronto }; base.segundo_vs_tercero = d || null;
  }
  candidatos.forEach(c => { nombres[c.codigo] = { corto: c.corto, color: c.color }; });
  if (e.tipo === 'primera') { const ve = new Set(candidatos.map(c => c.codigo)); h = h.map(f => ({ ...f, candidatos: f.candidatos.filter(c => ve.has(c.codigo)) })); }   // a la página, el recorrido completo de los que se muestran
  return { ...base, ...q, llamable: termino || firmes.length === (e.tipo === 'primera' ? 2 : 1), motivo: termino || !u ? '' : u.alerta || '', candidatos, resto, regiones: R, ...(quedan ? { por_contar: quedan } : {}), nombres, history: h };
}
/** Las elecciones del mismo año que ya se pueden ver, para pasar de una vuelta a la otra. */
const vueltas = e => Object.keys(ELECCIONES).map(eleccion).filter(x => (x.id === e.id || x.estado === 'cerrada' || x.estado === 'activa') && e.anio && x.anio === e.anio && /^r\d/.test(x.id)).sort((a, b) => (a.tipo < b.tipo ? -1 : 1)).map(x => ({ id: x.id, nombre: x.tipo === 'primera' ? 'Primera vuelta' : 'Segunda vuelta' }));

async function proyeccionActual(db, id) {
  const e = eleccion(id);
  if (e.estado === 'cerrada') { const h = historial(e.id); return armar(e, { h: h.recorrido, corte: lugares.corteFinal(e.id), pct: 100, termino: true, llamada: h.anuncio, extra: { cerrada: true } }); }
  const espera = () => { const ficha = fichas(e, null), color = pintar(e, []); return { status: 'pre_election', modelo: MODELO, eleccion: e.id, nombre: e.nombre, tipo: e.tipo, fecha: e.fecha, vueltas: vueltas(e), pct_actas: 0, llamada: [], lectura: lectura.ANTES, candidatos: e.candidatos.slice(0, MOSTRAR).map(c => ({ ...ficha(c.codigo), color: color[c.codigo] || null })), resto: [], regiones: [], nombres: {}, history: [] }; };
  if (e.estado !== 'activa') return espera();
  const s = await alDia(db, e), u = s.ultimo; if (!u) return espera(); const h = [...s.hechos.values()];
  const j = armar(e, { h, corte: u.corte, pct: u.pct_actas, z: u.z, termino: u.pct_actas >= 100, llamada: llamadaDe(e, h), extra: { cerrada: false, corte_id: u.id, captured_at: u.captured_at, sin_novedad_desde: s.desde, observadas: Math.round(u.z.observadas || 0) } });
  if (e.tipo === 'segunda') { const x = lectura.cruce(h, cruce.cruce(s.ritmo), { cands: j.candidatos, actas: u.total, termino: j.termino }); if (x) j.cruce = x; }
  if (j.por_contar && u.actas) j.por_contar.actas = u.actas; return j;   // al final, lo que falta casi siempre son actas observadas: la página lo explica
}
/** Pedidos simultáneos comparten el recorrido. */
async function alDia(db, e) { const s = estado(e); s.enCurso = s.enCurso || avanzar(db, e).finally(() => { s.enCurso = null; }); await s.enCurso; return s; }

/**
 * La misma respuesta para todos durante unos segundos, ya comprimida. Con miles de personas mirando, el cálculo se hace
 * una vez y no una por visita. Un error no se guarda.
 */
const R = new Map();
function respuesta(clave, hacer, dura = FRESCO) {
  const c = R.get(clave); if (c && (c.vence > Date.now() || !c.listo)) return c.p;
  const n = { listo: false, vence: 0 }; n.p = Promise.resolve().then(hacer).then(j => { const crudo = Buffer.from(JSON.stringify(j)); Object.assign(n, { listo: true, vence: Date.now() + dura }); return { crudo, gz: zlib.gzipSync(crudo), etag: `"${crypto.createHash('sha1').update(crudo).digest('base64url').slice(0, 20)}"` }; });
  n.p.catch(() => { if (R.get(clave) === n) R.delete(clave); }); if (R.size > 200) R.clear(); R.set(clave, n); return n.p;
}
/** Entró un corte: lo guardado de esa elección ya no sirve. */
const olvidar = id => { for (const k of R.keys()) if (k === id || k.startsWith(id + '/')) R.delete(k); };
const DIA = 864e5, dura = id => (eleccion(id).estado === 'cerrada' ? DIA : FRESCO);
const paraPagina = (db, id) => { const k = eleccion(id).id; return respuesta(k, () => proyeccionActual(db, k), dura(k)); };
/** Provincias y distritos de una región, o continentes y países del extranjero. */
function paraRegion(db, id, region) {
  const e = eleccion(id); if (!lugares.REGIONES.includes(region)) throw Object.assign(new Error('Región desconocida'), { status: 404 });
  return respuesta(`${e.id}/${region}`, async () => {
    const corte = e.estado === 'cerrada' ? lugares.corteFinal(e.id) : e.estado === 'activa' ? ((await alDia(db, e)).ultimo || {}).corte || {} : {}, d = lugares.detalle(corte, region), ficha = fichas(e, corte), nombres = {};
    for (const g of d.grupos) for (const x of [g, ...g.lugares]) for (const [k] of x.top) nombres[k] = nombres[k] || ficha(k).corto; return { ...d, nombres };
  }, dura(e.id));
}
const H = new Map();
/** Recorrido de Quipu en una elección cerrada (archivos generados, no toca la base de datos). */
function historial(id) {
  if (!H.has(id)) {
    const q = leerJson(`historico/quipu_${id}.json`);
    if (eleccion(id).tipo === 'primera') H.set(id, { recorrido: q.filas, anuncio: q.llamada });
    else { const j = leerJson(`historico/proyecciones_v2_${id}.json`), v = new Map(), gana = q.oficial.share > 50 ? 0 : 1; for (const f of j.filas) v.set(f[1], f);   // el último de cada % de actas
      H.set(id, { oficial: q.oficial, filas: q.filas, con_observadas: q.con_observadas, llamada: q.llamada, recorrido: q.con_observadas, anuncio: [{ codigo: eleccion(id).candidatos[gana].codigo, firme: true, ...q.llamada.con_observadas }], junio: { modelo: j.modelo, filas: [...v.values()].map(f => ({ time: f[0], pct_actas: f[1], crudo: f[2], proy: f[3], lo: f[4], hi: f[5] })) } }); }
  }
  return H.get(id);
}
module.exports = { PALETA, proyeccionActual, olvidar, paraPagina, paraRegion, historial, filaPrimera, aDos, apellido, MODELO, _reiniciar: () => { S.clear(); R.clear(); } };
