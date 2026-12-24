"""Prueba de estrés: miles de estados de conteo extremos sobre votos reales por mesa.
Uso: python3 estres.py N_por_familia semilla [modulo_modelo]"""
import numpy as np,pandas as pd,sys,time,importlib,json,pickle,twin,lite,warnings;warnings.filterwarnings('ignore')
from scipy.stats import norm;from multiprocessing import Pool
G=importlib.import_module(sys.argv[3] if len(sys.argv)>3 else 'v32');V32=hasattr(G,'Modelo')
LB=json.load(open('data/linea_base_v3.json'))['paises']
DEP={'01':'AMAZONAS','02':'ANCASH','03':'APURIMAC','04':'AREQUIPA','05':'AYACUCHO','06':'CAJAMARCA','07':'CUSCO','08':'HUANCAVELICA','09':'HUANUCO','10':'ICA','11':'JUNIN','12':'LA LIBERTAD','13':'LAMBAYEQUE','14':'LIMA','15':'LORETO','16':'MADRE DE DIOS','17':'MOQUEGUA','18':'PASCO','19':'PIURA','20':'PUNO','21':'SAN MARTIN','22':'TACNA','23':'TUMBES','24':'CALLAO','25':'UCAYALI'}
def mesas_reales():
    """mesas 2021 reescaladas al resultado 2026 REAL de cada distrito"""
    R=pickle.load(open('data/real.pkl','rb'));fd={u:(k,r) for u,k,r,_ in [x for x in R if x['pct_actas']=='99.99'][0]['dist']};m=twin.mesas21();rng=np.random.default_rng(1);L=[]
    for u in set(fd)-set(m.u):
        k,r=fd[u];n=max(1,round((k+r)/200))
        for i in range(n):L.append(dict(mesa=f'N{u}{i}',u=u,d=u[:2]+'0000',loc=u,k=max(1,2*k/(k+r)*100+rng.normal(0,8)),r=max(1,2*r/(k+r)*100)))
    m=pd.concat([m,pd.DataFrame(L)],ignore_index=True);m=m[m.u.isin(fd)].reset_index(drop=True);v=(m.k+m.r).values.copy();s=np.clip(100*m.k.values/v,1,99);lo=np.log(s/(100-s))
    for u,ix in m.groupby('u').indices.items():
        k,r=fd[u];v[ix]*=(k+r)/v[ix].sum();a,b=-8,8
        for _ in range(40):
            c=(a+b)/2
            if (v[ix]/(1+np.exp(-(lo[ix]+c)))).sum()>k:b=c
            else:a=c
        s[ix]=100/(1+np.exp(-(lo[ix]+a)))
    m['k']=v*s/100;m['r']=v-m.k;return m[['mesa','u','d','loc','k','r']]
SUR=['03','04','05','07','08','17','20','22'];COSTA=['14','24','10','13','12','19']
def mundo(m,w,rng):
    if w in('2026','2021'):return m.k.values,m.r.values
    v=(m.k+m.r).values;s=np.clip(m.k.values/v,.01,.99);L=np.log(s/(1-s));z=m.d.str[:2]
    if w=='azar':  # cambio nacional + regional + distrital al azar
        L=L+rng.normal(0,.25);dd=pd.factorize(z)[0];L=L+rng.normal(0,.15,dd.max()+1)[dd];uu=pd.factorize(m.u)[0];L=L+rng.normal(0,.08,uu.max()+1)[uu]
    if w=='regional':L=L+np.where(z.isin(SUR),rng.normal(0,.5),0)+np.where(z.isin(COSTA),rng.normal(0,.3),0)
    k=v/(1+np.exp(-L));return k,v-k
def estado(fam,m,k,r,rng):
    """devuelve (mesas contadas bool, frac por pais dict, etiqueta)"""
    dz=m.d.str[:2].values;D=sorted(set(dz));f={d:0. for d in D};ext={u:0. for u in lite.EXT.index};tag='';tilt=rng.uniform(-.06,.10);conc=rng.choice([0,2,8]);v=k+r;s=100*k/v
    B=lambda:float(rng.beta(.35,.35))
    if fam=='exterior 100%, Peru 0%':ext={u:1. for u in ext}
    elif fam=='exterior 100%, Peru poco':
        ext={u:1. for u in ext};f={d:rng.uniform(0,.05) for d in D}
    elif fam=='un solo pais':u=rng.choice(list(ext),p=(lite.EXT.V/lite.EXT.V.sum()).values);ext[u]=rng.uniform(.1,1);tag=u
    elif fam=='un solo depto':d=rng.choice(D);f[d]=rng.choice([.02,.1,.3,.7,1.]);tag=DEP[d]
    elif fam=='uno alto, resto bajo':
        d=rng.choice([x for x in D]);b=rng.uniform(0,.08);f={x:b*rng.uniform(0,2) for x in D};f[d]=rng.uniform(.6,1);f['14']=min(f['14'],.05) if d!='14' else f['14'];tag=DEP[d]
    elif fam=='Puno 70, Lima 5':f={x:rng.uniform(0,.1) for x in D};f['20']=.7;f['14']=.05
    elif fam=='solo sur':f.update({x:rng.uniform(.3,1) for x in SUR});tag='sur'
    elif fam=='solo costa':f.update({x:rng.uniform(.3,1) for x in COSTA});tag='costa'
    elif fam=='azar extremo':f={x:B() for x in D};ext={u:(B() if rng.random()<.5 else 0.) for u in ext}
    elif fam=='todo menos uno':d=rng.choice(D);f={x:rng.uniform(.95,1) for x in D};f[d]=0.;tag=DEP[d]
    elif fam=='todo Peru, exterior 0%':f={x:1. for x in D}
    elif fam in('adversarial KF primero','adversarial RSP primero'):f=None
    elif fam=='rural primero':f={x:rng.uniform(.05,.6) for x in D};tilt=-.12
    elif fam=='pocas mesas':f=None
    # --- familias de EXAMEN: no usadas para ajustar ---
    elif fam=='Lima 100, resto 0':f['14']=1.
    elif fam=='Lima 0, resto alto':f={x:rng.uniform(.5,1) for x in D};f['14']=0.
    elif fam=='mitad 100, mitad 0':f={x:float(rng.random()<.5) for x in D}
    elif fam=='solo selva':f.update({x:rng.uniform(.3,1) for x in('01','15','16','21','25')})
    elif fam=='urbano extremo primero':f={x:rng.uniform(.05,.6) for x in D};tilt=.15
    elif fam=='sierra 0, costa 100':f={x:(1. if x in COSTA+['02'] else 0.) for x in D}
    elif fam=='grandes primero' or fam=='chicos primero':f=None
    elif fam=='casi todo, sur a medias':f={x:rng.uniform(.95,1) for x in D};f.update({x:rng.uniform(.2,.8) for x in SUR});ext={u:B() for u in ext}
    elif fam=='signos mezclados':f={x:B() for x in D};tilt=rng.uniform(-.12,.15,len(D))[pd.factorize(dz)[0]]
    sel=np.zeros(len(m),bool);ud=pd.factorize(m.u)[0];e=rng.gumbel(size=len(m))+rng.normal(0,1,ud.max()+1)[ud]*conc+rng.normal(0,1,1+pd.factorize(m['loc'])[0].max())[pd.factorize(m['loc'])[0]]
    if fam=='pocas mesas':sel[rng.choice(len(m),rng.choice([1,3,20,200]),replace=False)]=True
    elif fam in('grandes primero','chicos primero'):
        sz=np.bincount(ud,weights=v)[ud];o=np.argsort((-1 if fam[0]=='g' else 1)*(np.log(sz)+rng.normal(0,.3,ud.max()+1)[ud]),kind='stable');c=np.cumsum(v[o]);sel[o[c<=rng.uniform(.02,.7)*v.sum()]]=True
    elif f is None:
        q=rng.uniform(.02,.5);sg=1 if 'KF' in fam else -1;us=pd.Series(100*k).groupby(ud).sum().values/pd.Series(v).groupby(ud).sum().values;o=np.argsort(-sg*(us[ud]+rng.normal(0,.01,ud.max()+1)[ud]),kind='stable');c=np.cumsum(v[o]);sel[o[c<=q*v.sum()]]=True;tag=f'{q:.0%}'
    else:
        for d in D:
            if f[d]<=0:continue
            ix=np.where(dz==d)[0];n=int(round(f[d]*len(ix)));sel[ix[np.argsort(-(e[ix]+(tilt if np.isscalar(tilt) else tilt[ix])*s[ix]))[:n]]]=True
    return sel,ext,tag
FAM=['exterior 100%, Peru 0%','exterior 100%, Peru poco','un solo pais','un solo depto','uno alto, resto bajo','Puno 70, Lima 5','solo sur','solo costa','azar extremo','todo menos uno','todo Peru, exterior 0%','adversarial KF primero','adversarial RSP primero','rural primero','pocas mesas']
FAM2=['Lima 100, resto 0','Lima 0, resto alto','mitad 100, mitad 0','solo selva','urbano extremo primero','sierra 0, costa 100','grandes primero','chicos primero','casi todo, sur a medias','signos mezclados']
if len(sys.argv)>4:FAM=FAM2
MZ={}
def ini():
    MZ['26']=pd.read_pickle('data/mesas_reales26.pkl');MZ['21']=twin.mesas21();
    if V32:MZ['M26']=G.Modelo();MZ['M26r1']=G.Modelo(ref='r1');b=json.load(open('data/linea_base_21.json'));b['paises']=LB;MZ['M21']=G.Modelo(b);return
    MZ['M26']=G.Model('26','21');MZ['M26r1']=G.Model('26','r1');MZ['M21']=G.Model('21','all')
def nacional(z,sn):
    e=lite.ext_state(sn);p0=lite.P0;ek,ev,evar,evv=e or (p0['ext_s']/100*p0['ext_v'],p0['ext_v'],p0['ext_sd']**2,(p0['ext_vcv']*p0['ext_v'])**2);NT=z['N']+ev;mn=100*(z['kk'].sum()+ek)/NT
    return mn,np.sqrt((z['sd']*z['N']/NT)**2+(ev/NT)**2*evar+((100*ek/ev-mn)/NT)**2*evv)
def uno(a):
    fam,w,seed=a;rng=np.random.default_rng(seed)
    try:
        y='21' if w=='2021' else '26';m=MZ[y];M=MZ['M21' if y=='21' else ('M26' if seed%2 else 'M26r1')];k,r=mundo(m,w,rng);sel,ext,tag=estado(fam,m,k,r,rng);E=lite.EXT
        es=np.clip(E.F.values+(rng.normal(0,3)+rng.normal(0,3,len(E)) if w not in('2026','2021') else 0),3,97);ev=E.V.values*(rng.uniform(.85,1.15) if w not in('2026','2021') else 1);pa=[]
        for u,s,v in zip(E.index,es,ev):
            q=ext[u]
            if q>0:sp=np.clip(s+rng.normal(0,4)*(1-q),1,99);pa.append(dict(ubigeo=u,pct_actas=100*q,keiko_votos=v*q*sp/100,sanchez_votos=v*q*(1-sp/100)))
        g=pd.DataFrame(dict(u=m.u.values,k=k*sel,r=r*sel)).groupby('u').sum().reindex(M.U).fillna(0);n=pd.Series(sel).groupby(m.d.values).mean().to_dict();ek=sum(x['keiko_votos'] for x in pa);er=sum(x['sanchez_votos'] for x in pa)
        if V32:
            t=M.proyectar(dict(district_breakdown=[dict(ubigeo=u,keiko_votos=a,sanchez_votos=b) for u,a,b in zip(g.index,g.k.values,g.r.values) if a+b>0],dept_breakdown=[dict(ubigeo=d,pct_actas=100*q) for d,q in n.items()],pais_breakdown=pa),{});mn,sd=t['m'],t['sd'];ll=t['llamable'];xt=(t['phi'],*t['sel'],t['vacio'])
        else:ll=None;xt=(0,0,0,0);z=M.project(g.k.values,g.r.values,n,hist={});mn,sd=nacional(z,dict(pais_breakdown=pa,ext_breakdown=[dict(keiko_votos=ek,sanchez_votos=er)]))
        pw=norm.cdf((mn-50)/sd);T=100*(k.sum()+(es*ev).sum()/100)/((k+r).sum()+ev.sum());dv=(k*sel).sum()+(r*sel).sum();raw=100*((k*sel).sum()+ek)/max(dv+ek+er,1);return fam,w,seed,tag,100*(dv+ek+er)/((k+r).sum()+ev.sum()),raw,mn,sd,T,pw,'',(abs(pw-.5)>.45) if ll is None else ll,*xt
    except Exception as ex:return fam,w,seed,'',np.nan,np.nan,np.nan,np.nan,np.nan,np.nan,repr(ex)[:80],False,0,0,0,0
def resumen(X):
    X['e']=X.m-X['T'];X['z']=X.e/X.sd;X['in']=abs(X.z)<1.96;ok=X['T']>50;L=X.ll.astype(bool);X['mal95']=L&((X.pw>.5)!=ok);X['bien95']=L&((X.pw>.5)==ok);g=X.groupby('fam',sort=False)
    return pd.DataFrame(dict(n=g.size(),falla=g.err.apply(lambda v:(v!='').sum())+g.m.apply(lambda v:v.isna().sum()),err_crudo=g.apply(lambda v:abs(v.raw-v['T']).mean()),err=g.e.apply(lambda v:abs(v).mean()),peor=g.e.apply(lambda v:abs(v).max()),ic=1.96*g.sd.mean(),cob=100*g['in'].mean(),z_rms=g.z.apply(lambda v:np.sqrt((v**2).mean())),llama_bien=100*g.bien95.mean(),LLAMA_MAL=100*g.mal95.mean())).round(2)
if __name__=='__main__':
    import os
    if not os.path.exists('data/mesas_reales26.pkl'):mesas_reales().to_pickle('data/mesas_reales26.pkl')
    N,sd0=int(sys.argv[1]),int(sys.argv[2]);W=['2026','2021','azar','azar','regional'];J=[(f,W[i%5],sd0*10**6+1000*j+i) for j,f in enumerate(FAM) for i in range(N)];t=time.time()
    with Pool(4,ini) as p:X=pd.DataFrame(p.map(uno,J,chunksize=5),columns='fam w seed tag frac raw m sd T pw err ll phi seld seln vac'.split())
    X.to_pickle(f'data/estres_{G.__name__}_{sd0}{"b" if len(sys.argv)>4 else ""}.pkl');print(len(X),'escenarios',round(time.time()-t),'s');pd.set_option('display.width',250);print(resumen(X).to_string());print(X[X.err!=''].err.value_counts().head().to_string())
    print(X.groupby('w').agg(cob=('in','mean'),mal=('mal95','mean')).round(3).to_string())
