import pandas as pd,numpy as np,json,gzip,sys,warnings;warnings.filterwarnings('ignore')
from scipy.stats import norm
import lite
T=lite.T;g=lite.g
V1=['v1_'+c for c in 'fp perulibre ap app avpais dd fa jpp sp morado pnp ppc pps pp runa rp upp vn'.split()]
def mesas21():
    m=pd.read_pickle('data/m21.pkl');m=m[(m.v2_validos.fillna(0)>0)&(m.v2_fp+m.v2_perulibre>0)].copy();m['u']=m.v2_CCODI_UBIGEO;m=m[m.u.astype(int)<900000]
    m['d']=m.u.str[:2]+'0000';m['k']=m.v2_fp.astype(float);m['r']=m.v2_perulibre.astype(float);m['loc']=m.u+m.v2_TNOMB_LOCAL.fillna('');m['obs0']=m.observacion!='CONTABILIZADAS NORMALES'
    return m[['mesa','u','d','loc','k','r','obs0','v2_NNUME_HABILM','v1_validos']+V1].reset_index(drop=True)
def mesas26():
    m=mesas21();D=pd.read_pickle('data/d26.pkl');P=pd.read_pickle('data/p26.pkl')
    # nuevos distritos -> mesas sintéticas
    new=D[D.known&~D.index.isin(m.u.unique())&(D.k2+D.r2>0)];rng=np.random.default_rng(1);L=[]
    for u,x in new.iterrows():
        n=max(1,int(round((x.k2+x.r2)/200)))
        for i in range(n):L.append(dict(mesa=f'N{u}{i}',u=u,d=u[:2]+'0000',loc=u,k=0.,r=0.,obs0=False,s0=100*x.k2/(x.k2+x.r2)+rng.normal(0,5),vv=200.))
    m['vv']=m.k+m.r;m['s0']=100*m.k/m.vv
    m=pd.concat([m,pd.DataFrame(L)],ignore_index=True);m['pr']=m.u.str[:4]+'00'
    lo=np.log(np.clip(m.s0,1,99)/(100-np.clip(m.s0,1,99))).values;vv=m.vv.values.copy();s=m.s0.values.copy()
    known=set(D[D.known].index);grp=np.where(m.u.isin(known),m.u,m.pr)
    for G,ix in m.groupby(grp).indices.items():
        if G in known and G in D.index:tk,tr=D.k2[G],D.r2[G]
        else:
            tk,tr=P.keiko_votos[G],P.sanchez_votos[G];kd=D[D.known&(D.provUbigeo==G)];tk-=kd.k2.sum();tr-=kd.r2.sum()
        if tk+tr<=0:vv[ix]=1e-9;continue
        vv[ix]*=(tk+tr)/vv[ix].sum();a,b=-6,6;t=tk/(tk+tr)
        for _ in range(40):
            c=(a+b)/2;q=(vv[ix]/(1+np.exp(-(lo[ix]+c)))).sum()/vv[ix].sum()
            if q>t:b=c
            else:a=c
        s[ix]=100/(1+np.exp(-(lo[ix]+(a+b)/2)))
    m['k']=vv*s/100;m['r']=vv-m.k;return m[['mesa','u','d','loc','k','r','obs0']]
def grid(S,n=40):
    P=np.array([float(s['pct_actas']) for s in S]);z=[4.52,6.76,9.6,12.99,16.91,21.14,25.27,29.2,34.73,41.71,46.29,50.08,54.56,60.33,65.43,69.67,74.8,79.99,92.13,93,94,95,96,97.16];return [S[int(np.abs(P-x).argmin())] for x in z]
def arrival(m,S,seed,mode='26',lvl=(1.0,1.0),tilt='mesa'):
    """orden de llegada: cumple por depto (votos, share) de cada snapshot real. mode 21: aplica rho real de 2026 a las mesas 2021"""
    rng=np.random.default_rng(seed);n=len(m);arr=np.full(n,999);k=m.k.values;v=(m.k+m.r).values;s=100*k/np.maximum(v,1e-9)
    ul=pd.factorize(m['loc'])[0];ud=pd.factorize(m.u)[0];eta=rng.normal(0,lvl[0],ud.max()+1)[ud]+rng.normal(0,lvl[1],ul.max()+1)[ul]+rng.gumbel(size=n)
    ts=s if tilt=='mesa' else pd.Series(s).groupby(ul).transform('mean').values
    for d,ix in m.groupby('d').indices.items():
        V=v[ix].sum();F=100*k[ix].sum()/V;rem=np.ones(len(ix),bool);sm=np.sqrt(np.average((s[ix]-F)**2,weights=v[ix]))
        for j,sn in enumerate(S):
            x=[q for q in sn['dept_breakdown'] if q['ubigeo']==d][0];vt=x['keiko_votos']+x['sanchez_votos'];fv=min(vt/T.V[d],1);
            if vt<=0:continue
            st=100*x['keiko_votos']/vt
            if mode=='21':st=F+(st-T.F[d])/(T.sm[d])*sm
            need=fv*V-v[ix][~rem].sum();ri=np.where(rem)[0]
            if need<=v[ix].mean()/2 or len(ri)==0:continue
            tk=fv*V*st/100-k[ix][~rem].sum();target=np.clip(100*tk/need,0,100)
            e=eta[ix][ri];t=ts[ix][ri];vv=v[ix][ri];kk=k[ix][ri];a,b=-1.,1.;best=None
            for _ in range(16):
                c=(a+b)/2;o=np.argsort(-(e+c*t),kind='stable');cs=np.cumsum(vv[o]);q=np.searchsorted(cs,need)+1;sel=o[:q];z=100*kk[sel].sum()/vv[sel].sum();best=sel
                if z>target:b=c
                else:a=c
            arr[ix[ri[best]]]=j;rem[ri[best]]=False
    return arr
def feed(m,arr,j):
    q=arr<=j;x=m[q].groupby('u')[['k','r']].sum();x['n']=m[q].groupby('u').size();return x
if __name__=='__main__':
    S=grid(lite.load());import time
    for md,f in (('26',mesas26),('21',mesas21)):
        m=f();t=time.time();a=arrival(m,S,0,md);tot=100*m.k.sum()/(m.k+m.r).sum();print(md,len(m),'dom %.3f'%tot,round(time.time()-t,1),'s')
        for j in (0,4,9,13,17,20,23):
            x=feed(m,a,j);sn=S[j];print(sn['pct_actas'],'twin raw %.2f real raw %.2f'%(100*x.k.sum()/(x.k+x.r).sum(),100*sn['keiko_votos'].__int__()/(int(sn['keiko_votos'])+int(sn['sanchez_votos'])) if not isinstance(sn['keiko_votos'],str) else 100*int(sn['keiko_votos'])/(int(sn['keiko_votos'])+int(sn['sanchez_votos']))),'frac %.3f'%((x.k+x.r).sum()/(m.k+m.r).sum()),'distritos con dato',len(x))
        m.to_pickle(f'data/mesas{md}.pkl')
        # varianza
        m['v']=m.k+m.r;m['s']=100*m.k/m.v;mu=lambda c:m.groupby(c).apply(lambda q:np.average(q.s,weights=q.v))
        dm=m.d.map(mu('d'));um=m.u.map(mu('u'));lm=m['loc'].map(mu('loc'));w=m.v
        print('var dentro depto: entre distritos %.1f | entre locales del distrito %.1f | entre mesas del local %.1f'%(np.average((um-dm)**2,weights=w),np.average((lm-um)**2,weights=w),np.average((m.s-lm)**2,weights=w)))
