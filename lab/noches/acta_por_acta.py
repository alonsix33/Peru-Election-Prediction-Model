"""Examen P, segunda parte: proyectar leyendo cada acta.   SALIDA=carpeta python3 acta_por_acta.py
Las mesas son las mismas en las dos vueltas de 2026. Con las ya contadas se aprende cómo pasó cada voto de abril a junio (regresión) y cuánto
se aparta cada departamento, provincia y distrito; con eso se estima cada acta que falta, una por una, según cómo votó en abril."""
import csv, gzip, json, os, sys
import numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'historico', 'mesas'); D = os.environ.get('SALIDA', '/tmp'); lee = lambda e: list(csv.DictReader(gzip.open(f'{A}/{e}.csv.gz', 'rt')))
P, S = lee('r1_2026'), lee('r2_2026'); C = [c for c in P[0] if c not in ('mesa', 'ubigeo', 'electores', 'emitidos', 'blancos', 'nulos', 'impugnados')]
V = np.array([[int(r[c] or 0) for c in C + ['blancos', 'nulos']] for r in P], float); em = V.sum(1); X = V / np.maximum(em, 1)[:, None]; K = np.array([[int(r['8'] or 0), int(r['10'] or 0)] for r in S], float); n = K.sum(1); y = K[:, 0] / np.maximum(n, 1); ub = [r['ubigeo'] for r in S]
niv = [np.unique([u[:k] for u in ub], return_inverse=True)[1] for k in (2, 4, 6)]; J = json.load(open(D + '/quipu.json')); T = J['T']
def proyecta(sel):
    w = n * sel; ok = sel & (n > 0); G = (X * w[:, None]).T; m = G @ X + np.eye(X.shape[1]) * w.sum() * 1e-5; b = np.linalg.solve(m, G @ y); e = X @ b; r = np.where(ok, y - e, 0)
    for z, enc in zip(niv, (3000, 3000, 3000)):                            # lo propio de cada lugar, encogido si hay pocos votos
        sw = np.bincount(z, w); f = np.bincount(z, w * r) / (sw + enc); e = e + f[z]; r = np.where(ok, r - f[z], 0)
    z = niv[0]; p = np.bincount(z, w); q = np.bincount(z, em * sel); g = (w.sum() / max((em * sel).sum(), 1)); part = (p + 3000 * g) / (q + 3000); nn = np.where(sel, n, em * part[z]); yy = np.where(sel, y, np.clip(e, 0.01, 0.99)); return 100 * (nn * yy).sum() / nn.sum()
res = []
for s, N in enumerate(J['noches']):
    o = np.fromfile(f'{D}/orden_{s}.f64'); rk = np.argsort(np.argsort(o, kind='stable')); L = [(q, c, m, ic, proyecta(rk < round(q * len(rk))) - T) for q, c, m, ic in N['L']]; res.append(L)
    if s < 2: print(f"\n{N['noche']}\n actas |   web | Quipu, por distrito | acta por acta"); [print(f'{100 * q:5.0f}% | {c:+.2f} | {m:+.3f} (±{ic:.2f}) | {a:+.3f}') for q, c, m, ic, a in L]
def med(R): z = [abs(np.array([[x[2], x[4]] for x in L if 0.1 <= x[0] <= 0.95])) for L in R]; return np.concatenate(z).mean(0)
a, b = med(res[:1]), med(res[1:]); print(f'\nerror medio entre 10% y 95% de actas\n  P1. 7 de junio real:         por distrito {a[0]:.3f}, acta por acta {a[1]:.3f}\n  P2. llegada de abril ({len(res) - 1} noches): por distrito {b[0]:.3f}, acta por acta {b[1]:.3f}')
json.dump({'P1': a.tolist(), 'P2': b.tolist(), 'noches': res}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'resultados', 'examen_P.json'), 'w'))
