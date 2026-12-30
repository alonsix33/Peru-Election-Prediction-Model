"""
La noche del 12 de abril de 2026 (primera vuelta), acta por acta, tal como apareció en la web.   FUENTES=carpeta python3 rompecabezas_12a.py [--esconder N]

  linea de tiempo   Hora oficial en que cada oficina de ONPE contó cada acta (linea_12a.csv.gz). NO es la hora en que se publicó.
  nacional          726 cortes con los votos de los 36 candidatos, desde las 7:30 p.m. (cortes_nacionales_12a.csv.gz)
  fotos             41 fotos con los votos de cada distrito, desde las 10 p.m. del 13 de abril (66.8% de actas)
Cómo publicó ONPE: Lima y Callao transmitían directo y aparecían al instante. El resto se digitalizaba y esperaba en una cola por
departamento que llegó a durar más de un día. Aquí:
  A. En cada foto se halla qué actas de cada distrito ya se veían: las primeras de su cola, con los cambios que hagan cuadrar los votos.
  B. Antes de la primera foto, se despeja cuánto avanzó la cola de cada departamento para dar los votos nacionales de cada candidato.
     Con --esconder N se hace como si las primeras N fotos no existieran y se compara lo despejado contra ellas: la prueba de B.
  C. La hora de cada acta sale de su lugar en la cola y de cuántas actas iban publicadas a esa hora en el país.
"""
import csv, gzip, glob, json, os, re, pickle, collections, bisect, datetime as dt, sys
import numpy as np
from scipy.optimize import lsq_linear
A = os.path.dirname(os.path.abspath(__file__)); F = os.environ.get('FUENTES', '/home/user'); UTC = dt.timezone.utc
ts = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp(); iso = lambda t: dt.datetime.fromtimestamp(t, UTC).strftime('%Y-%m-%dT%H:%M:%SZ'); lima = lambda t: dt.datetime.fromtimestamp(t - 18000, UTC).strftime('%d/%m %H:%M')
with gzip.open(A + '/mesas/r1_2026.csv.gz', 'rt') as f: Rw = list(csv.DictReader(f))
CAND = [c for c in Rw[0] if c not in ('mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados')]; mesa = [r['mesa'] for r in Rw]; ix = {m: i for i, m in enumerate(mesa)}; n = len(mesa)
ubi = [r['ubigeo'] for r in Rw]; W = np.array([[int(r[c] or 0) for c in CAND + ['blancos', 'nulos']] for r in Rw], float)
with gzip.open(A + '/linea_12a.csv.gz', 'rt') as f: Li = {r['mesa']: r for r in csv.DictReader(f)}
FIN = ts('2026-05-15T18:15:00Z'); C = np.array([ts(Li[m]['contada']) if Li[m]['contada'] else FIN for m in mesa]); CON = C < FIN; directa = np.array([Li[m]['tipo'] == 'directa' for m in mesa])
with gzip.open(A + '/cortes_nacionales_12a.csv.gz', 'rt') as f: Na = list(csv.DictReader(f))
Nt = np.array([ts(r['hora']) for r in Na]); Np = np.array([float(r['pct_actas']) for r in Na]) * n / 100; Nv = np.array([[float(r.get(c) or 0) for c in CAND] for r in Na])
fotos = []
for f in glob.glob(F + '/cztpe/conteoONPE/snapshots/onpe_data_*.json'):
    d = json.load(open(f)); raiz = d['data']['__root__']['cont'] - sum(v['cont'] for k, v in d['data'].items() if d['nodes'].get(k, {}).get('nivel') == 'departamento'); m = re.search(r'(\d{8})T(\d{4})Z', f); fotos.append((dt.datetime.strptime(m[1] + m[2], '%Y%m%d%H%M').replace(tzinfo=UTC).timestamp(), {k: v for k, v in d['data'].items() if d['nodes'].get(k, {}).get('nivel') == 'distrito'}, raiz))
fotos.sort(key=lambda x: x[0]); ESC = int(sys.argv[sys.argv.index('--esconder') + 1]) if '--esconder' in sys.argv else 0; ocultas = fotos[:ESC]; EXT0 = fotos[ESC][2]; fotos = [x[:2] for x in fotos[ESC:]]; T0 = fotos[0][0]
J = collections.defaultdict(list)
for i, u in enumerate(ubi): J[u].append(i)
# A. Qué actas se veían en cada foto
desde = np.zeros(n); hasta = np.full(n, FIN); puesta = np.zeros(n, bool); cuadra = tot = 0; resto = 0.0; votos = 0.0
for u, L in J.items():
    L = np.array(sorted(L, key=lambda i: (C[i], i))); den = np.zeros(len(L), bool); ant = 0
    for t, D in fotos:
        x = D.get(u)
        if not x: continue
        m = int(x['cont']) - int(den.sum()); obj = np.array([x['votes'].get(c, 0) or 0 for c in CAND] + [x['votes'].get('80', 0) or 0, x['votes'].get('81', 0) or 0], float); lib = np.where(~den & (C[L] <= t + 60))[0]; w = W[L]
        if len(lib) < m: lib = np.where(~den)[0]
        S = lib[:max(m, 0)]; O = lib[max(m, 0):]; r = obj - w[den].sum(0) - w[S].sum(0)
        if len(S) and len(O):
            for _ in range(400):                                          # cambia de a una la que más acerque a los votos publicados
                a, b = w[S], w[O]; n2 = (a * a).sum(1)[:, None] + (b * b).sum(1)[None] - 2 * a @ b.T; g = 2 * ((b @ r)[None] - (a @ r)[:, None]) - n2; k = int(g.argmax()); i, j = divmod(k, len(O))
                if g[i, j] <= 0: break
                r = r - b[j] + a[i]; S[i], O[j] = O[j], S[i]
        e = np.abs(r).sum(); cuadra += e == 0; tot += 1; resto += e; votos += obj.sum()
        for i in S: desde[L[i]] = ant; hasta[L[i]] = t
        den[S] = True; ant = t
    for i in np.where(~den)[0]: desde[L[i]] = ant
print(f'A. fotos por distrito: {cuadra} de {tot} cuadran exacto; votos distintos en total {100 * resto / votos:.2f}%')
# B. Antes de la primera foto: cuánto avanzó cada cola
dep = np.array([('9' if u[0] == '9' else u[:2]) for u in ubi]); unidad = np.where(directa, 'D', dep); en = hasta <= T0
if not en[dep == '9'].any(): e9 = np.where(dep == '9')[0]; en[e9[np.lexsort((C[e9], hasta[e9]))][:EXT0]] = True   # la primera foto no trae el exterior por país, solo cuántas actas eran
U = sorted(set(unidad[en])); col = {}
for u in U:
    I = np.where(en & (unidad == u))[0]; I = I[np.argsort(C[I], kind='stable')]; col[u] = (I, np.vstack([np.zeros(len(CAND)), np.cumsum(W[I][:, :len(CAND)], 0)]))
G = [i for i in range(len(Nt)) if Nt[i] <= T0 + 60 and Np[i] > 60]; paso = [G[0]]
for i in G[1:]:
    if Np[i] - Np[paso[-1]] >= 450 or Nt[i] - Nt[paso[-1]] >= 2400 or i == G[-1]: paso.append(i)
H = len(paso); nu = len(U); tope = np.array([[bisect.bisect_right(C[col[u][0]], Nt[g] - 30) for u in U] for g in paso], float); fin = np.array([len(col[u][0]) for u in U], float); print('B.', H, 'cortes nacionales,', nu, 'colas; publicadas en la primera foto', int(fin.sum()), 'según la web', int(Np[G[-1]]))
X = np.zeros((H, nu)); k = U.index('D')
for h, g in enumerate(paso):
    q = min(Np[g], fin.sum()); X[h, k] = min(tope[h, k], q); r = q - X[h, k]; w = np.minimum(tope[h], fin); w[k] = 0; X[h] += w * min(1, r / max(w.sum(), 1))
X = np.maximum.accumulate(X, 0); I0 = [col[u][1] for u in U]; valor = lambda j, z: (lambda a: I0[j][a] + (z - a) * (I0[j][min(a + 1, len(I0[j]) - 1)] - I0[j][a]))(min(int(z), len(I0[j]) - 1))
for vuelta in range(12):
    # variables: avance de cada cola en cada tramo. Se lineariza con el perfil de votos del tramo que le toca
    Z = np.vstack([np.zeros(nu), X]); dX = np.diff(Z, axis=0); P = np.zeros((H, nu, len(CAND)))
    for h in range(H):
        for j in range(nu):
            a = int(max(0, Z[h, j] - 60)); b = int(min(fin[j], Z[h + 1, j] + 60)); P[h, j] = (I0[j][b] - I0[j][a]) / max(1, b - a)
    fil = []; der = []; esc = 1 / np.sqrt(np.maximum(Nv[paso[-1]], 1) / Np[paso[-1]] * 400 * 6)
    acu = np.zeros((nu * H,)); nuevo = np.zeros_like(X); prev = np.zeros(nu); base = np.zeros(len(CAND))
    for h in range(H):                                                    # tramo a tramo, corrigiendo el error que se arrastra
        g = paso[h]; falta = Nv[g] - sum(valor(j, prev[j]) for j in range(nu)); q = max(Np[g] - prev.sum(), 0); ub = np.maximum(np.minimum(tope[h], fin) - prev, 0) + 1e-6; cola = ub / ub.sum() * q; cola = np.minimum(cola, ub)
        guia = 0.5 * dX[h] + 0.5 * cola if vuelta else cola; lam = 0.35 / np.sqrt(np.maximum(guia, 4))
        M = np.vstack([P[h].T * esc[:, None], np.ones(nu) * 3, np.diag(lam)]); y = np.concatenate([falta * esc, [3 * q], lam * guia]); s = lsq_linear(M, y, (0, ub)).x; prev = np.minimum(prev + s, fin); nuevo[h] = prev
    X = 0.5 * X + 0.5 * nuevo if vuelta else nuevo
X = np.minimum(np.maximum.accumulate(X, 0), np.minimum(tope, fin)); X[-1] = fin
# C. Hora de cada acta
minimo = np.where(CON, C + 20, desde); hora = np.maximum(C, desde); Nm = np.maximum.accumulate(Np); cuando = lambda q: np.interp(q, Nm + np.arange(len(Nm)) * 1e-6, Nt); tp = np.concatenate([[Nt[paso[0]] - 1500], Nt[paso]])
for j, u in enumerate(U):
    I = col[u][0]; y = np.concatenate([[0], np.maximum.accumulate(X[:, j])]) + np.arange(H + 1) * 1e-7; hora[I] = np.maximum(np.interp(np.arange(1, len(I) + 1), y, tp), C[I] + 20)
o = np.where(hora <= T0)[0]; o = o[np.argsort(hora[o], kind='stable')]; hora[o] = np.maximum(cuando(np.arange(1, len(o) + 1)), C[o] + 20)
cortes = [T0] + [t for t, _ in fotos[1:]] + [FIN]
for a, b in zip(cortes, cortes[1:]):                                       # entre foto y foto, en el orden de la cola
    I = np.where(~en & (hasta > a) & (hasta <= b))[0]; I = I[np.argsort(np.maximum(C[I], desde[I]), kind='stable')]; q0, q1 = np.interp([a, b], Nt, Nm); hora[I] = np.clip(cuando(q0 + (q1 - q0) * (np.arange(len(I)) + 1) / max(len(I), 1)), np.maximum(minimo[I], a + 1), None)
if ESC:
    print('PRUEBA DE B: fotos que el método no vio'); o4 = [CAND.index(c) for c in ('8', '10', '35', '16')]
    for t, D, _ in ocultas:
        ya = hora <= t; e = v = 0; dc = collections.Counter(); dr = collections.Counter(); s1 = np.zeros(len(CAND)); s2 = np.zeros(len(CAND)); de = []
        for u, x in D.items():
            I = np.array(J[u]); I = I[ya[I]]; a = W[I][:, :len(CAND)].sum(0) if len(I) else np.zeros(len(CAND)); b = np.array([x['votes'].get(c, 0) or 0 for c in CAND], float); e += np.abs(a - b).sum(); v += b.sum(); dc[u[:2]] += len(I); dr[u[:2]] += x['cont']; s1 += a; s2 += b
        difs = {d: dc[d] - dr[d] for d in dr if d[0] != '9'}; print(f"   {lima(t)} | actas mal ubicadas de departamento {sum(abs(x) for x in difs.values()) / 2:.0f} de {sum(dr.values())} | votos por distrito distintos {100 * e / v:.1f}% | peores {sorted(difs.items(), key=lambda x: -abs(x[1]))[:4]}")
    sys.exit()
with gzip.GzipFile(A + '/orden_12a.csv.gz', 'wb', 9, mtime=0) as z: z.write(('mesa,hora,contada,tipo\n' + ''.join(f"{m},{iso(hora[i])},{Li[m]['contada']},{Li[m]['tipo']}\n" for i, m in enumerate(mesa))).encode())
# Verificación: votos nacionales publicados contra los reconstruidos, en TODOS los cortes
o = np.argsort(hora, kind='stable'); ac = np.vstack([np.zeros(len(CAND)), np.cumsum(W[o][:, :len(CAND)], 0)]); k = np.searchsorted(hora[o], Nt, 'right'); V = ac[k]; pa = 100 * V / np.maximum(V.sum(1), 1)[:, None]; pb = 100 * Nv / np.maximum(Nv.sum(1), 1)[:, None]; sel = [CAND.index(c) for c in ('8', '10', '35', '16')]
print('C. error en puntos (Keiko, Sánchez, López Aliaga, Nieto) contra lo publicado')
for nom, a, b in [('7:30 a 10 p.m.', 0, '2026-04-13T03:00:00Z'), ('10 p.m. a 2 a.m.', '2026-04-13T03:00:00Z', '2026-04-13T07:00:00Z'), ('2 a.m. a mediodía', '2026-04-13T07:00:00Z', '2026-04-13T17:00:00Z'), ('mediodía a 10 p.m.', '2026-04-13T17:00:00Z', iso(T0)), ('14 de abril', iso(T0), '2026-04-15T05:00:00Z'), ('15 al 20 de abril', '2026-04-15T05:00:00Z', '2026-04-21T05:00:00Z'), ('hasta el 15 de mayo', '2026-04-21T05:00:00Z', iso(FIN + 1))]:
    q = (Nt >= (ts(a) if a else 0)) & (Nt < ts(b)) & (Np > 60); e = np.abs(pa - pb)[q]; print(f'   {nom:20s} {q.sum():3d} cortes | ' + ' '.join(f'{x:.2f}' for x in e[:, sel].mean(0)) + f' | peor de los cuatro {e[:, sel].max():.2f} | actas {np.abs(k - Np)[q].mean() / n * 100:.2f} puntos')
