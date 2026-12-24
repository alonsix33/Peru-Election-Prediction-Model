import pandas as pd,json,twin,lite,numpy as np
D=pd.read_pickle('data/d26.pkl');m=pd.read_pickle('data/mesas26.pkl');S=twin.grid(lite.load());o=[]
for seed in range(3):
    a=twin.arrival(m,S,seed,'26')
    for j,sn in enumerate(S):
        x=twin.feed(m,a,j);x=x[(x.k+x.r)>0];p=x.groupby(x.index.str[:4]+'00')[['k','r']].sum()
        o.append(dict(seed=seed,pct_actas=float(sn['pct_actas']),keiko_votos=int(sn['keiko_votos']),sanchez_votos=int(sn['sanchez_votos']),dept_breakdown=sn['dept_breakdown'],ext_breakdown=sn['ext_breakdown'],pais_breakdown=sn['pais_breakdown'],captured_at=sn['captured_at'],
          district_breakdown=[dict(ubigeo=u,keiko_votos=int(r.k),sanchez_votos=int(r.r)) for u,r in x.iterrows()],province_breakdown=[dict(ubigeo=u,deptUbigeo=u[:2]+'0000',keiko_votos=int(r.k),sanchez_votos=int(r.r)) for u,r in p.iterrows()]))
json.dump(o,open('data/twinfeed.json','w'))
