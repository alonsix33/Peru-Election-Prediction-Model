import { useState } from 'react';
import { useRegion } from '../api';
import { actas, pct, votosDe } from '../textos';
import { GRIS } from './estado';
import Quipu from '../Quipu';
import mapa from './mapa.json';

const conProyeccion = q => q.proyectado, falta = q => Math.max(0, q.votos - q.contados);

/** Nombres que siempre se ven, y dónde: [x, y, alineación] desde el centro del círculo. Sin el extranjero y el Callao, eran círculos sueltos en el mar. */
const CON_NOMBRE = { 19: [0, 5, 'middle'], 12: [28, 5, 'start'], '07': [0, -26, 'middle'], 20: [0, -25, 'middle'], '04': [0, 38, 'middle'], 24: [0, 34, 'middle'], 90: [0, 29, 'middle'] };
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

const Tira = ({ e, x, d }) => <span className="tir">{x.top.slice(0, 2).map(([k, s]) => <span key={k}><i style={{ background: e.tono(k) }} />{d.nombres[k] || e.corto(k)} <b>{pct(s, 0)}</b></span>)}</span>;
/** Provincias con sus distritos, o continentes con sus países. */
function Detalle({ e, q }) {
  const [abierta, abrir] = useState(false), d = useRegion(e.id, q.u, e.t || '', abierta), ext = q.u === '90'; if (!q.contados || e.inventada) return null;
  return (
    <details className="lugares" onToggle={ev => { if (ev.target === ev.currentTarget) abrir(ev.currentTarget.open); }}><summary>{ext ? 'Ver país por país' : `Ver las provincias y distritos de ${q.nombre}`}</summary>
      <div>{!d ? <p className="pie">Cargando…</p> : d.falla ? <p className="pie">No se pudo cargar. Cierra y vuelve a abrir para intentar de nuevo.</p> : <><p className="pie">% de los votos contados{e.fin ? '' : ' hasta ahora'}, de los dos que van adelante.</p>
        {d.grupos.map(g => <details key={g.u}><summary><b>{g.nombre}</b><Tira e={e} x={g} d={d} /></summary><ul>{g.lugares.map(x => <li key={x.u}><span>{x.nombre}</span><Tira e={e} x={x} d={d} /></li>)}</ul></details>)}</>}</div>
    </details>
  );
}

export default function Regiones({ e }) {
  const [reg, elegir] = useState('14'), q = e.regiones.find(z => z.u === reg); if (!q) return null;
  const L = [...e.regiones].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), col = [...new Map(e.regiones.filter(z => z.top.length).map(z => [z.top[0][0], e.tono(z.top[0][0])]))], conColor = col.filter(([, c]) => c !== GRIS), otros = col.some(([, c]) => c === GRIS);
  return (
    <div className="dosreg"><div className="lam"><Mapa e={e} reg={reg} elegir={elegir} /><p className="ley">Cada círculo es una región: más grande, más votos.{e.fin ? '' : ' Se llena conforme se cuentan sus actas.'} El color es de quien {e.fin ? 'ganó' : conProyeccion(q) ? <>ganaría ahí, según <Quipu /></> : 'va adelante'}. {conColor.map(([k, c]) => <span key={k}><i style={{ background: c }} />{e.corto(k)}</span>)}{otros && <span><i style={{ background: GRIS }} />Otros</span>}</p></div>
        <div><label className="elige"><span>Busca tu región o tócala en el mapa</span><select value={reg} onChange={ev => elegir(ev.target.value)}>{L.map(z => <option key={z.u} value={z.u}>{z.nombre}</option>)}</select></label>
          <div className="ficha"><h3>{q.nombre}</h3>{q.top.length ? <><p className="de">% de los votos {conProyeccion(q) ? 'proyectados' : 'contados'}</p><ul>{q.top.map(([k, s]) => <li key={k}><span>{e.corto(k)}</span><span className="bar"><i style={{ transform: `scaleX(${s / 100})`, background: e.tono(k) }} /></span><b>{pct(s)}</b></li>)}</ul></> : <p>Todavía no llegan votos de aquí.</p>}
            <p>{actas(q.pct)} de actas contadas{falta(q) >= 1000 ? `. Quedan cerca de ${votosDe(falta(q))} por contar` : ''}.</p></div>
          <Detalle key={reg} e={e} q={q} /></div></div>
  );
}
