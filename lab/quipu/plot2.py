import json,pandas as pd,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
v=pd.read_pickle('data/x_v3.1.pkl');c=pd.DataFrame(json.load(open('data/curreal.json')));T=50.135
print('actual cobertura con sus propios limites por tramo',(c.lo<=T).where(c.hi>=T,False).groupby(pd.cut(c.P,[0,10,20,40,60,81,93,95,98,100.1])).mean().round(2).to_dict());f=c[(c.lo>T)|(c.hi<T)];print('fuera:',f.P.min(),f.P.max(),len(f))
import pickle;R=pickle.load(open('data/real.pkl','rb'));inc=[sum(t[1]+t[2] for t in x['dist'])/(int(x['k'])+int(x['r']))<.95 for x in R];print('cortes con huecos distritales',sum(inc),len(R))
w=v[(v.raw<50)];print('crudo con RSP adelante',w.P.min(),w.P.max());print(v[v.P.isin([4.52,9.6,25.27,50.08,79.99,92.13,94.87,97.16])][['P','raw','m','sd','pw']].round(3).to_string());print(c[c.P.isin([4.52,9.6,25.27,50.08,79.99,92.13,94.87,97.16])].to_string())
f,ax=plt.subplots(1,2,figsize=(12,4.8),sharey=True,dpi=200)
for a,(t,m,lo,hi,col) in zip(ax,[('Proyector actual',c.m,c.lo,c.hi,'#c2410c'),('Modelo nuevo v3.1',v.m,v.m-1.96*v.sd,v.m+1.96*v.sd,'#1d4ed8')]):
    a.fill_between(v.P,lo,hi,color=col,alpha=.18,lw=0,label='Intervalo 95%');a.plot(v.P,m,color=col,lw=2.2,label='Proyección');a.plot(v.P,v.raw,color='#6b7280',lw=1.3,ls='--',label='Conteo crudo ONPE');a.axhline(T,color='#111',lw=1);a.text(30,T-.75 if a is ax[0] else 47.3,'Resultado oficial: 50.135%',fontsize=9)
    a.set_title(t,loc='left',fontweight='bold');a.set_xlabel('% de actas contabilizadas');a.spines[['top','right']].set_visible(False);a.legend(frameon=False,fontsize=9,loc='upper right');a.set_xlim(4,100);a.grid(axis='y',alpha=.2)
ax[0].set_ylabel('Keiko Fujimori, % de votos válidos');ax[0].set_ylim(46,64.5);f.text(.01,.005,'127 cortes reales de ONPE, 7 al 28 de junio de 2026, con votos por distrito. Sin llegada simulada.',fontsize=8,color='#555');plt.tight_layout(rect=(0,.03,1,1));plt.savefig('figuras/comparacion_datos_reales.png')
