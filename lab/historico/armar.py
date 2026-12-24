"""Archivo histórico: resultados presidenciales mesa por mesa y por distrito, 2016 · 2021 · 2026, ambas vueltas.

Lee clones locales de repos públicos (solo lectura) y escribe:
  mesas/<eleccion>.csv.gz                     una fila por mesa
  ../../backend/data/historico/<eleccion>.csv.gz   una fila por distrito o por país (exterior)
Cada elección se compara con el total oficial de ONPE; si no cuadra, el script se detiene.

  FUENTES=/ruta/con/los/clones python3 armar.py
"""
import csv, gzip, io, os, sys
import numpy as np, pandas as pd
F = os.environ.get('FUENTES', '/home/user'); A = os.path.dirname(os.path.abspath(__file__)); H = os.path.join(A, '../../backend/data/historico')
z6 = lambda s: s.astype(str).str.strip().str.zfill(6)

def y2016(v):
    B = f'{F}/anpicasso/dataeleccionesperu2016/Data ONPE/'
    f, cl = (('Primera Vuelta/actasPrimeraVuelta.txt', ['esperanza', 'fp', 'alianza_popular', 'fa', 'ap', 'dd', 'pp', 'progresando', 'orden', 'ppk']), ('Segunda Vuelta/actasSegundaVuelta.txt', ['ppk', 'fp']))[v - 1]
    D = pd.read_csv(B + f, sep=r'\s+', header=None, dtype=str, names=['mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', *cl])   # el README de la fuente pone blancos y nulos al final: es al revés
    return D, cl
def y2021(v):
    f = (f'{F}/jmcastagnetto/2021-elecciones-generales-peru-datos-de-onpe/presidencial-actas_ronderos.pe.csv.gz', f'{F}/jmcastagnetto/2021-segunda-vuelta-eleccion-presidencial-peru/datos/actas/actas_electorales_ronderos.pe.csv.gz')
    D = pd.read_csv(f[v - 1], dtype=str); D.columns = [c.split('_', 1)[1] if c.startswith(f'v{v}_') else c for c in D.columns]
    o = pd.read_csv(f[2 - v], dtype=str, usecols=['mesa', f'v{3 - v}_CCODI_UBIGEO']).set_index('mesa').iloc[:, 0]
    D['CCODI_UBIGEO'] = D.CCODI_UBIGEO.fillna(D.mesa.map(o)); f0 = D.CCODI_UBIGEO.isna(); print('2021: mesas sin distrito en ninguna vuelta', f0.sum(), 'votos', pd.to_numeric(D[f0].emitidos).sum()); D = D[~f0]
    cl = ['perulibre', 'fp', 'rp', 'avpais', 'ap', 'jpp', 'app', 'vn', 'pp', 'sp', 'upp', 'ppc', 'fa', 'morado', 'pnp', 'dd', 'pps', 'runa'] if v == 1 else ['perulibre', 'fp']
    return D.rename(columns=dict(CCODI_UBIGEO='ubigeo', NNUME_HABILM='electores', blanco='blancos')), cl
def y2026(v):
    R = f'{F}/oscarzamora/' + ('onpeescraper' if v == 1 else 'onpe-scraper-2026-2') + '/output/'
    M = pd.read_csv(R + 'mesas_data.txt', sep='\t', dtype=str, encoding='utf-8-sig').rename(columns=dict(codigo_mesa='mesa', id_ubigeo='ubigeo', electores_habiles='electores', votos_emitidos='emitidos'))
    V = pd.read_csv(R + 'votos.txt', sep='\t', encoding='utf-8-sig', usecols=['codigo_mesa', 'partido_id', 'votos'], dtype={'codigo_mesa': str})
    V = V.pivot_table(index='codigo_mesa', columns='partido_id', values='votos', aggfunc='sum', fill_value=0); V.columns = [str(int(c)) for c in V.columns]
    V.index = V.index.str.zfill(6); M['mesa'] = z6(M.mesa); D = M[['mesa', 'ubigeo', 'electores', 'emitidos']].merge(V.reset_index().rename(columns={'codigo_mesa': 'mesa', '80': 'blancos', '81': 'nulos', '82': 'impugnados'}), on='mesa', how='left')
    cl = sorted([c for c in D.columns if c.isdigit()], key=int)
    if v == 2:   # hora en que cada mesa apareció contabilizada (historial público de git, ver llegada.py)
        D = D.merge(pd.read_csv(A + '/llegada_7j.csv.gz', dtype=str), on='mesa', how='left')
    return D, cl

def distritos2021r1(G, cl):
    """A la fuente por mesa le faltan 10,285 mesas de la primera vuelta 2021 (sobre todo Lima y exterior).
    Para el Perú se usa la tabla distrital de ONPE; el exterior queda incompleto y se marca con mesas = 0 votos."""
    B = f'{F}/jmcastagnetto/2021-elecciones-generales-peru-datos-de-onpe/'
    P = pd.read_csv(B + 'presidencial-resultados-partidos.csv', dtype={'ubigeo': str, 'cod_partido': str}); N = {'12': 'pnp', '05': 'fa', '11': 'morado', '17': 'pps', '22': 'vn', '01': 'ap', '03': 'avpais', '18': 'pp', '08': 'jpp', '15': 'ppc', '07': 'fp', '21': 'upp', '20': 'rp', '19': 'runa', '10': 'sp', '14': 'perulibre', '04': 'dd', '02': 'app'}
    P['c'] = P.cod_partido.str[-2:].map(N); T = P.pivot_table(index='ubigeo', columns='c', values='total_votos', aggfunc='sum', fill_value=0)
    X = pd.read_csv(B + 'presidencial-datos-votos.csv', dtype={'ubigeo': str}); M = X.pivot_table(index='ubigeo', columns='metrica', values='cantidad', aggfunc='sum', fill_value=0)
    com = G.index.intersection(T.index); print('  2021 v1: distritos con tabla oficial', len(com), 'de', (G.index.str[:1] != '9').sum(), '| métricas', list(M.columns))
    G.loc[com, cl] = T.loc[com, cl].values
    for a, b in (('blancos', 'BLANCO'), ('nulos', 'NULOS')):
        c = [q for q in M.columns if b in q][0]; G.loc[com, a] = M.reindex(com)[c].fillna(0).astype(int).values
    q = [c for c in M.columns if 'EMITIDOS' in c][0]; G.loc[com, 'emitidos'] = M.reindex(com)[q].fillna(0).astype(int).values
    E = pd.read_csv(B + 'presidencial-datos-generales.csv', dtype=str).drop_duplicates('ubigeo').set_index('ubigeo').reindex(com)
    G.loc[com, 'electores'] = pd.to_numeric(E.ELECTORES_HABIL.str.replace(',', '')).fillna(0).astype(int).values; G.loc[com, 'mesas'] = pd.to_numeric(E.ACTAS_PROCESADAS.str.replace(',', '')).fillna(0).astype(int).values
    return G

# Totales oficiales de ONPE al 100% (votos por organización)
OFICIAL = {
    'r1_2016': dict(fp=6115073, ppk=3228661, fa=2874940), 'r2_2016': dict(ppk=8596937, fp=8555880),
    'r1_2021': dict(perulibre=2724752, fp=1930762, rp=1692279, avpais=1673401), 'r2_2021': dict(perulibre=8836380, fp=8792117),
    'r1_2026': {'8': 2877678, '10': 2015114, '35': 1993905, '16': 1837517, '14': 1698903}, 'r2_2026': {'8': 9223396, '10': 9173755},
}
if __name__ == '__main__':
    os.makedirs(H, exist_ok=True); mal = []
    for e in OFICIAL:
        D, cl = {'2016': y2016, '2021': y2021, '2026': y2026}[e[3:]](int(e[1]))
        D['mesa'] = z6(D.mesa); D['ubigeo'] = z6(D.ubigeo); num = [c for c in ('electores', 'emitidos', 'blancos', 'nulos', 'impugnados', *cl) if c in D]
        for c in num: D[c] = pd.to_numeric(D[c], errors='coerce').fillna(0).clip(lower=0).astype(int)
        D = D.sort_values('mesa'); dup = D.mesa.duplicated().sum(); col = ['mesa', 'ubigeo', *num, *(['llegada'] if 'llegada' in D else [])]
        dif = {c: int(D[c].sum()) - t for c, t in OFICIAL[e].items()}; ok = dup == 0 and all(abs(x) <= 1e-3 * OFICIAL[e][c] for c, x in dif.items()); mal += [] if ok else [e]
        D[col].to_csv(f'{A}/mesas/{e}.csv.gz', index=False, compression=dict(method='gzip', compresslevel=9, mtime=0))
        D['ubigeo'] = np.where(D.ubigeo.str[:2].astype(int) >= 90, D.ubigeo.str[:4] + '00', D.ubigeo)
        G = D.groupby('ubigeo')[num].sum(); G.insert(0, 'mesas', D.groupby('ubigeo').size())
        if e[1] == '2':   # dispersión del voto entre mesas de un mismo distrito, en puntos
            n = D[cl[0]] + D[cl[1]]; w = n.clip(lower=1e-9); sh = 100 * D[cl[0]] / w; u = D.ubigeo; W = w.groupby(u).sum(); mu = (sh * w).groupby(u).sum() / W
            G['sd'] = np.sqrt((w * (sh - u.map(mu)) ** 2).groupby(u).sum() / W).round(3)
        if e == 'r1_2021': G = distritos2021r1(G, cl); dif = {c: int(G[c].sum()) - t for c, t in OFICIAL[e].items()}; ok = all(abs(x) <= .035 * OFICIAL[e][c] for c, x in dif.items()); mal = [q for q in mal if q != e] + ([] if ok else [e])
        G.to_csv(f'{H}/{e}.csv.gz', compression=dict(method='gzip', compresslevel=9, mtime=0))
        ex = G.index.str[:2].astype(int) >= 90
        print(e, 'mesas', len(D), 'distritos', (~ex).sum(), 'países', ex.sum(), 'dif. con oficial', dif, 'OK' if ok else 'NO CUADRA', '| KB', os.path.getsize(f'{A}/mesas/{e}.csv.gz') // 1024, os.path.getsize(f'{H}/{e}.csv.gz') // 1024)
    sys.exit(f'No cuadran: {mal}' if mal else 0)
