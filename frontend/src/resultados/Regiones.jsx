import { useLayoutEffect, useRef, useState } from 'react';
import { actas, pct, votosDe } from '../textos';
import { GRIS, sobre } from './estado';
import Quipu from '../Quipu';
import Distritos from './Distritos';
import mapa from './mapa.json';

const conProyeccion = q => q.proyectado, falta = q => Math.max(0, q.votos - q.contados);

/** Nombres que siempre se ven, y dónde: [x, y, alineación] desde el centro del círculo. Sin el extranjero y el Callao, eran círculos sueltos en el mar. */
const CON_NOMBRE = { 19: [0, 5, 'middle'], 12: [33, 5, 'start'], '07': [0, -26, 'middle'], 20: [0, -25, 'middle'], '04': [0, 38, 'middle'], 24: [0, 34, 'middle'], 90: [0, 29, 'middle'] };
function Mapa({ e, reg, elegir }) {
  const C = Object.entries(mapa.pos).sort((a, b) => b[1][2] - a[1][2]).map(([u, [x, y, r]]) => ({ u, x, y, r, q: e.regiones.find(z => z.u === u) })).filter(c => c.q);
  // Gana la región más cercana al dedo, para que las chicas también se puedan tocar
  const tocar = ev => { const m = ev.currentTarget.getScreenCTM().inverse(), p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m), [d, u] = C.map(c => [Math.max(0, Math.hypot(p.x - c.x, p.y - c.y) - c.r), c.u]).sort((a, b) => a[0] - b[0])[0]; if (d < 30) elegir(u); };
  return (
    <svg className="peru" viewBox="0 -8 432 650" role="img" aria-label="Mapa del Perú con un círculo por región. Para elegir una región con el teclado usa la lista." onClick={tocar}>
      <g className="tierra">{mapa.contorno.map(([u, d]) => <path key={u} d={d} />)}</g><defs>{C.map(c => <clipPath id={`c${c.u}`} key={c.u}><circle cx={c.x} cy={c.y} r={c.r} /></clipPath>)}</defs>
      {C.map(({ u, x, y, r, q }) => { const col = q.top.length ? e.tono(q.top[0][0]) : GRIS; return <g key={u}><circle cx={x} cy={y} r={r} className="vacio" style={{ stroke: col }} /><g clipPath={`url(#c${u})`}><rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={col} className="ll" style={{ transform: `translateY(${(2 * r * (1 - q.pct / 100)).toFixed(1)}px)` }} /></g></g>; })}
      {C.filter(c => c.r > 40 || c.u === reg || CON_NOMBRE[c.u]).map(({ u, x, y, r, q }) => { const [dx, dy, al] = r > 40 ? [0, 6, 'middle'] : CON_NOMBRE[u] || [0, -r - 10, 'middle']; return <g key={u}>{u === reg && <circle cx={x} cy={y} r={r + 4} className="aro" />}<text x={x + dx} y={y + dy} style={{ textAnchor: al }} className={`rn${r > 40 ? ' g' : ''}`}>{q.nombre}</text></g>; })}
    </svg>
  );
}

/** Segunda vuelta: una sola barra partida entre los dos, del mismo lado que en la aguja. El nombre que no cabe en su parte va debajo */
function Partida({ e, q }) {
  const caja = useRef(null), [chica, poner] = useState(null), a = (q.top.find(t => t[0] === e.A.codigo) || [0, 100 - q.top[0][1]])[1], d = Math.abs(a - 50) < 1 ? 1 : 0, A = +a.toFixed(d), P = [[e.B, 100 - a, 100 - A], [e.A, a, A]];   // a la vista suman 100
  useLayoutEffect(() => { const S = [...caja.current.children], ver = () => { const i = S.findIndex(s => s.firstChild.offsetWidth > s.clientWidth); poner(i < 0 ? null : i); }, o = new ResizeObserver(ver); S.forEach(s => { o.observe(s); o.observe(s.firstChild); }); ver(); return () => o.disconnect(); }, []);
  return <><div className="par" ref={caja}>{P.map(([c, s, t], i) => <div key={c.codigo} style={{ width: `${s}%`, background: c.color, color: sobre(c.color) }}><span style={i === chica ? { visibility: 'hidden' } : undefined}>{c.corto} {pct(t, d)}</span></div>)}</div>{chica !== null && <p className="pie">{P[chica][0].corto} {e.fin ? 'sacó' : q.proyectado ? 'sacaría' : 'tiene'} {pct(P[chica][2], d)}.</p>}</>;
}
/** Primera vuelta: los tres primeros, con la barra comparada con la del primero */
function Primeros({ e, q }) {
  const T = q.top.slice(0, 3), d = T.length > 1 && T[0][1] - T[1][1] < 1 ? 1 : 0; return <ul>{T.map(([k, s]) => <li key={k}><span>{e.corto(k)}</span><i style={{ width: `${100 * s / T[0][1]}%`, background: e.tono(k) }} /><b>{pct(s, d)}</b></li>)}</ul>;
}

export default function Regiones({ e }) {
  const [reg, elegir] = useState('14'), q = e.regiones.find(z => z.u === reg); if (!q) return null;
  const L = [...e.regiones].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), col = [...new Map(e.regiones.filter(z => z.top.length).map(z => [z.top[0][0], e.tono(z.top[0][0])]))], conColor = col.filter(([, c]) => c !== GRIS), otros = col.some(([, c]) => c === GRIS);
  return (
    <div className="dosreg"><div className="lam"><Mapa e={e} reg={reg} elegir={elegir} /><p className="ley">Cada círculo es una región: más grande, más votos.{e.fin ? '' : ' Se llena conforme se cuentan sus actas.'} El color es de quien {e.fin ? 'ganó' : conProyeccion(q) ? <>ganaría ahí, según <Quipu /></> : 'va adelante'}. {conColor.map(([k, c]) => <span key={k}><i style={{ background: c }} />{e.corto(k)}</span>)}{otros && <span><i style={{ background: GRIS }} />Otros</span>}</p></div>
        <div className="region"><label className="elige"><span>Busca tu región o tócala en el mapa</span><select value={reg} onChange={ev => elegir(ev.target.value)}>{L.map(z => <option key={z.u} value={z.u}>{z.nombre}</option>)}</select></label>
          <div className="ficha"><h3>{q.nombre}</h3>{!q.top.length ? <p>Todavía no llegan votos de aquí.</p> : <>{!e.fin && <p className="de">% de los votos {conProyeccion(q) ? 'proyectados' : 'contados'}</p>}{e.v === 2 ? <Partida e={e} q={q} /> : <Primeros e={e} q={q} />}</>}
            {!e.fin && <p>{actas(q.pct)} de actas contadas{falta(q) >= 1000 ? `. Quedan cerca de ${votosDe(falta(q))} por contar` : ''}.</p>}</div>
          <Distritos e={e} q={q} /></div></div>
  );
}
