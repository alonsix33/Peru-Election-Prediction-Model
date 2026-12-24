from rutas import JMC,REPO
import pandas as pd,numpy as np,gp31 as G,twin
J=JMC+'/2021-segunda-vuelta-eleccion-presidencial-peru/datos/distritos/'
p=pd.read_csv(J+'votacion-distrito-participacion.csv',dtype=str);r=pd.read_csv(J+'votacion-distrito-resultados.csv',dtype=str);print(r.columns.tolist(),r.shape)
m=twin.mesas21();raw=pd.read_pickle('data/m21.pkl')[['v2_CCODI_UBIGEO','v2_DEPARTAMENTO','v2_PROVINCIA','v2_DISTRITO']].drop_duplicates('v2_CCODI_UBIGEO')
key={(a,b,c):u for u,a,b,c in raw.values};r['u']=[key.get((a,b,c)) for a,b,c in zip(r.departamento,r.provincia,r.distrito)];r['v']=pd.to_numeric(r.TOTAL_VOTOS).fillna(0);r['c']=np.where(r['NOMBREe_CANDIDATO'].str.contains('FUJIMORI'),'k','r');print('sin match',r.u.isna().sum())
X=r.pivot_table(index='u',columns='c',values='v',aggfunc='sum');p['u']=[key.get((a,b,c)) for a,b,c in zip(p.departamento,p.provincia,p.distrito)];p['pc']=pd.to_numeric(p.POR_ACTAS_CONTABILIZADAS)/100;p['n']=pd.to_numeric(p.ACTAS_PROCESADAS)+pd.to_numeric(p.POR_PROCESAR)
F=m.groupby('u')[['k','r']].sum();T=100*F.k.sum()/(F.k+F.r).sum();x=X.reindex(F.index).fillna(0);print('2021 real 95%%: crudo %.3f  final dom %.3f  frac votos %.4f'%(100*x.k.sum()/(x.k+x.r).sum(),T,(x.k+x.r).sum()/(F.k+F.r).sum()))
p['d']=p.u.str[:2]+'0000';p['a']=p.pc*p.n;dp=(p.groupby('d').a.sum()/p.groupby('d').n.sum()).to_dict()
for f in('all','kfpl'):
    M=G.Model('21',f);y=X.reindex(M.U).fillna(0);z=M.project(y.k.values,y.r.values,dp,hist={});print(f,'proy %.3f ±%.3f error %.3f'%(z['m'],1.96*z['sd'],z['m']-T))
