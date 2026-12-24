#!/usr/bin/env node
'use strict';
/** Junta los resultados de lab/ en frontend/public/quipu.json, que alimenta la pestaña Quipu. Correr después de cualquier examen nuevo. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')), r = (x, d = 3) => +x.toFixed(d);
const h = J('backend/data/historico/quipu_r2_2026.json'), v2 = J('backend/data/historico/proyecciones_v2_r2_2026.json'), MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const fecha = t => { const d = new Date(+new Date(t) - 5 * 3600e3), H = d.getUTCHours(); return `${d.getUTCDate()} de ${{ jun: 'junio' }[MES[d.getUTCMonth()]] || MES[d.getUTCMonth()]} a las ${H % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
const serie = L => [...L].sort((a, b) => a.pct_actas - b.pct_actas).map(f => ({ p: f.pct_actas, c: r(f.crudo), m: r(f.proy), lo: r(f.lo), hi: r(f.hi) })), jun = new Map(); for (const f of v2.filas) jun.set(f[1], f[3]);
// A qué hora iba cada porcentaje de actas la noche del 7 de junio de 2026
const HORA = Object.fromEntries([4, 8, 16, 20, 24, 28, 40, 48, 60, 70, 80, 88, 92].map(q => { const f = h.filas.find(x => x.pct_actas >= q); return [q, fecha(f.time)]; }));
const Z = f => JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(R, f)))), S = Z('lab/noches/resultados/examen_segunda.json.gz'), P = Z('lab/noches/resultados/examen_primera.json.gz'), cS = S.flatMap(x => x.out), cP = P.flatMap(x => x.out), pct = (L, f) => r(100 * L.filter(f).length / L.length, 1);
const o = {
  r2_2026: { final: r(h.oficial.share, 5), filas: serie(h.filas), con_observadas: serie(h.con_observadas), junio: [...jun].sort((a, b) => a[0] - b[0]), llamada: Object.fromEntries(Object.entries(h.llamada).map(([k, v]) => [k, { p: v.pct_actas, f: fecha(v.captured_at) }])) },
  llamada: J('lab/noches/resultados/llamada.json'), hora: HORA,
  recreacion: J('lab/noches/resultados/recreacion.json'), primera: J('lab/noches/resultados/recreacion_primera.json'), voto: J('lab/historico/voto_estable.json'),
  examen: { segunda: { noches: S.length, cortes: cS.length, malas: S.filter(x => x.out.some(y => y[5])).length, dentro: pct(cS, y => Math.abs(y[2]) < y[3]), crudoMal: pct(cS, y => y[6]) }, primera: { noches: P.length, cortes: cP.length, malas: P.filter(x => x.out.some(y => y[6])).length, duelo: pct(cP, y => y[3]) } },
};
const f = path.join(R, 'frontend/public/quipu.json'); fs.writeFileSync(f, JSON.stringify(o)); console.log(f, Math.round(fs.statSync(f).size / 1024), 'KB', JSON.stringify(o.examen));
