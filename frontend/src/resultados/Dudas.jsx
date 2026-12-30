import { Errores } from '../pruebas/Puntos';
import { PRACTICAS } from '../pruebas/cifras';
import Quipu from '../Quipu';
import { num } from '../textos';

export default function Dudas({ e }) {
  const dos = e.v === 2, L = [
    ['¿Qué es la proyección?', <><p>Es nuestro cálculo de cómo va a terminar la elección. Se llama <Quipu />.</p><p>ONPE cuenta las actas poco a poco. Mientras tanto, <Quipu /> mira los distritos que ya tienen votos y calcula cómo van a votar los que se les parecen. Sabe cuáles se parecen por cómo votaron en la elección anterior.</p><p>Lo que ONPE ya contó no se toca: solo se calcula lo que falta.</p></>],
    ['¿Qué es el margen de error?', <><p>Es cuánto puede subir o bajar la proyección. Si decimos que alguien va a sacar 50% de los votos, con un margen de error de 1 punto, lo más probable es que termine entre 49% y 51%.</p>{dos && <p>Con la ventaja es igual. Si alguien va adelante con 2 puntos de ventaja y el margen de error es de 3, todavía puede ganar el otro.</p>}<p>Al inicio es grande, porque faltan muchos votos. Conforme se cuentan más actas, el margen de error disminuye.</p></>],
    [`¿Qué es la probabilidad de ${dos ? 'ganar' : 'pasar'}?`, <><p>Es qué tan seguro está <Quipu />. Si dice 80%, en 10 noches como esta ese candidato {dos ? 'ganaría' : 'pasaría'} en 8 y en 2 no.</p><p>No es el porcentaje de votos. Alguien puede tener 95% de probabilidad de {dos ? 'ganar y hacerlo' : 'pasar y lograrlo'} por muy poca diferencia.</p><p>Al inicio de la noche no la mostramos, porque con tan pocos votos no significa nada.</p></>],
    ['¿Por qué el conteo cambia durante la noche?', <><p>Porque las actas llegan a ONPE en distintos momentos, desde todo el Perú y el extranjero, y en cada lugar los candidatos tienen más o menos apoyo.</p><p>Si primero llegan muchas actas de donde un candidato es más fuerte, aparece adelante. Cuando llegan las demás, la diferencia cambia. Los votos ya estaban puestos desde que cerraron las mesas: lo que cambia es el orden en que se cuentan.</p></>],
    ...(e.porContar ? [['¿Cómo saben cuántos votos quedan?', <><p>ONPE dice cuántas actas faltan, pero no cuántos votos traen. Eso lo calculamos con los votos que hubo en cada lugar en la elección anterior y con lo que ya se contó hoy.</p><p>Por eso son números aproximados, y se van ajustando conforme llegan las actas.</p></>]] : []),
    [dos ? '¿Cuándo sabemos quién ganó?' : '¿Cuándo sabemos quién pasa?', <><p>Cuando <Quipu /> está casi totalmente seguro: más de 99 de cada 100, y se mantiene así mientras siguen llegando actas.</p>{dos ? <p>Si lees "Sin favorito claro", todavía puede ganar cualquiera de los dos. Si lees "Falta confirmar quién gana", uno ya tiene 80% de probabilidad o más, pero preferimos esperar.</p> : <p>Si lees "Empate técnico", la diferencia entre ellos es menor que el margen de error: puede pasar cualquiera.</p>}</>],
    ['¿Se pueden equivocar?', <><p>Sí, pero pasa muy poco. Lo medimos de dos maneras.</p>
      <div className="errores"><h3>Con votos reales</h3><p>Volvimos a contar las segundas vueltas de 2011, 2016, 2021 y 2026, {num(PRACTICAS.reales.noches, 0)} veces en total. Cada vez, las actas llegan en otro orden.</p><Errores de={PRACTICAS.reales} /></div>
      <div className="errores"><h3>Con elecciones inventadas</h3><p>Además inventamos {num(PRACTICAS.noches, 0)} elecciones distintas, con otros candidatos y otros resultados, y las contamos de a pocos, como en una noche de verdad.</p><Errores de={PRACTICAS} /></div>
      <p><a href="#pruebas">Ver nuestras pruebas</a></p></>],
    ['¿De dónde salen los datos?', <><p>Del conteo oficial de ONPE. Esta página es independiente y no pertenece a ONPE.</p><p>Los porcentajes son de los votos válidos, igual que los de ONPE: no cuentan los votos en blanco ni los nulos.</p></>],
  ];
  return <><h2>Cómo se calcula</h2>{L.map(([q, a]) => <details key={q}><summary>{q}</summary><div>{a}</div></details>)}</>;
}
