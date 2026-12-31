import { useLayoutEffect, useRef, useState } from 'react';
import { actas, cuantos, lista, miles } from '../textos';
import Icono from '../Icono';
import Quipu from '../Quipu';
import { GRIS } from './estado';
import Regiones from './Regiones';

const RESTO = 'var(--linea)', entero = p => (p >= 100 ? '100%' : p > 99 ? '99%' : p > 0 && p < 1 ? '1%' : `${Math.round(p)}%`), mayus = s => s[0].toUpperCase() + s.slice(1);
const parejo = (e, s) => e.v === 2 && Math.round(s) === 50, parte = (e, s) => (parejo(e, s) ? 'Parejo' : `${Math.round(s)}%`);   // un 50.4% no se lee como ventaja

/** Circulito que se llena con las actas contadas; con todas, un check */
const Aro = ({ p }) => (p >= 100 ? <Icono n="listo" /> : <svg className="aro-p" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><circle cx="10" cy="10" r="7.5" className="va" pathLength="100" strokeDasharray={`${p} 100`} transform="rotate(-90 10 10)" /></svg>);
const Punto = ({ c }) => <i className="punto" style={{ background: c }} />;
const Van = ({ e, x, nada = 'Aún nada' }) => (x.van.length ? x.van.map(([k, s]) => <span key={k}><Punto c={e.tono(k)} />{parejo(e, s) ? 'Parejo' : `${e.corto(k)} ${parte(e, s)}`}</span>) : nada && <em>{nada}</em>);

/** Un país: nombre, actas contadas y quién va adelante. Sin barra */
const Casilla = ({ e, x, nada }) => <li className="pc-pais"><b>{x.nombre}</b><span className="pc-van" role="img" aria-label={`${actas(x.pct)} de actas contadas`}><Aro p={x.pct} />{x.pct > 0 && x.pct < 100 && entero(x.pct)}</span>{(x.van.length > 0 || nada) && <span className="pc-q"><Van e={e} x={x} nada={nada} /></span>}</li>;
/** Donde ya casi no hay nada que esperar: el color de quien ganó y su %. En primera vuelta, los dos primeros con su nombre */
const Cerrado = ({ e, x }) => (x.van.length && e.v === 1 ? <Casilla e={e} x={x} /> : <li className="pc-fin"><Punto c={x.van.length ? e.tono(x.van[0][0]) : RESTO} /><b>{x.nombre}</b><em>{x.van.length ? parte(e, x.van[0][1]) : 'Sin votos'}</em></li>);
const Colores = ({ e }) => e.v === 2 && <p className="pc-ley">{[e.A, e.B].map(c => <span key={c.codigo}><Punto c={c.color} />{c.corto}</span>)}</p>;

/** El extranjero abierto: donde está el 90% de lo que queda; los demás, y los que ya cerraron, cada uno en su desglosable */
function Paises({ e, paises, extra }) {
  const [ver, abrir] = useState({}), falta = paises.filter(x => x.pct < 100), ya = paises.filter(x => x.pct >= 100).sort((a, b) => b.contados - a.contados || a.nombre.localeCompare(b.nombre, 'es')), suma = L => L.reduce((s, x) => s + x.faltan, 0), T = suma(falta);
  let n = 0, s = 0; while (n < falta.length && (s < 0.9 * T || n < 6)) s += falta[n++].faltan; n = falta.length - n <= 4 ? falta.length : n + n % 2;   // en filas de dos
  const G = falta.slice(0, n), otros = falta.slice(n).sort((a, b) => b.van.length - a.van.length || b.faltan - a.faltan), hay = G.some(x => x.van.length);
  const Abre = ({ id, children, dato }) => <button type="button" className="pc-abre" aria-expanded={!!ver[id]} onClick={() => abrir({ ...ver, [id]: !ver[id] })}>{children}<span>{dato}</span><Icono n="abrir" /></button>;
  return (
    <div className={`pc-ext${extra ? ' pc-extra' : ''}`}>
      {G.length > 0 && <><p className="pc-ley"><span><Aro p={30} />Actas contadas</span>{hay && <span><Punto c={GRIS} />{e.v === 2 ? 'Va ganando' : 'Van primero'}</span>}</p><ul className="pc-paises">{G.map(x => <Casilla key={x.u} e={e} x={x} nada={hay && 'Aún nada'} />)}</ul></>}
      {otros.length > 0 && <>{Abre({ id: 'otros', children: `Otros ${otros.length} países`, dato: `${miles(suma(otros))} votos por contar` })}{ver.otros && <ul className="pc-paises">{otros.map(x => <Casilla key={x.u} e={e} x={x} />)}</ul>}</>}
      {ya.length > 0 && <>{Abre({ id: 'ya', children: <><Icono n="listo" />{ya.length === 1 ? '1 país ya cerró' : `${ya.length} países ya cerraron`}</> })}{ver.ya && <><Colores e={e} /><ul className="pc-paises">{ya.map(x => <Cerrado key={x.u} e={e} x={x} />)}</ul></>}</>}
    </div>);
}
/** Los lugares que cambian de puesto se deslizan a su sitio nuevo */
function useDeslizar(caja, vista) {
  const antes = useRef(new Map());
  useLayoutEffect(() => {
    if (vista !== 'lista') { antes.current = new Map(); return; } const L = [...caja.current.querySelectorAll('[data-u]')], base = caja.current.getBoundingClientRect(), ya = new Map(L.map(n => { const b = n.getBoundingClientRect(); return [n.dataset.u, [b.left - base.left, b.top - base.top]]; }));
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (const n of L) { const a = antes.current.get(n.dataset.u), b = ya.get(n.dataset.u); if (a && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1) n.animate([{ transform: `translate(${a[0] - b[0]}px,${a[1] - b[1]}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    antes.current = ya;
  });
}
/**
 * Cuántos votos quedan, dónde y para quién serían. Una fila por región, de donde quedan más a donde quedan menos; la barra mide los
 * votos que quedan ahí. Las regiones donde ya casi todo está contado salen de la tabla y dicen cómo quedaron.
 */
export default function PorContar({ e }) {
  const d = e.porContar, caja = useRef(null), [ext, abrir] = useState(false), [vista, ver] = useState('lista'), [todas, mostrar] = useState(false), A = d.actas, obs = e.p >= 95 && A && A.faltan > 0 ? A.observadas / A.faltan : 0, T = d.votos, R = d.regiones, casi = R.filter(x => x.pct >= 95 && x.faltan < 0.01 * T), V = R.filter(x => !casi.includes(x)), mx = V[0].faltan, mitad = V.length > 12 ? Math.ceil(V.length / 2) : V.length, corte = V.length > 12 ? 10 : V.length;
  useDeslizar(caja, vista);
  let k = 0, s = 0; while (s < T / 2) s += R[k++].faltan; const donde = k > 3 ? 'Repartidos por todo el país.' : `La mayoría en ${lista(R.slice(0, k).map(x => (x.u === '90' ? 'el extranjero' : x.nombre)))}.`;
  const [a, b] = d.para, dif = a && b ? a[1] - b[1] : 0, una = e.v === 2 && Math.max(e.A.corto.length, e.B.corto.length) <= 7;   // con apellidos largos ("Sandoval", "Fujimori"), quién va ganando pasa a la segunda línea
  const Cab = () => <div className="pc-cab" aria-hidden="true"><span>Lugar</span><span className="de">Actas<br />contadas</span><span className="q">{e.v === 2 ? 'Va ganando' : 'Van primero'}</span><span className="de">Votos<br />por contar</span></div>;
  const barra = x => { const L = e.pronto ? [] : x.para.filter(([c]) => e.tono(c) !== GRIS), r = Math.max(0, x.faltan - L.reduce((t, y) => t + y[1], 0)); return [...L, ['x', r]].map(([c, v]) => <i key={c} style={{ width: `${100 * v / mx}%`, background: c !== 'x' ? e.tono(c) : e.pronto ? 'var(--tinta)' : RESTO }} />); };
  const Fila = (x, extra) => { const es = x.u === '90', cl = `pc-fila${extra ? ' pc-extra' : ''}`, L = <><span className="n">{x.nombre}{es && <Icono n="abrir" />}</span><span className="c">{entero(x.pct)}</span><span className="pc-q"><Van e={e} x={x} /></span><span className="f">{miles(x.faltan)}</span><span className="b" aria-hidden="true">{barra(x)}</span></>; return es && d.paises.length ? [<button type="button" className={cl} key={x.u} data-u={x.u} aria-expanded={ext} onClick={() => abrir(!ext)}>{L}</button>, ext && <Paises key="paises" extra={extra} e={e} paises={d.paises} />] : <div className={cl} key={x.u} data-u={x.u}>{L}</div>; };
  return (
    <div className={`pc${una ? ' una' : ''}${todas ? '' : ' plegada'}`}><h2>Quedan {cuantos(T).replace(/millones$/, 'millones de')} votos por contar</h2><p className="grande">{mayus(donde)}</p>
      <p>{e.pronto || !b ? 'Es muy pronto para saber a quién ayudan.' : e.v === 1 ? <>Ahí <b>{e.corto(a[0])}</b> sacaría {cuantos(a[1])} y <b>{e.corto(b[0])}</b> {cuantos(b[1])}, según <Quipu />.</> : dif < 0.005 * T ? <>Ahí <b>{e.corto(a[0])}</b> y <b>{e.corto(b[0])}</b> sacarían casi lo mismo, según <Quipu />.</> : <>Ahí <b>{e.corto(a[0])}</b> sacaría {cuantos(dif)} más que {e.corto(b[0])}, según <Quipu />.</>}</p>
      {obs > 0.5 && <p className="pc-aviso"><b>Desde aquí el conteo va lento.</b> {obs > 0.85 ? 'Casi todas las' : 'Más de la mitad de las'} actas que faltan son observadas: tienen algo por aclarar. El Jurado Electoral las revisa una por una, y puede tomar semanas.</p>}
      <div className="pc-vista" role="group" aria-label="Cómo verlo">{[['lista', 'Lista'], ['mapa', 'Mapa']].map(([k, t]) => <button type="button" key={k} aria-pressed={vista === k} onClick={() => ver(k)}>{t}</button>)}</div>
      {vista === 'mapa' ? <Regiones e={e} /> : <><p className="pc-clave">Barra larga: ahí quedan muchos votos.{!e.pronto && ' El color dice de quién serían.'}</p><div className="pc-dos" ref={caja}><div className="pc-col"><Cab />{V.slice(0, corte).map(x => Fila(x))}
        {V.length > corte && <button type="button" className="pc-abre pc-plegar" aria-expanded={todas} onClick={() => mostrar(!todas)}>Otras {V.length - corte} regiones<span>{cuantos(V.slice(corte).reduce((t, x) => t + x.faltan, 0)).replace(/millones$/, 'millones de')} votos por contar</span><Icono n="abrir" /></button>}{V.slice(corte, mitad).map(x => Fila(x, true))}</div>
        <div className="pc-col">{V.length > mitad && <><div className="pc-solo"><Cab /></div>{V.slice(mitad).map(x => Fila(x, true))}</>}{casi.length > 0 && <div className="pc-ya"><h3>Aquí ya casi todo está contado</h3><Colores e={e} /><ul className="pc-paises">{[...casi].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')).map(x => <Cerrado key={x.u} e={e} x={x} />)}</ul></div>}</div></div></>}</div>);
}
