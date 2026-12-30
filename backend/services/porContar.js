'use strict';
/**
 * Lo que queda por contar en cada región y en cada país, y para quién calcula Quipu esos votos. Lo contado es de ONPE.
 * Sirve para las dos vueltas: la tabla "Quedan X votos por contar" y la ficha de cada región salen de aquí, así dicen lo mismo.
 */
const lugares = require('./lugares'), { suma, EXT } = lugares, red = x => Math.round(x * 1e5) / 1e5;

/** Las dos vueltas con la misma forma: votos que se esperan al final en cada lugar y el % de cada candidato. */
function calculado(e, z) {
  if (e.tipo === 'primera') return z.lugares;
  const [A, B] = e.candidatos.map(c => c.codigo), f = x => ({ ubigeo: x.ubigeo, votos: x.votos, por: { [A]: x.proyectado, [B]: 100 - x.proyectado } }), X = z.exterior;
  return { deptos: z.domestico.deptos.map(f), paises: X.paises.map(f), exterior: f({ ubigeo: EXT, votos: X.N, proyectado: X.N ? 100 * X.K / X.N : 50 }) };
}
/**
 * Un lugar: lo que falta es lo esperado menos lo contado, y a cada quien le toca lo que le falta para llegar a su %.
 * En primera vuelta los % de los 38 suman más de 100, porque a los muy chicos el modelo les pone un mínimo. No se achica a los
 * de arriba para que cuadre: se muestran los que más sacarían, y el resto es la diferencia.
 */
function lugar(u, votos, pct, q) {
  const contados = suma(votos), total = pct >= 100 || !q ? contados : Math.max(contados, q.votos), falta = total - contados, para = {};
  if (falta > 0) for (const k in q.por) para[k] = Math.min(falta, Math.max(0, total * q.por[k] / 100 - (votos[k] || 0)));
  return { u, votos, contados, falta, para, pct: pct ?? (contados ? Math.min(99.9, 100 * contados / total) : 0) };
}
const mayores = (o, falta) => { const L = Object.entries(o).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 5), s = L.reduce((t, x) => t + x[1], 0); return L.map(([k, v]) => [k, Math.round(s > falta ? v * falta / s : v)]); }, juntar = (o, x) => { for (const k in x) o[k] = (o[k] || 0) + x[k]; return o; };

function porContar(e, { corte, z }) {
  const C = calculado(e, z), n = e.tipo === 'primera' ? 2 : 1, M = lugares.porRegion(corte), D = new Map((corte.departamentos || []).map(x => [lugares.regionDe(x.ubigeo), x.pct_actas])), P = new Map((corte.paises || []).map(x => [x.ubigeo, x])), qp = new Map(C.paises.map(x => [x.ubigeo, x]));
  const paises = [...new Set([...qp.keys(), ...P.keys()])].map(u => { const x = P.get(u) || { votos: {}, pct_actas: 0 }; return { ...lugar(u, x.votos, x.pct_actas, qp.get(u)), actas: x.actas_total || 0 }; });
  const R = C.deptos.map(q => { const u = lugares.regionDe(q.ubigeo); return lugar(u, M.get(u) || {}, M.has(u) ? D.get(u) : 0, q); });
  if (paises.length) {   // el extranjero es la suma de sus países; su % de actas, el promedio según cuántas actas tiene cada uno
    const x = { u: EXT, votos: {}, contados: 0, falta: 0, para: {}, pct: 0 }, peso = paises.some(p => p.actas) ? p => p.actas : p => p.contados + p.falta, T = paises.reduce((s, p) => s + peso(p), 0) || 1;
    for (const p of paises) { x.contados += p.contados; x.falta += p.falta; x.pct += peso(p) * p.pct / T; juntar(x.votos, p.votos); juntar(x.para, p.para); } R.push(x);
  } else R.push(lugar(EXT, M.get(EXT) || {}, D.get(EXT), C.exterior));
  const fila = (x, para) => ({ u: x.u, nombre: lugares.nombre(x.u), pct: red(x.pct), contados: x.contados, faltan: Math.round(x.falta), van: lugares.top(x.votos, n), ...(para ? { para: mayores(x.para, x.falta) } : {}) }), mas = (a, b) => b.faltan - a.faltan || b.contados - a.contados;
  const votos = Math.round(R.reduce((s, x) => s + x.falta, 0)); return { votos, para: mayores(R.reduce((o, x) => juntar(o, x.para), {}), votos), regiones: R.map(x => fila(x, true)).sort(mas), paises: paises.map(x => fila(x)).sort(mas) };
}
module.exports = { porContar };
