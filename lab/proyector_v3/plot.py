import json,pandas as pd,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
R=pd.read_pickle('data/final.pkl');v=R[(R.w=='real')&(R.f=='21')].groupby('P').agg(m=('m','mean'),sd=('sd','mean'),pw=('pw','mean'));c=pd.DataFrame(json.load(open('data/cur.json'))).set_index('P');g=pd.read_pickle('data/res4.pkl')
import lite;raw=lite.runall().drop_duplicates('P').set_index('P').raw
f,ax=plt.subplots(1,2,figsize=(12,4.8),sharey=True,dpi=200)
for a,(t,d,lo,hi,col) in zip(ax,[('Proyector actual',c.proj,c.lo,c.hi,'#c2410c'),('Modelo nuevo (v3 distrital)',v.m,v.m-1.96*v.sd,v.m+1.96*v.sd,'#1d4ed8')]):
    a.fill_between(d.index,lo,hi,color=col,alpha=.18,lw=0,label='Intervalo 95%');a.plot(d.index,d,color=col,lw=2.2,label='Proyección');a.plot(raw.index,raw,color='#6b7280',lw=1.3,ls='--',label='Conteo crudo ONPE (real)');a.axhline(50.135,color='#111',lw=1);a.text(97,50.135-.75,'Resultado: 50.135%',ha='right',fontsize=9)
    a.set_title(t,loc='left',fontweight='bold');a.set_xlabel('% de actas contabilizadas');a.spines[['top','right']].set_visible(False);a.legend(frameon=False,fontsize=9,loc='upper right');a.set_xlim(4,98);a.grid(axis='y',alpha=.2)
ax[0].set_ylabel('Keiko Fujimori, % de votos válidos');ax[0].set_ylim(46,64.5);plt.tight_layout();plt.savefig('figuras/comparacion_modelos.png')
