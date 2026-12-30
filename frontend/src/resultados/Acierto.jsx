import Quipu, { conQuipu } from '../Quipu';
import { actas, num, puntos } from '../textos';

/** Con el conteo terminado: ¿se cumplió lo que dijimos, y qué tan lejos estaba cada número del resultado? */
export default function Acierto({ e }) {
  const T = e.hist, real = k => (e.cands.find(c => c.codigo === k) || {}).crudo, con = p => (p >= 99.95 ? 'todas las actas contadas' : `${actas(p)} de las actas contadas`), an = e.enVivo; if (T.length < 3) return null;
  const lejos = (s, q) => { if (e.v === 2) return Math.abs((q === 'cr' ? s.cr : s.g) - e.g); const L = e.cands.filter(c => s.de[c.codigo]); return L.reduce((t, c) => t + Math.abs(s.de[c.codigo][q === 'cr' ? 'crudo' : 'proy'] - real(c.codigo)), 0) / L.length; };
  const F = [...new Set([10, 25, 50, 75, 90].map(p => T.reduce((m, s) => (Math.abs(s.p - p) < Math.abs(m.p - p) ? s : m))))].filter(s => s.p < 99).map(s => ({ p: s.p, o: lejos(s, 'cr'), q: lejos(s, 'm') })), mx = Math.max(...F.flatMap(f => [f.o, f.q]), 0.01);
  let dice, mas = [];
  if (e.v === 2) {
    const c = e.llamada.find(x => x.firme), g = c && (c.codigo === e.A.codigo ? e.A : e.B);
    if (!c) { dice = 'Quipu esperó hasta el final para decir quién ganaba.'; mas = [`La diferencia fue de solo ${puntos(e.g)}.`]; }
    else if (c.codigo !== e.gana) dice = `No. ${an ? 'Anunció' : 'Habría anunciado'} a ${g.nombre}, y no ganó.`;
    else { dice = `Sí. ${an ? 'Anunció' : 'Habría anunciado'} a ${g.nombre} con ${con(c.pct_actas)}.`; mas = [`Hasta entonces no ${an ? 'nombró' : 'habría nombrado'} a nadie${Math.abs(e.g) < 1 ? `, porque la diferencia final fue de solo ${puntos(e.g)}` : ''}.`]; }
  } else {
    const [a, b, tercero] = e.cands, [ca, cb] = [a, b].map(k => e.llamada.find(x => x.firme && x.codigo === k.codigo)), malas = e.llamada.filter(x => x.firme && x.codigo !== a.codigo && x.codigo !== b.codigo);
    const segundo = (s, f) => Object.values(s.de).sort((p, w) => w[f] - p[f] || w.proy - p.proy).findIndex(x => x.codigo === b.codigo) <= 1, desde = f => { let j = T.length; while (j > 0 && T[j - 1].de[b.codigo] && segundo(T[j - 1], f)) j--; return T[Math.min(j, T.length - 1)].p; }, dif = b.crudo - tercero.crudo;
    if (malas.length) dice = `No del todo. ${an ? 'Anunció' : 'Habría anunciado'} a ${malas.map(x => e.corto(x.codigo)).join(' y ')}, y no pasó.`;
    else {
      dice = `Sí. ${a.nombre} y ${b.nombre} son los dos que ${an ? 'anunció' : 'habría anunciado'}.`;
      mas = [`${ca ? `A ${a.corto}, con ${con(ca.pct_actas)}.` : ''} ${cb ? `A ${b.corto}, ${cb.pct_actas > 95 ? 'recién ' : ''}con ${con(cb.pct_actas)}${dif < 1 ? `, porque entre el segundo y el tercero hubo solo ${puntos(dif)} de diferencia` : ''}.` : ''}`, `${b.corto} ya aparecía entre los dos primeros de la proyección desde el ${actas(desde('p_pasa'))} de las actas. En el conteo de ONPE, desde el ${actas(desde('crudo'))}.`];
    }
  }
  const barra = (x, cl, q) => <span className={`ba ${cl}`}><i style={{ width: `calc((100% - 46px) * ${Math.max(0.015, x / mx).toFixed(4)})` }} /><b>{num(x, x < 1 ? 2 : 1)}</b><span className="oc">{q}</span></span>;
  return (
    <><h2>¿Acertó la proyección?</h2><div className="acierto"><p className="grande">{conQuipu(dice)}</p>{mas.map(m => <p key={m}>{m}</p>)}{F.length > 0 && <p>Con {num(F[0].p, 0)}% de las actas, el conteo de ONPE estaba a <b>{num(F[0].o, F[0].o < 1 ? 2 : 1)} puntos</b> del resultado{e.v === 2 ? '' : ', en promedio por candidato'}. <Quipu />, a <b className="az">{num(F[0].q, F[0].q < 1 ? 2 : 1)}</b>.</p>}{!an && <p className="pie">Esto no salió la noche de la elección. Lo calculamos después, con los votos reales.</p>}
      <details className="cerca"><summary>Quién estuvo más cerca en cada momento</summary><div><p className="pie">{e.v === 2 ? 'Por cuántos puntos se equivocaba cada uno al decir la ventaja final.' : 'Por cuántos puntos se equivocaba cada uno, en promedio, con los seis primeros candidatos.'} Mientras más corta la barra, más cerca estaba.</p>
      <p className="ley2"><span><i className="o" />Conteo de ONPE</span><span><i className="q" />Proyección</span></p>
      <ul>{F.map(f => <li key={f.p}><span>{num(f.p, 0)}% de actas</span><div>{barra(f.o, 'o', 'el conteo de ONPE')}{barra(f.q, 'q', 'la proyección')}</div></li>)}</ul></div></details></div></>
  );
}
