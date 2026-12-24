from rutas import JMC,REPO
import pandas as pd,numpy as np,json,gzip,warnings;warnings.filterwarnings('ignore')
m=pd.read_pickle('data/m21.pkl');D=pd.read_pickle('data/d26.pkl');dep=pd.read_pickle('data/dept26.pkl')
m['u']=m.v2_CCODI_UBIGEO;m['d']=m.u.str[:2]+'0000';m=m[m.v2_validos.fillna(0)>0]
g=m.groupby('d')[['v2_fp','v2_perulibre','v1_fp','v1_perulibre']].sum();g['s21']=100*g.v2_fp/(g.v2_fp+g.v2_perulibre)
dep['F']=100*dep.keiko_votos/(dep.keiko_votos+dep.sanchez_votos);T=dep[['nombre','F']].join(g.s21);T['V']=dep.keiko_votos+dep.sanchez_votos;T['V21']=g.v2_fp+g.v2_perulibre
di=m.groupby('u')[['v2_fp','v2_perulibre']].sum();di['s']=100*di.v2_fp/(di.sum(axis=1));di['w']=di.v2_fp+di.v2_perulibre;di['d']=di.index.str[:2]+'0000'
T['spread']=di.groupby('d').apply(lambda x:np.sqrt(np.average((x.s-np.average(x.s,weights=x.w))**2,weights=x.w)))
r=D.groupby('deptUbigeo')[['kfV','rspV']].sum();T['bil26']=100*r.kfV/r.sum(axis=1);T['swing21']=T.F-T.s21;T['shiftR1']=T.F-T.bil26
print(T.round(1).sort_values('V',ascending=False).to_string())
w=T.V;q=lambda c:(np.average(T[c],weights=w),np.sqrt(np.average((T[c]-np.average(T[c],weights=w))**2,weights=w)));print('swing21 media,sd',q('swing21'),' shiftR1',q('shiftR1'))
# exterior por pais
L=json.load(__import__('gzip').open('data/live_projection_final.json.gz'));e=pd.DataFrame(L['pais_breakdown']).set_index('ubigeo');e['F']=100*e.keiko_votos/(e.keiko_votos+e.sanchez_votos);e['V']=e.keiko_votos+e.sanchez_votos
x=m[m.d.astype(int)>=900000];x['p']=x.u.str[:4]+'00';h=x.groupby('p')[['v2_fp','v2_perulibre']].sum();h['s21']=100*h.v2_fp/h.sum(axis=1);h['V21']=h.v2_fp+h.v2_perulibre;h['n']=x.groupby('p').v2_PROVINCIA.first()
ex=json.load(open(REPO+'/backend/data/junio_2026/r1_exterior.json'));pr=pd.DataFrame(ex['paises']).T;e=e.join(h[['s21','V21','n']]).join(pr[['kf_r2_share','totalActas']])
print(e.sort_values('V',ascending=False).head(16)[['n','V','V21','F','s21','kf_r2_share','totalActas']].round(1).to_string());print('tot ext',e.V.sum(),100*e.keiko_votos.sum()/e.V.sum(),'2021',h.V21.sum(),100*h.v2_fp.sum()/(h.v2_fp+h.v2_perulibre).sum())
ok=e.s21.notna();print('swing ext21 media %.2f sd %.2f | vs R1 media %.2f sd %.2f'%tuple(np.r_[[ (lambda z:(np.average(z,weights=e.V[ok]),np.sqrt(np.average((z-np.average(z,weights=e.V[ok]))**2,weights=e.V[ok]))))(z) for z in (e.F[ok]-e.s21[ok],(e.F-e.kf_r2_share.astype(float))[ok])]].ravel()))
T.to_pickle('data/T.pkl');di.to_pickle('data/di21.pkl');e.to_pickle('data/ext.pkl')
