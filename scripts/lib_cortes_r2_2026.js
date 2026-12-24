'use strict';
/**
 * Lector de los 127 cortes reales de ONPE (segunda vuelta 2026) con votos por distrito.
 * Origen: lab/proyector_v3/data/real/*.csv.gz, exportados de onpe_live_snapshots.
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = path.join(__dirname, '..', 'lab', 'proyector_v3', 'data', 'real');

/** Resultado oficial JNE/ONPE al 100%: 9,223,396 contra 9,173,755 votos. */
const OFICIAL = { keiko: 9223396, sanchez: 9173755, share: 100 * 9223396 / (9223396 + 9173755) };

// Los CSV no traen comillas: las listas usan ':' y ';' como separadores.
const lista = (txt, extra) => (txt || '').split(';').filter(Boolean).map(z => {
  const [ubigeo, k, r, pct, total] = z.split(':');
  return { ubigeo, keiko_votos: +k, sanchez_votos: +r, ...(extra ? { pct_actas: pct ? +pct : null } : {}), ...(total ? { actas_total: +total } : {}) };
});

function leerCortes() {
  const out = [];
  for (const f of ['a', 'b', 'c']) {
    const lineas = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f + '.csv.gz'))).toString('utf8').trim().split(/\r?\n/);
    const cab = lineas[0].split(',');
    const filas = lineas.slice(1).map(l => Object.fromEntries(l.split(',').map((v, i) => [cab[i], v])));
    if (filas.length !== +filas[0].total_filas) throw new Error(`${f}.csv.gz incompleto: ${filas.length} de ${filas[0].total_filas} filas`);
    for (const x of filas) {
      const dist = lista(x.dist);
      if (dist.length !== +x.n_dist) throw new Error(`corte ${x.id} truncado: ${dist.length} de ${x.n_dist} distritos`);
      out.push({
        id: +x.id, captured_at: x.captured_at, pct_actas: +x.pct_actas, actas_total: +x.actas_total, keiko_votos: +x.k, sanchez_votos: +x.r,
        dept_breakdown: lista(x.dept, true).map(d => ({ nombre: '', ...d })), pais_breakdown: lista(x.pais, true), ext_breakdown: lista(x.ext),
        province_breakdown: lista(x.prov).map(p => ({ ...p, deptUbigeo: p.ubigeo.slice(0, 2) + '0000' })),
        district_breakdown: dist.map(d => ({ ...d, provUbigeo: d.ubigeo.slice(0, 4) + '00', deptUbigeo: d.ubigeo.slice(0, 2) + '0000' })),
      });
    }
  }
  return out.sort((a, b) => a.captured_at < b.captured_at ? -1 : 1);
}
module.exports = { leerCortes, OFICIAL };
