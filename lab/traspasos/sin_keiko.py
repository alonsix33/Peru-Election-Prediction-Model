"""Examen U: ¿la curva de traspaso sirve en finales sin Keiko?     python3 sin_keiko.py [carpeta de infogob]  → sin_keiko.json y presidenciales_1990_2006.csv
Datos por departamento de 1990, 2001 y 2006 (JNE, paquete calderonsamuel/infogob). Con el .csv del repo no hace falta la carpeta."""
import csv, glob, json, os, sys
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); F = A + '/presidenciales_1990_2006.csv'; FIN = {1990: ('FREDEMO', 'CAMBIO 90'), 2001: ('PERU POSIBLE', 'PARTIDO APRISTA PERUANO'), 2006: ('PARTIDO APRISTA PERUANO', 'UNION POR EL PERU')}; NOM = {1990: ('Vargas Llosa', 'Fujimori'), 2001: ('Toledo', 'García'), 2006: ('García', 'Humala')}
if len(sys.argv) > 1:
    import openpyxl
    with open(F, 'w') as o:
        o.write('anio,vuelta,departamento,partido,votos\n')
        for y in FIN:
            for v, s in ((1, ''), (2, ' - 2DA VUELTA')):
                w = openpyxl.load_workbook(glob.glob(f'{sys.argv[1]}/inst/data-raw/PRESIDENCIAL {y}{s}/*Resultados*')[0], read_only=True).worksheets[0]
                for r in list(w.iter_rows(values_only=True))[1:]:
                    if r[0] and str(r[0]).strip() not in ('NACION', 'NACIÓN') and isinstance(r[7], (int, float)): o.write(f"{y},{v},{str(r[0]).strip()},{str(r[5]).strip().replace(',', '')},{int(r[7])}\n")
R = list(csv.DictReader(open(F))); sale = {}; T1 = []; T2 = []
for y, (a, b) in FIN.items():
    P = {}; S = {}
    for r in R:
        if int(r['anio']) == y: (P if r['vuelta'] == '1' else S).setdefault(r['departamento'], {})[r['partido']] = int(r['votos'])
    us = sorted(u for u in P if u in S and P[u].get(a, 0) + P[u].get(b, 0) > 0 and S[u].get(a, 0) + S[u].get(b, 0) > 0); NO = ('BLANCO', 'NULO', 'IMPUGN'); C = sorted({c for u in us for c in P[u] if not any(x in c.upper() for x in NO)}); V = np.array([[P[u].get(c, 0) for c in C] for u in us], float); s = np.array([[S[u].get(a, 0), S[u].get(b, 0)] for u in us], float); ia, ib = C.index(a), C.index(b); w = V.sum(1); real = 100 * s[:, 0] / s.sum(1); pe = s.sum(1) / s.sum()
    d = 100 * (V[:, ia] - V[:, ib]) / w; m = (w * d).sum() / w.sum(); z = (d - m) / np.sqrt((w * (d - m) ** 2).sum() / w.sum()); cer = (V * z[:, None]).sum(0) / V.sum(0)
    def err(r): e = r - real; return float((pe * abs(e - (pe * e).sum())).sum()), float((pe * e).sum())
    def mapa(al, be): t = 1 / (1 + np.exp(-(al + be * cer))); t[ia], t[ib] = 1, 0; return 100 * (V * t).sum(1) / w
    r1 = 100 * V[:, ia] / (V[:, ia] + V[:, ib]); hoy = err(50 + .75 * (r1 - 50)); u = err(mapa(0, 9)); T1.append(hoy[0]); T2.append(u[0]); fue = sorted([(int(V[:, i].sum()), C[i].title(), round(float(cer[i]), 2), round(100 / (1 + np.exp(-9 * float(cer[i]))))) for i in range(len(C)) if i not in (ia, ib)], reverse=True)[:5]
    sale[y] = {'finalistas': NOM[y], 'departamentos': len(us), 'hoy': hoy, 'con_curva': u, 'fuera': fue}
    print(f"\n{y}: {NOM[y][0]} contra {NOM[y][1]}, {len(us)} departamentos | error del mapa: hoy {hoy[0]:.2f}, con la curva {u[0]:.2f} ({100 * (u[0] / hoy[0] - 1):+.0f}%) | nivel nacional {hoy[1]:+.1f} y {u[1]:+.1f}"); [print(f'     {n}: cercanía {c:+.2f}, se supone {p}% con {NOM[y][0]}') for _, n, c, p in fue]
print(f'\nPromedio: hoy {np.mean(T1):.2f}, con la curva {np.mean(T2):.2f} ({100 * (np.mean(T2) / np.mean(T1) - 1):+.0f}%)'); json.dump(sale, open(A + '/sin_keiko.json', 'w'), ensure_ascii=False, default=float)
