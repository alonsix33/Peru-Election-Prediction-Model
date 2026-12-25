'use strict';
/** La llamada pública: solo si se sostiene, y no se deshace.  node scripts/pruebas/llamada.js */
const { decidir, lectura, REGLA } = require('../../backend/model/llamada'), h = require('../../backend/data/historico/quipu_r2_2026.json');
let fallas = 0; const check = (n, ok, d = '') => { if (!ok) fallas++; console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? '  (' + d + ')' : ''}`); }, c = (p, prob, alerta = '', min = p * 6) => ({ t: min * 6e4, p, prob, alerta }), H = REGLA.umbral + 0.004, L = 1 - H, V = REGLA.avance;
console.log('\nLA LLAMADA');
check('sin cortes no hay llamada', decidir([]).estado === 'sin_llamar');
check('un solo corte seguro no basta', decidir([c(40, H)]).estado === 'por_confirmar');
check('dos cortes casi iguales tampoco', decidir([c(40, H, '', 0), c(40.3, H, '', 3)]).estado === 'por_confirmar');
{ const d = decidir([c(40, H), c(40 + V / 2, H), c(40 + V, H)]); check('se confirma cuando el conteo avanza y se sostiene', d.estado === 'llamada' && d.lado === 'A' && d.i === 2); }
check('si a mitad de la confirmación baja, empieza de nuevo', decidir([c(40, H), c(40 + V / 2, 0.7), c(40 + V, H)]).estado === 'por_confirmar');
check('con una alerta activa no se llama', decidir([c(40, 0.9999, 'x'), c(45, 0.9999, 'x'), c(50, 0.9999, 'x')]).estado === 'sin_llamar');
check('si cambia de candidato, empieza de nuevo', decidir([c(40, H), c(40 + V, L)]).estado === 'por_confirmar');
{ const d = decidir([c(40, L), c(40 + V, L)]); check('sirve igual para el otro candidato', d.estado === 'llamada' && d.lado === 'B'); }
{ const a = [c(40, H), c(40 + V, H)], d = decidir(a), e = decidir([...a, c(50, 0.6), c(60, 0.3)]); check('una vez firme no se mueve, y avisa si queda en duda', e.lado === d.lado && e.i === d.i && !d.en_duda && e.en_duda); }
check('en la cola se confirma por tiempo, aunque casi no entren actas', decidir([c(98, H, '', 0), c(98.05, H, '', 60), c(98.1, H, '', 60 * REGLA.horas + 1)]).estado === 'llamada');
check('un conteo detenido a mitad de camino no confirma nada, aunque pasen horas', decidir([c(45, H, '', 0), c(45, H, '', 300), c(45.1, H, '', 900)]).estado === 'por_confirmar');
check('con 100% de actas ya no hay nada que esperar', decidir([c(100, H)]).estado === 'llamada');
console.log('\nLA LECTURA');
{ const L = q => lectura({ tipo: 'segunda', firmes: [], ...q }); check('sin llamada dice "Sin favorito claro" y no nombra a nadie', ['', 'diferencia dentro del margen', 'faltan los votos por distrito'].every(motivo => { const x = L({ motivo }); return x.titulo === 'Sin favorito claro' && !/Keiko|Sánchez/.test(x.detalle); })); check('si el margen ya no cruza el 50%, no dice que la diferencia es menor que el margen', !/menor que el margen/.test(L({ cruza: false }).detalle)); check('mientras se confirma tampoco nombra a nadie', L({ confirmando: true }).titulo === 'Sin favorito claro'); check('con la llamada firme nombra al ganador', L({ firmes: ['Ana'], pct: 60.25 }).titulo === 'Gana Ana'); check('primera vuelta: uno, y después los dos', lectura({ tipo: 'primera', firmes: ['Ana'] }).titulo === 'Pasa Ana' && lectura({ tipo: 'primera', firmes: ['Ana', 'Beto'] }).titulo === 'Pasan Ana y Beto'); }
check('2026: llama a quien ganó, y con las observadas antes que sin ellas', new Date(h.llamada.con_observadas.captured_at) < new Date(h.llamada.sin_observadas.captured_at), `${h.llamada.con_observadas.pct_actas}% y ${h.llamada.sin_observadas.pct_actas}%`);
console.log(fallas ? `\n❌ ${fallas} pruebas fallaron\n` : '\n✅ Todo pasó\n'); process.exit(fallas ? 1 : 0);
