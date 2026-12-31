import { useEffect, useRef, useState } from 'react';
import { actas, num, puntos } from '../textos';
import { Dial } from '../resultados/Aguja';
import Puntos from './Puntos';
import VerEnVivo from '../en_vivo/VerEnVivo';
import { PRACTICAS } from './cifras';
import NOCHES from './noches.json';
import Quipu, { conQuipu } from '../Quipu';

/* Cuatro segundas vueltas en un solo lugar: se elige el año y la noche avanza ahí mismo. La página entera se lee en unas tres pantallas de
 * celular: lo que no hace falta para entender la historia va plegado al final.
 * 2026: la noche completa, reconstruida acta por acta (lab/historico). 2011, 2016 y 2021: mediana de 120 repeticiones que pasan por cada cifra publicada
 * (exámenes I3 y E). La de 2011 es la prueba a ciegas: no se usó para construir nada.
 * confirma y anuncio: % de actas desde el que la página habría dicho "Falta confirmar quién gana" (80% de probabilidad, sin alerta) y "Gana".
 * noches.json: [% de actas, conteo, proyección, margen de error, hora], en puntos de diferencia a favor de Keiko. */
const ANOS = [
  { a: '2026', rival: 'Sánchez', col: '#0f6b45', titulo: 'El año en que se adelantó', gano: 'Keiko', confirma: 91.37, anuncio: 95.41, pasos: [
    [4.52, '7 de junio, 7:22 p. m.', 'ONPE muestra ganando a Keiko por 6.6 puntos. Quipu calcula que van a quedar casi empatados.'],
    [93.92, '8 de junio, 12:58 p. m.', 'Sánchez pasa adelante en el conteo de ONPE. Quipu sigue viendo ganadora a Keiko.'],
    [95.41, '9 de junio, 1:38 a. m.', 'Quipu ya está seguro: habría anunciado a Keiko. ONPE todavía mostraba ganando a Sánchez.'],
    [100, '29 de junio: ganó por unos 50 mil votos']],
    cifra: '3 días antes', sig: 'que el conteo de ONPE, Quipu habría dicho que ganaba Keiko.' },
  { a: '2021', rival: 'Castillo', col: '#a3243b', titulo: 'El año en que el conteo dio la vuelta', gano: 'Castillo', confirma: 92.6, pasos: [
    [42, 'Primer reporte', 'ONPE muestra ganando a Keiko por 5.8 puntos. Parece decidido, pero Quipu calcula que Castillo va a pasar adelante.'],
    [78, 'Más tarde', 'La ventaja de Keiko en el conteo de ONPE se achica: llegan las actas de donde Castillo es más fuerte.'],
    [93, 'Casi al final', 'Castillo pasa adelante en el conteo de ONPE. Quipu lo calculaba desde el primer reporte.'],
    [100, 'Todo contado: ganó por unos 44 mil votos']],
    cifra: '0.6 puntos', sig: 'de error tenía Quipu, en promedio, con apenas 42% de las actas contadas. El conteo de ONPE tenía 6.1.' },
  { a: '2016', rival: 'Kuczynski', col: '#a8327d', titulo: 'El año en que tocaba esperar', gano: 'Kuczynski', confirma: 94.6, pasos: [
    [36.1, 'Primer reporte', 'ONPE muestra ganando a Kuczynski. Quipu se inclina un poco por Keiko, pero su margen de error es enorme. No nombra a nadie.'],
    [69.6, 'Más tarde', 'Quipu ya los ve casi empatados, y su margen de error bajó a la mitad.'],
    [94.6, 'Casi al final', 'Quipu calcula que ganaría Kuczynski, por 0.24 puntos. Es justo lo que pasó, pero con tan poca diferencia prefiere esperar.'],
    [100, 'Todo contado: ganó por unos 41 mil votos']],
    cifra: '120 de 120', sig: 'veces acertó quién ganó, al volver a contar esta elección con las actas en otro orden.' },
  { a: '2011', rival: 'Humala', col: '#0e7c86', titulo: 'La elección que Quipu nunca había visto', gano: 'Humala', confirma: 80, anuncio: 82, pasos: [
    [75.3, '5 de junio, 10:07 p. m.', 'ONPE los muestra casi iguales. Quipu calcula que Humala ganaría por 3.4 puntos.'],
    [82, 'Cerca de la medianoche', 'Quipu ya está seguro: habría anunciado que gana Humala.'],
    [95.2, '7 de junio, 11:38 a. m.', 'La ventaja de Humala en el conteo de ONPE llega a 3.2 puntos: casi lo mismo que Quipu calculaba la primera noche.'],
    [100, '17 de junio: ganó por unos 447 mil votos']],
    cifra: 'Ningún error', sig: 'en las 820 veces que volvimos a contar esta elección. Y es la única que no usamos para construir Quipu.' },
];
/* 7 de junio de 2026, 9:42 p. m., 51.2% de actas: distritos del Perú sin un solo voto contado, los seis con más votos (lab/noches/completa.js ceros) */
const LUGARES = [['Pariñas, Piura', 52.0, 50.4], ['Virú, La Libertad', 46.1, 45.5], ['San Antonio, Huarochirí', 47.4, 46.9], ['Pangoa, Junín', 43.1, 39.4], ['Pichanaqui, Junín', 44.7, 42.8], ['Sechura, Piura', 59.7, 52.5]];

function Mil() {
  const F = 20, D = 7, MEDIO = [489, 490], en = i => [(Math.floor(i / F) + 0.5) * D, (i % F + 0.5) * D]; let pierde = '', gana = '', n = 0;
  for (let i = 0; i < 1000; i++) { if (MEDIO.includes(i)) continue; const q = `M${en(i).join(' ')}h.01`; if (n++ < 499) pierde += q; else gana += q; }
  return <figure className="mil"><svg viewBox={`0 0 ${50 * D} ${F * D}`} role="img" aria-label="Mil bolitas: 501 para quien ganó y 499 para quien perdió"><path d={pierde} className="pe" /><path d={gana} className="ga" />{MEDIO.map(i => <circle key={i} cx={en(i)[0]} cy={en(i)[1]} r="4.4" />)}</svg><figcaption><span>499 para quien perdió</span><span>501 para quien ganó</span></figcaption></figure>;
}
/** Valores de una noche en cualquier % de actas */
function enPunto(F, p) { let j = F.findIndex(f => f[0] >= p); if (j < 0) j = F.length - 1; if (j === 0 || F[j][0] === p) return F[j]; const a = F[j - 1], b = F[j], w = (p - a[0]) / (b[0] - a[0]); return [p, ...[1, 2, 3].map(k => a[k] + (b[k] - a[k]) * w)]; }
/** Va de un % de actas a otro pasando por todo lo que hubo en medio: se ve avanzar la noche, no un salto. */
function useAvance(meta) {
  const [p, poner] = useState(meta), va = useRef(meta);
  useEffect(() => {
    const a = va.current; if (a === meta) return undefined; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { va.current = meta; poner(meta); return undefined; }
    let ped; const t0 = performance.now(), paso = t => { const x = Math.min(1, Math.max(0, (t - t0) / 1100)); va.current = x < 1 ? a + (meta - a) * x * x * (3 - 2 * x) : meta; poner(va.current); if (x < 1) ped = requestAnimationFrame(paso); };
    ped = requestAnimationFrame(paso); return () => cancelAnimationFrame(ped);
  }, [meta]);
  return p;
}
/** Una elección: la aguja y lo que se sabía en cada momento. Todos los pasos ocupan el mismo lugar, así nada se mueve al avanzar. */
function Noche({ y, k, ir, sigue }) {
  const p = useAvance(y.pasos[k][0]), ult = k === y.pasos.length - 1, [, c, g, me] = enPunto(NOCHES[y.a].filas, p), fin = p >= 100, anuncia = y.anuncio && p >= y.anuncio, sd = fin ? 0 : me / 1.96, z = { g, sd, cr: c, fin, esc: Math.max(2, Math.abs(c) * 1.12, Math.abs(g) + 2.2 * sd) };
  const di = v => (Math.abs(v) < 0.005 ? 'Empate' : <>{v > 0 ? 'Keiko' : y.rival}<em>{puntos(v)} de ventaja</em></>);
  return (
    <>
      <div className="n-aguja"><div className="aguja"><Dial z={z} izq={{ nombre: y.rival, color: y.col }} der={{ nombre: 'Keiko', color: '#ea6a14' }} etiqueta={`Aguja de ${y.a}: Keiko contra ${y.rival}`} /></div>
        <p className="dicho"><b className={fin || anuncia ? 'si' : undefined}>{fin ? `Ganó ${y.gano}` : anuncia ? `Gana ${y.gano}` : p >= y.confirma ? 'Falta confirmar quién gana' : 'Sin favorito claro'}</b><span>{actas(p)} de actas</span><span className="o"><small><i />Conteo de ONPE</small>{di(c)}</span><span className="q"><small>Proyección de <Quipu /></small>{di(g)}</span></p></div>
      <div className="n-texto"><h2>{conQuipu(y.titulo)}</h2>
        <ol className="n-tramos">{y.pasos.map(([q, t], i) => <li key={q}><button type="button" aria-label={`Momento ${i + 1} de ${y.pasos.length}: ${t}`} aria-current={i === k ? 'step' : undefined} className={i <= k ? 'ya' : undefined} onClick={() => ir(i)} /></li>)}</ol>
        <div className="n-pasos" aria-live="polite">{y.pasos.map(([q, t, x], i) => <article key={q} className={i === k ? 'va' : undefined} aria-hidden={i !== k}><h3>{t}</h3>{x ? <p>{conQuipu(x)}</p> : <p className="n-cifra"><b>{y.cifra}</b>{conQuipu(y.sig)}</p>}</article>)}</div>
        <button type="button" className="n-sigue" onClick={sigue.va}>{ult ? sigue.texto : 'Siguiente'}</button></div>
    </>);
}
function Noches() {
  const [i, elegir] = useState(0), [k, ir] = useState(0), y = ANOS[i], otro = ANOS[(i + 1) % ANOS.length], ver = n => { elegir(n); ir(0); };
  return (
    <section className="noches"><div className="n-anos" role="group" aria-label="Elige una elección">{ANOS.map((x, n) => <button type="button" key={x.a} aria-pressed={n === i} onClick={() => ver(n)}>{x.a}</button>)}</div>
      <Noche key={y.a} y={y} k={k} ir={ir} sigue={{ texto: i === ANOS.length - 1 ? 'Volver a 2026' : `Ver ${otro.a}`, va: () => (k < y.pasos.length - 1 ? ir(k + 1) : ver((i + 1) % ANOS.length)) }} /></section>);
}
const { reales: RE, primera: P1, extremas: EX, probabilidad: PB } = PRACTICAS;
const SABER = [
  /* Cada dato tiene su prueba, con la hora en que se escribió: docs/historico/README.md, "Qué dijo la primera versión, en vivo" */
  ['¿Ya trabajó en una noche de verdad?', <><p><b>Sí, su primera versión.</b> El 7 de junio de 2026 siguió el conteo en vivo. A la mañana siguiente, con 92% de las actas contadas, dijo que ganaba Keiko con 50.1% de los votos. Terminó con 50.13%.</p><p>El 10 de junio, Sánchez iba adelante en el conteo de ONPE. Esa mañana calculó que Keiko lo pasaría con 98.1% de las actas. Lo pasó esa misma noche, con 98.2%.</p><p>No fue perfecta: la fuimos corrigiendo en el camino. Con lo que aprendimos hicimos <Quipu />, la versión que ves aquí, y la probamos más de {num(Math.floor((RE.noches + PRACTICAS.noches + EX.noches) / 1000) * 1000, 0)} veces. En la próxima elección va a trabajar en vivo por primera vez.</p></>],
  ['¿Cómo se lee la aguja?', <><p><b className="az">La aguja azul</b> es lo que <Quipu /> calcula que va a pasar al final. <b className="on"><i />El círculo</b> es lo que ONPE lleva contado. La sombra azul es el margen de error: hasta dónde podría moverse la aguja.</p><p>Los números son puntos de diferencia. Si uno saca 52% de los votos y el otro 48%, la diferencia es de 4 puntos.</p></>],
  ['¿Cómo lo hace?', <><ol className="como"><li><b>Mira cada distrito por separado.</b> El promedio del país no sirve cuando faltan lugares enteros.</li><li><b>Busca los que se le parecen.</b> Sabe cuáles son por cómo votaron en la elección anterior. Si ya llegaron votos de unos, calcula cómo van a votar los otros.</li><li><b>Dice qué tan seguro está.</b> Solo nombra a un ganador cuando está casi totalmente seguro: más de 99 de cada 100.</li></ol></>],
  ['¿Y donde no ha llegado ni un voto?', <><p>El 7 de junio de 2026, a las 9:42 p. m., había 1,168 distritos sin un solo voto contado. <Quipu /> ya calculaba cómo iban a votar. En la mitad de ellos quedó a menos de 2 puntos del resultado, y en casi 9 de cada 10, a menos de 5. Estos son los seis más grandes:</p><table className="dist"><thead><tr><th>% de votos para Keiko</th><th><Quipu /> calculó</th><th>Terminó en</th></tr></thead><tbody>{LUGARES.map(([n, q, f]) => <tr key={n}><th scope="row">{n}</th><td className="q">{num(q)}%</td><td>{num(f)}%</td></tr>)}</tbody></table></>],
  ['¿Cuándo se equivoca?', <><p><b>Con votos reales, {RE.fallas} de {num(RE.noches, 0)}.</b> En los {RE.fallas} errores había partido de una segunda vuelta con otro rival. Por eso, cuando cambia un rival, ahora parte solo de la primera vuelta de ese mismo año.</p><p><b>Con elecciones inventadas, {PRACTICAS.fallas} de {num(PRACTICAS.noches, 0)}.</b> Uno fue en una segunda vuelta que terminó casi en empate. El otro, en una primera vuelta en que a propósito le malogramos la lectura de los datos. En {num(P1.disparados, 0)} había un candidato que casi no aparece en toda la noche y sube de golpe al final: en ninguna se equivocó.</p><p><b>Con segundas vueltas casi imposibles, {EX.fallas} de {num(EX.noches, 0)}.</b> Casi todas terminan con menos de medio punto de diferencia, y en la mayoría pasa algo que casi nunca pasa: una región que cambia de lado, datos que llegan mal, votos anulados. En {EX.anuladas} de esos errores, al final se anularon votos o se cerró sin contar los de ánforas quemadas. Eso nadie lo puede saber antes.</p></>],
  ['¿Se cumple la probabilidad que muestra?', <p>Sí, y suele quedarse corta. Cuando <Quipu /> le daba a alguien entre {PB.de}% y {PB.a}% de probabilidad de ganar, terminó ganando {PB.gano} de cada 100 veces.</p>],
  ['¿Por qué es tan difícil?', <><p>Porque las tres últimas se decidieron por casi nada. En 2016, 2021 y 2026, de cada 1,000 votos, 501 fueron para quien ganó y 499 para quien perdió.</p><Mil /><p className="pie">Esas dos bolitas azules son toda la diferencia.</p></>],
  ['¿Cómo armaron estas noches?', <><p>De 2026 tenemos la noche completa: 926 actualizaciones de ONPE. En todas, el resultado oficial estuvo dentro del margen de error de <Quipu />. Para adelantarse también lee las actas observadas: ONPE ya mostraba sus votos, pero todavía no los sumaba.</p><p>De 2016 y 2021 no se guardó en qué orden llegó cada acta. Por eso armamos 120 noches posibles de cada una, con los votos reales y pasando por cada reporte que ONPE publicó.</p><p>La de 2011 la dejamos aparte: escribimos cuántos errores íbamos a aceptar y recién ahí la abrimos. Es la prueba más parecida a una elección nueva. Solo conseguimos sus votos por distrito, no por mesa.</p></>],
];
export default function Pruebas() {
  return (
    <><section className="lectura si"><h1>Cuatro elecciones, cuatro aciertos</h1><p>Le mostramos a <Quipu /> los conteos de a pocos, como si fuera esa misma noche. Esto es lo que habría dicho.</p></section>
      <Noches />
      <section className="suerte"><h2>¿Y si fue suerte?</h2><p>Por eso lo pusimos a practicar miles de veces en la computadora.</p>
        <div className="s-dos"><div><h3>Con votos reales</h3><p>Volvimos a contar esas elecciones {num(RE.noches, 0)} veces, siempre con las actas en otro orden.</p><Puntos de={RE} que="un conteo" /></div>
          <div><h3>Con elecciones inventadas</h3><p>Además inventamos {num(PRACTICAS.noches, 0)}, con otros candidatos y otros resultados.</p><Puntos de={PRACTICAS} que="una elección" /></div></div><VerEnVivo /></section>
      <section className="saber"><h2>Para saber más</h2>{SABER.map(([q, r]) => <details key={q}><summary>{q}</summary><div>{r}</div></details>)}</section>
      <footer>Votos oficiales de ONPE y JNE. Página independiente, hecha por Alonso Ternero con Claude.</footer></>
  );
}
