import sys,pickle,numpy as np,pandas as pd,time,v32;from realfeed import snap,TRUE
R=pickle.load(open('data/real.pkl','rb'))
def corre(ref='2021',par=None,tray=True):
    M=v32.Modelo(ref=ref,par=par);e={};o=[]
    for x in R:z=M.proyectar(snap(x),e,tray);o.append((float(x['pct_actas']),z['m'],z['sd'],z['pw'],z['llamable'],z['vacio'],z['phi'],*z['sel'],z['eta'],z['s_eta']))
    return pd.DataFrame(o,columns='P m sd pw ll vac phi seld seln eta seta'.split())
def fila(x):
    g=pd.DataFrame(dict(b=pd.cut(x.P,[0,10,20,40,60,81,93,95,98,100.1]),a=abs(x.m-TRUE),w=1.96*x.sd,c=abs(x.m-TRUE)<=1.96*x.sd)).groupby('b');return ' | '.join(f'{a:.2f} ±{w:.2f} {100*c:.0f}' for a,w,c in zip(g.a.mean(),g.w.mean(),g.c.mean()))
if __name__=='__main__':
    t=time.time();a=corre();print('v3.2      ',fila(a),round(time.time()-t,1),'s');print('sin 2021  ',fila(corre('r1')));print('sin tray. ',fila(corre(tray=False)));a.to_pickle('data/x_v32.pkl');print(a.iloc[[0,2,8,21,60,62,100,112,126]].round(3).to_string());s=[i for i in range(len(a)) if a.ll[i:].all()];print('llamable estable',a.P[s[0]] if s else None,'peor',abs(a.m-TRUE).max())
