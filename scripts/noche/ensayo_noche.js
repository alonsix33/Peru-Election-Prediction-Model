#!/usr/bin/env node
'use strict';
/**
 * ENSAYO GENERAL de la noche electoral, de punta a punta y sin tocar producción:
 *   ONPE simulada (votos reales por mesa de 2026) → recolector real → servidor real → PostgreSQL → Quipu → API
 *
 *   DATABASE_URL=postgres://usuario@localhost/ensayo node scripts/noche/ensayo_noche.js
 *
 * La base debe ser local y vacía. ONPE simulada falla a propósito en 3% de las consultas y se satura una vez.
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), { spawn } = require('child_process'), R = path.join(__dirname, '..', '..'), W = require(R + '/lab/noches/mundo');
const DB = process.env.DATABASE_URL || ''; if (!/@?(localhost|127\.0\.0\.1)|host=\/|^postgres(ql)?:\/\/\//.test(DB)) { console.error('Por seguridad, DATABASE_URL debe apuntar a una base local.'); process.exit(1); }
const PUERTO = 3987, API = `http://127.0.0.1:${PUERTO}`, SECRETO = crypto.randomBytes(16).toString('hex'), rnd = W.azar(5); let fallas = 0;
const check = (n, ok, d = '') => { if (!ok) fallas++; console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? '  (' + d + ')' : ''}`); }, dormir = ms => new Promise(ok => setTimeout(ok, ms)), api = async r => (await fetch(API + r)).json();

const NOMBRES = require(R + '/backend/data/historico/partidos_2026.json');
/** ONPE simulada: responde lo mismo que la real según qué mesas van contadas y cuáles están observadas. */
function onpe(eleccion, id) {
  const X = W.leerMesas(eleccion), orden = W.ordenReal(X), P = X.partidos, tot = new Map(), ac = new Map(); let sel, obs = [], n = 0;
  const llaves = u => u[0] === '9' ? [u.slice(0, 2) + '0000', u] : [u.slice(0, 2) + '0000', u.slice(0, 4) + '00', u]; for (let i = 0; i < X.n; i++) for (const k of [...llaves(X.u[i]), 'T']) tot.set(k, (tot.get(k) || 0) + 1);
  function avanzar(q, qObs) { // cuenta la fracción q; las siguientes más atrasadas quedan observadas
    sel = W.porOrden(orden, [q])[0]; ac.clear(); obs = []; for (let i = 0; i < X.n; i++) { if (!sel[i]) { if (orden[i] > 1 - qObs) obs.push(i); continue; } for (const k of [...llaves(X.u[i]), 'T']) { let z = ac.get(k); if (!z) ac.set(k, z = { n: 0, v: P.map(() => 0) }); z.n++; P.forEach((p, j) => { z.v[j] += X.votos[p][i]; }); } }
  }
  const lista = z => P.map((p, j) => ({ codigoAgrupacionPolitica: +p, nombreCandidato: NOMBRES[p] && NOMBRES[p].candidato ? NOMBRES[p].candidato.toUpperCase() : null, totalVotosValidos: z ? z.v[j] : 0 })).concat({ codigoAgrupacionPolitica: 80, totalVotosValidos: 999 }), si = d => ({ status: 200, ok: true, text: async () => JSON.stringify({ data: d }) });
  function responder(url) {
    n++; if (rnd.u() < 0.03 || (n > 1200 && n < 1500)) { if (n % 2) throw new Error('timeout'); return { status: 503, ok: false, text: async () => '' }; }
    const u = new URL(url, 'http://onpe'), q = u.searchParams, r = u.pathname.replace('/presentacion-backend/', ''), k = q.get('idUbigeoDistrito') || q.get('idUbigeoProvincia') || q.get('idUbigeoDepartamento') || 'T';
    if (r === 'proceso/proceso-electoral-activo') return si({ idEleccionPrincipal: id });
    if (r === 'ubigeos/dep-prov-distritos') return si([...tot.keys()].filter(x => x !== 'T').map(x => ({ ubigeo: x, nombre: 'x' })));
    if (r === 'resumen-general/totales') { const a = ac.get(k), t = tot.get(k); return t ? si({ actasContabilizadas: Math.round(1e5 * (a ? a.n : 0) / t) / 1000, totalActas: t }) : { status: 204, ok: true }; }
    if (r === 'resumen-general/participantes') return ac.get(k) ? si(lista(ac.get(k))) : { status: 204, ok: true };
    if (r === 'actas') { const ext = q.get('idAmbitoGeografico') === '2', L = obs.filter(i => (X.u[i][0] === '9') === ext), p = +q.get('pagina'), t = +q.get('tamanio'); return si({ totalPaginas: Math.ceil(L.length / t) || 1, content: L.slice((p - 1) * t, p * t).map(i => ({ codigoMesa: X.mesa[i], descripcionEstadoActa: 'Para envío al JEE' })) }); }
    if (r === 'actas/buscar/mesa') { const i = X.mesa.indexOf(q.get('codigoMesa')); return si([{ idEleccion: id, idUbigeo: X.u[i], descripcionEstadoActa: 'Para envío al JEE', detalle: P.map(p => ({ adAgrupacionPolitica: +p, adVotos: X.votos[p][i] })) }]); }
    throw new Error('ruta desconocida ' + r);
  }
  const T = {}; let s = 0; for (const p of P) { T[p] = X.votos[p].reduce((a, b) => a + b, 0); s += T[p]; } for (const p of P) T[p] *= 100 / s;
  return { avanzar, responder, T, observadas: () => obs.length, reinicia: () => { n = 0; } };
}
function recolector(O, eleccion, operador) {
  const ctx = vm.createContext({ console: { log() {}, warn() {}, error: (...m) => console.log('    recolector:', ...m) }, AbortSignal, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)), setInterval, clearInterval, URL, Date, Math, JSON, Promise, Symbol, Array, Object, Map, Set, Number, String, isNaN,
    fetch: async (u, o) => String(u).startsWith('/') ? O.responder(u) : fetch(u, o) }); ctx.globalThis = ctx; ctx.__RECOLECTOR_PRUEBA = true; ctx.__RECOLECTOR_CONFIG = { SERVIDOR: API, ADMIN_SECRET: SECRETO, ELECCION: eleccion, OPERADOR: operador, OBSERVADAS_CADA_MIN: 0 };
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'recolector_onpe.js'), 'utf8'), ctx); return ctx.recolector;
}
(async () => {
  const sv = spawn('node', ['server.js'], { cwd: R + '/backend', env: { ...process.env, PORT: PUERTO, NODE_ENV: 'test', ADMIN_SECRET: SECRETO, ENSAYO: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }); let reg = ''; sv.stdout.on('data', d => { reg += d; }); sv.stderr.on('data', d => { reg += d; });
  try {
    for (let i = 0; i < 60; i++) { await dormir(500); try { if ((await api('/')).status === 'ready') break; } catch { /* arrancando */ } }
    check('el servidor arranca en una base vacía y crea sus tablas', (await api('/')).status === 'ready' && !/migración falló|migration falló|FAILED|CRÍTICO/.test(reg), (reg.match(/.*(falló|CRÍTICO).*/) || [''])[0]);
    const r0 = await fetch(API + '/api/admin/cortes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), r1 = await fetch(API + '/api/admin/cortes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer x' }, body: '{}' }); check('sin clave o con clave equivocada no se puede escribir', r0.status === 401 && r1.status === 401);
    const mal = async b => (await fetch(API + '/api/admin/cortes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + SECRETO }, body: JSON.stringify(b) })).status;
    check('rechaza cortes inservibles', (await mal({})) === 400 && (await mal({ eleccion: 'ensayo_r2', pct_actas: 140 })) === 400 && (await mal({ eleccion: 'ensayo_r2', pct_actas: 5 })) === 400 && (await mal({ eleccion: 'no_existe', pct_actas: 5 })) === 404 && (await mal({ eleccion: 'r2_2026', pct_actas: 5 })) === 409);
    check('antes del primer corte responde "sin datos"', (await api('/api/quipu?eleccion=ensayo_r2')).status === 'pre_election' && (await api('/api/onpe/salud?eleccion=ensayo_r2')).estado === 'esperando');
    for (const [e, x, A] of [['ensayo_r2', 'r2_2026', '8'], ['ensayo_r1', 'r1_2026', null]]) {
      console.log(`\n${e}`); const O = onpe(x, 10), op = [recolector(O, e, 'ana'), recolector(O, e, 'beto')]; let ult;
      for (const [k, q] of [0.05, 0.2, 0.4, 0.6, 0.82, 0.93, 0.975, 1].entries()) {
        O.avanzar(q, 0.018); O.reinicia(); await op[k % 2].ahora(); ult = await api('/api/quipu?eleccion=' + e); const s = await api('/api/onpe/salud?eleccion=' + e);
        const C = ult.candidatos || []; console.log(`    ${String(ult.pct_actas).padStart(6)}% ` + C.slice(0, A ? 1 : 4).map(c => `${c.codigo}: ${c.proy} (crudo ${c.crudo}${A ? `, ${c.lo}–${c.hi}` : `, pasa ${c.prob}`}, real ${O.T[c.codigo].toFixed(2)})`).join(' · ') + ` | obs ${ult.observadas} | ${ult.llamable ? 'LLAMA' : ult.motivo} | salud ${s.estado}${s.ultimo.avisos.length ? ': ' + s.ultimo.avisos.join(', ') : ''}`);
        if (A) check(`al ${100 * q}%: el margen contiene el resultado`, C[0].lo - 0.02 <= O.T[A] && O.T[A] <= C[0].hi + 0.02); else check(`al ${100 * q}%: los márgenes contienen el resultado`, C.filter(c => c.lo - 0.05 <= O.T[c.codigo] && O.T[c.codigo] <= c.hi + 0.05).length >= C.length - 1);
        if (q === 0.975) check('leyó las actas observadas', ult.observadas > 0.9 * O.observadas(), `${ult.observadas} de ${O.observadas()}`);
        if (q < 0.4) check('no llama la elección tan temprano', !ult.llamable); if (A && q < 0.4) check('la lectura es "Sin favorito claro"', ult.lectura.titulo === 'Sin favorito claro');
      }
      const real = Object.entries(O.T).sort((a, b) => b[1] - a[1]); check('al 100% clava el resultado', Math.abs(ult.candidatos[0].proy - O.T[ult.candidatos[0].codigo]) < 0.05, `${ult.candidatos[0].proy} vs ${O.T[ult.candidatos[0].codigo].toFixed(3)}`); if (!A) check('al 100% nombra a los dos que pasaron', ult.candidatos.filter(c => c.firme).map(c => c.codigo).sort().join() === real.slice(0, 2).map(r => r[0]).sort().join(), ult.lectura.titulo);
      check('la lectura nombra a quien ganó', A ? ult.lectura.titulo === 'Ganó Keiko Fujimori' : /^.+ y .+ pasan a la segunda vuelta$/.test(ult.lectura.titulo) && !/candidato \d/i.test(ult.lectura.titulo), ult.lectura.titulo); const s = await api('/api/onpe/salud?eleccion=' + e); check('la salud reconoce a los dos operadores', Object.keys(s.operadores).length === 2 && s.estado !== 'alerta'); check('guardó el recorrido completo', ult.history.length === 8, `${ult.history.length} cortes`);
    }
    { // Entre vueltas: del último corte de la primera sale la línea base de la segunda
      const t = await (await fetch(API + '/api/onpe/resultados/ensayo_r1.csv')).text(), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ensayo-')); fs.writeFileSync(path.join(dir, 'r1.csv.gz'), require('zlib').gzipSync(t));
      const { armarSegunda } = require(R + '/backend/model/lineaBase'), b = armarSegunda({ primera: 'r1', carpeta: dir, a: '8', b: '10', anterior: 'r2_2021', a_ant: 'fp', b_ant: 'perulibre' }), o = require(R + '/backend/data/linea_base/r2_2026.json'), M = new Map(o.distritos.map(d => [d.u, d])); fs.rmSync(dir, { recursive: true });
      const dif = Math.max(...b.distritos.map(d => Math.abs(d.r1 - M.get(d.u).r1))), V = b.distritos.reduce((s, d) => s + d.v, 0); check('del último corte sale la línea base de la segunda vuelta', b.distritos.length > 1880 && dif < 0.01 && V > 17e6 && V < 20e6, `${b.distritos.length} distritos, ${(V / 1e6).toFixed(1)} millones de votos esperados`);
    }
    const v = await api('/api/quipu'), h = await api('/api/historico/junio-2026'), c = await fetch(API + '/api/historico/resultados/r1_2026.csv'), cs = await c.text(); check('la elección cerrada muestra el resultado oficial', v.cerrada && v.candidatos[0].votos === 9223396 && v.history.length === 127); check('el modelo de junio sigue consultable', h.filas.length > 300, `${h.filas.length} filas`); check('descarga los resultados históricos', cs.split('\n').length > 1960 && (await fetch(API + '/api/historico/resultados/..%2f..%2fx.csv')).status === 404);
    check('force-run exige la clave', (await fetch(API + '/api/force-run')).status === 401);
  } catch (e) { fallas++; console.error('❌', e); console.log(reg.slice(-3000)); } finally { sv.kill(); }
  if (/ERROR|Error:/.test(reg)) console.log('\nregistro del servidor:\n' + reg.split('\n').filter(l => /rror/.test(l)).slice(0, 10).join('\n')); console.log(fallas ? `\n❌ ${fallas} pruebas fallaron` : '\n✅ Ensayo completo'); process.exit(fallas ? 1 : 0);
})();
