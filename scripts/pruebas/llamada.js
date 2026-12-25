'use strict';
/** La llamada pública: solo si se sostiene, y no se deshace.  node scripts/pruebas/llamada.js */
const { decidir, REGLA } = require('../../backend/model/llamada'), lectura = require('../../backend/services/lectura'), h = require('../../backend/data/historico/quipu_r2_2026.json');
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
console.log('\nLO QUE LEE EL PÚBLICO');
{ // Nombres inventados: ninguna frase puede depender de quiénes compiten
  const ana = { codigo: '1', nombre: 'Ana Ríos', corto: 'Ríos', votos: 5100, crudo: 48, proy: 50.3, lo: 49 }, beto = { codigo: '2', nombre: 'Beto Paz', corto: 'Paz', votos: 4900, crudo: 52, proy: 49.7, lo: 48 }, S = q => lectura.segunda({ cands: [ana, beto], pct: 60, ...q });
  check('sin llamada dice "Sin favorito claro"', ['', 'faltan los votos por distrito', 'una alerta nueva'].every(alerta => S({ alerta }).titulo === 'Sin favorito claro' && !/undefined|una alerta/.test(S({ alerta }).detalle)));
  check('si van parejos lo dice, y si no van parejos no', /parejos/.test(S({}).detalle) && !/parejos/.test(S({ cands: [{ ...ana, proy: 52, lo: 49 }, beto] }).detalle));
  check('mientras se confirma no anuncia a nadie', S({ cands: [{ ...ana, proy: 53, lo: 51 }, beto] }).titulo === 'Sin favorito claro' && /falta confirmarlo/.test(S({ cands: [{ ...ana, proy: 53, lo: 51 }, beto] }).detalle));
  check('anuncia al ganador y explica por qué ONPE muestra a otro', S({ firme: ana }).titulo === 'Gana Ana Ríos' && /ONPE todavía muestra adelante a Beto Paz/.test(S({ firme: ana }).detalle)); check('si ONPE ya lo muestra adelante, no lo contradice', !/ONPE/.test(S({ firme: ana, cands: [{ ...ana, crudo: 51 }, beto] }).detalle));
  check('la llamada no cambia de nombre aunque la proyección se dé vuelta', S({ cands: [beto, ana], firme: ana }).titulo === 'Gana Ana Ríos'); check('al terminar da los votos de diferencia', S({ termino: true }).titulo === 'Ganó Ana Ríos' && /200 votos/.test(S({ termino: true }).detalle));
  const P = q => lectura.primera(q), eva = { nombre: 'Eva Sol' }; check('primera vuelta: nadie, uno y los dos', P({ pelea: [ana, beto] }).titulo === 'Nadie tiene el pase asegurado' && P({ firmes: [ana], pelea: [beto, eva], empate: true }).detalle === 'Empate técnico por el otro pase: Beto Paz y Eva Sol.' && P({ firmes: [ana, eva] }).titulo === 'Ana Ríos y Eva Sol pasan a la segunda vuelta');
  check('primera vuelta: nunca deja una frase a medias', [{}, { pelea: [ana] }, { firmes: [ana] }, { firmes: [ana], casi: beto }, { casi: ana, pelea: [beto] }, { casi: ana }, { pronto: true }].every(q => { const x = P(q); return x.titulo && x.detalle && !/undefined|null|lo pelean \S+ \S+\.$/.test(x.detalle); }));
}
check('2026: llama a quien ganó, y con las observadas antes que sin ellas', new Date(h.llamada.con_observadas.captured_at) < new Date(h.llamada.sin_observadas.captured_at), `${h.llamada.con_observadas.pct_actas}% y ${h.llamada.sin_observadas.pct_actas}%`);
console.log(fallas ? `\n❌ ${fallas} pruebas fallaron\n` : '\n✅ Todo pasó\n'); process.exit(fallas ? 1 : 0);
