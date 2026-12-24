-- Cortes de cualquier elección, con TODOS los candidatos por distrito.
-- corte: { nacional, departamentos[], provincias[], distritos[], paises[] }; cada lugar trae { ubigeo, votos: { codigo: n }, pct_actas, actas_total }
CREATE TABLE IF NOT EXISTS cortes_onpe (
  id          BIGSERIAL PRIMARY KEY,
  eleccion    VARCHAR(24)  NOT NULL,
  captured_at TIMESTAMPTZ  NOT NULL,
  recibido_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  operador    VARCHAR(40),
  pct_actas   NUMERIC(6,3) NOT NULL,
  actas_total INTEGER,
  corte       JSONB        NOT NULL,
  observadas  JSONB,
  avisos      JSONB
);
CREATE INDEX IF NOT EXISTS idx_cortes_onpe_orden ON cortes_onpe(eleccion, captured_at, id);
