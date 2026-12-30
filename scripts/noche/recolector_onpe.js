/**
 * RECOLECTOR ONPE — se pega en la consola del navegador, dentro de la página de resultados de ONPE.
 * Sirve para primera y segunda vuelta: guarda a TODOS los candidatos por distrito.
 *
 * 1. Cambia las cuatro líneas de CONFIG en tu copia. NUNCA subas los valores reales al repo.
 * 2. Abre la página de resultados de ONPE, F12 → Console, pega todo y Enter.
 * 3. Deja la pestaña abierta y visible, con la computadora enchufada y sin suspenderse.
 *
 * Comandos: recolector.parar() · recolector.estado() · recolector.ahora() · recolector.descargar()
 * Dos personas pueden correrlo a la vez con distinto OPERADOR: el servidor lo admite y es lo recomendado.
 *
 * Por qué en el navegador: ONPE solo responde a su propia página; a un servidor externo le devuelve HTML.
 */
(() => {
  const CONFIG = {
    SERVIDOR: 'https://TU_SERVIDOR.up.railway.app',
    ADMIN_SECRET: 'TU_ADMIN_SECRET',
    ELECCION: 'r1_2031',        // id en backend/config/elecciones.js
    OPERADOR: 'operador-1',
    ID_ELECCION: null,          // null = lo pregunta a ONPE
    CADA_MIN: 3,                // minutos entre cortes
    OBSERVADAS_DESDE: 70,       // % de actas desde el que lee las actas observadas
    OBSERVADAS_CADA_MIN: 20,
  };
  if (typeof globalThis.__RECOLECTOR_CONFIG === 'object') Object.assign(CONFIG, globalThis.__RECOLECTOR_CONFIG);

  const API = '/presentacion-backend', FALLO = Symbol('fallo'), VOTOS_ESPECIALES = new Set(['80', '81', '82']);   // blancos, nulos, impugnados
  const S = { id: CONFIG.ID_ELECCION, catalogo: null, nombres: {}, partidos: {}, observadas: [], obsHora: 0, actas: new Map(), ultimo: null, enviados: 0, pendientes: [], enCurso: false, timer: null };
  const dormir = ms => new Promise(ok => setTimeout(ok, ms)), log = (...a) => console.log('🗳️', ...a);

  /** null = ONPE respondió que no hay datos; FALLO = la consulta no se completó y hay que reintentar. */
  async function pedir(ruta) {
    try {
      const r = await fetch(`${API}/${ruta}`, { signal: AbortSignal.timeout(15000) }); if (r.status === 204) return null; if (!r.ok) return FALLO;
      const t = await r.text(); if (!t.trim()) return null; if (t.trimStart().startsWith('<')) return FALLO; const j = JSON.parse(t); return j && j.data !== undefined ? j.data : j;
    } catch { return FALLO; }
  }
  /** Para las consultas de las que depende todo el corte. */
  async function insistir(ruta) { let r; for (const ms of [0, 800, 2500, 6000]) { if (ms) await dormir(ms); r = await pedir(ruta); if (r !== FALLO) return r; } return r; }
  async function varios(L, f, limite) { const out = new Array(L.length); let k = 0; await Promise.all(Array.from({ length: Math.min(limite, L.length) }, async () => { while (k < L.length) { const i = k++; out[i] = await f(L[i]); } })); return out; }
  /** Recorre todo y reintenta solo lo que falló, cada vez más despacio. El inicio rota: si algo se pierde, no es siempre lo mismo. */
  async function recorrer(L, f, limite, nombre) {
    const ini = Math.floor(Math.random() * L.length); let pend = [...L.slice(ini), ...L.slice(0, ini)]; const out = [];
    for (const [lim, espera] of [[limite, 0], [Math.ceil(limite / 3), 1500], [4, 4000]]) { if (!pend.length) break; if (espera) await dormir(espera); const r = await varios(pend, f, lim), mal = []; r.forEach((x, i) => { if (x === FALLO) mal.push(pend[i]); else if (x) out.push(x); }); pend = mal; }
    if (pend.length) console.warn(`⚠️ ${nombre}: ${pend.length} de ${L.length} no respondieron tras 3 intentos`); return out;
  }

  async function detectarEleccion() {
    if (S.id) return S.id; const d = await insistir('proceso/proceso-electoral-activo'); const id = d && d !== FALLO && (d.idEleccionPrincipal ?? d.idEleccion); if (!id) throw new Error('No pude leer idEleccion. Míralo en la pestaña Network (idEleccion=XX) y ponlo en CONFIG.ID_ELECCION'); return (S.id = id);
  }
  /** Lista de lugares: primero la de ONPE, que trae los distritos nuevos; si falla, la última guardada en el servidor. */
  async function cargarCatalogo() {
    if (S.catalogo) return S.catalogo; const us = new Set(), nodo = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(nodo); for (const k in x) { const v = x[k]; if (/ubigeo/i.test(k) && /^\d{5,6}$/.test(String(v))) us.add(String(v).padStart(6, '0')); else if (v && typeof v === 'object') nodo(v); } };
    const d = await insistir(`ubigeos/dep-prov-distritos?idEleccion=${S.id}`); if (d && d !== FALLO) nodo(d);
    let dist = [...us].filter(u => u < '900000' && !u.endsWith('00')), pais = [...new Set([...us].filter(u => u >= '900000' && u.slice(2, 4) !== '00').map(u => u.slice(0, 4) + '00'))], origen = 'ONPE';
    if (dist.length < 1800) { const r = await fetch(`${CONFIG.SERVIDOR}/api/historico/resultados/r1_2026.csv`), L = (await r.text()).trim().split('\n').slice(1).map(l => l.slice(0, 6)); dist = [...new Set([...dist, ...L.filter(u => u < '900000')])]; pais = [...new Set([...pais, ...L.filter(u => u >= '900000')])]; origen = 'copia del servidor'; }
    const corta = (L, n, z) => [...new Set(L.map(u => u.slice(0, n) + z))].sort(); S.catalogo = { departamentos: corta(dist, 2, '0000'), provincias: corta(dist, 4, '00'), distritos: dist.sort(), paises: pais.sort() };
    log(`Catálogo de ${origen}: ${S.catalogo.distritos.length} distritos, ${S.catalogo.paises.length} países`); return S.catalogo;
  }

  const filtro = u => { const ext = u >= '900000', n = u.endsWith('0000') ? 1 : u.endsWith('00') ? 2 : 3; return `idEleccion=${S.id}&idAmbitoGeografico=${ext ? 2 : 1}&tipoFiltro=ubigeo_nivel_0${n}&idUbigeoDepartamento=${u.slice(0, 2)}0000${n > 1 ? `&idUbigeoProvincia=${u.slice(0, 4)}00` : ''}${n > 2 ? `&idUbigeoDistrito=${u}` : ''}`; };
  function votosDe(L) { const v = {}; if (Array.isArray(L)) for (const c of L) { const k = String(c.codigoAgrupacionPolitica ?? c.adAgrupacionPolitica ?? ''); if (k && !VOTOS_ESPECIALES.has(k) && c.nombreCandidato) S.nombres[k] = String(c.nombreCandidato).trim(); if (k && !VOTOS_ESPECIALES.has(k) && c.nombreAgrupacionPolitica) S.partidos[k] = String(c.nombreAgrupacionPolitica).trim(); if (k && !VOTOS_ESPECIALES.has(k)) v[k] = Number(c.totalVotosValidos ?? c.adVotos ?? 0) || 0; } return v; }
  const suma = v => Object.values(v).reduce((a, b) => a + b, 0);
  const lugar = conActas => async u => {
    const [d, t] = await Promise.all([pedir('resumen-general/participantes?' + filtro(u)), conActas ? pedir('resumen-general/totales?' + filtro(u)) : null]); if (d === FALLO || t === FALLO) return FALLO;
    const votos = votosDe(d); if (!conActas && !suma(votos)) return null; const o = { ubigeo: u, votos }; if (t) { const p = t.actasContabilizadas ?? t.porcentajeActas; if (p != null) o.pct_actas = Number(p); if (t.totalActas != null) o.actas_total = Number(t.totalActas); } return o;
  };

  async function tomarCorte() {
    await detectarEleccion(); const C = await cargarCatalogo(), captured_at = new Date().toISOString(), tot = await insistir(`resumen-general/totales?idEleccion=${S.id}&tipoFiltro=eleccion`);
    const departamentos = await recorrer(C.departamentos, lugar(true), 12, 'departamentos'), [distritos, paises] = [await recorrer(C.distritos, lugar(false), 20, 'distritos'), await recorrer(C.paises, lugar(true), 10, 'países')], provincias = await recorrer(C.provincias, lugar(false), 20, 'provincias');
    let pct = tot && tot !== FALLO ? Number(tot.actasContabilizadas ?? tot.porcentajeActas) : NaN, total = tot && tot !== FALLO ? tot.totalActas : null;
    if (!Number.isFinite(pct)) { const L = [...departamentos, ...paises].filter(x => x.actas_total > 0 && x.pct_actas != null); total = L.reduce((s, x) => s + x.actas_total, 0); pct = total ? L.reduce((s, x) => s + x.actas_total * x.pct_actas, 0) / total : 0; }
    return { eleccion: CONFIG.ELECCION, operador: CONFIG.OPERADOR, captured_at, pct_actas: Math.round(pct * 1000) / 1000, actas_total: total ?? null, departamentos, provincias, distritos, paises, nombres: { ...S.nombres }, partidos: { ...S.partidos } };
  }
  /**
   * Actas observadas (las que van al JEE). ONPE muestra sus votos por mesa mucho antes de sumarlas al conteo.
   * En junio de 2026 fueron ~1,700 y definieron la elección; en la primera vuelta de abril, ~5,800. Por eso cada acta se lee una sola vez y se
   * recuerda (S.actas): en cada vuelta se piden solo las nuevas, hasta 800 para que ONPE no frene. Las que queden van en la siguiente.
   */
  async function leerObservadas() {
    const mesas = []; for (const amb of [1, 2]) {
      const p1 = await insistir(`actas?idAmbitoGeografico=${amb}&pagina=1&tamanio=100`); if (!p1 || p1 === FALLO) { if (p1 === FALLO) return null; continue; }
      const ver = p => { for (const a of p.content || []) if (/observ|jee/i.test(String(a.descripcionEstadoActa || ''))) mesas.push(String(a.codigoMesa).padStart(6, '0')); }; ver(p1);
      const pags = Array.from({ length: Math.max(0, (Number(p1.totalPaginas) || 1) - 1) }, (_, i) => i + 2); let n = 0; await recorrer(pags, async k => { const r = await pedir(`actas?idAmbitoGeografico=${amb}&pagina=${k}&tamanio=100`); if (r && r !== FALLO) { ver(r); n++; } return r === FALLO ? FALLO : null; }, 6, 'páginas de actas'); if (n < 0.98 * pags.length) return null;   // a medias engaña: mejor no usarla
    }
    const hoy = new Set(mesas); for (const m of S.actas.keys()) if (!hoy.has(m)) S.actas.delete(m);   // ya se resolvió: ONPE la cuenta
    await recorrer([...hoy].filter(m => !S.actas.has(m)).slice(0, 800), async m => {
      const L = await pedir(`actas/buscar/mesa?codigoMesa=${m}&idEleccion=${S.id}`); if (L === FALLO) return FALLO; const a = (Array.isArray(L) ? L : []).find(x => String(x.idEleccion) === String(S.id)); if (!a || !/observ|jee/i.test(String(a.descripcionEstadoActa || ''))) return null;
      let u = String(a.idUbigeo).padStart(6, '0'); if (u >= '900000') u = u.slice(0, 4) + '00'; const v = votosDe(a.detalle); if (suma(v)) S.actas.set(m, { u, v }); return null;
    }, 6, 'actas observadas');
    const M = new Map(); for (const { u, v } of S.actas.values()) { const z = M.get(u) || { ubigeo: u, votos: {}, actas: 0 }; for (const k in v) z.votos[k] = (z.votos[k] || 0) + v[k]; z.actas++; M.set(u, z); }
    return [...M.values()];
  }

  async function enviar(c) {
    try { const r = await fetch(`${CONFIG.SERVIDOR}/api/admin/cortes`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${CONFIG.ADMIN_SECRET}` }, body: JSON.stringify(c), signal: AbortSignal.timeout(30000) }), j = await r.json().catch(() => ({})); if (r.ok) { S.enviados++; return j; } console.error(`❌ El servidor respondió ${r.status}: ${j.error || ''}`); return r.status >= 500 ? null : { rechazado: true }; } catch (e) { console.error('❌ No pude enviar:', e.message); return null; }
  }
  async function ahora() {
    if (S.enCurso) return console.warn('⏭️ El corte anterior sigue en curso'); S.enCurso = true; const t0 = Date.now();
    try {
      const c = await tomarCorte(); if (!c.departamentos.some(d => suma(d.votos) > 0)) return log('Todavía no hay votos');
      if (c.pct_actas >= CONFIG.OBSERVADAS_DESDE && c.pct_actas < 100 && Date.now() - S.obsHora > CONFIG.OBSERVADAS_CADA_MIN * 6e4) { const o = await leerObservadas(); if (o) { S.observadas = o; S.obsHora = Date.now(); log(`Actas observadas: ${o.reduce((s, x) => s + x.actas, 0)}`); } else console.warn('⚠️ No pude leer completas las actas observadas; uso la lectura anterior'); }
      c.observadas = c.pct_actas < 100 ? S.observadas : []; S.ultimo = c; S.pendientes.push(c); if (S.pendientes.length > 40) S.pendientes.shift();
      while (S.pendientes.length) { const r = await enviar(S.pendientes[0]); if (!r) { console.warn(`⚠️ ${S.pendientes.length} corte(s) guardado(s) en la pestaña; se reenvían en el próximo ciclo`); break; } S.pendientes.shift(); if (r.id) log(`✅ Corte ${r.id}: ${c.pct_actas}% de actas, ${c.distritos.length} distritos, ${((Date.now() - t0) / 1000).toFixed(0)} s${r.avisos && r.avisos.length ? ' · ' + r.avisos.join(' · ') : ''}`); }
    } catch (e) { console.error('❌', e.message); } finally { S.enCurso = false; }
  }
  const parar = () => { clearInterval(S.timer); log('Detenido'); };
  function descargar() { if (!S.ultimo) return log('Todavía no hay cortes'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.ultimo)], { type: 'application/json' })); a.download = `${CONFIG.ELECCION}_${S.ultimo.pct_actas}.json`; a.click(); }
  globalThis.recolector = { ahora, parar, descargar, estado: () => ({ enviados: S.enviados, pendientes: S.pendientes.length, ultimo: S.ultimo && S.ultimo.pct_actas, observadas: S.observadas.length }), _: { tomarCorte, leerObservadas, S, CONFIG } };
  if (!globalThis.__RECOLECTOR_PRUEBA) { log(`Recolector de ${CONFIG.ELECCION} · un corte cada ${CONFIG.CADA_MIN} min`); ahora(); S.timer = setInterval(ahora, CONFIG.CADA_MIN * 60e3); }
})();
