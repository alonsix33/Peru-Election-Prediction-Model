SELECT id, captured_at, pct_actas, actas_total, actas_processed,
  keiko_votos AS k, sanchez_votos AS r,
  count(*) OVER () AS total_filas,
  (SELECT count(*) FROM jsonb_array_elements(dist) e) AS n_dist,
  (SELECT string_agg(concat_ws(':', e->>'ubigeo', e->>'keiko_votos', e->>'sanchez_votos', e->>'pct_actas'), ';') FROM jsonb_array_elements(dist) e) AS dist,
  (SELECT string_agg(concat_ws(':', e->>'ubigeo', e->>'keiko_votos', e->>'sanchez_votos', e->>'pct_actas'), ';') FROM jsonb_array_elements(prov) e) AS prov,
  (SELECT string_agg(concat_ws(':', e->>'ubigeo', e->>'keiko_votos', e->>'sanchez_votos', coalesce(e->>'pct_actas', ''), e->>'actas_total'), ';') FROM jsonb_array_elements(dept) e) AS dept,
  (SELECT string_agg(concat_ws(':', e->>'ubigeo', e->>'keiko_votos', e->>'sanchez_votos', e->>'pct_actas'), ';') FROM jsonb_array_elements(pais) e) AS pais,
  (SELECT string_agg(concat_ws(':', e->>'ubigeo', e->>'keiko_votos', e->>'sanchez_votos'), ';') FROM jsonb_array_elements(ext) e) AS ext
FROM (
  SELECT DISTINCT ON (round(pct_actas * 5)) id, captured_at, pct_actas, actas_total, actas_processed, keiko_votos, sanchez_votos,
    CASE jsonb_typeof(district_breakdown) WHEN 'array' THEN district_breakdown ELSE '[]' END AS dist,
    CASE jsonb_typeof(province_breakdown) WHEN 'array' THEN province_breakdown ELSE '[]' END AS prov,
    CASE jsonb_typeof(dept_breakdown) WHEN 'array' THEN dept_breakdown ELSE '[]' END AS dept,
    CASE jsonb_typeof(pais_breakdown) WHEN 'array' THEN pais_breakdown ELSE '[]' END AS pais,
    CASE jsonb_typeof(ext_breakdown) WHEN 'array' THEN ext_breakdown ELSE '[]' END AS ext
  FROM onpe_live_snapshots
  WHERE has_data AND pct_actas >= 93
  ORDER BY round(pct_actas * 5), CASE jsonb_typeof(district_breakdown) WHEN 'array' THEN jsonb_array_length(district_breakdown) ELSE 0 END DESC, captured_at DESC
) t
ORDER BY captured_at
