'use strict';
/** Protege una ruta con Authorization: Bearer <ADMIN_SECRET>. */
const crypto = require('crypto');
function requiereAdmin(req, res, next) {
  const s = process.env.ADMIN_SECRET; if (!s) return res.status(503).json({ error: 'ADMIN_SECRET no está configurado en el servidor' });
  const h = req.headers.authorization || '', t = Buffer.from(h.startsWith('Bearer ') ? h.slice(7) : ''), k = Buffer.from(s);
  if (t.length !== k.length || !crypto.timingSafeEqual(t, k)) return res.status(401).json({ error: 'Unauthorized' }); next();
}
module.exports = { requiereAdmin };
