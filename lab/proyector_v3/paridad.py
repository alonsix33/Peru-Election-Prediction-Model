"""Valores de referencia de Python para la prueba de paridad con backend/model/projectorV3.js"""
import json,pickle,v32;from realfeed import snap
R=pickle.load(open('data/real.pkl','rb'));o={}
for ref in('2021','r1'):
    M=v32.Modelo(ref=ref);e={};o[ref]=[]
    for x in R:z=M.proyectar(snap(x),e);o[ref].append([float(x['pct_actas']),round(z['m'],9),round(z['sd'],9),round(z['pw'],9),z['motivo']])
json.dump(o,open('data/referencia_v32.json','w'),ensure_ascii=False,separators=(',',':'))
