"""¿La inclinación de un candidato (dónde saca sus votos) dice a quién se irán?     python3 inclinacion.py  → inclinacion.json   (Q1 del examen Q)"""
import csv, gzip, json, os
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); H = A + '/../../backend/data/historico/'; FIJO = {'ubigeo', 'mesas', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'validos', 'sd', 'mesas_con_votos', 'participacion'}
def lee(e): return {r['ubigeo']: r for r in csv.DictReader(gzip.open(H + e + '.csv.gz', 'rt'))}
FINAL = {2011: ('fp', 'gp'), 2016: ('fp', 'ppk'), 2021: ('fp', 'perulibre'), 2026: ('8', '10')}; MAPA = {2016: 2011, 2021: 2011, 2026: 2021}; Tz = json.load(open(A + '/traspasos.json')); n = lambda r, k: float(r.get(k) or 0)
def armar(y):
    P, S, M = lee(f'r1_{y}'), lee(f'r2_{y}'), lee(f'r2_{MAPA[y]}'); a, b = FINAL[y]; ma, mb = FINAL[MAPA[y]]; C = [c for c in next(iter(P.values())) if c in Tz[str(y)]['filas']]; us = [u for u in P if u in S and u in M and n(S[u], a) + n(S[u], b) > 0 and n(M[u], ma) + n(M[u], mb) > 0 and sum(n(P[u], c) for c in C) > 0 and u[0] != '9']
    V = np.array([[n(P[u], c) for c in C] for u in us]); m = np.array([100 * n(M[u], ma) / (n(M[u], ma) + n(M[u], mb)) for u in us]); s = np.array([[n(S[u], a), n(S[u], b)] for u in us]); w = V.sum(1); nac = (m * w).sum() / w.sum(); inc = (V * m[:, None]).sum(0) / np.maximum(V.sum(0), 1) - nac
    t = np.array([Tz[str(y)]['filas'][c]['a'] for c in C]); return dict(C=C, us=us, V=V, y=100 * s[:, 0] / s.sum(1), w=s.sum(1), inc=inc, tau=t[:, 0] / np.maximum(t[:, 0] + t[:, 1], 1e-9), rinde=t[:, 0] + t[:, 1], a=C.index(a), b=C.index(b), tot=V.sum(0), nom=[Tz[str(y)]['filas'][c]['nombre'] for c in C])
def curva(d):
    """Proporción que se va con A según la inclinación: una logística, pesada por votos. Los dos finalistas no cuentan."""
    k = [i for i in range(len(d['C'])) if i not in (d['a'], d['b'])]; x, t, w = d['inc'][k], np.clip(d['tau'][k], .02, .98), d['tot'][k]; w = w / w.sum(); best = None
    for a in np.linspace(-3, 3, 121):
        for b in np.linspace(0, 1.2, 121):
            e = (w * (1 / (1 + np.exp(-(a + b * x))) - t) ** 2).sum()
            if best is None or e < best[0]: best = (e, a, b)
    return best
D = {y: armar(y) for y in MAPA}; K = {y: curva(D[y]) for y in D}
def mapa(d, tau): t = tau.copy(); t[d['a']], t[d['b']] = 1, 0; return 100 * (d['V'] * t).sum(1) / d['V'].sum(1)
def err(d, r): w = d['w'] / d['w'].sum(); e = r - d['y']; return float((w * abs(e - (w * e).sum())).sum()), float((w * e).sum())
sale = {}
for y, d in D.items():
    print(f"\n{y} (mapa de {MAPA[y]}): inclinación → % que se fue con Keiko entre los que eligieron"); o = [i for i in np.argsort(-d['tot']) if i not in (d['a'], d['b'])][:9]; print('   ' + '; '.join(f"{d['nom'][i]} {d['inc'][i]:+.1f} → {100 * d['tau'][i]:.0f}%" for i in o)); k = [i for i in range(len(d['C'])) if i not in (d['a'], d['b'])]; w = d['tot'][k]; mx, mt = np.average(d['inc'][k], weights=w), np.average(d['tau'][k], weights=w); cor = np.average((d['inc'][k] - mx) * (d['tau'][k] - mt), weights=w) / np.sqrt(np.average((d['inc'][k] - mx) ** 2, weights=w) * np.average((d['tau'][k] - mt) ** 2, weights=w))
    r1 = 100 * d['V'][:, d['a']] / np.maximum(d['V'][:, d['a']] + d['V'][:, d['b']], 1); hoy = err(d, 50 + .75 * (r1 - 50)); oro = err(d, mapa(d, d['tau'])); print(f"   correlación {cor:.2f} | error del mapa por distrito: hoy {hoy[0]:.2f}, con el traspaso real {oro[0]:.2f}"); sale[y] = {'correlacion': float(cor), 'hoy': hoy, 'traspaso_real': oro, 'aprendido': {}, 'candidatos': [{'nombre': d['nom'][i], 'inclinacion': round(float(d['inc'][i]), 2), 'a_keiko': round(float(d['tau'][i]), 3), 'votos': int(d['tot'][i])} for i in np.argsort(-d['tot'])[:16]]}
    for z in D:
        if z == y: continue
        _, a, b = K[z]; q = err(d, mapa(d, 1 / (1 + np.exp(-(a + b * d['inc']))))); sale[y]['aprendido'][z] = q; print(f"   aprendiendo de {z}: {q[0]:.2f} ({100 * (q[0] / hoy[0] - 1):+.0f}%), nivel nacional {q[1]:+.1f} puntos")
json.dump({'curvas': {y: K[y][1:] for y in K}, 'elecciones': sale}, open(A + '/inclinacion.json', 'w'), ensure_ascii=False, default=float)
