'use strict';
/** La llamada pública: solo si se sostiene, y no se deshace.  node scripts/pruebas/llamada.js */
const { decidir, REGLA } = require('../../backend/model/llamada'), { factor, rasgos } = require('../../backend/model/confianza'), h = require('../../backend/data/historico/quipu_r2_2026.json'), Q = require('../../backend/model/quipu'), base = require('../../backend/data/linea_base/r2_2026.json'), { cortesConObservadas } = require('../../lab/noches/observadas');
let fallas = 0; const check = (n, ok, d = '') => { if (!ok) fallas++; console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? '  (' + d + ')' : ''}`); }, c = (p, prob, alerta = '', min = p * 6) => ({ t: min * 6e4, p, prob, alerta }), H = REGLA.umbral + 0.004, L = 1 - H;
console.log('\nLA LLAMADA');
check('sin cortes no hay llamada', decidir([]).estado === 'sin_llamar');
check('un solo corte seguro no basta', decidir([c(40, H)]).estado === 'por_confirmar');
check('dos cortes casi iguales tampoco', decidir([c(40, H, '', 0), c(40.3, H, '', 3)]).estado === 'por_confirmar');
{ const d = decidir([c(40, H), c(41, H), c(43, H)]); check('se confirma cuando el conteo avanza y se sostiene', d.estado === 'llamada' && d.lado === 'A' && d.i <= 2); }
check('si a mitad de la confirmación baja, empieza de nuevo', decidir([c(40, H), c(40.5, 0.7), c(42, H)]).estado === 'por_confirmar');
check('con una alerta activa no se llama', decidir([c(40, 0.9999, 'x'), c(45, 0.9999, 'x'), c(50, 0.9999, 'x')]).estado === 'sin_llamar');
check('si cambia de candidato, empieza de nuevo', decidir([c(40, H), c(41.5, L)]).estado === 'por_confirmar');
{ const d = decidir([c(40, L), c(41, L), c(43, L)]); check('sirve igual para el otro candidato', d.estado === 'llamada' && d.lado === 'B'); }
{ const a = [c(40, H), c(41, H), c(43, H)], d = decidir(a), e = decidir([...a, c(50, 0.6), c(60, 0.3)]); check('una vez firme no se mueve, y avisa si queda en duda', e.lado === d.lado && e.i === d.i && !d.en_duda && e.en_duda); }
check('en la cola se confirma por tiempo, aunque casi no entren actas', decidir([c(98, H, '', 0), c(98.05, H, '', 60), c(98.1, H, '', 60 * REGLA.horas + 1)]).estado === 'llamada');
check('con 100% de actas ya no hay nada que esperar', decidir([c(100, H)]).estado === 'llamada');
console.log('\nEL TIPO DE NOCHE'); { const m = Q.crear(base), e = {}, z = cortesConObservadas().map(x => m.proyectar(x, e)), f = z.map(x => factor(rasgos(x))); check('el factor siempre es un número razonable', f.every(x => x >= 0.2 && x <= 1.2), `${Math.min(...f).toFixed(2)} a ${Math.max(...f).toFixed(2)}`); const raro = Q.crear(base).proyectar({ district_breakdown: [{ ubigeo: '200101', keiko_votos: 900, sanchez_votos: 9000 }] }, {}); check('una noche rara recibe menos confianza que una ordenada', factor(rasgos(raro)) > f[40], `${factor(rasgos(raro)).toFixed(2)} contra ${f[40].toFixed(2)}`); }
check('2026: llama a quien ganó, y con las observadas antes que sin ellas', new Date(h.llamada.con_observadas.captured_at) < new Date(h.llamada.sin_observadas.captured_at), `${h.llamada.con_observadas.pct_actas}% y ${h.llamada.sin_observadas.pct_actas}%`);
console.log(fallas ? `\n❌ ${fallas} pruebas fallaron\n` : '\n✅ Todo pasó\n'); process.exit(fallas ? 1 : 0);
