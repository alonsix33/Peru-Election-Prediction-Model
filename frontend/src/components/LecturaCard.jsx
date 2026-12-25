import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
// Neutro mientras no hay llamada: el color de un candidato aparece una sola vez, cuando la lectura es firme.
const NEUTRO = { fondo: '#FFFFFF', borde: '#D6CFC4', tinta: '#1C1917' };

/** La lectura de Quipu en una frase. `lectura` = { estado, titulo, detalle }; `color` solo se usa si es firme o final. */
export function Lectura({ lectura, color, children }) {
  const firme = lectura.estado === 'llamada' || lectura.estado === 'final', c = firme && color ? { fondo: color, borde: color, tinta: '#FFFFFF' } : NEUTRO;
  return (
    <section aria-live="polite" style={{ background: c.fondo, border: `2px solid ${c.borde}`, borderRadius: 14, padding: '20px 20px 18px', transition: 'background-color .3s, border-color .3s' }}>
      <div style={{ color: c.tinta, fontSize: 'clamp(26px, 6.5vw, 38px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em', textWrap: 'balance' }}>{lectura.titulo}</div>
      <p style={{ color: firme ? '#FFFFFF' : '#57534E', fontSize: 15, lineHeight: 1.5, margin: '8px 0 0', maxWidth: 620 }}>{lectura.detalle}</p>
      {children}
    </section>
  );
}

/** Lo que dice Quipu ahora, para la elección activa. Pregunta al servidor cada 30 segundos. */
export function useQuipu() {
  const [d, setD] = useState(undefined);   // undefined: preguntando; null: el servidor no respondió
  useEffect(() => {
    let vivo = true; const leer = () => fetch(`${API}/api/quipu`).then(r => (r.ok ? r.json() : null)).then(j => { if (vivo) setD(antes => (j?.lectura ? j : antes ?? null)); }).catch(() => { if (vivo) setD(antes => antes ?? null); });
    leer(); const id = setInterval(leer, 30_000); return () => { vivo = false; clearInterval(id); };
  }, []);
  return d;
}

export default function LecturaCard({ d }) {
  if (!d) return null;
  const firme = (d.llamada || []).find(x => x.firme), quien = d.tipo === 'segunda' ? d.candidatos?.find(c => c.codigo === firme?.codigo) : null;
  return <Lectura lectura={d.lectura} color={oscurecer(quien?.color)} />;
}

const pc = (x, k = 1) => (x == null ? '' : `${Number(x).toLocaleString('es-PE', { minimumFractionDigits: k, maximumFractionDigits: k })}%`);
/** Noche electoral de cualquier elección: la lectura y la tabla de candidatos. */
export function NocheEnVivo({ d }) {
  const primera = d.tipo === 'primera', td = { padding: '12px 6px', textAlign: 'right', fontSize: 15, fontVariantNumeric: 'tabular-nums', color: '#1C1917' }, th = { ...td, padding: '8px 6px', fontSize: 13, fontWeight: 600, color: '#78716C' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ color: '#1C1917', fontSize: 22, fontWeight: 700, margin: 0 }}>{d.nombre}</h2>
      <LecturaCard d={d} />
      {d.candidatos?.length > 0 && (
        <section style={{ background: '#FFFFFF', border: '1px solid #E5E0D8', borderRadius: 14, padding: '16px 14px' }}>
          <p style={{ color: '#57534E', fontSize: 14, margin: '0 0 8px' }}>{pc(d.pct_actas)} de actas contadas{d.captured_at ? `, a las ${new Date(d.captured_at).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: 'numeric', minute: '2-digit' })}` : ''}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid #E5E0D8' }}><th style={{ ...th, textAlign: 'left' }}>Candidato</th><th style={th}>Conteo</th><th style={th}>Proyección</th></tr></thead>
            <tbody>{d.candidatos.slice(0, primera ? 6 : 2).map(c => <tr key={c.codigo} style={{ borderBottom: '1px solid #F0EDE8' }}><td style={{ ...td, textAlign: 'left' }}>{c.nombre || `Candidato ${c.codigo}`}</td><td style={{ ...td, color: '#78716C' }}>{pc(c.crudo)}</td><td style={{ ...td, fontWeight: 700 }}>{pc(c.proy)}<span style={{ display: 'block', color: '#78716C', fontWeight: 400, fontSize: 13 }}>{c.lo != null ? `${pc(c.lo)} a ${pc(c.hi)}` : ''}</span></td></tr>)}</tbody>
          </table>
        </section>
      )}
    </div>
  );
}

/** Tono del candidato con contraste suficiente para texto blanco. */
export const oscurecer = c => ({ '#F97316': '#C2410C', '#16A34A': '#15803D' }[c] || c || '#1C1917');
