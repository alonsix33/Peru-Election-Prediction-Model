'use strict';
/** Rutas de la noche electoral: proyección de Quipu, recepción de cortes, salud e histórico. */
const express = require('express'), fs = require('fs'), path = require('path');
const { ELECCIONES, eleccion } = require('../config/elecciones'), cortes = require('../services/cortes'), quipu = require('../services/quipu'), { requiereAdmin } = require('./admin');
const D = path.join(__dirname, '..', 'data', 'historico');

module.exports = db => {
  const r = express.Router();
  const con = f => async (req, res) => { try { res.json(await f(req)); } catch (e) { if (e.code === '42P01') return res.json({ status: 'pre_election' }); if (!e.status) console.error('[noche]', e); res.status(e.status || 500).json({ error: e.status ? e.message : 'Error interno' }); } };

  // Lo que lee la página. La respuesta se arma una vez cada 10 segundos y se manda ya comprimida.
  const listo = f => async (req, res) => {
    try {
      const { crudo, gz, etag } = await f(req); res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=10', ETag: etag, Vary: 'Accept-Encoding' });
      if (req.headers['if-none-match'] === etag) return res.status(304).end(); if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return res.set('Content-Encoding', 'gzip').end(gz); res.end(crudo);
    } catch (e) { con(() => { throw e; })(req, res); }
  };
  r.get('/quipu', listo(req => quipu.paraPagina(db, req.query.eleccion)));
  r.get('/quipu/region/:region', listo(req => quipu.paraRegion(db, req.query.eleccion, req.params.region)));
  r.get('/elecciones', con(() => Object.keys(ELECCIONES).map(id => { const { tipo, nombre, fecha, estado, candidatos } = eleccion(id); return { id, tipo, nombre, fecha, estado, candidatos, activa: eleccion().id === id }; })));
  r.get('/onpe/salud', con(req => cortes.salud(db, req.query.eleccion)));
  r.get('/onpe/resultados/:eleccion.csv', async (req, res) => { try { res.type('text/csv; charset=utf-8').send(await cortes.csv(db, req.params.eleccion)); } catch (e) { res.status(e.status || 500).json({ error: e.status ? e.message : 'Error interno' }); } });
  r.post('/admin/cortes', requiereAdmin, con(async req => { const g = await cortes.guardar(db, req.body); quipu.olvidar(req.body.eleccion); return g; }));

  // Modelo que corrió la noche del 7 de junio de 2026, tal como quedó. Ver backend/model/historico
  r.get('/historico/junio-2026', con(() => ({ ...quipu.historial('r2_2026').junio, nota: 'Proyecciones guardadas por el modelo que estuvo en vivo. Reemplazado por Quipu 5.6.' })));
  r.get('/historico/quipu-2026', con(() => { const h = quipu.historial('r2_2026'); return { oficial: h.oficial, filas: h.filas, con_observadas: h.con_observadas }; }));
  // Resultados por distrito y por país: r1_2016, r2_2016, r1_2021, r2_2021, r1_2026, r2_2026
  r.get('/historico/resultados/:eleccion.csv', (req, res) => {
    const f = path.join(D, `${req.params.eleccion}.csv.gz`); if (!/^r[12]_\d{4}$/.test(req.params.eleccion) || !fs.existsSync(f)) return res.status(404).json({ error: 'No existe' });
    res.type('text/csv; charset=utf-8').send(require('zlib').gunzipSync(fs.readFileSync(f)));
  });
  return r;
};
