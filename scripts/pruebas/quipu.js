'use strict';
/**
 * Suite de Quipu, segunda vuelta.   node scripts/pruebas/quipu.js
 *   1. Backtest sobre los 127 cortes reales de 2026, contra el resultado OFICIAL y contra el proyector de junio (v2)
 *   2. Paridad con la implementación de referencia en Python
 *   3. Casos extremos y datos corruptos: no debe caerse ni llamar a nadie sin sustento
 */
const path = require('path'), fs = require('fs');
const Quipu = require('../../backend/model/quipu'), base = require('../../backend/data/linea_base/r2_2026.json');
const { leerCortes, OFICIAL } = require('./lib_cortes_r2_2026');
const log = console.log; console.log = () => {}; const { project } = require('../../backend/model/historico/electionNightProjector'); console.log = log;

const cortes = leerCortes(), T = OFICIAL.share, modelo = Quipu.crear(base);
let fallas = 0;
const check = (nombre, ok, det = '') => { if (!ok) fallas++; log(`  ${ok ? '✅' : '❌'} ${nombre}${det ? '  (' + det + ')' : ''}`); };
const media = a => a.reduce((s, x) => s + x, 0) / a.length;

// ── 1. Backtest ──────────────────────────────────────────────────────────────
const est = {}, qp = cortes.map(c => modelo.proyectar(c, est));
console.log = () => {}; const v2 = cortes.map(c => project(c).projected); console.log = log;
log(`\nBACKTEST: ${cortes.length} cortes reales, resultado oficial ${T.toFixed(3)}%\n`);
log('  % actas    n | crudo  | junio: error  IC    dentro | Quipu: error  IC    dentro');
const TR = [[0, 10], [10, 20], [20, 40], [40, 60], [60, 81], [81, 93], [93, 95], [95, 98], [98, 100.1]];
for (const [a, b] of TR) {
  const I = cortes.map((c, i) => i).filter(i => cortes[i].pct_actas > a && cortes[i].pct_actas <= b);
  const suma = (L, k) => L.reduce((s, x) => s + x[k], 0), raw = i => { const c = cortes[i], K = c.keiko_votos + suma(c.ext_breakdown, 'keiko_votos'); return 100 * K / (K + c.sanchez_votos + suma(c.ext_breakdown, 'sanchez_votos')); };
  const f = (e, w, d) => `${e.toFixed(2).padStart(6)}  ±${w.toFixed(2)}  ${(100 * d).toFixed(0).padStart(4)}%`;
  log(`  ${String(a).padStart(3)}-${String(Math.min(b, 100)).padEnd(4)} ${String(I.length).padStart(4)} | ${media(I.map(i => Math.abs(raw(i) - T))).toFixed(2).padStart(5)}  | ` +
    f(media(I.map(i => Math.abs(v2[i].kf_r2_share - T))), media(I.map(i => (v2[i].ci_95.hi - v2[i].ci_95.lo) / 2)), media(I.map(i => +(v2[i].ci_95.lo <= T && T <= v2[i].ci_95.hi)))) + ' | ' +
    f(media(I.map(i => Math.abs(qp[i].m - T))), media(I.map(i => 1.96 * qp[i].sd)), media(I.map(i => +(qp[i].lo <= T && T <= qp[i].hi)))));
}
log('\nACEPTACIÓN');
const err = qp.map(x => Math.abs(x.m - T)), dentro = qp.filter(x => x.lo <= T && T <= x.hi).length;
check('error máximo en toda la noche ≤ 0.60 pp', Math.max(...err) <= 0.6, Math.max(...err).toFixed(2));
check('error medio ≤ 0.15 pp', media(err) <= 0.15, media(err).toFixed(3));
check('el intervalo de 95% contiene el resultado oficial en ≥ 95% de los cortes', dentro / qp.length >= 0.95, `${dentro}/${qp.length}`);
check('nunca llama a Sánchez, que perdió', !qp.some(x => x.llamable && x.m < 50));
check('salto máximo entre cortes ≤ 0.60 pp', Math.max(...qp.slice(1).map((x, i) => Math.abs(x.m - qp[i].m))) <= 0.6, Math.max(...qp.slice(1).map((x, i) => Math.abs(x.m - qp[i].m))).toFixed(2));
check('último corte a ≤ 0.02 pp del oficial', err[err.length - 1] <= 0.02, err[err.length - 1].toFixed(4));
check('Quipu mejora al proyector de junio en error medio', media(err) < media(v2.map(x => Math.abs(x.kf_r2_share - T))), `Quipu ${media(err).toFixed(2)} · v2 ${media(v2.map(x => Math.abs(x.kf_r2_share - T))).toFixed(2)}`);

// ── 2. Paridad ───────────────────────────────────────────────────────────────
log('\nPARIDAD CON PYTHON');
const refPy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'lab', 'quipu', 'data', 'referencia_v32.json'), 'utf8'));
for (const r of ['2021', 'r1']) {
  const M = Quipu.crear(base, { ref: r }), e = {}; let d = 0, mot = 0;
  cortes.forEach((c, i) => { const z = M.proyectar(c, e), q = refPy[r][i]; d = Math.max(d, Math.abs(z.m - q[1]), Math.abs(z.sd - q[2]), Math.abs(z.pw - q[3])); if (z.motivo !== q[4]) mot++; });
  check(`referencia ${r}: diferencia máxima < 1e-6`, d < 1e-6 && mot === 0, `${d.toExponential(1)}, ${mot} motivos distintos`);
}

// ── 3. Casos extremos ────────────────────────────────────────────────────────
log('\nCASOS EXTREMOS');
const fin = cortes[cortes.length - 1], F = Object.fromEntries(fin.district_breakdown.map(d => [d.ubigeo, d]));
/** foto con fracción f(depto) contada de cada distrito, a su resultado final */
const foto = (f, ext = 0) => ({
  district_breakdown: Object.values(F).map(d => { const q = f(d.ubigeo.slice(0, 2), d); return { ubigeo: d.ubigeo, keiko_votos: d.keiko_votos * q, sanchez_votos: d.sanchez_votos * q }; }).filter(d => d.keiko_votos + d.sanchez_votos > 0),
  dept_breakdown: fin.dept_breakdown.map(d => { let a = 0, b = 0; for (const x of Object.values(F)) if (x.ubigeo.slice(0, 2) === d.ubigeo.slice(0, 2)) { const v = x.keiko_votos + x.sanchez_votos; a += v * f(d.ubigeo.slice(0, 2), x); b += v; } return { ubigeo: d.ubigeo, pct_actas: 100 * a / b }; }),
  pais_breakdown: ext ? fin.pais_breakdown.map(p => ({ ubigeo: p.ubigeo, keiko_votos: p.keiko_votos * ext, sanchez_votos: p.sanchez_votos * ext, pct_actas: 100 * ext })) : [],
});
const SUR = new Set(['03', '04', '05', '07', '08', '17', '20', '22']), COSTA = new Set(['14', '24', '10', '13', '12', '19']);
const casos = {
  'exterior 100%, Perú 0%': foto(() => 0, 1),
  'Puno 70%, Lima 5%, resto 3%': foto(d => d === '20' ? 0.7 : d === '14' ? 0.05 : 0.03),
  'solo Puno al 100%': foto(d => +(d === '20')), 'solo Lima al 100%': foto(d => +(d === '14')),
  'todo menos Lima': foto(d => +(d !== '14')), 'solo el sur': foto(d => +SUR.has(d)), 'solo la costa': foto(d => +COSTA.has(d)),
  'solo distritos pro Keiko': foto((d, x) => +(x.keiko_votos > x.sanchez_votos)), 'solo distritos pro Sánchez': foto((d, x) => +(x.keiko_votos < x.sanchez_votos)),
  'un solo distrito': { district_breakdown: [F['200101'] || fin.district_breakdown[0]] },
};
for (const [n, s] of Object.entries(casos)) { const z = modelo.proyectar(s, {}); check(`${n}: intervalo correcto y sin llamar`, z.lo <= T && T <= z.hi && !z.llamable, `${z.m.toFixed(1)} ±${(1.96 * z.sd).toFixed(1)}; ${z.motivo}`); }
const todo = modelo.proyectar(foto(() => 1, 1), {}); check('Perú y exterior al 100%: clava el resultado', Math.abs(todo.m - T) < 0.05, todo.m.toFixed(3));

log('\nDATOS CORRUPTOS');
const c0 = cortes[21], limpio = modelo.proyectar(c0, {}), sano = z => Number.isFinite(z.m) && Number.isFinite(z.sd) && z.sd > 0 && z.m > 0 && z.m < 100;
const cerca = (n, s, tol) => { let z; try { z = modelo.proyectar(s, {}); } catch (e) { return check(n, false, e.message); } check(n, sano(z) && Math.abs(z.m - limpio.m) <= tol, `${z.m.toFixed(2)} vs ${limpio.m.toFixed(2)}`); };
for (const [n, s] of Object.entries({ 'corte vacío': {}, 'corte nulo': null, 'campos con tipo equivocado': { district_breakdown: 'x', dept_breakdown: 7, pais_breakdown: { a: 1 }, province_breakdown: null }, 'elementos basura': { district_breakdown: [null, 1, 'a', {}, { ubigeo: '999999', keiko_votos: 'NaN', sanchez_votos: -5 }] } })) {
  let z, e; try { z = modelo.proyectar(s, {}); } catch (x) { e = x; } check(`${n}: responde sin caerse y sin llamar`, !e && sano(z) && !z.llamable, e ? e.message : `${z.m.toFixed(1)} ±${(1.96 * z.sd).toFixed(1)}`);
}
cerca('distritos duplicados', { ...c0, district_breakdown: [...c0.district_breakdown, ...c0.district_breakdown] }, 0.01);
cerca('distritos en desorden', { ...c0, district_breakdown: [...c0.district_breakdown].reverse() }, 1e-6);
cerca('votos como texto', { ...c0, district_breakdown: c0.district_breakdown.map(d => ({ ...d, keiko_votos: String(d.keiko_votos), sanchez_votos: String(d.sanchez_votos) })) }, 1e-9);
cerca('sin % de actas por departamento', { ...c0, dept_breakdown: c0.dept_breakdown.map(d => ({ ...d, pct_actas: null })) }, 0.6);
{ // La mitad de los distritos llega atrasada y su provincia no: esos votos se cuentan, pero no le cambian su % a ningún distrito (examen AE)
  const con = q => { const c = foto(() => q, 0.1), P = new Map(); for (const d of c.district_breakdown) { const k = d.ubigeo.slice(0, 4) + '00', z = P.get(k) || { ubigeo: k, keiko_votos: 0, sanchez_votos: 0 }; z.keiko_votos += d.keiko_votos; z.sanchez_votos += d.sanchez_votos; P.set(k, z); } return { ...c, province_breakdown: [...P.values()] }; };
  const M = [con(0.1), con(0.2), con(0.3), con(0.4)], va = L => { const e = {}; return L.map(c => modelo.proyectar(c, e)).pop(); }, vivo = M.map((c, k) => (k ? { ...c, district_breakdown: c.district_breakdown.map((d, i) => ((i * 7 + k) % 2 ? M[k - 1].district_breakdown[i] : d)) } : c)), a = va(M), b = va(vivo);
  check('la mitad de los distritos llega atrasada: la proyección casi no se mueve', Math.abs(a.m - b.m) < 0.05 && Math.abs(a.contado - b.contado) < 0.005, `${a.m.toFixed(2)} y ${b.m.toFixed(2)}`); }
cerca('sin distritos de 6 departamentos (falla del bookmarklet)', { ...c0, district_breakdown: c0.district_breakdown.filter(d => d.ubigeo < '190000') }, 0.6);
{ const z = modelo.proyectar({ ...c0, district_breakdown: [] }, {}); check('sin ningún distrito, solo provincias: el margen cubre el resultado y no llama', sano(z) && z.lo <= T && T <= z.hi && !z.llamable, `${z.m.toFixed(2)} ±${(1.96 * z.sd).toFixed(2)}`); }
{ // Sin detalle distrital el modelo pierde precisión: lo exigible es que lo admita y no llame
  const z = modelo.proyectar({ ...c0, district_breakdown: [], province_breakdown: [] }, {}); check('sin distritos ni provincias: ensancha el margen y avisa', z.lo <= T && T <= z.hi && z.sd > 1.5 * limpio.sd && z.motivo === 'faltan los votos por distrito', `${z.m.toFixed(1)} ±${(1.96 * z.sd).toFixed(1)}; ${z.motivo}`);
}
{ const malo = modelo.proyectar({ ...c0, dept_breakdown: c0.dept_breakdown.map(d => d.ubigeo === '140000' ? { ...d, pct_actas: 99 } : d) }, {}); check('% de actas de Lima corrupto (99% en vez de 49%)', Math.abs(malo.m - limpio.m) <= 0.6, `${malo.m.toFixed(2)} vs ${limpio.m.toFixed(2)}`); }
{ const e = {}; cortes.slice(0, 40).forEach(c => modelo.proyectar(c, e)); const a = modelo.proyectar(cortes[39], e), b = modelo.proyectar(cortes[39], JSON.parse(JSON.stringify(e))); check('la memoria entre cortes sobrevive a JSON', Math.abs(a.m - b.m) < 1e-9); }
log(fallas ? `\n❌ ${fallas} pruebas fallaron\n` : '\n✅ Todo pasó\n'); process.exit(fallas ? 1 : 0);
