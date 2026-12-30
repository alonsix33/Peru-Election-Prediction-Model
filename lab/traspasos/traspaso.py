"""
¿A dónde se fue el voto de cada candidato entre la primera y la segunda vuelta?      python3 traspaso.py → traspasos.json

Las mesas son las mismas en las dos vueltas (2016, 2021 y 2026): votan las mismas personas. Con decenas de miles de mesas se busca el reparto
que mejor explica todas a la vez: "de cada 100 que votaron por X, tantos fueron a Keiko, tantos al rival, tantos en blanco o nulo, tantos no fueron".
Es una estimación (inferencia ecológica): el voto es secreto y nadie vio cambiar a una persona. Ver README.md.
"""
import csv, gzip, json, os
import numpy as np
from scipy.optimize import minimize
A = os.path.dirname(os.path.abspath(__file__)); D = A + '/../historico/mesas/'; FIJO = {'mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'llegada'}
MESAS = {}; ELE = {2016: ('fp', 'ppk'), 2021: ('fp', 'perulibre'), 2026: ('8', '10')}
def cargar(y):
    lee = lambda e: list(csv.DictReader(gzip.open(D + e + '.csv.gz', 'rt'))); P = lee(f'r1_{y}'); S = {r['mesa']: r for r in lee(f'r2_{y}')}; a, b = ELE[y]; C = [c for c in P[0] if c not in FIJO]; n = lambda r, k: float(r.get(k) or 0); X = []; Y = []; U = []
    for r in P:
        s = S.get(r['mesa'])
        if not s or n(r, 'emitidos') <= 0 or n(s, 'emitidos') <= 0: continue
        e = max(n(r, 'electores'), n(s, 'electores'), n(r, 'emitidos'), n(s, 'emitidos')); x = [n(r, c) for c in C]; bn = n(r, 'blancos') + n(r, 'nulos') + n(r, 'impugnados'); y2 = [n(s, a), n(s, b), max(n(s, 'emitidos') - n(s, a) - n(s, b), 0)]; X.append(x + [bn, max(e - sum(x) - bn, 0)]); Y.append(y2 + [max(e - sum(y2), 0)]); U.append(r['ubigeo']); MESAS.setdefault(y, []).append(r['mesa'])
    return C, np.array(X), np.array(Y), np.array(U)
def simplex(M):
    """Proyecta cada fila a repartos válidos: nada negativo y que sumen 100%."""
    u = -np.sort(-M, 1); c = np.cumsum(u, 1) - 1; k = np.arange(1, M.shape[1] + 1); r = (u - c / k > 0).sum(1); return np.maximum(M - (c[np.arange(len(M)), r - 1] / r)[:, None], 0)
def reparto(X, Y, T0=None, peso=0.0, it=4000):
    """min |X T - Y|² con cada fila de T un reparto. peso: cuánto se parece a T0 (para zonas con pocas mesas)."""
    w = 1 / np.sqrt(np.maximum(X.sum(1), 1)); Xw, Yw = X * w[:, None], Y * w[:, None]; G = Xw.T @ Xw + peso * np.eye(X.shape[1]); H = Xw.T @ Yw + (peso * T0 if T0 is not None else 0); L = np.linalg.eigvalsh(G)[-1]; T = np.full((X.shape[1], Y.shape[1]), 1 / Y.shape[1]) if T0 is None else T0.copy(); Z = T.copy(); q = 1.0
    for _ in range(it):                                                    # gradiente acelerado
        N = simplex(Z - (G @ Z - H) / L); q2 = (1 + np.sqrt(1 + 4 * q * q)) / 2; Z = N + (q - 1) / q2 * (N - T); T, q = N, q2
    return T
if __name__ == '__main__':
    cat = json.load(open(A + '/../../backend/data/historico/partidos_2026.json')); NOM = {2016: dict(fp='Keiko', ppk='Kuczynski', fa='Mendoza', ap='Barnechea', alianza_popular='García', dd='Santos', pp='Toledo'), 2021: dict(fp='Keiko', perulibre='Castillo', rp='López Aliaga', avpais='De Soto', ap='Lescano', jpp='Mendoza', app='Acuña', vn='Forsyth', pp='Urresti', sp='Salaverry', upp='Vega', morado='Guzmán', fa='Arana', ppc='Beingolea', pnp='Humala'), 2026: {k: ' '.join((v['candidato'] or v['partido']).split()[-2:]) for k, v in cat.items()}}; NOM[2026].update({'8': 'Keiko', '10': 'Sánchez', '35': 'López Aliaga', '16': 'Nieto', '14': 'Belmont', '23': 'Álvarez', '2': 'López Chau'})
    sale = {}
    for y in ELE:
        C, X, Y, U = cargar(y); T = reparto(X, Y); F = X @ T; r2 = [1 - ((Y[:, j] - F[:, j]) ** 2).sum() / ((Y[:, j] - Y[:, j].mean()) ** 2).sum() for j in (0, 1)]
        # Qué tan firme es: se repite con mitades al azar de los distritos
        ds = np.unique(U); g = np.random.default_rng(1); R = []
        for _ in range(8): m = np.isin(U, g.choice(ds, len(ds) // 2, replace=False)); R.append(reparto(X[m], Y[m], it=2500))
        sd = np.std(R, 0) / np.sqrt(2); f = C + ['blanco o nulo', 'no fue']; tot = X.sum(0); print(f'\n{y}: {len(X)} mesas | el reparto explica {100 * r2[0]:.1f}% de lo que varía Keiko entre mesas y {100 * r2[1]:.1f}% del rival\n   de cada 100 que votaron por...      Keiko  rival  blanco/nulo  no fue'); sale[y] = {'r2': r2, 'filas': {}}
        for i in sorted(range(len(f)), key=lambda i: -tot[i]):
            sale[y]['filas'][f[i]] = {'nombre': NOM[y].get(f[i], f[i]), 'votos': int(tot[i]), 'a': T[i].round(4).tolist(), 'mas_menos': (1.96 * sd[i]).round(4).tolist()}
            if tot[i] > 0.012 * X[:, :len(C)].sum() or i >= len(C): print(f'   {NOM[y].get(f[i], f[i])[:22]:22s} {tot[i] / 1e6:6.2f} M   ' + '  '.join(f'{100 * T[i, j]:4.0f}' for j in range(4)) + f'    (± {196 * sd[i, 0]:.0f})')
        # Por departamento: parte del reparto nacional y se aparta según cuántas mesas haya
        d2 = np.array([u[:2] if u[0] != '9' else '9' for u in U]); sale[y]['departamentos'] = {}; TD = {}
        for d in sorted(set(d2)):
            m = d2 == d; TD[d] = reparto(X[m], Y[m], T0=T, peso=2000.0, it=1500); sale[y]['departamentos'][d] = {f[i]: TD[d][i].round(3).tolist() for i in range(len(f)) if tot[i] > 0.03 * X[:, :len(C)].sum() or i >= len(C)}
        # Mesa por mesa: lo que se esperaba si cada quien se movía como en el resto de su departamento, contra lo que pasó
        E = np.vstack([X[i] @ TD[d2[i]] for i in range(len(X))]); esp = 100 * E[:, 0] / np.maximum(E[:, 0] + E[:, 1], 1e-9); real = 100 * Y[:, 0] / np.maximum(Y[:, 0] + Y[:, 1], 1); v = Y[:, 0] + Y[:, 1]; ia, ib = C.index(ELE[y][0]), C.index(ELE[y][1]); k1 = 100 * X[:, ia] / np.maximum(X[:, :len(C)].sum(1), 1); k2 = 100 * X[:, ib] / np.maximum(X[:, :len(C)].sum(1), 1); de = real - esp; w = v / v.sum(); print(f'   mesa por mesa: diferencia media entre lo esperado y lo que pasó {(w * abs(de)).sum():.1f} puntos; a menos de 5 puntos {100 * w[abs(de) < 5].sum():.0f}% de los votos')
        M = MESAS[y]
        with gzip.GzipFile(f'{A}/mesas_{y}.csv.gz', 'wb', 9, mtime=0) as z: z.write(('mesa,ubigeo,keiko_1a,rival_1a,esperado_2a,keiko_2a,votos_2a\n' + ''.join(f'{M[i]},{U[i]},{k1[i]:.1f},{k2[i]:.1f},{esp[i]:.1f},{real[i]:.1f},{v[i]:.0f}\n' for i in range(len(M)) if v[i] > 0)).encode())
    json.dump(sale, open(A + '/traspasos.json', 'w'), ensure_ascii=False)
