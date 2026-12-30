"""
El local de votación de cada mesa en 2021 y 2026, y cuánto se parece el voto de un mismo colegio cinco años después.

  python3 locales.py                       compara 2021 con 2026, colegio por colegio
  FUENTES=carpeta python3 locales.py armar     rehace locales_2021.csv.gz y locales_2026.csv.gz desde los repos de "Fuentes" (README)
"""
import collections, csv, glob, gzip, os, re, sys, unicodedata
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)) + '/'
NO = {'mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'llegada'}
n = lambda x: float(x or 0)

def clave(s):
    """Nombre sin tildes, signos ni palabras de relleno: 'I.E. N° 1234 San Juan' e 'IE 1234 SAN JUAN' son el mismo"""
    s = re.sub(r'[^A-Z0-9 ]', ' ', unicodedata.normalize('NFD', s.upper()).encode('ascii', 'ignore').decode())
    return ' '.join(re.sub(r'\b(INSTITUCION EDUCATIVA|INSTITUCIONES EDUCATIVAS|CENTRO EDUCATIVO|COLEGIO|IEP|IEI|IES|IE|CE|CEP|PARTICULAR|PRIVADA|PRIVADO|NRO|NO|N|NUMERO|I E|I E P|I E I|C E|C E P|INICIAL|PRIMARIA|SECUNDARIA|LA|EL|DE|DEL|LOS|LAS|SAN|SANTA|Y)\b', ' ', s).split())

def armar():
    F = os.environ['FUENTES'] + '/'; d = {}
    for f, v in (('2021-elecciones-generales-peru-datos-de-onpe/presidencial-actas_ronderos.pe.csv.gz', 'v1'), ('2021-segunda-vuelta-eleccion-presidencial-peru/datos/actas/actas_electorales_ronderos.pe.csv.gz', 'v2')):
        for r in csv.DictReader(gzip.open(F + f, 'rt')):
            if r[v + '_TNOMB_LOCAL'] not in ('', 'NA'): d.setdefault(r['mesa'].zfill(6), r[v + '_TNOMB_LOCAL'])
    guardar('2021', d); d = {}
    for f in sorted(glob.glob(F + 'noamlv_segunda_vuelta_escenarios/insumos/descargas_modulo/*.csv'), reverse=True):
        for r in list(csv.reader(open(f, encoding='utf-8-sig')))[1:]: d.setdefault(r[7], r[6])
    guardar('2026', d)

def guardar(y, d):
    t = 'mesa,local\n' + ''.join(f'{m},"{" ".join(x.split()).replace(chr(34), "")}"\n' for m, x in sorted(d.items()))
    with open(A + f'locales_{y}.csv.gz', 'wb') as h: gzip.GzipFile('', 'wb', 9, h, 0).write(t.encode()); print(y, len(d), 'mesas con local')

def por_colegio(y, vuelta, a, b=None):
    """(ubigeo, colegio) -> [votos de a, base]. Con b, contra b; sin b, sobre los válidos"""
    L = {r['mesa']: clave(r['local']) for r in csv.DictReader(gzip.open(A + f'locales_{y}.csv.gz', 'rt'))}; o = collections.defaultdict(lambda: [0, 0])
    for r in csv.DictReader(gzip.open(A + f'mesas/r{vuelta}_{y}.csv.gz', 'rt')):
        if L.get(r['mesa']):
            z = o[(r['ubigeo'], L[r['mesa']])]; z[0] += n(r[a]); z[1] += n(r[a]) + n(r[b]) if b else sum(n(v) for k, v in r.items() if k not in NO)
    return o

def comparar(x, y, nombre):
    K = [k for k in y if k in x and x[k][1] > 300 and y[k][1] > 300]; u = np.unique([k[0] for k in K], return_inverse=True)[1]
    p, q = (np.array([100 * z[k][0] / z[k][1] for k in K]) for z in (x, y)); w = np.array([y[k][1] for k in K]); d = lambda z: z - (np.bincount(u, w * z) / np.bincount(u, w))[u]; p, q = d(p), d(q)
    print(f'{nombre:48} {len(K)} colegios | correlación dentro del distrito {(w * p * q).sum() / np.sqrt((w * p * p).sum() * (w * q * q).sum()):.2f}')

if __name__ == '__main__':
    if sys.argv[1:] == ['armar']: armar(); sys.exit()
    k21, k26 = por_colegio('2021', 2, 'fp', 'perulibre'), por_colegio('2026', 2, '8', '10'); c = [k for k in k26 if k in k21]
    print(len(k21), 'colegios en 2021,', len(k26), 'en 2026,', len(c), f'con el mismo nombre y distrito ({100 * sum(k26[k][1] for k in c) / sum(v[1] for v in k26.values()):.0f}% de los votos de 2026)')
    comparar(k21, k26, 'Keiko, segunda vuelta 2021 y 2026')
    for a, b, t in (('fp', '8', 'Keiko, primera vuelta 2021 y 2026'), ('rp', '35', 'López Aliaga, primera vuelta 2021 y 2026'), ('perulibre', '10', 'Castillo 2021 y Sánchez 2026, primera vuelta')): comparar(por_colegio('2021', 1, a), por_colegio('2026', 1, b), t)
