#!/usr/bin/env node
'use strict';
/** Junta los resultados de lab/ en frontend/public/quipu.json, que alimenta la pestaña Quipu. Correr después de cualquier examen nuevo. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')), r = (x, d = 3) => +x.toFixed(d);
const h = J('backend/data/historico/quipu_r2_2026.json'), v2 = J('backend/data/historico/proyecciones_v2_r2_2026.json'), MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const fecha = t => { const d = new Date(+new Date(t) - 5 * 3600e3), H = d.getUTCHours(); return `${d.getUTCDate()} de ${{ jun: 'junio' }[MES[d.getUTCMonth()]] || MES[d.getUTCMonth()]} a las ${H % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
const { decidir, lectura } = require('../backend/model/llamada');
const TEXTOS = [], texto = t => { if (!TEXTOS.includes(t)) TEXTOS.push(t); return TEXTOS.indexOf(t); };
const serie = L => [...L].sort((a, b) => a.pct_actas - b.pct_actas).map(f => ({ p: f.pct_actas, c: r(f.crudo), m: r(f.proy), lo: r(f.lo), hi: r(f.hi), t: +new Date(f.time), d: texto(lectura({ tipo: 'segunda', firmes: [], motivo: f.alerta, cruza: !(f.lo > 50 || f.hi < 50) }).detalle), f: fecha(f.time) })), jun = new Map(); for (const f of v2.filas) jun.set(f[1], f[3]);
const D = JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(R, 'lab/noches/resultados/examen_D.json.gz')))), L = J('lab/noches/resultados/llamada.json');
// Primera vuelta: una llamada firme de alguien que no pasó
const malaD = x => [...new Set(x.out.flatMap(v => v[10].split('|').filter(Boolean)))].some(c => !x.real.includes(c) && decidir(x.out.map(v => ({ t: 0, p: 100 * v[0], prob: v[10].split('|').includes(c) ? 1 : 0.5, alerta: '' }))).estado === 'llamada');
L.examenes.push({ id: 'D', que: 'Primera vuelta en vivo', noches: D.length, malas: D.filter(malaD).length });
const o = {
  r2_2026: { final: r(h.oficial.share, 5), filas: serie(h.filas), con_observadas: serie(h.con_observadas), junio: [...jun].sort((a, b) => a[0] - b[0]), llamada: Object.fromEntries(Object.entries(h.llamada).map(([k, v]) => [k, { p: v.pct_actas, t: +new Date(v.captured_at), f: fecha(v.captured_at) }])) },
  llamada: L, textos: TEXTOS,
  recreacion: J('lab/noches/resultados/recreacion.json'), primera: J('lab/noches/resultados/recreacion_primera.json'), voto: J('lab/historico/voto_estable.json'),
};
const f = path.join(R, 'frontend/public/quipu.json'); fs.writeFileSync(f, JSON.stringify(o)); console.log(f, Math.round(fs.statSync(f).size / 1024), 'KB', JSON.stringify(L.examenes));
