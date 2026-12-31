#!/usr/bin/env python3
"""Arma el archivo de las elecciones regionales y municipales de 2010, 2014, 2022 y 2026.

  FUENTES=carpeta python3 -I lab/historico/regionales/armar.py [mesas|segunda|noche|verificar]     (sin nada: todo, ~1 min. verificar no necesita FUENTES)

La carpeta FUENTES lleva: erm2026/ (git clone de fastestShipper/erm2026, con toda su historia), dashboard-erm-2026/ (cmucching), quien-gano/ (mango-sphere) y
d2010/, d2014/, d2022/ con los .zip de datosabiertos.gob.pe. De dónde sale cada uno: README.md de esta carpeta.
Los DNI de los candidatos vienen en la fuente y aquí se dejan fuera a propósito.
"""
import collections, csv, datetime, glob, gzip, io, itertools, json, os, re, subprocess, sys, zipfile
from multiprocessing import Pool
F, AQUI = os.environ.get('FUENTES', ''), os.path.dirname(os.path.abspath(__file__))
TIPOS = {'provincial': 'Municipal_Provincial', 'distrital': 'Municipal_Distrital', 'gobernador': 'Gobernador_Vicegobernador'}
NO_VALIDOS = {80: 'blancos', 81: 'nulos', 82: 'impugnados'}


def guarda(ruta, cab, filas):
    ruta = os.path.join(AQUI, ruta); os.makedirs(os.path.dirname(ruta), exist_ok=True); b = io.StringIO(); w = csv.writer(b, lineterminator='\n'); w.writerow(cab); n = 0
    for f in filas: w.writerow(f); n += 1
    with open(ruta, 'wb') as h, gzip.GzipFile(filename='', mode='wb', fileobj=h, compresslevel=9, mtime=0) as g: g.write(b.getvalue().encode())
    return f'{os.path.relpath(ruta, AQUI)}: {n} filas, {os.path.getsize(ruta) / 1e6:.1f} MB'


def votos(v): return ' '.join(f'{k}:{n}' for k, n in sorted(v.items(), key=lambda x: (-x[1], x[0])) if n)


def filas_portal(ruta, malas):
    """Tres mañas del portal: tildes a veces en Windows-1252, un partido de 2010 con un salto de línea en su nombre y filas a las que les faltan pedazos"""
    z = zipfile.ZipFile(ruta); previa = ''
    with z.open(z.namelist()[0]) as h:
        for i, b in enumerate(h):
            try: l = b.decode('utf-8-sig')
            except UnicodeDecodeError: l = b.decode('cp1252')
            l = (previa + l).rstrip('\r\n'); c = l.split(';'); previa = ''
            if len(c) == 11 and c[0].isdigit() and c[9].isdigit(): previa = l + ' '; continue
            if i == 0: continue
            if len(c) != 16 or not all(c[j].isdigit() for j in (0, 5, 9, 11)): malas.append(l); continue
            yield c


def antiguas(a):
    """2010, 2014 y 2022: el portal trae una fila por mesa y partido; aquí queda una por mesa"""
    y, t = a; M, P, E, malas = {}, {}, collections.Counter(), []
    for u, _, _, _, _, mesa, estado, _, _, c, partido, n, *resto in filas_portal(f'{F}/d{y}/{TIPOS[t]}.zip', malas):
        k, c = (mesa, u), int(c); m = M.get(k)
        if m is None: m = M[k] = [estado.strip(), *resto, {}]; E[m[0]] += 1
        m[5][c] = m[5].get(c, 0) + int(n); P[u[:2], c] = partido.strip()
    if malas: E[f'filas dañadas en {y} {t}, fuera'] = len(malas)
    return y, t, guarda(f'mesas/{t}_{y}.csv.gz', ['mesa', 'ubigeo', 'estado', 'electores', 'blancos', 'nulos', 'impugnados', 'votos'], ([*k, *m[:5], votos(m[5])] for k, m in sorted(M.items()))), {(d, c, n) for (d, c), n in P.items()}, dict(E)


def mesas():
    with Pool(3) as p: R = p.map(antiguas, [(y, t) for y in (2010, 2014, 2022) for t in TIPOS], 1)
    partidos = set()
    for y, t, m, P, E in R: print(m, E); partidos |= {(y, t, d, c, n) for d, c, n in P}
    L, por = {}, {3: [], 4: []}
    for f in sorted(glob.glob(f'{F}/dashboard-erm-2026/data/mesas/*.gz')):
        for x in gzip.open(f):
            j = json.loads(x); v = {int(k): n for k, n in j['v'].items() if n}; L[j['lc']] = (f"{j['u']:06d}", j['ln']); b = [v.pop(k, 0) for k in NO_VALIDOS]
            por[j['e']].append([j['m'], f"{j['u']:06d}", j['st'], j['el'], j['em'], *b, j['lc'], votos(v)])
    for e, t in ((3, 'provincial'), (4, 'distrital')): print(guarda(f'mesas/{t}_2026.csv.gz', ['mesa', 'ubigeo', 'estado', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'local', 'votos'], sorted(por[e])))
    print(guarda('locales_2026.csv.gz', ['local', 'ubigeo', 'nombre'], ([k, *v] for k, v in sorted(L.items()))))
    O = []
    for t, f in (('gobernador', 'regional_departamentos'), ('provincial', 'municipal_provincias'), ('distrital', 'municipal_distritos'), ('provincial_en_lima', 'municipal_lima')):
        for r in json.load(open(f'{F}/dashboard-erm-2026/data/{f}.json')):
            if not r.get('participantes'): continue
            T = r['totales']; P = {p['codigoAgrupacionPolitica']: p for p in r['participantes']}
            O.append([t, r['ubigeo'], r['nombre'], T['contabilizadas'], T['totalActas'], T['totalVotosEmitidos'], T['totalVotosValidos'], votos({k: p['totalVotosValidos'] or 0 for k, p in P.items() if k not in NO_VALIDOS})])
            if t != 'provincial_en_lima': partidos |= {(2026, t, r['ubigeo'], k, p['nombreAgrupacionPolitica'].strip(), (p.get('nombreCandidato') or '').strip()) for k, p in P.items() if k not in NO_VALIDOS}
    print(guarda('oficial_2026.csv.gz', ['eleccion', 'ubigeo', 'nombre', 'contadas', 'actas', 'emitidos', 'validos', 'votos'], O))
    print(guarda('partidos.csv.gz', ['anio', 'eleccion', 'donde', 'codigo', 'partido', 'candidato'], sorted((*x, '')[:6] for x in partidos)))


def segunda():
    j = json.load(open(f'{F}/quien-gano/frontend/src/data/resultados.json')); O = []
    for k, x in j.items():
        if x.get('vuelta2'): a, b, z = x['vuelta2']['a'], x['vuelta2']['b'], x['vuelta2']; O.append([k.split('|')[1], z['actas'], a['party'], a['name'], a['pct'], b['party'], b['name'], b['pct'], 'si' if a['party'] == x['a']['party'] else 'no'])
    print(guarda('segunda_vuelta_2026.csv.gz', ['region', 'pct_actas', 'gano', 'candidato', 'pct', 'segundo', 'candidato_segundo', 'pct_segundo', 'iba_primero_en_primera_vuelta'], O))


def hora(t): return datetime.datetime.fromtimestamp(t - 5 * 3600, datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
def ms(f): return None if not f else f / 1000 if isinstance(f, (int, float)) else datetime.datetime.fromisoformat(f.replace('Z', '+00:00')).timestamp()


def noche():
    """Cada versión de cada respuesta de ONPE que quedó en el historial de git: una fila por lugar y por foto"""
    R = f'{F}/erm2026'; o = subprocess.run(['git', '-C', R, 'log', '--reverse', '--raw', '--no-abbrev', '--no-renames', '--format=@%ct', '--', *(f'data/onpe/eleccion-{e}' for e in (1, 3, 4))], capture_output=True, text=True, check=True).stdout; ev, t = [], 0
    for l in o.split('\n'):
        if l.startswith('@'): t = int(l[1:])
        elif l.startswith(':'):
            a, ruta = l.split('\t'); m = re.fullmatch(r'data/onpe/eleccion-(\d)/(dep|prov|dist)-(\d+)-(totales|participantes)\.json', ruta); h = a.split()[3]
            if m and h.strip('0'): ev.append((t, int(m[1]), m[2], m[3], m[4], h))
    s = subprocess.run(['git', '-C', R, 'cat-file', '--batch'], input='\n'.join(sorted({e[5] for e in ev})).encode(), capture_output=True, check=True).stdout; B, i = {}, 0
    while i < len(s):
        j = s.index(b'\n', i); h, _, n = s[i:j].split(); i = j + 2 + int(n)
        try: B[h.decode()] = json.loads(s[j + 1:i - 1])['data']
        except (ValueError, KeyError): pass
    V, S, N = collections.defaultdict(dict), collections.defaultdict(list), set()
    for t, g in itertools.groupby(ev, key=lambda e: e[0]):
        toca = set()
        for _, e, n, u, c, h in g:
            if h in B: V[e, n, u][c] = B[h]; toca.add((e, n, u))
        for e, n, u in sorted(toca):
            v = V[e, n, u]
            if not v.get('totales') or not v.get('participantes'): continue
            T, P = v['totales'], {p['codigoAgrupacionPolitica']: p['totalVotosValidos'] or 0 for p in v['participantes']}; N |= {(e, u, p['codigoAgrupacionPolitica'], (p['nombreAgrupacionPolitica'] or '').strip()) for p in v['participantes']}
            b = [P.pop(k, 0) for k in NO_VALIDOS]; q = ms(T.get('fechaActualizacion')); f = [T.get('contabilizadas') or 0, T.get('totalActas') or 0, T.get('enviadasJee') or 0, T.get('totalVotosValidos') or 0, *b, votos(P)]; L = S[e, n]
            if V[e, n, u].get('ult') == f: continue
            V[e, n, u]['ult'] = f; L.append([hora(t), hora(q) if q else '', u, *f, int(sum(P.values()) == f[3])])
    nombre = {(1, 'dep'): 'gobernador', (3, 'prov'): 'provincial', (3, 'dist'): 'provincial_por_distrito', (4, 'dist'): 'distrital'}; cab = ['foto', 'hora_onpe', 'ubigeo', 'contadas', 'actas', 'observadas', 'validos', 'blancos', 'nulos', 'impugnados', 'votos', 'cuadra']
    for k, a in nombre.items(): print(guarda(f'noche_2026/{a}.csv.gz', cab, S[k]))
    print(guarda('noche_2026/partidos.csv.gz', ['eleccion', 'ubigeo', 'codigo', 'partido'], sorted(({1: 'gobernador', 3: 'provincial', 4: 'distrital'}[e], u, c, n) for e, u, c, n in N)))


def lee(a): return list(csv.DictReader(io.TextIOWrapper(gzip.open(os.path.join(AQUI, a)), 'utf-8')))
def suma(a, corte):
    T = collections.defaultdict(collections.Counter)
    for r in lee(a):
        for x in r['votos'].split(): k, n = x.split(':'); T[r['ubigeo'][:corte]][k] += int(n)
    return T


def verificar():
    """Solo con lo guardado aquí: la suma por mesa contra el total que publicó ONPE al terminar, y contra dos cifras oficiales conocidas"""
    ofi, nom, ult = {}, {}, {}
    for r in lee('partidos.csv.gz'):
        if r['anio'] == '2026': ult[r['eleccion'], r['donde'], r['codigo']] = r['partido']
    for r in lee('noche_2026/partidos.csv.gz'): nom[r['eleccion'], r['ubigeo'], r['codigo']] = r['partido']
    for r in lee('oficial_2026.csv.gz'): ofi[r['eleccion'], r['ubigeo']] = {k: int(n) for k, n in (x.split(':') for x in r['votos'].split())}
    for t, c in (('provincial', 4), ('distrital', 6)):
        S = suma(f'mesas/{t}_2026.csv.gz', c); d = tot = 0; otro, sin = [], []
        for (e, u), v in ofi.items():
            if e != t: continue
            m = S[u[:c]]; d += abs(sum(v.values()) - sum(m.values())); tot += sum(v.values())
            if not v or not m: sin.append(u); continue
            g, h = max(v.values()), max(m.values()); G = {ult[t, u, k] for k in v if v[k] == g}; H = {nom.get((t, u, k)) for k in m if m[k] == h}   # por nombre: ONPE cambió códigos
            if not G & H: otro.append(u)
        print(f'{t} 2026: {tot:,} votos válidos oficiales; por mesa se apartan {d:,} ({100 * d / tot:.2f}%); sin votos en una de las dos: {sin}; con otro ganador, por actas observadas que se resolvieron después: {otro}')
    por = collections.Counter()
    for (e, u), v in ofi.items():
        if e == 'provincial_en_lima': por.update(v)
    print('Lima, los 43 distritos suman lo mismo que la provincia:', dict(por) == ofi['provincial', '140100'])
    L = suma('mesas/provincial_2022.csv.gz', 4)['1401'].most_common(2); print('Lima 2022, ventaja por mesa:', L[0][1] - L[1][1], '(ONPE: 52902)')


if __name__ == '__main__':
    q = sys.argv[1:] or ['mesas', 'segunda', 'noche', 'verificar']
    for x in q: {'mesas': mesas, 'segunda': segunda, 'noche': noche, 'verificar': verificar}[x]()
