"""
Las noches reales de 2026, listas para usar en cualquier nivel.
  python3 agrupar.py                                       arma noches/r1_2026/ y noches/r2_2026/
  python3 agrupar.py ver r1_2026 provincia "13/04 22:00"   imprime cómo iba el conteo a esa hora de Lima (acta, distrito, provincia, departamento, nacional)

Cada archivo tiene una fila por lugar y por corte de ONPE, pero solo cuando ese lugar cambió: para saber cómo iba a cierta hora se toma
la última fila de cada lugar hasta esa hora (es lo que hace "ver"). En el exterior: departamento = continente, provincia = país, distrito = ciudad.
"""
import csv, gzip, os, sys, io, datetime as dt, collections, bisect
A = os.path.dirname(os.path.abspath(__file__)); UTC = dt.timezone.utc; ts = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
abre = lambda f: gzip.open(f, 'rt') if f.endswith('.gz') else open(f); NIV = {'distrito': 6, 'provincia': 4, 'departamento': 2, 'nacional': 0}
NOCHES = {'r1_2026': ('orden_12a.csv.gz', 'cortes_nacionales_12a.csv.gz'), 'r2_2026': ('orden_7j.csv.gz', 'cortes_nacionales_7j.csv')}
def guarda(f, cab, filas):
    b = io.StringIO(); w = csv.writer(b, lineterminator='\n'); w.writerow(cab); w.writerows(filas)
    with gzip.GzipFile(f, 'wb', 9, mtime=0) as z: z.write(b.getvalue().encode())
    print(f'  {os.path.basename(f):22s} {len(filas):7d} filas {os.path.getsize(f) / 1e6:5.1f} MB')
def armar(e):
    orden, nac = NOCHES[e]; D = A + '/noches/' + e; os.makedirs(D, exist_ok=True); M = list(csv.DictReader(abre(A + f'/mesas/{e}.csv.gz'))); O = {r['mesa']: r for r in csv.DictReader(abre(A + '/' + orden))}
    fijo = ['mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'llegada']; C = [c for c in M[0] if c not in fijo]; V = ['electores', 'emitidos', 'blancos', 'nulos'] + C; print(e, len(M), 'actas,', len(C), 'candidatos')
    if e == 'r1_2026': L = {r['mesa']: (r['contada'], r['observada'], r['motivo']) for r in csv.DictReader(abre(A + '/linea_12a.csv.gz'))}
    else: L = {r['mesa']: ('', r['observada'], '') for r in csv.DictReader(abre(A + '/observadas_7j.csv.gz'))}
    M.sort(key=lambda r: (O[r['mesa']]['hora'], r['mesa'])); guarda(D + '/actas.csv.gz', ['hora', 'mesa', 'ubigeo', 'contada', 'observada', 'motivo'] + V, [[O[r['mesa']]['hora'], r['mesa'], r['ubigeo'], *L.get(r['mesa'], ('', '', '')), *[r[v] for v in V]] for r in M])
    cortes = [r['hora'] for r in csv.DictReader(abre(A + '/' + nac))]; ct = [ts(h) for h in cortes]; en = [min(bisect.bisect_left(ct, ts(O[r['mesa']]['hora'])), len(ct) - 1) for r in M]; X = [[int(r[v] or 0) for v in V] for r in M]
    for n, k in NIV.items():
        tot = collections.Counter(r['ubigeo'][:k].ljust(6, '0') for r in M); S = {}; F = []; i = 0
        for c, h in enumerate(cortes):
            toca = set()
            while i < len(M) and en[i] <= c:
                u = M[i]['ubigeo'][:k].ljust(6, '0'); s = S.setdefault(u, [0] * (len(V) + 1)); s[0] += 1
                for j, x in enumerate(X[i]): s[j + 1] += x
                toca.add(u); i += 1
            F += [[h, u, S[u][0], tot[u], *S[u][1:]] for u in sorted(toca)]
        assert i == len(M) and sum(s[0] for s in S.values()) == len(M); guarda(f'{D}/{n}.csv.gz', ['hora', 'ubigeo', 'actas', 'actas_total'] + V, F)
def ver(e, nivel, cuando):
    d, h = cuando.split(' '); a, b = d.split('/'); t = dt.datetime.fromisoformat(f'2026-{int(b):02d}-{int(a):02d}T{h}:00+00:00') + dt.timedelta(hours=5); t = t.strftime('%Y-%m-%dT%H:%M:%SZ'); w = csv.writer(sys.stdout, lineterminator='\n'); U = {}
    with abre(A + f'/noches/{e}/{"actas" if nivel == "acta" else nivel}.csv.gz') as f:
        r = csv.reader(f); w.writerow(next(r))
        for x in r:
            if x[0] > t: break
            if nivel == 'acta': w.writerow(x)
            else: U[x[1]] = x
    for u in sorted(U): w.writerow(U[u])
if __name__ == '__main__': ver(*sys.argv[2:5]) if sys.argv[1:2] == ['ver'] else [armar(e) for e in NOCHES]
