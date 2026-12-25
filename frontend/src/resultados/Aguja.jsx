import { useEffect, useRef, useState } from 'react';
import { puntos } from '../textos';
import { lado } from './estado';

/* La aguja. Azul: lo que proyectamos. Círculo hueco: el conteo de ONPE (el mismo signo del gráfico).
 * Los conos son los rangos de 50, 80 y 95%; la curva sobre el arco es la probabilidad de cada diferencia final. */
const W = 440, H = 262, CX = 220, CY = 224, R = 164, GIRO = 84, ALTO = 32, ESCALAS = [1, 2, 4, 8, 16, 32];
const f = n => n.toFixed(2);
export const escalaDe = z => ESCALAS.find(x => Math.max(Math.abs(z.cr), Math.abs(z.g) + 2.1 * z.sd, 0.4) <= x) || 32;

/** z: { g: ventaja proyectada, sd, cr: ventaja en el conteo, esc: escala, antes, fin }. izq y der: { nombre, color } */
export function Dial({ z, izq, der, etiqueta }) {
  const ang = m => Math.max(-1, Math.min(1, m / z.esc)) * GIRO, P = (g, q) => { const t = (g - 90) * Math.PI / 180; return [CX + q * Math.cos(t), CY + q * Math.sin(t)].map(f).join(' '); };
  const arco = (a, b, q) => `M${P(a, q)}A${q} ${q} 0 0 1 ${P(b, q)}`, hay = z.sd > 0 && !z.antes, base = R + 5, pico = ALTO * Math.min(1, 0.17 * z.esc / Math.max(z.sd, 1e-6)), dens = m => pico * Math.exp(-((m - z.g) ** 2) / (2 * z.sd ** 2));
  const conos = hay ? [1.96, 1.28, 0.674].map(k => [ang(z.g - k * z.sd), ang(z.g + k * z.sd)]).filter(([a, b]) => b - a >= 0.2) : [];
  const loma = (d, h) => { d = Math.max(d, -z.esc); h = Math.min(h, z.esc); if (h - d < 1e-4) return null; const n = 64, L = Array.from({ length: n + 1 }, (_, q) => { const m = d + (h - d) * q / n; return P(ang(m), base + dens(m)); }); return { area: `M${P(ang(d), base)}L${L.join('L')}L${P(ang(h), base)}A${base} ${base} 0 0 0 ${P(ang(d), base)}Z`, filo: `M${L.join('L')}` }; };
  const lomas = hay ? [[loma(z.g - 3.3 * z.sd, Math.min(0, z.g + 3.3 * z.sd)), izq.color], [loma(Math.max(0, z.g - 3.3 * z.sd), z.g + 3.3 * z.sd), der.color]].filter(x => x[0]) : [];
  const esc = ESCALAS.find(x => x >= z.esc * 0.999) || 32, rayas = [], nums = [];   // durante la animación la escala es intermedia; los números usan la redonda que la cubre
  for (let q = -40; q <= 40; q++) {
    const a = q / 40 * esc / z.esc * GIRO; if (Math.abs(a) > GIRO + 0.01) continue; const may = q % 10 === 0, med = q % 5 === 0;
    rayas.push(<path key={q} d={`M${P(a, R - 6)}L${P(a, R - (may ? 19 : med ? 14 : 10.5))}`} className={may ? 'may' : med ? 'med' : 'men'} />);
    if (may && q) { const t = String(+(Math.abs(q) / 40 * esc).toFixed(2)), [x, y] = P(a, R - (t.length > 3 ? 38 : t.length > 1 ? 34 : 31)).split(' '); nums.push(<text key={q} x={x} y={y} className="num">{t}</text>); }
  }
  const o = ang(z.cr), n = ang(z.g), [ox, oy] = P(o, R).split(' '), [tx, ty] = P(o, R + 21 + (hay && Math.abs(z.cr - z.g) < 2.6 * z.sd ? dens(z.cr) : 0)).split(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={etiqueta}>
      <path d={`M${CX} ${CY}L${P(-GIRO, R - 7)}A${R - 7} ${R - 7} 0 0 1 ${P(GIRO, R - 7)}Z`} className="cara" />
      {conos.map(([a, b], i) => <path key={i} d={`M${CX} ${CY}L${P(a, R - 7)}A${R - 7} ${R - 7} 0 0 1 ${P(b, R - 7)}Z`} className="cono" />)}
      {lomas.map(([l, c]) => <g key={c}><path d={l.area} fill={c} className="loma" /><path d={l.filo} stroke={c} className="filo" /></g>)}
      <path d={arco(-GIRO, -0.5, R)} stroke={izq.color} className="aro2" /><path d={arco(0.5, GIRO, R)} stroke={der.color} className="aro2" />{rayas}{nums}
      <path d={`M${P(0, R - 6)}L${P(0, R + ALTO + 11)}`} className="cero" /><text x={CX} y="8" className="emp">Empate</text>
      {!z.antes && !z.fin && <><circle cx={ox} cy={oy} r="5" className="onpeo" />{Math.abs(o - n) > 12 && <text x={+tx + (Math.abs(o) > 8 ? 0 : o < 0 ? -4 : 4)} y={ty} className="onpet" textAnchor={o < 0 ? 'end' : 'start'}>ONPE</text>}</>}
      <g transform={`rotate(${f(z.antes ? 0 : n)} ${CX} ${CY})`}><path d={`M${CX - 2.7} ${CY}L${CX - 0.55} ${CY - R + 4}H${CX + 0.55}L${CX + 2.7} ${CY}L${CX + 1.8} ${CY + 22}H${CX - 1.8}Z`} className="aguj" /></g>
      <circle cx={CX} cy={CY} r="8.5" className="eje1" /><circle cx={CX} cy={CY} r="3" className="eje2" />
      <text x="8" y={CY + 30} className="lado">Gana {izq.nombre}</text><text x={CX} y={CY + 36} className="uni">puntos de diferencia</text><text x={W - 8} y={CY + 30} className="lado" textAnchor="end">Gana {der.nombre}</text>
    </svg>
  );
}

const CLAVES = ['g', 'sd', 'cr', 'esc'];
/** La aguja viaja del valor anterior al nuevo: aguja, conos, curva y escala juntos. */
function useViaje(fin) {
  const [z, poner] = useState(fin), actual = useRef(fin), firma = CLAVES.map(k => fin[k].toFixed(4)).join() + !!fin.antes + !!fin.fin;
  useEffect(() => {
    const a = actual.current; let cuadro;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || a.antes || fin.antes || CLAVES.every(k => Math.abs(a[k] - fin[k]) < 1e-4);
    if (quieto) { actual.current = fin; poner(fin); return undefined; }
    const t0 = performance.now(), paso = t => { const x = Math.min(1, Math.max(0, (t - t0) / 420)), c = 1 - (1 - x) ** 3, ir = k => a[k] + (fin[k] - a[k]) * c, y = x < 1 ? { ...fin, g: ir('g'), sd: ir('sd'), cr: ir('cr'), esc: a.esc * (fin.esc / a.esc) ** c } : fin; actual.current = y; poner(y); if (x < 1) cuadro = requestAnimationFrame(paso); };
    cuadro = requestAnimationFrame(paso); return () => cancelAnimationFrame(cuadro);
  }, [firma]);   // eslint-disable-line react-hooks/exhaustive-deps
  return z;
}

/** Qué dice la aguja, en palabras. Mientras la ventaja no supere el margen de error no se nombra a un ganador; desde 80% de probabilidad se dice quién va adelante, igual que en el titular (lectura.js). */
export function dichoDe(e) {
  const w = lado(e, e.g), me = (e.ghi - e.glo) / 2, dentro = Math.abs(e.g) < me;
  if (e.fin) return { titulo: `${w.corto} ganó`, ventaja: `con ${puntos(e.g)} de ventaja` };
  if (e.gana) { const g = e.gana === e.A.codigo ? e.A : e.B; return { titulo: `${g.corto} gana`, ventaja: `con ${puntos(e.g)} de ventaja`, margen: `Su margen de error es de ${puntos(me)} para cada lado.` }; }
  if (dentro && !e.pronto && w.prob >= 0.8) return { titulo: `${w.corto} va adelante`, ventaja: `con ${puntos(e.g)} de ventaja en la proyección`, margen: `Todavía puede cambiar: el margen de error es de ${puntos(me)} para cada lado.` };
  if (dentro) return { titulo: Math.abs(e.g) < 1 ? 'Casi empatados' : 'Puede ganar cualquiera', ventaja: Math.abs(e.g) < 0.005 ? 'La proyección los ve iguales' : `${w.corto} tendría ${puntos(e.g)} de ventaja`, margen: `El margen de error es de ${puntos(me)} para cada lado: más grande que esa ventaja.` };
  return { titulo: `${w.corto} ganaría`, ventaja: `con ${puntos(e.g)} de ventaja`, margen: `Todavía puede cambiar: el margen de error es de ${puntos(me)} para cada lado.` };
}
export default function Aguja({ e }) {
  const fin = e.antes ? { g: 0, sd: 0, cr: 0, esc: 8, antes: 1 } : { g: e.g, sd: e.fin ? 0 : (e.ghi - e.glo) / 3.92, cr: e.cr, fin: e.fin ? 1 : 0 }; if (!fin.esc) fin.esc = escalaDe(fin);
  const z = useViaje(fin), d = e.antes ? null : dichoDe(e), di = g => (Math.abs(g) < 0.005 ? 'empate' : `${lado(e, g).corto}, con ${puntos(g)} de ventaja`), izq = { nombre: e.B.corto, color: e.B.color }, der = { nombre: e.A.corto, color: e.A.color };
  return (
    <figure className="aguja">
      <Dial z={z} izq={izq} der={der} etiqueta={e.antes ? 'Aguja en el centro: todavía no hay votos' : `${d.titulo}. ${d.ventaja}. ${d.margen || ''} ${e.fin ? '' : `Conteo de ONPE: ${di(e.cr)}.`}`} />
      <figcaption>{e.antes ? <b>La aguja se mueve con los primeros votos</b> : <><b>{d.titulo}</b><p className="por">{d.ventaja}</p>{d.margen && <p>{d.margen}</p>}
        {!e.fin && <ul className="signos">
          <li className="todo"><svg viewBox="0 0 26 14" aria-hidden="true"><circle cx="13" cy="7" r="4.6" className="onpeo" /></svg>Conteo de ONPE: {di(e.cr)}</li>
          <li><svg viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7H25" className="aguj l" /></svg>Proyección</li>
          <li><svg viewBox="0 0 26 14" aria-hidden="true"><path d="M13 14L1.5 3.5A17 17 0 0 1 24.5 3.5Z" className="cono k" /></svg>Margen de error</li>
          <li><svg viewBox="0 0 26 14" aria-hidden="true"><path d="M1 13C9 13 9 2 13 2S17 13 25 13" className="filo k" /></svg>Curva más alta, más probable</li>
        </ul>}</>}</figcaption>
    </figure>
  );
}
