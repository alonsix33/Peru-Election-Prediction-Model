'use strict';
/** Prueba el bookmarklet contra una ONPE simulada que se satura como en junio de 2026.  node scripts/historico_2026/test_bookmarklet.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, 'onpe_bookmarklet.js'), 'utf8').replace(/^startONPE\(\);$/m, 'globalThis.__t = { fetchDistritos, fetchProvincias, DIST_CATALOG, PROV_CATALOG };');
async function correr(nombre, falla, minDist) {
  let n = 0, act = 0, maxAct = 0; const avisos = [];
  const fetchFalso = async url => {
    n++; act++; maxAct = Math.max(maxAct, act); await new Promise(r => setImmediate(r)); act--;
    if (falla(n, maxAct)) { if (n % 2) throw new Error('timeout'); return { status: 503, ok: false, text: async () => '' }; }
    if (/idUbigeoDistrito=010102/.test(url)) return { status: 204, ok: true, text: async () => '' }; // sin votos todavía: no es falla
    return { status: 200, ok: true, text: async () => JSON.stringify({ data: [{ codigoAgrupacionPolitica: 8, totalVotosValidos: 10 }, { codigoAgrupacionPolitica: 10, totalVotosValidos: 9 }] }) };
  };
  const ctx = vm.createContext({ console: { log() {}, error() {}, warn: m => avisos.push(m) }, fetch: fetchFalso, AbortSignal, setInterval, clearInterval, setTimeout: f => setImmediate(f), Date, Math, JSON, Promise, Symbol, Array, Object });
  vm.runInContext(src, ctx);
  const d = await ctx.__t.fetchDistritos(), total = ctx.__t.DIST_CATALOG.length, u = new Set(d.map(x => x.ubigeo));
  const ok = d.length === u.size && d.length >= minDist(total) && !u.has('010102');
  console.log(`  ${ok ? '✅' : '❌'} ${nombre}: ${d.length} de ${total} distritos, ${n} consultas${avisos.length ? '; ' + avisos[0] : ''}`);
  return ok;
}
(async () => {
  console.log('\nBOOKMARKLET');
  const r = [
    await correr('ONPE sana', () => false, t => t - 1),
    await correr('se satura tras 1,500 consultas y se recupera', n => n > 1500 && n < 2100, t => t - 1),
    await correr('falla 20% al azar', () => Math.random() < 0.2, t => t * 0.98),
    await correr('caída total', () => true, () => 0),
  ];
  console.log(r.every(Boolean) ? '\n✅ Todo pasó\n' : '\n❌ Falló\n'); process.exit(r.every(Boolean) ? 0 : 1);
})();
