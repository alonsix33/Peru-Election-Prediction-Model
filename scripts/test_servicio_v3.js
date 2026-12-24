'use strict';
/** Prueba el servicio v3 con una base falsa que entrega los cortes reales en orden.  node scripts/test_servicio_v3.js */
const { proyeccionActual, _reiniciar } = require('../backend/services/projectionV3'), { leerCortes, OFICIAL } = require('./lib_cortes_r2_2026');
const cortes = leerCortes().map((c, i) => ({ ...c, id: i + 1, pct_actas: String(c.pct_actas) })); let hasta = 0, sql = [];
const db = { query: async (q, p) => { sql.push(q); const v = cortes.slice(0, hasta); return { rows: p ? v.filter(c => c.id === p[0]) : v.map(({ id, captured_at, pct_actas }) => ({ id, captured_at, pct_actas })) }; } };
let mal = 0; const check = (n, ok, d = '') => { if (!ok) mal++; console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? '  (' + d + ')' : ''}`); };
(async () => {
  console.log('\nSERVICIO V3');
  check('sin cortes responde pre_election', (await proyeccionActual(db)).status === 'pre_election');
  hasta = 20; const [a, b] = await Promise.all([proyeccionActual(db), proyeccionActual(db)]); check('dos pedidos simultáneos dan lo mismo', a.proj_kf_r2_share === b.proj_kf_r2_share && a.history.length === 20, `${a.history.length} cortes`);
  hasta = 60; const vivo = await proyeccionActual(db); _reiniciar(); const frio = await proyeccionActual(db); check('tras un reinicio reconstruye el mismo resultado', vivo.proj_kf_r2_share === frio.proj_kf_r2_share && vivo.ci_95.lo === frio.ci_95.lo, `${vivo.proj_kf_r2_share}`);
  hasta = cortes.length; const f = await proyeccionActual(db); check('cierre coincide con el oficial', Math.abs(f.proj_kf_r2_share - OFICIAL.share) < 0.02 && f.llamable, `${f.proj_kf_r2_share}`);
  check('nunca afirma 100%', f.prob_win_kf <= 99); check('solo hace SELECT', sql.every(q => /^\s*SELECT/i.test(q)));
  console.log(mal ? '\n❌ Falló\n' : '\n✅ Todo pasó\n'); process.exit(mal ? 1 : 0);
})();
