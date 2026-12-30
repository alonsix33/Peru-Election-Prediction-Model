import { useEffect, useRef, useState } from 'react';
import { actas, num, puntos, veces } from '../textos';
import { Dial } from '../resultados/Aguja';
import Puntos from './Puntos';
import VerEnVivo from '../en_vivo/VerEnVivo';
import { PRACTICAS } from './cifras';
import NOCHES from './noches.json';
import Quipu, { conQuipu } from '../Quipu';

/* Cuatro segundas vueltas, contadas con la aguja. Al bajar, la noche avanza.
 * 2026: la noche completa, reconstruida acta por acta (lab/historico). 2011, 2016 y 2021: mediana de 120 repeticiones que pasan por cada cifra publicada
 * (exámenes I3 y E). La de 2011 es la prueba a ciegas: no se usó para construir nada.
 * confirma y anuncio: % de actas desde el que la página habría dicho "Falta confirmar quién gana" (80% de probabilidad, sin alerta) y "Gana".
 * noches.json: [% de actas, conteo, proyección, margen de error, hora], en puntos de diferencia a favor de Keiko. */
const ANOS = [
  { a: '2011', rival: 'Humala', col: '#0e7c86', titulo: 'La elección que Quipu nunca había visto', gano: 'Humala', confirma: 80, anuncio: 82, pasos: [
    [75.3, '5 de junio, 10:07 p. m.', 'Primer reporte: 75% de las actas contadas. En el conteo de ONPE van casi iguales, con 50.1% de los votos para Humala y 49.9% para Keiko. Quipu calcula que Humala ganaría con 3.4 puntos de ventaja.'],
    [82, '5 de junio, cerca de la medianoche', 'Con 82% de las actas contadas, Quipu ya está seguro: habría anunciado que gana Humala. En el conteo de ONPE, Humala llevaba 1.4 puntos de ventaja.'],
    [95.2, '7 de junio, 11:38 a. m.', 'Con 95% de las actas contadas, la ventaja de Humala en el conteo de ONPE llega a 3.2 puntos. Es casi lo mismo que Quipu calculaba desde la primera noche.'],
    [100, '17 de junio: todas las actas contadas', 'Ganó Humala, con 51.4% de los votos contra 48.6% de Keiko: unos 447 mil votos más.']],
    cifra: '0 de 820', sig: 'veces se equivocó de ganador, en las 820 noches que armamos con esta elección.', det: <><p>Las de 2016, 2021 y 2026 nos sirvieron para construir <Quipu />. Esta no: la dejamos aparte, escribimos cuántos errores íbamos a aceptar y recién ahí la abrimos. Es la prueba más parecida a lo que va a pasar en la próxima. Después la repetimos con la versión de hoy, con el mismo resultado.</p><p>De 2011 no conseguimos los votos de cada mesa, solo los de cada distrito. Dentro de cada distrito, repartimos las mesas como en 2021.</p></> },
  { a: '2016', rival: 'Kuczynski', col: '#a8327d', titulo: 'El año en que tocaba esperar', gano: 'Kuczynski', confirma: 94.6, pasos: [
    [36.1, 'Primer reporte: 36% de las actas contadas', 'En el conteo de ONPE va adelante Kuczynski, con 50.6% de los votos contra 49.4% de Keiko. Quipu se inclina un poco hacia Keiko, pero su margen de error todavía es muy grande. Por eso no nombra a nadie.'],
    [69.6, '70% de las actas contadas', 'Quipu ya los ve casi empatados. Como hay más actas contadas, su margen de error bajó a la mitad.'],
    [94.6, '95% de las actas contadas', 'Quipu calcula que ganaría Kuczynski, con 0.24 puntos de ventaja. Es justo lo que pasó al final. Pero la diferencia es tan chica que prefiere esperar.'],
    [100, 'Todas las actas contadas: ganó Kuczynski', 'Ganó con 0.24 puntos de ventaja: unos 41 mil votos, entre más de 17 millones.']],
    cifra: '120 de 120', sig: 'noches armadas con los votos reales de 2016. En todas, Quipu terminó anunciando al ganador correcto.', det: <><p>¿Por qué 120? Porque no se guardó en qué orden llegó cada acta. En la computadora armamos 120 noches posibles: los votos son los mismos, las actas llegan en distinto orden, y en todas el conteo coincide con los reportes que ONPE publicó.</p><p>Casi siempre esperó hasta el final para decirlo, porque la diferencia era mínima.</p></> },
  { a: '2021', rival: 'Castillo', col: '#a3243b', titulo: 'El año en que el conteo dio la vuelta', gano: 'Castillo', confirma: 92.6, pasos: [
    [42, 'Primer reporte: 42% de las actas contadas', 'En el conteo de ONPE va ganando Keiko, con 52.9% de los votos contra 47.1% de Castillo. Parece decidido. Pero Quipu calcula que, cuando lleguen las actas que faltan, Castillo va a pasar adelante por 0.9 puntos.'],
    [78, '78% de las actas contadas', 'La ventaja de Keiko en el conteo de ONPE se achica: 51.3% de los votos contra 48.7%. Están llegando las actas de los lugares donde Castillo tiene más votos.'],
    [93, '93% de las actas contadas', 'Castillo pasa adelante en el conteo de ONPE. Para quien solo vio el primer reporte, fue una sorpresa. Quipu ya lo calculaba desde esa hora.'],
    [100, 'Todas las actas contadas: ganó Castillo', 'Ganó con 0.25 puntos de ventaja: unos 44 mil votos. Quipu recién habría anunciado a Castillo al final del conteo. Antes no estaba seguro.']],
    cifra: '0.6 puntos', sig: 'es lo que se equivocaba Quipu, en promedio, con apenas 42% de las actas contadas. El conteo de ONPE se equivocaba por 6.1.', det: <><table className="trio"><thead><tr><th>Con 42% de las actas</th><th>Quién ganaba</th><th>Por cuánto se equivocaba</th></tr></thead><tbody><tr><th scope="row">Conteo de ONPE</th><td>Keiko, con 5.8 puntos de ventaja</td><td>6.1 puntos</td></tr><tr className="q"><th scope="row">Proyección de <Quipu /></th><td>Castillo, con 0.9 puntos de ventaja</td><td>0.6 puntos</td></tr></tbody></table><p>El promedio sale de 120 noches posibles de esta elección, armadas igual que las de 2016. En las 120, <Quipu /> terminó anunciando al ganador correcto.</p></> },
  { a: '2026', rival: 'Sánchez', col: '#0f6b45', titulo: 'El año en que se adelantó', gano: 'Keiko', confirma: 91.37, anuncio: 95.41, pasos: [
    [4.52, '7 de junio, 7:22 p. m.', 'Con 4.5% de las actas contadas, en el conteo de ONPE va ganando Keiko: 53.4% de los votos contra 46.6% de Sánchez. Quipu calcula que van a quedar casi empatados.'],
    [93.92, '8 de junio, 12:58 p. m.', 'Con 94% de las actas contadas, Sánchez pasa adelante en el conteo de ONPE. Quipu sigue viendo ganadora a Keiko: calcula que al final tendría 0.5 puntos de ventaja.'],
    [95.41, '9 de junio, 1:38 a. m.', 'Con 95% de las actas contadas, Quipu ya está seguro: habría anunciado que gana Keiko. A esa hora, el conteo de ONPE todavía mostraba ganando a Sánchez.'],
    [98.26, '12 de junio, 9:38 a. m.', 'Con 98% de las actas contadas, Keiko pasa adelante en el conteo de ONPE. Quipu lo habría dicho tres días antes.'],
    [100, '29 de junio: todas las actas contadas', 'Ganó Keiko, con 0.27 puntos de ventaja: unos 50 mil votos.']],
    cifra: '3 días antes', sig: 'que el conteo de ONPE, Quipu habría dicho que ganaba Keiko.', det: <><p>De esta elección tenemos la noche completa: 926 actualizaciones de ONPE. En todas, el resultado oficial estuvo dentro del margen de error de <Quipu />.</p><p>Para adelantarse, <Quipu /> también lee las actas observadas: las que tenían algo por revisar. ONPE ya mostraba sus votos, pero todavía no los sumaba.</p></> },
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

function Ano({ y }) {
  const raiz = useRef(null), [{ k, p }, poner] = useState({ k: 0, p: y.pasos[0][0] });
  useEffect(() => {
    let ped = 0; const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mirar = () => {
      ped = 0; const s = raiz.current; if (!s) return; const r = s.getBoundingClientRect(), es = s.querySelector('.escena').getBoundingClientRect(), A = [...s.querySelectorAll('article')], P = A.map(x => +x.dataset.p), T = A.map(x => x.getBoundingClientRect().top);
      const linea = es.left > r.left + 40 ? innerHeight * 0.45 : es.bottom + (innerHeight - es.bottom) * 0.42; let j = -1; T.forEach((t, i) => { if (t <= linea) j = i; });   // la línea donde se está leyendo
      let q = P[Math.max(j, 0)]; if (j >= 0 && j < P.length - 1 && !quieto) { const f = (linea - T[j]) / (T[j + 1] - T[j]), g = Math.max(0, Math.min(1, (f - 0.5) / 0.5)); q = P[j] + (P[j + 1] - P[j]) * g * g * (3 - 2 * g); }
      const n = Math.max(j, 0); poner(x => (x.k === n && x.p === q ? x : { k: n, p: q }));
    };
    const pedir = () => { if (!ped) ped = requestAnimationFrame(mirar); }; pedir(); addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
    return () => { cancelAnimationFrame(ped); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); };
  }, []);
  const [, c, g, me] = enPunto(NOCHES[y.a].filas, p), fin = p >= 100, anuncia = y.anuncio && p >= y.anuncio, sd = fin ? 0 : me / 1.96, z = { g, sd, cr: c, fin, esc: Math.max(2, Math.abs(c) * 1.12, Math.abs(g) + 2.2 * sd) };
  const di = v => (Math.abs(v) < 0.005 ? 'Empate' : <>{v > 0 ? 'Keiko' : y.rival}<em>{puntos(v)} de ventaja</em></>), art = i => ({ className: i === k ? 'va' : undefined });
  return (
    <section className="ano" ref={raiz}>
      <div className="escena"><p className="tit"><b>{y.a}</b><span>Keiko contra {y.rival}</span></p><div className="aguja"><Dial z={z} izq={{ nombre: y.rival, color: y.col }} der={{ nombre: 'Keiko', color: '#ea6a14' }} etiqueta={`Aguja de ${y.a}`} /></div>
        <p className="dicho"><b className={fin || anuncia ? 'si' : undefined}>{fin ? `Ganó ${y.gano}` : anuncia ? `Gana ${y.gano}` : p >= y.confirma ? 'Falta confirmar quién gana' : 'Sin favorito claro'}</b><span>{actas(p)} de actas contadas</span><span className="o"><small><i />Conteo de ONPE</small>{di(c)}</span><span className="q"><small>Proyección de <Quipu /></small>{di(g)}</span></p></div>
      <div className="pasos"><h2>{y.titulo}</h2>{y.pasos.map(([q, t, x], i) => <article key={q} data-p={q} {...art(i)}><h3>{t}</h3><p>{conQuipu(x)}</p></article>)}<article className={`logro${k === y.pasos.length ? ' va' : ''}`} data-p="100"><p className="cifra">{y.cifra}</p><p className="sig">{conQuipu(y.sig)}</p><div className="det">{y.det}</div></article></div>
    </section>
  );
}
export default function Pruebas() {
  return (
    <><section className="lectura si"><h1>Cuatro elecciones, cuatro aciertos</h1><p><Quipu /> es el cálculo detrás de esta página. Le mostramos los conteos de 2011, 2016, 2021 y 2026 de a pocos, como si fuera esa misma noche. Esto es lo que habría dicho.</p></section>
      <section className="cap"><h2>Las tres últimas se decidieron por casi nada</h2><p>En 2016, 2021 y 2026, de cada 1,000 votos, 501 fueron para quien ganó y 499 para quien perdió. Pasó las tres veces.</p><Mil /><p className="pie">Esas dos bolitas azules son toda la diferencia: 2 votos de cada 1,000.</p></section>
      <section className="cap"><h2>Cómo leer la aguja</h2><p><b className="az">La aguja azul</b> es lo que <Quipu /> calcula que va a pasar al final. <b className="on"><i />El círculo</b> es lo que ONPE lleva contado hasta ese momento. La sombra azul es el margen de error: hasta dónde podría moverse la aguja.</p><p>Los números son puntos de diferencia. Si uno saca 52% de los votos y el otro 48%, la diferencia es de 4 puntos.</p><p>Las actas son las hojas donde cada mesa anota sus votos. ONPE las va sumando de a pocos durante la noche.</p><p>Sigue bajando para ver cómo avanzó cada conteo.</p></section>
      {ANOS.map(y => <Ano key={y.a} y={y} />)}
      <section className="cap"><h2>¿Y si fue suerte?</h2><p>Cuatro elecciones son pocas para confiar en alguien. Por eso pusimos a <Quipu /> a practicar miles de veces en la computadora, de dos maneras.</p>
        <h3>Primero, con votos reales</h3><p>Hicimos {num(PRACTICAS.reales.noches, 0)} prácticas con los votos de las segundas vueltas de 2011, 2016, 2021 y 2026. En cada una las actas llegan en otro orden, y en muchas cambiamos también quién ganaba, para ver si <Quipu /> se daba cuenta. Se equivocó de ganador en {PRACTICAS.reales.fallas}. Los votos oficiales no se tocan.</p>
        <h3>Después, con elecciones inventadas</h3><p>Inventamos {num(PRACTICAS.noches, 0)} elecciones: {num(PRACTICAS.segunda.noches, 0)} segundas vueltas y {num(PRACTICAS.primera.noches, 0)} primeras vueltas, con hasta 38 candidatos. Cada una tiene otros candidatos, otro resultado y otro orden de llegada. Ninguna se repite.</p><Puntos /><VerEnVivo />
        <h3>Cuándo se equivoca en segunda vuelta</h3><p>Falló {veces(PRACTICAS.segunda.fallas)} de {num(PRACTICAS.segunda.noches, 0)}. En todas había alguien que no estuvo en la segunda vuelta anterior. Cuando los dos ya se habían enfrentado, no falló en ninguna de {num(PRACTICAS.segunda.mismosRivales, 0)}.</p>
        <h3>Cuándo se equivoca en primera vuelta</h3><p>Falló {veces(PRACTICAS.primera.fallas)} de {num(PRACTICAS.primera.noches, 0)}. Fue en una noche en que, a propósito, también le malogramos la lectura de los datos.</p><p>Lo más difícil es un candidato con toda su fuerza en lugares que se cuentan al final: casi no aparece durante la noche y sube de golpe. Por eso inventamos {num(PRACTICAS.primera.disparados, 0)} elecciones con uno así. No se equivocó en ninguna.</p>
        <h3>¿Se cumple la probabilidad que muestra?</h3><p>Sí, y suele quedarse corta. Cuando <Quipu /> le daba a alguien entre {PRACTICAS.probabilidad.de}% y {PRACTICAS.probabilidad.a}% de probabilidad de ganar, terminó ganando {PRACTICAS.probabilidad.gano} de cada 100 veces.</p></section>
      <section className="cap"><h2>Cómo lo hace</h2><ol className="como"><li><b>Mira cada distrito por separado.</b> El promedio del país no sirve cuando faltan lugares enteros.</li><li><b>Busca los que se le parecen.</b> Sabe cuáles son por cómo votaron en la elección anterior. Si ya llegaron votos de unos, calcula cómo van a votar los otros.</li><li><b>Dice qué tan seguro está.</b> Solo nombra a un ganador cuando está casi totalmente seguro: más de 99 de cada 100.</li></ol>
        <div className="hito"><p className="cifra">1,168</p><p className="sig">distritos no tenían ni un voto contado el 7 de junio de 2026, a las 9:42 p. m.</p><p><Quipu /> ya calculaba cómo iban a votar. En la mitad de esos distritos quedó a menos de 2 puntos del resultado, y en casi 9 de cada 10, a menos de 5. Estos son los seis más grandes:</p>
          <table className="dist"><thead><tr><th>% de votos para Keiko</th><th><Quipu /> calculó</th><th>Terminó en</th></tr></thead><tbody>{LUGARES.map(([n, q, f]) => <tr key={n}><th scope="row">{n}</th><td className="q">{num(q)}%</td><td>{num(f)}%</td></tr>)}</tbody></table></div></section>
      <section className="cap"><h2>Lo que todavía falta</h2><p>Todo esto lo calculamos después de cada elección. <Quipu /> todavía no ha trabajado en vivo: eso llega con la próxima.</p><p>Y si vuelven a quedar casi empatados, va a esperar casi hasta el final para decir quién gana. Preferimos demorar antes que equivocarnos.</p><a className="final" href="#">Ir a los resultados</a></section>
      <footer>Votos oficiales de ONPE y JNE. Página independiente, hecha por Alonso Ternero con Claude.</footer></>
  );
}
