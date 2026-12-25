import { useEffect, useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { Lectura, oscurecer } from '../LecturaCard';
import { Chart as ChartJS, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Filler);

const TINTA = '#1C1917', GRIS = '#78716C', BORDE = '#E5E0D8', QUIPU = '#1D4ED8', CRUDO = '#A8A29E', JUNIO = '#B45309', FINAL = '#1C1917';
const COLORES = ['#F97316', '#16A34A', '#0891B2', '#7C3AED', '#A8A29E'];
const n = (x, d = 1) => Number(x).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d });
const miles = x => Math.round(x).toLocaleString('es-PE');

const tarjeta = { background: '#FFFFFF', border: `1px solid ${BORDE}`, borderRadius: 14, padding: '20px 18px' };
const h3 = { color: TINTA, fontSize: 17, fontWeight: 700, margin: '0 0 6px', textWrap: 'balance' };
const p = { color: '#57534E', fontSize: 14, lineHeight: 1.55, margin: '0 0 12px', maxWidth: 680 };

function Leyenda({ items }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', margin: '4px 0 10px' }}>
      {items.map(([t, c, guion]) => (
        <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#57534E', fontSize: 13 }}>
          <span style={{ width: 20, borderTop: `3px ${guion ? 'dashed' : 'solid'} ${c}` }} />{t}
        </span>
      ))}
    </div>
  );
}

const linea = (label, data, color, extra = {}) => ({ label, data, borderColor: color, backgroundColor: 'transparent', borderWidth: 2, pointRadius: 0, pointHitRadius: 12, tension: 0, ...extra });
const banda = (lo, hi) => [linea('_hi', hi, 'transparent', { pointHitRadius: 0 }), linea('_lo', lo, 'transparent', { pointHitRadius: 0, backgroundColor: 'rgba(29,78,216,0.13)', fill: '-1' })];

function Grafico({ datasets, y, xMin = 0, alto = 260, unidad = '%', desc, plugins, llave }) {
  const options = {
    responsive: true, maintainAspectRatio: false, animation: false, parsing: false, interaction: { mode: 'nearest', axis: 'x', intersect: false },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#FFFFFF', titleColor: TINTA, bodyColor: '#57534E', borderColor: BORDE, borderWidth: 1, filter: c => !c.dataset.label.startsWith('_'), callbacks: { title: c => (c[0] ? `${n(c[0].parsed.x)}% de actas` : ''), label: c => `${c.dataset.label}: ${n(c.parsed.y, unidad === '%' ? 2 : 0)}%` } } },
    scales: {
      x: { type: 'linear', min: xMin, max: 100, grid: { color: '#F5F0EB' }, ticks: { color: GRIS, font: { size: 12 }, maxTicksLimit: 6, callback: v => `${v}%` }, title: { display: true, text: 'Actas contadas', color: GRIS, font: { size: 12 } } },
      y: { min: y[0], max: y[1], grid: { color: c => (c.tick.value === 50 ? '#D6CFC4' : '#F5F0EB') }, ticks: { color: GRIS, font: { size: 12 }, stepSize: y[1] - y[0] > 50 ? 25 : 2, callback: v => `${v}%` } },
    },
  };
  return <div style={{ height: alto }} role="img" aria-label={desc}><Line key={llave} data={{ datasets }} options={options} plugins={plugins} /></div>;
}

function NocheDe2026({ d, textos }) {
  const [obs, setObs] = useState(true), [i, setI] = useState(0), L = obs ? d.con_observadas : d.filas, xy = (F, k) => F.map(f => ({ x: f.p, y: f[k] })), f = L[i], llamada = d.llamada[obs ? 'con_observadas' : 'sin_observadas'];
  const firme = f.t >= llamada.t, lectura = firme ? { estado: 'llamada', titulo: 'Gana Keiko Fujimori', detalle: `Quipu lo llamó el ${llamada.f}, con ${n(llamada.p)}% de actas. Desde ahí no cambia.` } : { estado: 'sin_favorito', titulo: 'Sin favorito claro', detalle: textos[f.d] };
  const aqui = { id: 'aqui', afterDatasetsDraw(ch) { const x = ch.scales.x.getPixelForValue(f.p), { top, bottom } = ch.chartArea, g = ch.ctx; g.save(); g.strokeStyle = TINTA; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, top); g.lineTo(x, bottom); g.stroke(); g.restore(); } };
  return (
    <section style={tarjeta}>
      <h3 style={h3}>La noche del 7 de junio, corte por corte</h3>
      <p style={p}>Mueve la barra y mira qué habría dicho Quipu en cada momento. Son los {L.length} cortes reales de ONPE.</p>
      <Lectura lectura={lectura} color={oscurecer('#F97316')} />
      <label htmlFor="corte" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 14px', color: TINTA, fontSize: 15, fontWeight: 600, margin: '16px 0 4px', fontVariantNumeric: 'tabular-nums' }}><span>{n(f.p)}% de actas</span><span style={{ color: GRIS, fontWeight: 400 }}>{f.f}</span></label>
      <input id="corte" type="range" min={0} max={L.length - 1} value={i} onChange={e => setI(+e.target.value)} aria-valuetext={`${n(f.p)}% de actas: ${lectura.titulo}`} style={{ width: '100%', height: 32, accentColor: QUIPU }} />
      <p style={{ ...p, fontVariantNumeric: 'tabular-nums' }}>Quipu proyecta <strong>{n(f.m, 2)}% ±{n((f.hi - f.lo) / 2, 2)}</strong> para Keiko. El conteo iba en {n(f.c, 2)}%. Terminó en {n(d.final, 2)}%.</p>
      <Leyenda items={[['Quipu 5.6 y su margen', QUIPU], ['Modelo de junio', JUNIO, true], ['Conteo de ONPE', CRUDO]]} />
      <Grafico plugins={[aqui]} llave={`${i}-${obs}`} desc="Proyección de Quipu, del modelo de junio y conteo de ONPE según el porcentaje de actas" y={[46, 58]} datasets={[...banda(xy(L, 'lo'), xy(L, 'hi')), linea('Conteo de ONPE', xy(L, 'c'), CRUDO), linea('Modelo de junio', d.junio.map(q => ({ x: q[0], y: q[1] })), JUNIO, { borderDash: [6, 4] }), linea('Quipu 5.6', xy(L, 'm'), QUIPU, { borderWidth: 3 })]} />
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, cursor: 'pointer', color: TINTA, fontSize: 14, minHeight: 44 }}>
        <input type="checkbox" checked={obs} onChange={e => setObs(e.target.checked)} style={{ width: 20, height: 20, marginTop: 1, accentColor: QUIPU }} />
        <span>Sumar las actas observadas. ONPE ya mostraba sus votos, aunque todavía no los contaba. Con ellas la llamada sale el 9 de junio; sin ellas, recién el 16.</span>
      </label>
    </section>
  );
}

function OtraVez({ y, d }) {
  const x = d.cortes, c0 = x[0], xy = f => x.map(c => ({ x: c.p, y: f(c) }));
  return (
    <section style={{ ...tarjeta, flex: '1 1 320px', minWidth: 0 }}>
      <h3 style={h3}>{y}: Keiko contra {d.rival}</h3>
      <p style={p}>En el primer reporte ({n(c0.p, 0)}% de actas) ONPE le daba {n(c0.crudo, 1)}%. Quipu habría dicho <strong>«Sin favorito claro»</strong>: {n(c0.q[2], 1)}% ±{n(c0.ic, 1)}. Terminó en {n(d.final, 2)}%.</p>
      <Leyenda items={[['Quipu', QUIPU], ['ONPE', CRUDO]]} />
      <Grafico desc={`Quipu y conteo de ONPE en ${y}`} alto={200} xMin={30} y={[48, 54]} datasets={[...banda(xy(c => c.q[0]), xy(c => c.q[4])), linea('Conteo de ONPE', xy(c => c.crudo), CRUDO), linea('Quipu', xy(c => c.q[2]), QUIPU, { borderWidth: 3 })]} />
    </section>
  );
}

const NOTA = {
  2016: 'Kuczynski le ganó a Mendoza por 2.3 puntos.',
  2021: 'Keiko le ganó a De Soto por 2.1 puntos.',
  2026: 'Sánchez le ganó a López Aliaga por apenas 0.13 puntos: Quipu asegura a Keiko temprano y trata el segundo lugar como un empate casi hasta el final.',
};

function Primera({ d }) {
  const [y, setY] = useState('2021'), z = d[y], q = z.cortes.find(c => c.p === (y === '2026' ? 98 : 25));
  return (
    <section style={tarjeta}>
      <h3 style={h3}>Primera vuelta: ¿quiénes pasan?</h3>
      <div style={{ display: 'flex', gap: 6, margin: '8px 0 12px' }}>
        {['2016', '2021', '2026'].map(k => <button key={k} onClick={() => setY(k)} aria-pressed={y === k} style={{ minHeight: 40, padding: '0 16px', borderRadius: 8, border: `1px solid ${y === k ? TINTA : BORDE}`, background: y === k ? TINTA : '#FFFFFF', color: y === k ? '#FFFFFF' : TINTA, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>{k}</button>)}
      </div>
      <p style={p}>Probabilidad de pasar a segunda vuelta que Quipu le daba a cada candidato, en {z.n} órdenes de llegada posibles. {NOTA[y]} Con {q.p}% de actas, los dos primeros del conteo eran los correctos en {n(100 * q.aciertaCrudo, 0)}% de los casos; los de Quipu, en {n(100 * q.acierta, 0)}%. Nunca dio por clasificado a quien no pasó.</p>
      <Leyenda items={z.candidatos.map((c, i) => [`${c.nombre} (${n(c.real)}%)`, COLORES[i]])} />
      <Grafico desc={`Probabilidad de pasar a segunda vuelta por candidato en ${y}`} y={[0, 100]} unidad="p" datasets={z.candidatos.map((c, i) => linea(c.nombre, z.cortes.map(e => ({ x: e.p, y: 100 * e.pasa[i] })), COLORES[i], { borderWidth: i < 2 ? 3 : 2 }))} />
    </section>
  );
}

function Llamada({ d }) {
  const L = d.margen, tod = d.todas.por, [m, setM] = useState(3), xy = k => d.porCorte.map(c => ({ x: 100 * c.q, y: c.por[m][k] }));
  const th = { textAlign: 'right', padding: '8px 4px', color: GRIS, fontWeight: 600, fontSize: 13, verticalAlign: 'bottom' }, td = { textAlign: 'right', padding: '10px 4px', color: TINTA, fontSize: 13.5, fontVariantNumeric: 'tabular-nums' };
  return (
    <section style={tarjeta}>
      <h3 style={h3}>¿Qué tan temprano se puede llamar?</h3>
      <p style={p}>Depende de la diferencia y de cómo llegue el conteo. Hasta entonces la lectura es «Sin favorito claro». Quipu llama cuando pasa de {n(100 * d.regla.umbral, 0)}% de probabilidad y eso se sostiene mientras el conteo avanza {d.regla.avance} puntos más. Una vez que llama, no cambia.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 300 }}>
          <thead><tr style={{ borderBottom: `2px solid ${BORDE}` }}><th style={{ ...th, textAlign: 'left' }}>Diferencia final, en puntos</th><th style={th}>Quipu puede llamar con</th></tr></thead>
          <tbody>{L.map((t, i) => <tr key={t} style={{ borderBottom: '1px solid #F0EDE8' }}><td style={{ ...td, textAlign: 'left', color: '#57534E' }}>{t.charAt(0).toUpperCase() + t.slice(1)}</td><td style={{ ...td, fontWeight: 700 }}>{tod[i].mediana >= 0.995 ? 'Recién al final' : `${n(100 * tod[i].mediana, 0)}% de actas`}</td></tr>)}</tbody>
        </table>
      </div>
      <p style={{ ...p, margin: '12px 0' }}>Es la mitad de los casos: algunas noches se puede antes y otras después. Las tres últimas finales se definieron por un cuarto de punto, así que ninguna se podía llamar temprano.</p>
      <h4 style={{ ...h3, fontSize: 15, marginTop: 18 }}>Si te obligaran a llamar en ese momento</h4>
      <p style={p}>Cuántas veces te equivocarías, según la diferencia con que termine la elección.</p>
      <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', color: '#57534E', fontSize: 14, marginBottom: 8 }}>Diferencia final
        <select value={m} onChange={e => setM(+e.target.value)} style={{ minHeight: 40, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDE}`, background: '#FFFFFF', color: TINTA, fontSize: 14 }}>{L.map((t, i) => <option key={t} value={i}>{t} puntos</option>)}</select>
      </label>
      <Leyenda items={[['Quipu', QUIPU], ['Conteo de ONPE', CRUDO]]} />
      <Grafico desc="Porcentaje de veces que se equivocaría una llamada hecha en cada momento del conteo" alto={220} y={[0, 65]} unidad="p" datasets={[linea('Conteo de ONPE', xy(1), CRUDO), linea('Quipu', xy(0), QUIPU, { borderWidth: 3 })]} />
    </section>
  );
}

function VotoEstable({ d }) {
  const A = ['2016', '2021', '2026'], th = { textAlign: 'right', padding: '8px 4px', color: GRIS, fontWeight: 600, fontSize: 13 }, td = { textAlign: 'right', padding: '10px 4px', color: TINTA, fontSize: 13.5, fontVariantNumeric: 'tabular-nums' };
  return (
    <section style={tarjeta}>
      <h3 style={h3}>Tres finales decididas por casi nada</h3>
      <p style={p}>Entre 2021 y 2026 casi no cambió el mapa: el distrito promedio se movió {n(d.pares['2021-2026'].cambioMedio)} puntos y en {d.pares['2021-2026'].pctMismoGanador}% del voto ganó el mismo lado. Entre 2016 y 2021 fue otra historia, {n(d.pares['2016-2021'].cambioMedio)} puntos, porque cambió el rival.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 300 }}>
          <thead><tr style={{ borderBottom: `2px solid ${BORDE}` }}><th style={{ ...th, textAlign: 'left' }}>Segunda vuelta</th>{A.map(y => <th key={y} style={th}>{y}</th>)}</tr></thead>
          <tbody>
            {[['Diferencia, en votos', e => miles(Math.abs(e.diferencia))], ['Ganó', e => (e.diferencia > 0 ? 'Keiko' : e.rival)], ['Bastaba que cambiara 1 de cada', e => miles(e.unoDeCada)], ['Blancos y nulos', e => miles(e.blancosNulos)], ['No fueron a votar', e => miles(e.noVotaron)]].map(([t, f]) => (
              <tr key={t} style={{ borderBottom: '1px solid #F0EDE8' }}><td style={{ ...td, textAlign: 'left', color: '#57534E' }}>{t}</td>{A.map(y => <td key={y} style={td}>{f(d.elecciones[y])}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ ...p, color: GRIS, fontSize: 13, margin: '12px 0 0' }}>Son promedios por distrito. Muestran cuánto se movió cada lugar, no qué persona cambió su voto.</p>
    </section>
  );
}

export default function QuipuTab() {
  const [d, setD] = useState(null), [error, setError] = useState(false);
  useEffect(() => { fetch('/quipu.json').then(r => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setError(true)); }, []);
  const ex = useMemo(() => d && d.llamada.examenes, [d]);
  if (error) return <div style={{ ...tarjeta, color: GRIS }}>No se pudieron cargar los datos. Recarga la página.</div>;
  if (!d) return <div style={{ ...tarjeta, color: GRIS }}>Cargando…</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: TINTA, fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Quipu 5.6</h2>
        <p style={{ ...p, margin: 0 }}>El modelo que proyecta la noche electoral, en primera y segunda vuelta. Compara cada distrito con cómo votó la última vez y calcula lo que falta. Reemplaza al que corrió el 7 de junio de 2026, que queda guardado como histórico.</p>
      </div>
      <NocheDe2026 d={d.r2_2026} textos={d.textos} />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{['2021', '2016'].map(y => <OtraVez key={y} y={y} d={d.recreacion[y]} />)}</div>
      <p style={{ ...p, color: GRIS, fontSize: 13, margin: '-4px 0 0' }}>Los votos de 2016 y 2021 son reales, mesa por mesa. El orden en que llegaron no se conoce: se probaron {d.recreacion['2021'].n} órdenes por año que pasan por las cifras que ONPE publicó esas noches. La franja cubre 90% de ellos. En ese primer corte el número central de Quipu caía apenas del lado equivocado las dos veces; por eso la lectura no nombra a nadie hasta estar segura.</p>
      <Llamada d={d.llamada} />
      <Primera d={d.primera} />
      <VotoEstable d={d.voto} />
      <section style={tarjeta}>
        <h3 style={h3}>El examen</h3>
<p style={p}>Noches simuladas con votos reales, muchas veces alterados. Los límites para aprobar quedaron escritos en el repositorio antes de correrlas, y cada examen se corrió una sola vez.</p>
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr style={{ borderBottom: `2px solid ${BORDE}` }}><th style={{ textAlign: 'left', padding: '8px 4px', color: GRIS, fontSize: 13 }}>Noches simuladas</th><th style={{ textAlign: 'right', padding: '8px 4px', color: GRIS, fontSize: 13 }}>Llamadas equivocadas</th></tr></thead><tbody>
          {ex.map(e => <tr key={e.id} style={{ borderBottom: '1px solid #F0EDE8' }}><td style={{ padding: '10px 4px', color: '#57534E', fontSize: 14 }}>{e.que}</td><td style={{ padding: '10px 4px', textAlign: 'right', color: TINTA, fontSize: 14, fontVariantNumeric: 'tabular-nums' }}><strong>{e.malas}</strong> de {miles(e.noches)}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
  );
}
