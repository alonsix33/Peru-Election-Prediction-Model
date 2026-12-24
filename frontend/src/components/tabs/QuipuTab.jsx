import { useEffect, useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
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

function Grafico({ datasets, y, xMin = 0, alto = 260, unidad = '%', desc }) {
  const options = {
    responsive: true, maintainAspectRatio: false, animation: false, parsing: false, interaction: { mode: 'nearest', axis: 'x', intersect: false },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#FFFFFF', titleColor: TINTA, bodyColor: '#57534E', borderColor: BORDE, borderWidth: 1, filter: c => !c.dataset.label.startsWith('_'), callbacks: { title: c => (c[0] ? `${n(c[0].parsed.x)}% de actas` : ''), label: c => `${c.dataset.label}: ${n(c.parsed.y, unidad === '%' ? 2 : 0)}%` } } },
    scales: {
      x: { type: 'linear', min: xMin, max: 100, grid: { color: '#F5F0EB' }, ticks: { color: GRIS, font: { size: 12 }, maxTicksLimit: 6, callback: v => `${v}%` }, title: { display: true, text: 'Actas contadas', color: GRIS, font: { size: 12 } } },
      y: { min: y[0], max: y[1], grid: { color: c => (c.tick.value === 50 ? '#D6CFC4' : '#F5F0EB') }, ticks: { color: GRIS, font: { size: 12 }, stepSize: y[1] - y[0] > 50 ? 25 : 2, callback: v => `${v}%` } },
    },
  };
  return <div style={{ height: alto }} role="img" aria-label={desc}><Line data={{ datasets }} options={options} /></div>;
}

function NocheDe2026({ d }) {
  const [obs, setObs] = useState(false), L = obs ? d.con_observadas : d.filas, xy = (F, k) => F.map(f => ({ x: f.p, y: f[k] })), llama = L.find((f, i) => L.slice(i).every(g => g.ll));
  return (
    <section style={tarjeta}>
      <h3 style={h3}>La noche del 7 de junio, con los dos modelos</h3>
      <p style={p}>Porcentaje proyectado para Keiko Fujimori en cada corte real de ONPE. Terminó en {n(d.final, 2)}%. El modelo de junio empezó en 56.3%; Quipu, en {n(d.filas[0].m, 1)}%, y dudando.</p>
      <Leyenda items={[['Quipu 5.6 y su margen', QUIPU], ['Modelo de junio', JUNIO, true], ['Conteo de ONPE', CRUDO]]} />
      <Grafico desc="Proyección de Quipu, del modelo de junio y conteo de ONPE según el porcentaje de actas" y={[46, 58]} datasets={[...banda(xy(L, 'lo'), xy(L, 'hi')), linea('Conteo de ONPE', xy(L, 'c'), CRUDO), linea('Modelo de junio', d.junio.map(f => ({ x: f[0], y: f[1] })), JUNIO, { borderDash: [6, 4] }), linea('Quipu 5.6', xy(L, 'm'), QUIPU, { borderWidth: 3 })]} />
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, cursor: 'pointer', color: TINTA, fontSize: 14, minHeight: 44 }}>
        <input type="checkbox" checked={obs} onChange={e => setObs(e.target.checked)} style={{ width: 20, height: 20, marginTop: 1, accentColor: QUIPU }} />
        <span>Sumar las actas observadas. ONPE ya mostraba sus votos, aunque todavía no los contaba. {llama && <strong>{obs ? 'Con ellas' : 'Sin ellas'}, Quipu llama la elección el {llama.f}, con {n(llama.p)}% de actas.</strong>}</span>
      </label>
    </section>
  );
}

function OtraVez({ y, d }) {
  const x = d.cortes, c0 = x[0], xy = f => x.map(c => ({ x: c.p, y: f(c) }));
  return (
    <section style={{ ...tarjeta, flex: '1 1 320px', minWidth: 0 }}>
      <h3 style={h3}>{y}: Keiko contra {d.rival}</h3>
      <p style={p}>En el primer reporte ({n(c0.p, 0)}% de actas) ONPE le daba {n(c0.crudo, 1)}%. Quipu habría dicho <strong>{n(c0.q[2], 1)}% ±{n(c0.ic, 1)}</strong>: empate técnico. Terminó en {n(d.final, 2)}%.</p>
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
  const ex = useMemo(() => d && d.examen, [d]);
  if (error) return <div style={{ ...tarjeta, color: GRIS }}>No se pudieron cargar los datos. Recarga la página.</div>;
  if (!d) return <div style={{ ...tarjeta, color: GRIS }}>Cargando…</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ color: TINTA, fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Quipu 5.6</h2>
        <p style={{ ...p, margin: 0 }}>El modelo que proyecta la noche electoral, en primera y segunda vuelta. Compara cada distrito con cómo votó la última vez y calcula lo que falta. Reemplaza al que corrió el 7 de junio de 2026, que queda guardado como histórico.</p>
      </div>
      <NocheDe2026 d={d.r2_2026} />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{['2021', '2016'].map(y => <OtraVez key={y} y={y} d={d.recreacion[y]} />)}</div>
      <p style={{ ...p, color: GRIS, fontSize: 13, margin: '-4px 0 0' }}>Los votos de 2016 y 2021 son reales, mesa por mesa. El orden en que llegaron no se conoce: se probaron {d.recreacion['2021'].n} órdenes por año que pasan por las cifras que ONPE publicó esas noches. La franja cubre 90% de ellos.</p>
      <Primera d={d.primera} />
      <VotoEstable d={d.voto} />
      <section style={tarjeta}>
        <h3 style={h3}>El examen</h3>
        <p style={{ ...p, margin: 0 }}>Noches inventadas con votos reales alterados y órdenes de llegada al azar. En segunda vuelta: {miles(ex.segunda.noches)} noches, {ex.segunda.malas} con una llamada equivocada, y el resultado cayó dentro del margen en {n(ex.segunda.dentro)}% de los cortes. En primera: {miles(ex.primera.noches)} noches, {ex.primera.malas} con una llamada equivocada. El conteo crudo señalaba al perdedor en {n(ex.segunda.crudoMal, 0)}% de los cortes.</p>
      </section>
    </div>
  );
}
