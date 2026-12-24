import pandas as pd,numpy as np,json,gzip,warnings;warnings.filterwarnings('ignore')
from scipy.stats import norm
T=pd.read_pickle('data/T.pkl');m=pd.read_pickle('data/m21.pkl');m=m[m.v2_validos.fillna(0)>0];m['d']=m.v2_CCODI_UBIGEO.str[:2]+'0000';m['s']=100*m.v2_fp/(m.v2_fp+m.v2_perulibre);m['w']=m.v2_fp+m.v2_perulibre
# spread a nivel mesa y a nivel local
T['sm']=m.groupby('d').apply(lambda x:np.sqrt(np.average((x.s-np.average(x.s,weights=x.w))**2,weights=x.w)))
S=json.load(gzip.open('../../scripts/historico_2026/data/snapshots_export_r2_2026.json.gz'))['snapshots'];S=[s for s in S if float(s['pct_actas'] or 0)>1];S.sort(key=lambda s:s['captured_at'])
rows=[]
for s in S:
    for d in s['dept_breakdown']:
        u=d['ubigeo'];V=T.V[u];v=d['keiko_votos']+d['sanchez_votos']
        if v<=0:continue
        p=d['pct_actas'];rows.append((s['captured_at'],float(s['pct_actas']),u,p,v/V,100*d['keiko_votos']/v,v))
X=pd.DataFrame(rows,columns='t P u p fv s v'.split());X.to_pickle('data/X.pkl')
ok=X.p.notna();print('p nan',(~ok).sum(),'| frac votos vs pct actas:',(X.fv[ok]-X.p[ok]/100).describe()[['mean','std','min','max']].round(3).to_dict())
g=lambda f:norm.pdf(norm.ppf(1-f))/f
X=X.merge(T[['nombre','F','s21','sm']],left_on='u',right_index=True);X['b']=X.s-X.F;X['rho']=X.b/(X.sm*g(X.fv.clip(.001,.999)))
piv=[]
for u,x in X.groupby('u'):
    piv.append([x.nombre.iloc[0],round(x.sm.iloc[0],1)]+[ (lambda i:round(x.rho[i],2) if abs(x.fv[i]-z)<.06 else None)((x.fv-z).abs().idxmin()) for z in (.05,.1,.2,.3,.4,.5,.6,.7,.8)])
print(pd.DataFrame(piv,columns=['depto','sd_mesa']+[f'{z}%' for z in (5,10,20,30,40,50,60,70,80)]).to_string())
# nacional real
for P in (4.52,6.76,9.6,12.99,16.91,25.27):
    x=X[(X.P==P)].drop_duplicates('u');w=x.v.sum();print(P,'raw %.2f'%(np.average(x.s,weights=x.v)),'fv media %.3f'%(x.v.sum()/T.V.sum()),'Lima fv %.3f'%x[x.u=='140000'].fv.iloc[0],'estratif. depto (share actual x V) %.2f'%np.average(x.s,weights=T.V[x.u]))
print('real dom',100*(T.F*T.V).sum()/T.V.sum()/100)
