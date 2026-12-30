#!/usr/bin/env node
'use strict';
/**
 * ¿Algún texto se sale de su caja, se corta o se monta sobre otro? Abre la página en 15 anchos y en cada momento de una elección,
 * también con nombres larguísimos, y mide el texto dibujado. Desbordar la pantalla no es lo único que se ve mal.
 *   cd frontend && npm run build && cd .. && node scripts/pruebas/pantallas.js [320,360,412]      ~1 min. Necesita Playwright con Chromium
 */
const path = require('path'), R = path.join(__dirname, '..', '..'), { chromium } = require('playwright'), { servir } = require('./lib_sitio');
const Q = require(R + '/backend/services/quipu'), C = require(R + '/backend/services/cortes'), F = require('./lib_base_falsa'), NI = require('../noche/noche_inventada'), LARGO = 'María de los Ángeles Santisteban Goicochea Montenegro';
const medir = () => {
  const out = [], ve = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !s.clipPath.includes('50%'); }, corto = t => t.trim().slice(0, 28), T = [];
  const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) {
    const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('script,style,noscript,option,.lleno')) continue; { let d = e.closest('details:not([open])'), dentro = false; for (; d; d = d.parentElement && d.parentElement.closest('details:not([open])')) if (!(d.firstElementChild.contains(e))) dentro = true; if (dentro) continue; } let ok = true; for (let x = e; x && ok; x = x.parentElement) ok = ve(x); if (!ok) continue;
    const g = document.createRange(); g.selectNodeContents(n); const C = [...g.getClientRects()].filter(r => r.width > 1 && r.height > 1); if (!C.length) continue; const capa = e.closest('.mando') ? 'mando' : e.closest('.franja') ? 'franja' : 'pagina', svg = e.closest('svg');
    // 1. dentro del espacio útil (sin el relleno) de cada caja que lo contiene
    if (!svg) for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'inline' || s.display === 'contents') continue; const b = x.getBoundingClientRect(), L = b.left + parseFloat(s.borderLeftWidth) + Math.min(parseFloat(s.paddingLeft), 40), D = b.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight); for (const r of C) if (r.right > D + 1.5 || r.left < L - 1.5) { out.push(`se sale de <${x.tagName.toLowerCase()}.${String(x.className.baseVal ?? x.className).split(' ')[0]}> por ${Math.max(r.right - D, L - r.left).toFixed(0)}px: "${corto(n.data)}"`); x = document.body; break; } if (x === document.body) break; if (/^(BUTTON|A|LI|TD|TH)$/.test(x.tagName) || x.className === 'sello') { const h = parseFloat(getComputedStyle(e).fontSize) * 0.4; for (const r of C) if ((r.top + r.bottom) / 2 + h > b.bottom || (r.top + r.bottom) / 2 - h < b.top) { out.push(`se sale en alto de <${x.tagName.toLowerCase()}>: "${corto(n.data)}"`); break; } } }
    // el alto de la letra, no el de la línea
    const px = parseFloat(getComputedStyle(e).fontSize), op = +getComputedStyle(e.closest('svg text') || e).opacity; for (const r of C) { const m = (r.top + r.bottom) / 2, h = px * 0.36; T.push({ n, t: corto(n.data), l: r.left, r: r.right, a: m - h, b: m + h, capa, svg, op }); }
  }
  // 2. uno encima de otro
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = T[i], q = T[j]; if (p.n === q.n || p.capa !== q.capa) continue; const x = Math.min(p.r, q.r) - Math.max(p.l, q.l), y = Math.min(p.b, q.b) - Math.max(p.a, q.a); if (x > 1.5 && y > 1.5) out.push(`"${p.t}" sobre "${q.t}" (${x.toFixed(0)}x${y.toFixed(0)}px)`); }
  // 3. cortado con puntos suspensivos, y botones demasiado chicos para el dedo
  document.querySelectorAll('*').forEach(e => { const s = getComputedStyle(e); if (s.textOverflow === 'ellipsis' && ve(e) && e.scrollWidth > e.clientWidth + 1) out.push(`cortado: "${corto(e.innerText)}"`); });
  if (innerWidth < 500) document.querySelectorAll('button,select,summary,.final').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && b.height + (e.closest('.que') ? 10 : 0) < 43.5 && ve(e)) out.push(`botón de ${b.height.toFixed(0)}px: "${corto(e.innerText)}"`); });
  // 4. icono o casilla que tapa texto
  document.querySelectorAll('.icono,.logo,.aspa').forEach(e => { if (!ve(e)) return; const b = e.getBoundingClientRect(), capa = e.closest('.mando') ? 'mando' : e.closest('.franja') ? 'franja' : 'pagina'; if (!b.width) return; for (const q of T) if (q.capa === capa && Math.min(b.right, q.r) - Math.max(b.left, q.l) > 1 && Math.min(b.bottom, q.b) - Math.max(b.top, q.a) > 1) out.push(`icono sobre "${q.t}"`); });
  return [...new Set(out)];
};
/** Abre el extranjero y sus dos desglosables. Lo que se toca no puede moverse de su sitio: agregar filas no debe llevarse la pantalla */
const tocar = async () => { const out = [], ya = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); for (const q of ['button.pc-fila', '.pc-abre', '.pc-abre:last-of-type']) { const b = document.querySelector(q); if (!b || b.ariaExpanded === 'true') continue; b.scrollIntoView({ block: 'center' }); await ya(); const y = b.getBoundingClientRect().top; b.click(); await ya(); const d = b.getBoundingClientRect().top - y; if (Math.abs(d) > 1) out.push(`al tocar "${b.innerText.slice(0, 20)}" se mueve ${d.toFixed(0)}px`); if (b.ariaExpanded !== 'true') out.push(`"${b.innerText.slice(0, 20)}" no abre`); } scrollTo(0, 0); return out; };
async function largos() { // una elección con candidatos de nombre larguísimo, en cuatro momentos de cada vuelta
  const N = NI.preparar(31, {}), db = F(), J = []; let t = Date.now() - 864e5;
  for (const id of ['r1_9999', 'r2_9999']) for (const [k, c] of N[id].entries()) { t += 6e5; await C.guardar(db, { eleccion: id, captured_at: new Date(t).toISOString(), ...c, ...(c.nombres ? { nombres: Object.fromEntries(Object.keys(c.nombres).map((x, i) => [x, i % 2 ? c.nombres[x] : LARGO])) } : {}) }); if (![1, 14, 30, N[id].length - 1].includes(k)) continue; const j = await Q.proyeccionActual(db, id); if (id === 'r2_9999') { j.candidatos[0].nombre = LARGO; j.lectura.titulo = j.lectura.titulo.replace(/^Gan.*$/, `Gana ${LARGO}`); } J.push([`nombres largos ${id} ${Math.round(j.pct_actas)}%`, { datos: j }]); }
  return J;
}
(async () => {
  const s = await servir(), IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const ANCHOS = (process.argv[2] || '320,340,360,375,390,412,430,480,600,768,819,900,1024,1280,1536').split(',').map(Number), V = [['segunda vuelta 2026', {}], ['para instalar en iPhone', { ua: IPHONE }], ['para instalar con botón', { boton: 1 }], ['primera vuelta 2026', { q: '?eleccion=r1_2026' }], ['nuestras pruebas', { hash: '#pruebas' }], ...['r2', 'r1'].flatMap(v => [0, 2, 8, 14, 20, 28].map(i => [`inventada ${v}, momento ${i}`, { hash: '#en-vivo', v, i }])), ...await largos()];
  const b = await chromium.launch(), M = new Map(), cola = ANCHOS.flatMap(w => V.map(v => [w, ...v])); let n = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (cola.length) {
    const [w, k, o] = cola.shift(), c = await b.newContext({ viewport: { width: w, height: 840 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...(o.ua ? { userAgent: o.ua } : {}) }), p = await c.newPage(), er = []; p.on('pageerror', e => er.push('error: ' + e.message)); await s.api(p, o.datos); await p.route(/googletagmanager/, r => r.abort());
    await p.goto(`${s.url}${o.q || ''}${o.hash || ''}`); await p.waitForSelector(o.v ? '.mando' : '.cols,.noches'); if (o.boton) await p.evaluate(() => dispatchEvent(new Event('beforeinstallprompt'))); if (o.v) { if (o.v === 'r1') await p.locator('.que button').click(); await p.locator('.mando input').fill(String(o.i)); }
    const abrir = q => p.evaluate(q_ => [...document.querySelectorAll(q_)].slice(0, 40).forEach(d => { d.open = true; }), q); await abrir('details'); await p.waitForTimeout(400); await abrir('.lugares details'); const mal = await p.evaluate(tocar); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const L = await p.evaluate(medir), mapa = p.locator('.pc-vista button').nth(1); await p.evaluate(() => scrollTo(0, 1200)); await p.waitForTimeout(250); L.push(...await p.evaluate(medir)); if (await mapa.count()) { await mapa.evaluate(b => b.click()); await p.waitForTimeout(150); L.push(...await p.evaluate(medir)); } for (const x of new Set([...er, ...mal, ...L])) M.set(x, [...(M.get(x) || []), `${w} ${k}`]); n++; await c.close(); } }));
  await b.close(); s.cerrar(); [...M].sort((x, y) => y[1].length - x[1].length).slice(0, 40).forEach(([x, z]) => console.log(`❌ ${x}  (${z.length}: ${z[0]})`)); console.log(M.size ? `\n${M.size} problemas en ${n} pantallas` : `✅ ${n} pantallas en ${ANCHOS.length} anchos: nada se sale, se corta ni se monta`); process.exit(M.size ? 1 : 0);
})();
