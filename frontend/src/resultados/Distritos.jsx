import { useLayoutEffect, useRef, useState } from 'react';
import { useRegion } from '../api';
import { pct } from '../textos';
import Globo from '../Globo';
import { deRegion, frase } from './frase';

const MUESTRA = 5;   // candidatos con su fila de círculos; los demás van en una línea
const dos = q => (q.u === '90' ? ['país', 'países'] : ['distrito', 'distritos']);
/** Con menos de un punto entre los dos, el entero no dice quién va arriba: "50%" y "50%" */
const parte = (s, cerca) => pct(s, cerca ? 1 : 0), reñido = (e, x) => e.v === 2 && Math.abs(x.top[0][1] - 50) < 1;
const porGanador = L => { const W = new Map(); L.forEach(x => { const k = x.top[0][0]; W.set(k, [...(W.get(k) || []), x]); }); return [...W].sort((a, b) => b[1].length - a[1].length); };

/** Primera vuelta: un círculo por distrito, juntos según quién ganó. Al tocarlos, un globo dice cuál es */
function Circulos({ e, q, L, corto }) {
  const [sel, elegir] = useState(null), mx = Math.max(...L.map(x => x.votos)), gordo = L.length > 120 ? 24 : 30, G = porGanador(L), otros = G.slice(MUESTRA).reduce((s, g) => s + g[1].length, 0), [uno, varios] = dos(q), x = sel && L.find(z => z.u === sel.u);
  // Gana el círculo más cercano al dedo: los chicos miden 7 píxeles
  const tocar = ev => { const [d, n] = [...ev.currentTarget.children].map(n => { const b = n.getBoundingClientRect(); return [Math.max(0, Math.hypot(ev.clientX - b.left - b.width / 2, ev.clientY - b.top - b.height / 2) - b.width / 2), n]; }).sort((a, b) => a[0] - b[0])[0]; elegir(d > 22 || (sel && sel.u === n.dataset.u) ? null : { u: n.dataset.u, ancla: n }); };
  return (
    <><p className="pie">Cada círculo es un {uno}. Más grande, más votos. Toca uno para ver cuál es.</p>
      <div className="grupos">{G.slice(0, MUESTRA).map(([k, M]) => <div key={k}><p><b>{corto(k)}</b><span>{e.fin ? 'ganó' : 'va adelante'} en {M.length}</span></p><div className="bolas" aria-hidden="true" onClick={tocar}>{M.map(z => { const d = Math.round(Math.max(7, gordo * Math.sqrt(z.votos / mx))); return <i key={z.u} data-u={z.u} className={sel && sel.u === z.u ? 'va' : undefined} style={{ width: d, height: d, background: e.tono(k) }} />; })}</div></div>)}</div>
      {otros > 0 && <p className="pie">Otros candidatos {e.fin ? 'ganaron' : 'van adelante'} en {otros} {otros === 1 ? uno : varios}.</p>}
      {x && <Globo key={x.u} ancla={sel.ancla} zona={sel.ancla.parentElement} cerrar={() => elegir(null)}><b>{x.nombre}</b>{q.u !== '90' && `, provincia de ${x.provincia}`}<br />{x.top.slice(0, 2).map(([k, s]) => `${corto(k)} ${parte(s)}`).join(' · ')}</Globo>}</>
  );
}
/** Los distritos de una provincia, juntos según quién ganó y por orden alfabético, para encontrar el de uno */
const Lista = ({ e, L, corto }) => porGanador(L).map(([k, M]) => <div className="gano" key={k}><h4><i style={{ background: e.tono(k) }} />{corto(k)} {e.fin ? 'ganó' : 'va adelante'} en {M.length}</h4><ul>{[...M].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(x => <li key={x.u}><span>{x.nombre}</span><b>{parte(x.top[0][1], reñido(e, x))}</b></li>)}</ul></div>);
/** Una fila por provincia o continente. En segunda, la barra sale del centro hacia quien ganó, y primero van las de quien ganó la región */
function Provincias({ e, q, G, corto }) {
  const s2 = e.v === 2, A = s2 && e.A.codigo, deA = x => (x.top.find(t => t[0] === A) || [0, 100 - x.top[0][1]])[1], lado = q.top[0][0] === A ? 1 : -1, F = [...G].sort((a, b) => (s2 ? (deA(b) - deA(a)) * lado : b.votos - a.votos)), tope = s2 && Math.max(12, ...G.map(g => Math.abs(deA(g) - 50))), corta = s2 && Math.max(e.A.corto.length, e.B.corto.length) <= 8;
  const barra = g => { const w = deA(g) - 50; return <><span className="bal" aria-hidden="true"><i style={{ [w >= 0 ? 'left' : 'right']: '50%', width: `${50 * Math.abs(w) / tope}%`, background: (w >= 0 ? e.A : e.B).color }} /></span><span className="cu"><span className="oculto">{corto(g.top[0][0])} </span>{parte(g.top[0][1], reñido(e, g))}</span></>; };
  return (
    <><p className="pie">Toca {q.u === '90' ? 'un continente' : 'una provincia'} para ver sus {dos(q)[1]}.{!e.fin && ' Son los votos contados hasta ahora.'}</p>
      {s2 && !corta && <p className="pc-ley">{[e.B, e.A].map(c => <span key={c.codigo}><i className="punto" style={{ background: c.color }} />{c.corto}</span>)}</p>}
      <div className={`cab${s2 ? '' : ' una'}`} aria-hidden="true"><span>{q.u === '90' ? 'Continente' : 'Provincia'}</span>{corta ? <span className="ejes"><b>{e.B.corto}</b><b>{e.A.corto}</b></span> : !s2 && <span>{e.fin ? 'Quién ganó' : 'Quién va adelante'}</span>}</div>
      {F.map(g => <details key={g.u}><summary className={s2 ? undefined : 'una'}><b>{g.nombre}</b>{s2 ? barra(g) : <span className="quien1"><i className="punto" style={{ background: e.tono(g.top[0][0]) }} />{corto(g.top[0][0])} {parte(g.top[0][1])}</span>}</summary><Lista e={e} L={g.lugares} corto={corto} /></details>)}</>
  );
}
/** Lo que hay dentro de una región: quién ganó en más distritos y, al abrirlo, provincia por provincia. Solo votos ya contados. */
export default function Distritos({ e, q }) {
  const caja = useRef(null), alto = useRef(0), [abierto, abrir] = useState(false), d = useRegion(e.id, !e.inventada && q.contados ? q.u : null, e.t || ''), G = d && d.grupos;
  useLayoutEffect(() => { if (G && caja.current) alto.current = caja.current.offsetHeight; });   // mientras llega otra región se guarda el sitio, para que la página no salte
  if (e.inventada || !q.contados || (G && !G.length)) return null;
  const corto = k => d.nombres[k] || e.corto(k), L = G && G.flatMap(g => g.lugares.map(x => ({ ...x, provincia: g.nombre }))).sort((a, b) => b.votos - a.votos);
  return (
    <div className="dist" ref={caja} style={G ? undefined : { minHeight: alto.current }}>
      {!G ? <p className="pie">{d ? 'No se pudieron cargar los distritos. En unos segundos se intenta de nuevo.' : 'Cargando…'}</p> : <><p className="grande">{frase({ q, lugares: L, corto, fin: e.fin })}</p>
        {e.v === 1 && <Circulos key={q.u} e={e} q={q} L={L} corto={corto} />}
        <details className="lugares" open={abierto} onToggle={ev => { if (ev.target === ev.currentTarget) abrir(ev.currentTarget.open); }}><summary>{q.u === '90' ? 'Ver todos los países, por continente' : `Ver ${q.u === '24' ? 'todos los distritos' : 'todas las provincias'} ${deRegion(q)}`}</summary>
          <div>{q.u === '24' ? <Lista e={e} L={L} corto={corto} /> : <Provincias e={e} q={q} G={G} corto={corto} />}</div></details></>}
    </div>
  );
}
