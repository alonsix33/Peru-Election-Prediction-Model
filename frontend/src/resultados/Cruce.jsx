import { actas } from '../textos';

/**
 * Cuándo pasaría adelante en el conteo de ONPE quien Quipu calcula que gana. Va justo debajo del titular, porque contesta lo que el titular deja
 * dando vueltas: "si va a ganar, ¿por qué ONPE muestra al otro?". Qué dice, y cuándo sale o se va, lo decide backend/services/lectura.js (cruce).
 * La regla mide actas: en tinta, lo que ONPE ya contó; en azul, dónde calculamos que pasa y su margen de error.
 */
export default function Cruce({ e }) {
  const x = e.cruce; if (!x) return null; const m = x.titulo.match(/^(.*?)([\d.]+%)(.*)$/), ini = x.ahora - Math.max(0.15, 0.4 * (100 - x.ahora)), en = p => `${(100 * (p - ini) / (100 - ini)).toFixed(2)}%`;
  return (
    <section className={`cruce${x.estado === 'ya' ? ' ya' : ''}`} aria-live={e.inventada ? 'off' : 'polite'}>
      <h2>{m ? <>{m[1]}<b>{m[2]}</b>{m[3]}</> : x.titulo}</h2>
      {x.p != null && <div className="cr-regla" aria-hidden="true"><div><i className="cr-ya" style={{ width: en(x.ahora) }} /><i className="cr-margen" style={{ left: en(Math.max(x.de, x.ahora)), right: `calc(100% - ${en(x.a)})` }} /><i className="cr-punto" style={{ left: en(x.p) }} /></div><p><span>Ahora, {actas(x.ahora)}</span><span>100%</span></p></div>}
      {x.detalle && <p>{x.detalle}</p>}
    </section>
  );
}
