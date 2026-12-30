"""¿Y si se juntan todas las elecciones? Se aprende de todas menos una y se prueba en la que no se vio.     python3 juntas.py → juntas.json
Dos maneras de catalogar a un candidato, las dos sin decidir a dedo y medidas en la misma escala para todos los años:
  pasada    si saca sus votos donde ganó cada lado en la final anterior (no hay para 2011)
  propia    si los saca donde es fuerte un finalista o el otro, en esa misma primera vuelta
Traspaso de cada candidato: el estimado por distrito en cada año, para que 2011 (que no tiene mesas) sea comparable."""
import csv, gzip, json, os
import numpy as np
from traspaso import reparto
A = os.path.dirname(os.path.abspath(__file__)); H = A + '/../../backend/data/historico/'; FINAL = {2011: ('fp', 'gp'), 2016: ('fp', 'ppk'), 2021: ('fp', 'perulibre'), 2026: ('8', '10')}; MAPA = {2016: 2011, 2021: 2011, 2026: 2021}; NO = {'ubigeo', 'mesas', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados', 'validos', 'sd'}
lee = lambda e: {r['ubigeo']: r for r in csv.DictReader(gzip.open(H + e + '.csv.gz', 'rt'))}; n = lambda r, k: float(r.get(k) or 0)
def armar(y):
    P, S = lee(f'r1_{y}'), lee(f'r2_{y}'); a, b = FINAL[y]; C = [c for c in next(iter(P.values())) if c not in NO and sum(n(r, c) for r in P.values()) > 0]; M = lee(f'r2_{MAPA[y]}') if y in MAPA else None
    us = [u for u in P if u in S and u[0] != '9' and n(S[u], a) + n(S[u], b) > 0 and sum(n(P[u], c) for c in C) > 0]; V = np.array([[n(P[u], c) for c in C] for u in us]); s = np.array([[n(S[u], a), n(S[u], b)] for u in us]); w = V.sum(1); ia, ib = C.index(a), C.index(b)
    # traspaso por distrito, solo entre quienes eligieron a uno de los dos
    T = reparto(V, s * (w / s.sum(1))[:, None], it=3000); z = lambda x: (x - (w * x).sum() / w.sum()) / np.sqrt((w * (x - (w * x).sum() / w.sum()) ** 2).sum() / w.sum()); inc = {}
    inc['propia'] = (V * z(100 * (V[:, ia] - V[:, ib]) / w)[:, None]).sum(0) / V.sum(0)
    if M: ma, mb = FINAL[MAPA[y]]; m = np.array([100 * n(M[u], ma) / (n(M[u], ma) + n(M[u], mb)) if u in M and n(M[u], ma) + n(M[u], mb) > 0 else np.nan for u in us]); m = np.where(np.isnan(m), np.nanmean(m), m); inc['pasada'] = (V * z(m)[:, None]).sum(0) / V.sum(0)
    return dict(C=C, V=V, y=100 * s[:, 0] / s.sum(1), w=s.sum(1), tau=T[:, 0], inc=inc, ia=ia, ib=ib, tot=V.sum(0))
def curva(L, k):
    x = np.concatenate([np.delete(d['inc'][k], [d['ia'], d['ib']]) for d in L]); t = np.concatenate([np.delete(d['tau'], [d['ia'], d['ib']]) for d in L]); w = np.concatenate([np.delete(d['tot'], [d['ia'], d['ib']]) / np.delete(d['tot'], [d['ia'], d['ib']]).sum() for d in L]); G = [(((w * (1 / (1 + np.exp(-(a + b * x))) - t) ** 2).sum()), a, b) for a in np.linspace(-3, 3, 61) for b in np.linspace(0, 12, 121)]; return min(G)
def err(d, r): w = d['w'] / d['w'].sum(); e = r - d['y']; return float((w * abs(e - (w * e).sum())).sum()), float((w * e).sum())
def mapa(d, t): t = np.array(t, float).copy(); t[d['ia']], t[d['ib']] = 1, 0; return 100 * (d['V'] * t).sum(1) / d['V'].sum(1)
D = {y: armar(y) for y in FINAL}; sale = {}; curvas = {}; print('Error del mapa por distrito, en puntos (entre paréntesis: cuánto se corre el resultado nacional)')
for y, d in D.items():
    r1 = 100 * d['V'][:, d['ia']] / np.maximum(d['V'][:, d['ia']] + d['V'][:, d['ib']], 1); o = {'solo finalistas (hoy)': err(d, 50 + .75 * (r1 - 50))}
    for k in ('pasada', 'propia'):
        if k not in d['inc']: continue
        L = [D[z] for z in D if z != y and k in D[z]['inc']]; _, a, b = curva(L, k); curvas.setdefault(k, {})[y] = [round(float(a), 3), round(float(b), 3)]; o[f'juntando las otras {len(L)}, {k}'] = err(d, mapa(d, 1 / (1 + np.exp(-(a + b * d['inc'][k])))))
    o['mitad y mitad entre los que quedaron fuera'] = err(d, mapa(d, np.full(len(d['C']), .5))); o['el traspaso real (tope)'] = err(d, mapa(d, d['tau'])); sale[y] = o; print(f'\n{y}'); [print(f'   {k:44s} {v[0]:5.2f}  ({v[1]:+.1f})') for k, v in o.items()]
_, a, b = curva(list(D.values()), 'propia'); curvas['propia']['todas'] = [round(float(a), 3), round(float(b), 3)]; print('\ncurva con las cuatro, para la próxima elección:', curvas['propia']['todas'])
cand = {y: [{'codigo': d['C'][i], 'cercania': round(float(d['inc']['propia'][i]), 3), 'a_keiko': round(float(d['tau'][i]), 3), 'votos': int(d['tot'][i])} for i in np.argsort(-d['tot'])[:14] if i not in (d['ia'], d['ib'])] for y, d in D.items()}
json.dump({'mapa': sale, 'curvas': curvas, 'candidatos': cand}, open(A + '/juntas.json', 'w'), ensure_ascii=False)
