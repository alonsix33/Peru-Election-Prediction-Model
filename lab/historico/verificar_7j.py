"""¿La noche reconstruida (orden_7j.csv.gz) da los votos que ONPE publicó cada 6 minutos?   python3 verificar_7j.py [archivo]"""
import csv, gzip, os, sys, bisect, datetime as dt
A = os.path.dirname(os.path.abspath(__file__)); f = sys.argv[1] if len(sys.argv) > 1 else A + '/orden_7j.csv.gz'; ts = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
V = {r['mesa']: (int(r['8'] or 0), int(r['10'] or 0)) for r in csv.DictReader(gzip.open(A + '/mesas/r2_2026.csv.gz', 'rt'))}
L = sorted((ts(r['hora']), *V[r['mesa']]) for r in csv.DictReader(gzip.open(f, 'rt'))); T = [x[0] for x in L]; k = [0]; s = [0]
for _, a, b in L: k.append(k[-1] + a); s.append(s[-1] + b)
R = []
for r in csv.DictReader(open(A + '/cortes_nacionales_7j.csv')):
    t = ts(r['hora']); K, Z = int(r['8']), int(r['10']); i = bisect.bisect_right(T, t); p = 100 * K / (K + Z); q = 100 * k[i] / max(1, k[i] + s[i]); R.append((t, float(r['pct_actas']), p, q - p, 100 * i / len(L) - float(r['pct_actas'])))
lima = lambda t: dt.datetime.fromtimestamp(t - 18000, dt.timezone.utc).strftime('%d/%m %H:%M'); malo = 0
for n, a, b in [('6 a 8 p.m.', '06-07T23', '06-08T01'), ('8 a 10:50 p.m.', '06-08T01', '06-08T03:50'), ('10:50 p.m. a 1 a.m.', '06-08T03:50', '06-08T06'), ('1 a 6 a.m. (el hueco)', '06-08T06', '06-08T11'), ('6 a.m. a medianoche', '06-08T11', '06-09T05'), ('9 al 14 de junio', '06-09T05', '06-15T05'), ('15 al 29 de junio', '06-15T05', '06-30T05')]:
    z = lambda x: ts('2026-' + (x if ':' in x else x + ':00') + ':00Z'); X = [x for x in R if z(a) <= x[0] < z(b)]; e = [abs(x[3]) for x in X]; m = max(X, key=lambda x: abs(x[3])); malo = max(malo, sum(e) / len(e))
    print(f'{n:24s} {len(X):4d} cortes | error medio {sum(e) / len(e):.3f} puntos | peor {m[3]:+.3f} a las {lima(m[0])} ({m[1]:.1f}%) | actas {sum(abs(x[4]) for x in X) / len(X):.2f} puntos')
