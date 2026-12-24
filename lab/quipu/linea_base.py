"""Genera la línea base única que usan Python y JavaScript: un registro por distrito y por país."""
import json,numpy as np,pandas as pd,gp31 as G,lite
M=G.Model('26','21');M1=G.Model('26','r1');D=pd.read_pickle('data/d26.pkl').reindex(M.U)
bil=(100*D.kfV/(D.kfV+D.rspV)).fillna(50);kp=D.kfPct.fillna(D.kfPct.mean());rp=D.rspPct.fillna(D.rspPct.mean())
R={'01':'O','15':'O','21':'O','25':'O','16':'S','23':'N','19':'N','13':'N','12':'N','06':'N','02':'C','09':'C','18':'C','11':'C','08':'C','10':'C','05':'C','04':'S','17':'S','22':'S','07':'S','20':'S','03':'S','14':'L','24':'L'}
di=[dict(u=u,reg=R[u[:2]],ref=round(float(o),3),r1=round(float(b),3),kf=round(float(k),3),rsp=round(float(r),3),v=round(float(v)),sd=round(float(s),3)) for u,o,b,k,r,v,s in zip(M.U,M.off,bil,kp,rp,M.V0,M.sw)]
E=lite.EXT;D1=json.load(open('../../backend/data/junio_2026/r1_exterior.json'))['paises'];pa=[dict(u=u,ref=round(float(x.s21),3) if np.isfinite(x.s21) else 66.2,v=round(float(x.V21 if np.isfinite(x.V21) else 50)*307000/333259,1)) for u,x in E.iterrows()]
json.dump(dict(descripcion='Línea base proyector v3. ref = % KF en segunda vuelta 2021 (KF vs Castillo); r1 = % bilateral KF en primera vuelta 2026; kf/rsp = % votos válidos 1ra vuelta 2026; v = votos bilaterales esperados; sd = dispersión entre mesas del distrito (2021). Fuentes: ONPE, vía jmcastagnetto (2021).',distritos=di,paises=pa),open('data/linea_base_v3.json','w'),ensure_ascii=False,separators=(',',':'));print(len(di),len(pa))
A=G.Model('21','all');json.dump(dict(distritos=[dict(u=u,reg=R[u[:2]],ref=round(float(o),3),v=round(float(v)),sd=round(float(s),3)) for u,o,v,s in zip(A.U,np.clip(A.off,2,98),A.V0,A.sw)],X=np.round(A.H[:,1:A.nf],3).tolist(),xs=A.xs[1:].tolist()),open('data/linea_base_21.json','w'))
