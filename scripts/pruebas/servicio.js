'use strict';
/** Prueba el servicio de Quipu, la recepción de cortes y la salud con una base de datos falsa.  node scripts/pruebas/servicio.js */
process.env.ENSAYO = '1';
const quipu = require('../../backend/services/quipu'), cortes = require('../../backend/services/cortes'), { leerCortes, OFICIAL } = require('./lib_cortes_r2_2026');
let fallas = 0; const check = (n, ok, d = '') => { if (!ok) fallas++; console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? '  (' + d + ')' : ''}`); }, rechaza = f => { try { f(); return false; } catch (e) { return !!e.status; } };
const nuevo = c => { const f = L => L.map(x => ({ ubigeo: x.ubigeo, votos: { 8: x.keiko_votos, 10: x.sanchez_votos }, pct_actas: x.pct_actas, actas_total: x.actas_total })); return { eleccion: 'ensayo_r2', operador: 'a', captured_at: c.captured_at.replace(' ', 'T'), pct_actas: c.pct_actas, departamentos: f(c.dept_breakdown), provincias: f(c.province_breakdown), distritos: f(c.district_breakdown), paises: f(c.pais_breakdown), observadas: [] }; };
const T = [], sql = []; const db = { query: async (q, p) => {
  sql.push(q); if (/^INSERT/.test(q)) { T.push({ id: String(T.length + 1), eleccion: p[0], captured_at: p[1], operador: p[2], pct_actas: String(p[3]), corte: JSON.parse(p[5]), observadas: JSON.parse(p[6]), avisos: JSON.parse(p[7]) }); return { rows: [{ id: T.length }] }; }
  if (/WHERE id = \$1/.test(q)) return { rows: T.filter(x => x.id === String(p[0])) }; const L = T.filter(x => x.eleccion === p[0]); if (/ORDER BY captured_at ASC/.test(q)) return { rows: L }; const D = [...L].reverse(); if (/LIMIT 1$/.test(q)) return { rows: D.slice(0, 1) };
  return { rows: D.slice(0, 30).map(x => ({ ...x, distritos: x.corte.distritos.length, departamentos: x.corte.departamentos.length, observadas: x.observadas.length })) };
} };
(async () => {
  console.log('\nSERVICIO'); const C = leerCortes();
  check('sin cortes responde "sin datos"', (await quipu.proyeccionActual(db, 'ensayo_r2')).status === 'pre_election' && (await cortes.salud(db, 'ensayo_r2')).estado === 'esperando');
  for (const c of C.slice(0, 40)) await cortes.guardar(db, nuevo(c)); const [a, b] = await Promise.all([quipu.proyeccionActual(db, 'ensayo_r2'), quipu.proyeccionActual(db, 'ensayo_r2')]);
  check('dos pedidos simultáneos dan lo mismo', JSON.stringify(a) === JSON.stringify(b)); check('el margen contiene el resultado', a.candidatos[0].lo < OFICIAL.share && OFICIAL.share < a.candidatos[0].hi, `${a.candidatos[0].proy}`);
  for (const c of C.slice(40)) await cortes.guardar(db, nuevo(c)); const z = await quipu.proyeccionActual(db, 'ensayo_r2'); quipu._reiniciar(); const y = await quipu.proyeccionActual(db, 'ensayo_r2');
  check('tras un reinicio reconstruye la misma proyección', Math.abs(z.candidatos[0].proy - y.candidatos[0].proy) < 0.005, `${z.candidatos[0].proy} vs ${y.candidatos[0].proy}`); check('llega al resultado oficial', Math.abs(z.candidatos[0].proy - OFICIAL.share) < 0.02); check('nunca afirma 100%', z.candidatos[0].prob <= 0.99); check('los dos candidatos suman 100', Math.abs(z.candidatos[0].proy + z.candidatos[1].proy - 100) < 0.002);
  check('nunca borra ni modifica cortes', !sql.some(q => /\b(DELETE|UPDATE|DROP|TRUNCATE)\b/i.test(q)));
  const k = nuevo(C[60]), hoy = new Date().toISOString(); check('avisa si faltan departamentos', cortes.revisar({ ...k, departamentos: k.departamentos.slice(0, 19) }).avisos.some(x => /6 departamentos/.test(x))); check('avisa si faltan distritos', cortes.revisar({ ...k, distritos: k.distritos.slice(0, 900) }).avisos.some(x => /distritos suman/.test(x)));
  check('avisa si el conteo retrocede', (await cortes.guardar(db, { ...k, captured_at: hoy })).avisos.some(x => /retrocedió/.test(x))); check('rechaza basura', [null, 'x', {}, { eleccion: 'ensayo_r2', pct_actas: 'a' }, { ...k, pct_actas: 101 }, { ...k, captured_at: 'ayer' }, { ...k, captured_at: '2099-01-01' }, { ...k, distritos: [], departamentos: [] }, { ...k, eleccion: 'constructor' }, { ...k, eleccion: 'r2_2026' }].every(x => rechaza(() => cortes.revisar(x))));
  const s = cortes.revisar({ ...k, distritos: [...k.distritos, { ubigeo: '1; DROP', votos: { 8: 1 } }, { ubigeo: '010101', votos: { '8"]': 5, 8: -3, 10: 'NaN' } }] }).corte.distritos; check('limpia códigos y votos inválidos', s.length === k.distritos.length + 1 && JSON.stringify(s[s.length - 1].votos) === '{"8":0,"10":0}');
  const h = await cortes.salud(db, 'ensayo_r2', Date.now() + 20 * 6e4); check('la salud alerta si no llegan cortes en 20 minutos', h.estado === 'alerta', h.mensaje); const f = await quipu.proyeccionActual(db, 'r2_2026'); check('elección cerrada: resultado oficial y recorrido', f.cerrada && f.candidatos[0].votos === OFICIAL.keiko && f.history.length === 127);
  console.log(fallas ? `\n❌ ${fallas} pruebas fallaron\n` : '\n✅ Todo pasó\n'); process.exit(fallas ? 1 : 0);
})().catch(e => { console.error('❌', e); process.exit(1); });
