import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { actas, cuando, num, pct, puntos } from '../textos';
import { lado } from './estado';

/** Ancho real disponible, para que los textos del gráfico no se deformen, y si la página va en dos columnas (820: igual que en estilo.css). */
function useAncho() { const r = useRef(null), [m, poner] = useState([340, false]); useLayoutEffect(() => { const o = new ResizeObserver(([x]) => { const w = Math.round(Math.min(560, Math.max(260, x.contentRect.width))), dos = r.current.closest('.A').parentElement.clientWidth >= 820; poner(v => (v[0] === w && v[1] === dos ? v : [w, dos])); }); o.observe(r.current); return () => o.disconnect(); }, []); return [r, ...m]; }

/** Cómo iba en cualquier % de actas, aunque caiga entre dos cortes: así el recorrido avanza parejo y no a saltos. */
function enPunto(E, p) {
  let j = E.findIndex(s => s.p >= p); if (j < 0) j = E.length - 1; if (j === 0 || E[j].p === p) return E[j];
  const a = E[j - 1], b = E[j], w = (p - a.p) / (b.p - a.p), m = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * w : y), une = (x, y) => Object.fromEntries(Object.keys(y).map(k => [k, m(x[k], y[k])]));
  return { ...une(a, b), p, t: a.t && b.t ? new Date(+new Date(a.t) + (new Date(b.t) - new Date(a.t)) * w).toISOString() : b.t, ...(b.de ? { de: Object.fromEntries(Object.keys(b.de).map(k => [k, a.de[k] ? une(a.de[k], b.de[k]) : b.de[k]])) } : {}) };
}
/** Conteo contra proyección. El dedo recorre la noche; la lectura queda arriba, donde el dedo no la tapa. */
export default function Evolucion({ e }) {
  const [caja, W, dos] = useAncho(), H = dos && e.porContar ? 430 : 230, PISO = H - 26, [cur, mover] = useState(null), [elegido, elegir] = useState(null), tocando = useRef(false), ultimo = e.hist.length ? e.hist[e.hist.length - 1].p : 0;
  useEffect(() => mover(null), [ultimo, e.hist.length]);   // si llega un dato nuevo se suelta lo elegido y se muestra ese
  const L4 = e.v === 1 ? e.cands.slice(0, 4) : [], foco = e.v === 1 ? (L4.find(c => c.codigo === elegido) || (!e.listos && L4.find(c => !c.firme)) || L4[1] || L4[0]).codigo : null;
  const E = e.v === 1 ? e.hist.filter(h => h.de[foco]) : e.hist; if (E.length < 3) return <div ref={caja}><p className="pie">El recorrido aparece aquí con las próximas actualizaciones.</p></div>;
  const I = e.v === 2 ? 2 : 36, D = e.v === 2 ? 66 : 92, a = E[0].p, b = Math.max(E[E.length - 1].p, a + 0.01), c = cur == null ? b : Math.min(b, Math.max(a, cur)), q = cur == null ? E[E.length - 1] : enPunto(E, c);   // cur: % de actas que se está mirando
  const x = p => I + (p - a) / (b - a) * (W - I - D), linea = (f, S = E) => S.map((s, j) => `${j ? 'L' : 'M'}${x(s.p).toFixed(1)} ${f(s).toFixed(1)}`).join(''), area = (ar, ab) => `${linea(ar)}${[...E].reverse().map(s => `L${x(s.p).toFixed(1)} ${ab(s).toFixed(1)}`).join('')}Z`;   // del primer dato hasta ahora: siempre llena el ancho
  const marca = (yc, yp) => <><path d={`M${x(q.p)} 4V${PISO}`} className="cur" /><circle cx={x(q.p)} cy={yc} r="5" className="p-cont" /><circle cx={x(q.p)} cy={yp} r="6" className="p-proy" /></>;
  let dibujo, lee;
  if (e.v === 2) {
    const mx = Math.max(2, ...E.map(s => Math.max(Math.abs(s.cr), Math.abs(s.ghi), Math.abs(s.glo)))) * 1.06, Y = m => 6 + (mx - m) / (2 * mx) * (PISO - 6), di = g => (Math.abs(g) < 0.005 ? 'Empate' : <>{lado(e, g).corto}<small>{puntos(g)} de ventaja</small></>);
    dibujo = <><path d={`M${I} ${Y(0)}H${W - D}`} className="eq" />{[[e.A.corto, mx * 0.72], [e.B.corto, -mx * 0.72], ['Empate', 0]].map(([t, m]) => <text key={t} x={W - D + 10} y={Y(m) + 4} className="ej">{t}</text>)}<path d={area(s => Y(s.ghi), s => Y(s.glo))} className="banda" /><path d={linea(s => Y(s.cr))} className="l-cont" /><path d={linea(s => Y(s.g))} className="l-proy" />{marca(Y(q.cr), Y(q.g))}</>;
    lee = <dl className="lee"><div className="cont"><dt>Conteo de ONPE</dt><dd>{di(q.cr)}</dd></div><div className="proy"><dt>Proyección</dt><dd>{di(q.g)}</dd></div></dl>;
  } else {
    // Quien va muy por encima se dibuja solo: junto a los demás los aplasta
    const P = [...L4].sort((s, t) => t.proy - s.proy), solo = P.length > 2 && P[0].proy - P[1].proy > 3 ? P[0].codigo : null, K = foco === solo ? [solo] : L4.map(s => s.codigo).filter(k => k !== solo), de = (s, k) => s.de[k], g = de(q, foco);
    const vs = E.flatMap(s => K.flatMap(k => { const z = de(s, k); return z ? [z.proy, ...(k === foco ? [z.crudo, z.lo, z.hi] : [])] : []; })), y0 = Math.min(...vs) - 0.3, y1 = Math.max(...vs) + 0.3, Y = m => 6 + (y1 - m) / (y1 - y0) * (PISO - 6), paso = [1, 2, 5, 10, 20].find(n => (y1 - y0) / n < 6) || 20, G = []; for (let m = Math.ceil(y0 / paso) * paso; m < y1; m += paso) G.push(m);
    const fin = K.map(k => ({ k, y: Y((de(E[E.length - 1], k) || { proy: y0 }).proy) })).sort((s, t) => s.y - t.y); for (let j = 1; j < fin.length; j++) fin[j].y = Math.max(fin[j].y, fin[j - 1].y + 17);
    dibujo = <>{G.map(m => <g key={m}><path d={`M${I} ${Y(m)}H${W - D}`} className="gu" /><text x="0" y={Y(m) + 4} className="ej su">{num(m, 0)}%</text></g>)}<path d={area(s => Y(de(s, foco).hi), s => Y(de(s, foco).lo))} className="banda" />{K.filter(k => k !== foco).map(k => <path key={k} d={linea(s => Y(de(s, k).proy), E.filter(s => de(s, k)))} className="l-otro" />)}<path d={linea(s => Y(de(s, foco).crudo))} className="l-cont" /><path d={linea(s => Y(de(s, foco).proy))} className="l-proy" />{marca(Y(g.crudo), Y(g.proy))}{fin.map(z => <text key={z.k} x={W - D + 10} y={z.y + 4} className={`ej${z.k === foco ? ' on' : ''}`}>{e.corto(z.k)}</text>)}</>;
    lee = <><div className="chips" role="group" aria-label="Candidato">{L4.map(s => <button type="button" key={s.codigo} aria-pressed={s.codigo === foco} onClick={() => elegir(s.codigo)}>{s.corto}</button>)}</div><dl className="lee"><div className="cont"><dt>Conteo de ONPE</dt><dd>{pct(g.crudo)}<small>de los votos para {e.corto(foco)}</small></dd></div><div className="proy"><dt>Proyección</dt><dd>{pct(g.proy)}<small>de los votos para {e.corto(foco)}</small></dd></div></dl></>;
  }
  const dedo = ev => { const r = ev.currentTarget.getBoundingClientRect(); mover(Math.min(b, Math.max(a, a + ((ev.clientX - r.left) / r.width * W - I) / (W - I - D) * (b - a)))); };
  return (
    <div className="evo" ref={caja}>{lee}
      <svg className="toca" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Conteo y proyección desde ${actas(a)} hasta ${actas(b)} de actas`} onPointerDown={ev => { tocando.current = true; dedo(ev); }} onPointerMove={ev => { if (tocando.current || ev.pointerType === 'mouse') dedo(ev); }} onPointerUp={() => { tocando.current = false; }} onPointerCancel={() => { tocando.current = false; }} onPointerLeave={() => { tocando.current = false; }}>
        {dibujo}<text x={I} y={H - 6} className="ej">{actas(a)} de actas</text><text x={W - D} y={H - 6} className="ej" textAnchor="end">{actas(b)}{W - I - D < 210 ? '' : ' de actas'}</text></svg>
      <input type="range" min={a} max={b} step="any" value={c} onKeyDown={ev => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key]; if (d) { ev.preventDefault(); mover(Math.min(b, Math.max(a, c + d))); } }} onChange={ev => mover(+ev.target.value)} style={{ width: W - I - D + 16, marginLeft: I - 8 }} aria-label="Recorrer la noche" aria-valuetext={`${actas(q.p)} de actas`} />
      <p className="pie">{cur == null ? 'La franja azul es el margen de error. Pasa el dedo por el gráfico para ver cómo iba en otro momento.' : <>Estás viendo <b>{actas(q.p)} de actas</b>{q.t ? `, ${cuando(q.t)}` : ''}</>}</p>
    </div>
  );
}
