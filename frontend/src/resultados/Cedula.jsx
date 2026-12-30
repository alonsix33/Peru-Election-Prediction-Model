import { useLayoutEffect, useRef } from 'react';
import { num, pct, probabilidad } from '../textos';

/** Cuando alguien cambia de puesto, su fila se desliza al lugar nuevo en vez de saltar. */
function useDeslizar(orden) {
  const ul = useRef(null), antes = useRef(new Map());
  useLayoutEffect(() => {
    if (!ul.current) return;   // antes de la primera vuelta todavía no hay candidatos
    const ahora = new Map([...ul.current.children].map(c => [c.dataset.k, c.offsetTop])), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!quieto) for (const c of ul.current.children) { const d = antes.current.get(c.dataset.k) - ahora.get(c.dataset.k); if (Math.abs(d) > 40) c.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    antes.current = ahora;
  }, [orden]);
  return ul;
}
const Check = () => <svg className="aspa" viewBox="0 0 60 60" aria-hidden="true"><path d="M9 32C15 37 19 43 23 50C30 34 40 20 53 9" /></svg>;

function Fila({ c, e, tope }) {
  const z = x => Math.max(0, Math.min(100, x / tope * 100)), sin = e.antes || c.proy == null, prob = !(c.firme || sin || c.fuera || e.pronto || e.fin), que = e.v === 2 ? 'ganar' : 'pasar';
  return (
    <li className={`fila${c.empate ? ' empate' : ''}${c.firme ? ' firme' : ''}${c.fuera ? ' fuera' : ''}`} data-k={c.codigo}>
      <div className="quien"><b>{c.nombre}</b><span>{c.firme ? (e.v === 2 ? 'Gana la elección' : 'Pasa a segunda vuelta') : c.partido}</span></div>
      <div className="casilla" aria-label={c.firme ? (e.v === 2 ? 'Gana' : 'Pasa') : prob ? `Probabilidad de ${que}: ${probabilidad(c.prob)}` : 'Casilla vacía'}>{c.firme ? <Check /> : prob ? <b>{c.prob < 0.01 && <small>menos de</small>}{c.prob < 0.01 ? '1%' : probabilidad(c.prob)}<small>de {que}</small></b> : null}</div>
      <div className="cifras"><span>{sin ? 'Sin votos todavía' : <><b>{pct(c.crudo, e.dc)}</b>{e.fin ? 'de los votos' : 'votos contados'}</>}</span>{e.fin ? <span><b>{num(c.votos, 0)}</b>votos</span> : !sin && <span className="nos"><b>{pct(c.proy, e.dm)}</b>proyección</span>}</div>
      {!sin && <div className="pista" aria-hidden="true"><i className="hecho" style={{ transform: `scaleX(${z(c.crudo) / 100})`, background: c.color }} />{!e.fin && <><i className="rango" style={{ left: `${z(c.lo)}%`, width: `${Math.max(0.6, z(c.hi) - z(c.lo))}%` }} /><i className="meta" style={{ left: `${z(c.proy)}%` }} /></>}{e.v === 2 && <i className="mitad" />}</div>}
    </li>
  );
}
export default function Cedula({ e }) {
  // En primera vuelta, los cuatro primeros y cualquiera que todavía pueda pasar. Los demás, plegados: son 38 y casi nadie llega a verlos
  const V = e.cands.filter((c, i) => i < 4 || (!e.fin && !e.antes && !e.listos && !e.pronto && c.prob >= 0.05)), resto = e.antes ? e.resto : [...e.cands.filter(c => !V.includes(c)), ...e.resto];
  const aviso = V.findIndex(c => c.empate), ul = useDeslizar(V.map(c => c.codigo).join() + aviso), mayor = e.antes ? 20 : Math.max(...e.cands.flatMap(c => [c.crudo, Math.min(c.hi, c.proy + 6)])), tope = e.v === 2 ? 100 : Math.max(20, Math.ceil(mayor * 1.15));
  const L = V.flatMap((c, i) => [...(i === aviso ? [<li className="aviso" key="aviso" data-k="aviso"><b>Empate técnico</b> La diferencia entre ellos es menor que el margen de error, y {e.cands.some(x => x.firme) ? 'queda un solo pase' : 'no todos pueden pasar'}.</li>] : []), <Fila key={c.codigo} c={c} e={e} tope={tope} />]);
  if (!e.cands.length) return null;
  return (
    <>
      <div className="cedula"><p className="cab"><span>{e.v === 2 ? 'Candidatos' : 'Pasan los dos primeros'}</span><span>{e.v === 2 ? (e.antes || e.pronto || e.fin ? '¿Ganó?' : e.gana ? '¿Gana?' : 'Probabilidad de ganar') : e.pronto || e.antes || e.listos ? '¿Pasa?' : 'Probabilidad de pasar'}</span></p><ul ref={ul}>{L}</ul></div>
      {e.v === 1 && !e.antes && <p className="pie">{e.listos ? '' : e.pronto ? 'Ordenados según nuestra proyección. ' : 'Ordenados por su probabilidad de pasar, no por los votos contados hasta ahora. '}Mostramos a los {['cuatro', 'cinco', 'seis'][V.length - 4] || V.length} primeros. Solo votos válidos: sin blancos ni nulos.</p>}
      {e.v === 2 && !e.antes && <p className="pie">Solo votos válidos: sin blancos ni nulos.</p>}
      {!e.antes && !e.fin && <p className="simb"><span><i className="k1" style={{ background: e.cands[0].color }} />Ya contado</span><span><i className="k2" />Margen de error</span><span><i className="k3" />Proyección</span></p>}
      {resto.length > 0 && <details className="resto"><summary>Ver a los otros {resto.length} candidatos</summary><div><p className="pie">% de los votos contados{e.fin ? '' : ' hasta ahora'}</p><ul>{resto.map(c => <li key={c.codigo}><span>{c.nombre}{c.partido && c.partido !== c.nombre && <small>{c.partido}</small>}</span><b>{c.crudo < 0.05 ? 'menos de 0.1%' : pct(c.crudo)}</b></li>)}</ul></div></details>}
    </>
  );
}
