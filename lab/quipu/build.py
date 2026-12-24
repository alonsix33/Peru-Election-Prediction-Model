from rutas import JMC,REPO
import json,gzip,pandas as pd,numpy as np
J=JMC+'/';R=REPO+'/backend/data/junio_2026/'
a=pd.read_csv(J+'2021-elecciones-generales-peru-datos-de-onpe/presidencial-actas_ronderos.pe.csv.gz',dtype={'mesa':str,'v1_CCODI_UBIGEO':str})
b=pd.read_csv(J+'2021-segunda-vuelta-eleccion-presidencial-peru/datos/actas/actas_electorales_ronderos.pe.csv.gz',dtype={'mesa':str,'v2_CCODI_UBIGEO':str})
b2=pd.read_csv(J+'2021-segunda-vuelta-eleccion-presidencial-peru/datos/actas/actas_electorales.csv.gz')
b2['mesa']=b2.num_mesa.astype(str).str.zfill(6)
m=a.merge(b,on='mesa',how='inner').merge(b2[['mesa','observacion','observacion_detalle']],on='mesa',how='left')
print(len(a),len(b),len(m),(m.v1_CCODI_UBIGEO==m.v2_CCODI_UBIGEO).mean())
m.to_pickle('data/m21.pkl')
ext=m.v2_CCODI_UBIGEO.str[:2].astype(int)>=90
print('2021 nac',m.v2_fp.sum(),m.v2_perulibre.sum(),'ext',m[ext].v2_fp.sum(),m[ext].v2_perulibre.sum(),len(m[ext]))
# --- 2026 distritos
r1=pd.DataFrame(json.load(open(R+'r1_districts_flat.json')).values()).set_index('ubigeo')
L=json.load(__import__('gzip').open('data/live_projection_final.json.gz'))
d2=pd.DataFrame(L['districts']).set_index('ubigeo')[['keiko_votos','sanchez_votos']];p2=pd.DataFrame(L['provinces']).set_index('ubigeo')
D=r1.join(d2.rename(columns={'keiko_votos':'k2','sanchez_votos':'r2'}))
D['known']=D.k2.notna()
pt=p2[['keiko_votos','sanchez_votos']].sum();print('prov sum',pt.tolist(),L['nacional'])
dept=pd.DataFrame(L['departments']).set_index('ubigeo');print('dept sum',dept[['keiko_votos','sanchez_votos']].sum().tolist())
print('faltan',(~D.known).sum(),'R1 VV faltante %.3f'%(D[~D.known].totalVotosValidos.sum()/D.totalVotosValidos.sum()));print(D[~D.known].groupby('deptNombre').size().to_dict())
g=m[~ext].groupby('v2_CCODI_UBIGEO');V1=[c for c in a.columns if c.startswith('v1_') and c[3:] in 'fp perulibre ap app avpais dd fa jpp sp morado pnp ppc pps pp runa rp upp vn'.split()]
d21=g[['v2_fp','v2_perulibre','v1_validos','v2_validos','v1_NNUME_HABILM']+V1].sum();d21['mesas21']=g.size()
D=D.join(d21);print('match 2021',D.v2_fp.notna().sum());print(D[D.v2_fp.isna()][['nombre','deptNombre','totalVotosValidos']].head(25).to_string())
D.to_pickle('data/d26.pkl');p2.to_pickle('data/p26.pkl');dept.to_pickle('data/dept26.pkl')
