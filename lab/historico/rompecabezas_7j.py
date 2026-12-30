"""
La noche del 7 de junio de 2026, acta por acta y sin huecos.   FUENTES=carpeta python3 rompecabezas_7j.py [--sin-modulo] → orden_7j.csv.gz

Junta lo que guardaron varios recolectores. Ninguno la tiene completa, pero entre todos sí:
  propios    127 cortes con votos por distrito. Se detuvo de 1:02 a 5:56 a.m., a 54 les faltan departamentos, y cada distrito se leyó
             entre 2 y 10 minutos antes de la hora del corte: aquí se despeja a qué hora corresponde cada departamento
  pdf        Hora en que ONPE creó el PDF de cada acta: va escrita en los 8 primeros caracteres de su código. Desde las 22:50 es la
             hora en que se contó; antes los PDF se subían con atraso y solo sirve de tope y para saber el orden.
  modulo     21 descargas oficiales mesa por mesa (módulo de ONPE para partidos y observadores)
  git        614 lecturas mesa por mesa, atrasadas la primera noche: solo dicen "a esta hora ya estaba contada"
  nacional   932 cortes nacionales, uno cada 6 minutos (cortes_nacionales_7j.csv). Para armar solo se usa CUÁNTAS actas iban, y solo
             antes de las 22:50. Los votos de cada candidato no se usan: sirven para verificar (verificar_7j.py)
Cada acta entra cuando se hizo visible en la web, que es lo que un modelo habría podido leer esa noche.
"""
import csv, gzip, json, os, pickle, re, subprocess, sys, glob, bisect, collections, datetime as dt
A = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(A, '..', '..'); F = os.environ.get('FUENTES', '/home/user'); SIN = '--sin-modulo' in sys.argv
UTC = dt.timezone.utc; ts = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp(); LIMA = 18000; AL_DIA = ts('2026-06-08T03:50:00Z'); FIN = ts('2026-06-29T20:00:00Z')

def mesas():
    with gzip.open(A + '/mesas/r2_2026.csv.gz', 'rt') as f:
        return {r['mesa']: (r['ubigeo'] if r['ubigeo'][0] != '9' else r['ubigeo'][:4] + '00', int(r['8'] or 0), int(r['10'] or 0)) for r in csv.DictReader(f)}
def propios():
    j = "const {leerCortes}=require('./scripts/pruebas/lib_cortes_r2_2026');console.log(JSON.stringify(leerCortes().map(c=>[c.captured_at,c.pct_actas,[...c.district_breakdown,...c.pais_breakdown].map(d=>[d.ubigeo,d.keiko_votos,d.sanchez_votos])])))"
    return [(ts(c.replace(' ', 'T')[:19] + 'Z') + LIMA, p, {u: (k, s) for u, k, s in D}) for c, p, D in json.loads(subprocess.run(['node', '-e', j], capture_output=True, text=True, cwd=R).stdout)]
def pdf():
    o = {}
    with open(F + '/oscarzamora/onpe-scraper-2026-2/work/actas_descargadas.tsv', encoding='utf-8-sig') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            if r['tipo'] == '1' and len(r['archivo_id'] or '') == 24: o[r['codigo_mesa']] = int(r['archivo_id'][:8], 16)
    return o
def modulo():
    L = []
    for f in glob.glob(F + '/noamlv/segunda_vuelta_escenarios/insumos/descargas_modulo/*.csv'):
        m = re.search(r'(\d{4}-\d\d-\d\d)_(\d\d)-(\d\d)-(AM|PM)_', f); h = int(m[2]) % 12 + (12 if m[4] == 'PM' else 0)
        with open(f, encoding='utf-8-sig') as g: L.append((ts(f'{m[1]}T{h:02d}:{m[3]}:00Z') + LIMA, {r['NÚMERO DE MESA'].zfill(6) for r in csv.DictReader(g) if r['ESTADO DEL ACTA'] == 'Contabilizada'}))
    return sorted(L, key=lambda x: x[0])
def git():
    """Primera lectura en que cada mesa figura contada. Tarda ~4 minutos: se guarda en FUENTES."""
    k = F + '/git_mesas.pkl'
    if os.path.exists(k): return pickle.load(open(k, 'rb'))
    D = F + '/oscarzamora/onpe-scraper-2026-2'; C = {}
    L = [l.split() for l in subprocess.run(['git', '-C', D, 'log', 'origin/HEAD', '--reverse', '--format=%H %ct', '--', 'output/mesas_data.txt'], capture_output=True, text=True).stdout.splitlines()]
    p = subprocess.Popen(['git', '-C', D, 'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    for h, t in L:
        if int(t) < 1780871000: continue
        p.stdin.write(f'{h}:output/mesas_data.txt\n'.encode()); p.stdin.flush(); c = p.stdout.readline().split()
        if c[-1] == b'missing': continue
        b = p.stdout.read(int(c[2])); p.stdout.read(1)
        for l in b.split(b'\n')[1:]:
            f = l.split(b'\t')
            if len(f) > 11 and f[11] == b'C': C.setdefault(f[0].decode(), int(t))
    pickle.dump(C, open(k, 'wb')); return C

def nacional():
    with open(A + '/cortes_nacionales_7j.csv') as f: return [(ts(r['hora']), float(r['pct_actas']), int(r['8']), int(r['10'])) for r in csv.DictReader(f)]

def ajustar(dentro, fuera, falta, ord_, borde):
    """Cambia lo menos posible cerca del borde para que los votos cuadren exacto. dentro/fuera: actas ordenadas por hora."""
    if falta == (0, 0): return [], []
    X = dentro[-45:]; Y = fuera[:45]; cx = [abs(ord_[m] - borde) for m in X]; cy = [abs(ord_[m] - borde) for m in Y]
    P = collections.defaultdict(list)                                     # sacar 0, 1 o 2
    P[(0, 0)].append((0, ()))
    for i, m in enumerate(X):
        a = V[m]; P[(a[1], a[2])].append((cx[i] + 60, (m,)))
        for j in range(i): b = V[X[j]]; P[(a[1] + b[1], a[2] + b[2])].append((cx[i] + cx[j] + 120, (m, X[j])))
    mejor = None
    def mira(k, s, c, T):
        nonlocal mejor
        for c2, S in P.get((k - falta[0], s - falta[1]), ()):
            if mejor is None or c + c2 < mejor[0]: mejor = (c + c2, S, T)
    mira(0, 0, 0, ())
    for i, m in enumerate(Y):
        a = V[m]; mira(a[1], a[2], cy[i] + 60, (m,))
        for j in range(i): b = V[Y[j]]; mira(a[1] + b[1], a[2] + b[2], cy[i] + cy[j] + 120, (m, Y[j]))
    return (list(mejor[1]), list(mejor[2])) if mejor else ([], [])

V = mesas(); C = propios(); E = pdf(); O = [] if SIN else modulo(); G = git(); N = nacional(); TOTAL = len(V)
Nt = [x[0] for x in N]; Nn = [x[1] * TOTAL / 100 for x in N]
def interpola(X, Y, x):
    i = bisect.bisect_left(X, x)
    if i == 0: return Y[0]
    if i >= len(X): return Y[-1]
    return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / max(X[i] - X[i - 1], 1e-9)
hora_de = lambda n: interpola(Nn, Nt, n); van = lambda t: interpola(Nt, Nn, t) if t > Nt[0] else 0
# 1. Entre qué horas entró cada acta, según las fotos oficiales y los topes
lo = {m: 0 for m in V}; hi = {m: min(G.get(m, FIN), FIN) for m in V}
for t, S in O:
    for m in V:
        if m in S: hi[m] = min(hi[m], t)
        elif t < hi[m]: lo[m] = max(lo[m], t)
for m, e in E.items():
    if e < AL_DIA and e + 60 > lo[m]: hi[m] = min(hi[m], e + 60)
# 2. Primera estimación: la hora del PDF. Si iba atrasado, su lugar en la fila dentro del tramo
est = {}; fuente = {}; T = collections.defaultdict(list); cota = sorted({t for t, _ in O} | {0, FIN})
for m in V:
    e = E.get(m)
    if e and e >= AL_DIA and lo[m] - 60 <= e <= hi[m] + 300: est[m] = e; fuente[m] = 'pdf'
    elif e and lo[m] < AL_DIA and hi[m] <= AL_DIA + 60: T[lo[m], cota[bisect.bisect_left(cota, min(hi[m], AL_DIA))] if O else AL_DIA].append(m); fuente[m] = 'fila'
    else: est[m] = max(lo[m], hi[m] - 1200) * 0.5 + hi[m] * 0.5; fuente[m] = 'tope'
for (a, b), L in T.items():
    L.sort(key=lambda m: E[m]); n0, n1 = van(a), van(min(b, AL_DIA))
    for i, m in enumerate(L): est[m] = min(hora_de(n0 + (n1 - n0) * (i + 0.5) / len(L)), hi[m])
J = collections.defaultdict(list)
for m, v in V.items(): J[v[0]].append(m)
dep = lambda u: u[:2]; Jd = collections.defaultdict(list)
for m, v in V.items(): Jd[dep(v[0])].append(m)
OBS = [{d: sum(k + s for u, (k, s) in D.items() if dep(u) == d) for d in {dep(u) for u in D}} for _, _, D in C]; HAY = [{d: {u for u in D if dep(u) == d} for d in {dep(u) for u in D}} for _, _, D in C]
for vuelta in range(4):
    # 3. ¿A qué hora corresponde cada departamento de cada corte propio? Cuando su suma alcanza la que se leyó
    tau = [{} for _ in C]
    for d, L in Jd.items():
        L = sorted(L, key=lambda m: est[m]); H = [est[m] for m in L]; ac = [0]
        for m in L: ac.append(ac[-1] + V[m][1] + V[m][2])
        ant = 0
        for i, (t, p, D) in enumerate(C):
            if d not in OBS[i]: continue
            j = bisect.bisect_right(ac, OBS[i][d]) - 1; x = H[min(j, len(H) - 1)] if j < len(H) else t; x = min(max(x, t - 900, ant), t + 30); tau[i][d] = ant = x
    # 4. Distrito por distrito, en cada corte propio entran las actas que hacen cuadrar los votos exactos
    desde = {}; hasta = {}; ex = n = 0
    for u, L in J.items():
        L.sort(key=lambda m: est[m]); r = L[:]; k = s = 0; ant = 0; d = dep(u)
        for i, (_, p, D) in enumerate(C):
            if u not in D or not r: continue
            t = tau[i][d]; K, Z = D[u]; n += 1
            if K + Z <= k + s: ex += (K, Z) == (k, s); ant = max(ant, t) if (K, Z) == (k, s) else ant; continue
            oblig = [m for m in r if hi[m] + 90 <= t]; ob = set(oblig); libre = [m for m in r if m not in ob and lo[m] < t + 90]; dentro = oblig[:]; a = k + sum(V[m][1] for m in dentro); b = s + sum(V[m][2] for m in dentro); q = 0
            while q < len(libre) and abs(a + b + V[libre[q]][1] + V[libre[q]][2] - K - Z) <= abs(a + b - K - Z): m = libre[q]; dentro.append(m); a += V[m][1]; b += V[m][2]; q += 1
            x, y = ajustar([m for m in dentro if m not in ob] or dentro, libre[q:], (K - a, Z - b), est, t); x = set(x)
            dentro = [m for m in dentro if m not in x] + y; a = k + sum(V[m][1] for m in dentro); b = s + sum(V[m][2] for m in dentro); ex += (a, b) == (K, Z)
            for m in dentro: desde[m] = ant; hasta[m] = t
            z = set(dentro); r = [m for m in r if m not in z]; k, s, ant = a, b, max(ant, t)
        for m in r: desde[m] = ant; hasta[m] = FIN
    # 5. Hora final: la estimada, dentro de lo que permiten los cortes. Antes de las 22:50, el lugar en la fila nacional
    h = {m: min(max(est[m], desde[m] + 1 if desde[m] else 0), max(hasta[m], est[m] if fuente[m] == 'pdf' and est[m] - hasta[m] < 240 else 0)) for m in V}
    L = sorted((m for m in V if h[m] < AL_DIA), key=lambda m: h[m])
    for i, m in enumerate(L): h[m] = hora_de(i + 1)
    est = h; print(f'vuelta {vuelta + 1}: {ex} de {n} distritos por corte cuadran al voto ({100 * ex / n:.2f}%)')
if __name__ == '__main__':
    out = A + '/orden_7j.csv.gz' if not SIN else F + '/orden_sin_modulo.csv.gz'; iso = lambda t: dt.datetime.fromtimestamp(t, UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
    with gzip.GzipFile(out, 'wb', 9, mtime=0) as z: z.write(('mesa,hora,fuente\n' + ''.join(f'{m},{iso(est[m])},{fuente[m]}\n' for m in V)).encode())
    json.dump([[C[i][0], x] for i, x in enumerate(tau)], open(F + '/tau.json', 'w')); print(collections.Counter(fuente.values()), os.path.getsize(out) // 1024, 'KB')
