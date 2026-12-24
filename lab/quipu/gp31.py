import pandas as pd,numpy as np,warnings;warnings.filterwarnings('ignore')
from scipy.optimize import minimize
from scipy.stats import norm
import lite,twin
g=lite.g
def wsd(x):
    w=x.v;mu=np.average(x.s,weights=w);return np.sqrt(np.average((x.s-mu)**2,weights=w))
class Model:
    """Kriging electoral: y_i = offset + X b + dept + prov + e ; obs parcial con sesgo de llegada intra-distrito"""
    def __init__(s,yr,feats):
        s.yr=yr;D=pd.read_pickle('data/d26.pkl');m=twin.mesas21();m['v']=m.k+m.r;m['s']=100*m.k/m.v
        A=m.groupby('u')[twin.V1+['v1_validos','k','r','v']].sum();A['mesas']=m.groupby('u').size();c=lambda x:x-50
        if yr=='26':
            D=D[(D.kfV+D.rspV)>0];U=D.index.union(A.index);D=D.reindex(U);A=A.reindex(U)
            bil=(100*D.kfV/(D.kfV+D.rspV)).fillna(50);s21=100*A.k/A.v;pv=pd.Series(U.str[:4],U);s21=s21.fillna(s21.groupby(pv).transform('mean')).fillna(50);kp=D.kfPct.fillna(D.kfPct.mean());rp=D.rspPct.fillna(D.rspPct.mean())
            V=(A.v*1.04).fillna(D.totalVotosValidos).fillna(500);sw=m.groupby('u').apply(wsd).reindex(U).fillna(5)
            F=dict(bil=(c(bil),.3),bil2=(c(bil)**2/50,.3),kf=(kp-15,.3),rs=(rp-15,.3),sz=(np.log(V)-8,.7))
            if '21' in feats:off=s21;F={'s21':(c(s21),.15),**{k:(a,.1 if k!='sz' else .7) for k,(a,_) in F.items()}}
            else:off=50+0.75*c(bil);F['bil']=(c(bil),.2)
        else:
            U=A.index;pc=A[twin.V1].div(A.v1_validos.replace(0,np.nan),axis=0).fillna(0)*100;V=A.v1_validos*1.22;pre=dict(v1_fp=.47,v1_perulibre=-.47,v1_rp=.3,v1_avpais=.15,v1_jpp=-.3)
            off=50+sum(pc[k]*pre.get(k,0) for k in pc);F={k:(pc[k],.03 if k in('v1_fp','v1_perulibre') else .25) for k in pc};F['sz']=(np.log(V+1)-8,.7)
            if feats=='kfpl':
                bil=100*A.v1_fp/(A.v1_fp+A.v1_perulibre);bil=bil.fillna(50);off=50+.75*c(bil);F=dict(bil=(c(bil),.2),bil2=(c(bil)**2/50,.3),kf=(pc.v1_fp-15,.3),rs=(pc.v1_perulibre-15,.3),sz=F['sz'])
            m['s']=100*m.v1_fp/(m.v1_fp+m.v1_perulibre).replace(0,np.nan);sw=(m.dropna(subset=['s']).groupby('u').apply(wsd).reindex(U).fillna(8)*.65)
        s.U=U;s.off=off.values.astype(float);s.V0=np.maximum(V.values.astype(float),50);s.sw=np.clip(sw.values,2,20);s.d=np.array([u[:2]+'0000' for u in U]);pv=np.array([u[:4] for u in U])
        s.dl,di=np.unique(s.d,return_inverse=True);s.pl,pi=np.unique(pv,return_inverse=True);s.di=di;n=len(U)
        X=np.column_stack([np.ones(n)]+[a.values for a,_ in F.values()]);s.xs=np.r_[4.,[b for _,b in F.values()]];s.nf=X.shape[1]
        s.H=np.column_stack([X,np.eye(len(s.dl))[di],np.eye(len(s.pl))[pi]]);s.names=['nac']+list(F)
    def k0(s,h):td,tp,te=np.exp(h);return np.r_[s.xs**2,np.full(len(s.dl),td**2),np.full(len(s.pl),tp**2),s.rs**2,np.full(len(s.dl),s.rd**2),s.qs**2]
    rs=.15;r0=.15;rd=.15;qs=4.;hp=np.log([1.5,1.5,2.5])
    def te2(s,h):return np.exp(h[2])**2+2500*6/s.V0
    def project(s,kf,rs,deptpct,act=None,ml=True,h0=None,hist=None,path=True,mnar=False,dc=0.8,dd=1.0):
        """kf,rs por distrito (orden U); deptpct dict depto->fraccion contada o nan; act: fraccion de actas por distrito opcional"""
        v=kf+rs;V=s.V0.copy()
        for i,d in enumerate(s.dl):  # crecimiento por depto desde pct actas
            q=s.di==i;p=deptpct.get(d,np.nan);vd=v[q].sum()
            if np.isfinite(p) and p>.02 and vd>0:
                sd1=.10*(1-p)+.004;w=(1/sd1**2)/(1/sd1**2+1/.05**2);tot=np.exp(w*np.log(vd/p/(1+.05*(1-p)))+(1-w)*np.log(V[q].sum()));
            else:tot=V[q].sum()
            tot=max(tot,vd)
            if act is not None:
                a=act[q];Vi=np.where(a>.999,v[q],np.where(a>.25,v[q]/np.maximum(a,.01),V[q]*tot/V[q].sum()));V[q]=np.maximum(Vi,v[q])
            else:
                rem=np.maximum(V[q]*tot/V[q].sum()-v[q],0.02*V[q]*(1-(p if np.isfinite(p) else 0)));need=tot-vd;V[q]=v[q]+(rem*need/rem.sum() if rem.sum()>0 else 0)
        V=np.maximum(V,np.maximum(v,1.));f=np.clip(v/V,1e-3,1);ob=v>30
        G=s.sw*g(np.clip(f,1e-3,.9995));o=np.where(v>0,100*kf/np.maximum(v,1),50);nm=np.maximum(v/200,1)
        fe=0 if act is not None else .03
        R=(s.sw**2*4/nm*(1-np.clip(f,0,1)))+(.15*G*(f<.995))**2+(fe*s.sw)**2+.01
        ZD=np.eye(len(s.dl))[s.di];fd=np.array([v[s.di==i].sum()/V[s.di==i].sum() for i in range(len(s.dl))])[s.di];Q=(f-fd)*(1-fd**4)*(1. if mnar else 0.)
        Hf=np.column_stack([s.H,G,G[:,None]*ZD,Q]);Hp=Hf[ob];z=(o-s.off)[ob]-G[ob]*s.r0;nob=ob.sum();npar=Hf.shape[1]
        if path and hist is not None:
            if 'f0' not in hist:hist['f0']=np.zeros(len(v));hist['o0']=np.zeros(len(v));hist['v0']=np.zeros(len(v))
            ok=(hist['v0']>0)&(v>hist['v0']*1.15)&(f<1.01)
            f0=np.clip(hist['v0']/V,1e-3,.99);dg=s.sw*(g(np.clip(f,1e-3,.9995))-g(f0));dz=(o-hist['o0'])-dg*s.r0
            Rp=4*s.sw**2*200*(1/np.maximum(hist['v0'],100)-1/np.maximum(v,100))+(.15*dg)**2+.05
            Pp=np.zeros((ok.sum(),npar));c0=s.H.shape[1];Pp[:,c0]=dg[ok];Pp[np.arange(ok.sum()),c0+1+s.di[ok]]=dg[ok]
            new=(hist['v0']==0)&(v>np.maximum(.04*V,150));hist['v0'][new]=v[new];hist['o0'][new]=o[new]
        else:Pp=np.zeros((0,npar));dz=np.zeros(0);ok=np.zeros(0,bool);Rp=np.zeros(0)
        Hp=np.vstack([Hp,Pp]);z=np.r_[z,dz[ok]];Rall=np.r_[R[ob],Rp[ok]]
        def post(h):
            T=np.r_[s.te2(h)[ob],np.zeros(len(z)-nob)];Dg=T+Rall;K=s.k0(h);A=(Hp/Dg[:,None]).T@Hp+np.diag(1/K);L=np.linalg.cholesky(A);b=(Hp/Dg[:,None]).T@z;x=np.linalg.solve(L,b)
            return T,Dg,K,A,L,b,x
        def nll(h):
            T,Dg,K,A,L,b,x=post(h);return .5*(np.log(Dg).sum()+np.log(K).sum()+2*np.log(np.diag(L)).sum()+(z*z/Dg).sum()-x@x)+.5*(((h-s.hp)/.5)**2).sum()
        h=s.hp if h0 is None else h0
        if ml:h=minimize(nll,h,method='Nelder-Mead',options=dict(maxiter=45,xatol=.05,fatol=.2)).x
        T,Dg,K,A,L,b,x=post(h);C=np.linalg.inv(A);mu=C@b
        te=s.te2(h);kap=np.zeros(len(v));kap[ob]=(T/Dg)[:nob];Hy=np.column_stack([s.H,np.zeros((len(v),1+len(s.dl))),Q])
        rr=np.zeros(len(v));rr[ob]=(z-Hp@mu)[:nob];y=s.off+Hy@mu+kap*rr
        Aq=Hy-kap[:,None]*Hf;ve=te*(1-kap)
        rem=V-v;y=np.where(np.isfinite(y),y,o);srem=np.where(f<.98,(y-f*o)/np.maximum(1-f,.02),o);srem=np.where(ob,srem,y);srem=np.clip(srem,1,99);kk=kf+rem*srem/100
        N=V.sum();m=100*kk.sum()/N;w=np.where(f<.98,V,rem)/N;q=w@Aq;var=q@C@q+(w*w*ve).sum()
        lev=0
        for i,d in enumerate(s.dl):
            t=s.di==i;lev+=(((rem[t]*(srem[t]-m)).sum()/N)*.03)**2+((rem[t]/N)**2*(srem[t]-m)**2*.15**2).sum()
        rd_=np.array([rem[s.di==i].sum() for i in range(len(s.dl))])/N;pq=np.array([v[s.di==i].sum()/max(V[s.di==i].sum(),1) for i in range(len(s.dl))]);pt=v.sum()/N;var+=.02**2+((dc+1.6*pt**3)*rd_.sum())**2+(((dd+3*pq**3)*rd_)**2).sum()
        return dict(m=m,sd=np.sqrt(var+lev),y=y,V=V,h=h,mu=mu,C=C,kk=kk,N=N)
def permute(S,seed):
    """asigna a cada depto la trayectoria de llegada (pct, rho) de otro depto: mundos alternativos"""
    import copy;T=lite.T;U=list(T.index);p=np.random.default_rng(900+seed).permutation(len(U));mp={U[i]:U[p[i]] for i in range(len(U))};out=[]
    for sn in S:
        B={q['ubigeo']:q for q in sn['dept_breakdown']};L=[]
        for u in U:
            q=B[mp[u]];w=mp[u];vt=q['keiko_votos']+q['sanchez_votos'];fv=vt/T.V[w]
            if vt<=0:L.append(dict(q,ubigeo=u));continue
            b=(100*q['keiko_votos']/vt-T.F[w])/T.sm[w];nv=fv*T.V[u];st=np.clip(T.F[u]+b*T.sm[u],1,99);L.append(dict(ubigeo=u,nombre='',pct_actas=q['pct_actas'],keiko_votos=nv*st/100,sanchez_votos=nv*(1-st/100)))
        k=sum(x['keiko_votos'] for x in L);r=sum(x['sanchez_votos'] for x in L);P=100*(k+r)/T.V.sum();out.append(dict(sn,dept_breakdown=L,pct_actas=P if P<99 else sn['pct_actas']))
    return out
def run(args):
    yr,feats,seed,mode,act,tilt,kw=args;kw=dict(kw);pk={k:kw.pop(k) for k in('path','mnar') if k in kw}
    m=pd.read_pickle(f'data/mesas{yr}.pkl');S=twin.grid(lite.load());S=permute(S,seed) if mode=='perm' else S;a=twin.arrival(m,S,seed,'21' if mode=='perm' else yr,tilt=tilt,**kw);M=Model(yr,feats);tru=100*m.k.sum()/(m.k+m.r).sum();nt=m.groupby('u').size().reindex(M.U).fillna(1).values;Vd=(m.k+m.r).groupby(m.d).sum();out=[];h=None;hist={}
    for j,sn in enumerate(S):
        x=twin.feed(m,a,j).reindex(M.U).fillna(0);dp={q['ubigeo']:(np.nan if q['pct_actas'] is None else q['pct_actas']/100) for q in sn['dept_breakdown']}
        r=M.project(x.k.values,x.r.values,dp,act=(x.n.values/nt if act else None),h0=h,hist=hist,**pk);h=r['h'];out.append((yr,feats,seed,act,tilt,float(sn['pct_actas']),100*x.k.sum()/(x.k+x.r).sum(),r['m'],r['sd'],tru,*np.exp(h),r['N']/(m.k+m.r).sum()))
    return out
C='yr feats seed act tilt P raw m sd T td tp te VN'.split()
def summ(r):
    r=r.copy();r['e']=r.m-r['T'];r['c']=abs(r.e)<1.96*r.sd;r['re']=abs(r.raw-r['T']);q=r.groupby('P');return pd.DataFrame(dict(MAE=q.e.apply(lambda x:abs(x).mean()),sesgo=q.e.mean(),sdreal=q.e.std(),sdmod=q.sd.mean(),cob=q.c.mean()*100,raw=q.re.mean(),te=q.te.mean(),tp=q.tp.mean(),td=q.td.mean(),VN=q.VN.mean())).round(2)
def table(R,by):
    R=R.copy();R['e']=R.m-R['T'];R['c']=abs(R.e)<1.96*R.sd;R['b']=pd.cut(R.P,[0,8,20,40,60,85,93.5,98]).astype(str).str.replace('.0','',regex=False);q=R.groupby(by+['b'],sort=False)
    return pd.DataFrame(dict(MAE=q.e.apply(lambda x:abs(x).mean()),sesgo=q.e.mean(),sdmod=q.sd.mean(),cob=q.c.mean()*100)).round(2).unstack('b')
if __name__=='__main__':
    import time,sys;from multiprocessing import Pool
    t=time.time();ns=int(sys.argv[1]);J=[(y,f,q,md,False,'mesa',{}) for y,f in (('21','all'),('26','r1'),('26','21')) for md in ('','perm') for q in range(ns if md else 3)]
    with Pool(4) as p:X=p.map(run,J,chunksize=1)
    R=pd.concat([pd.DataFrame(x,columns=C).assign(cfg=j[3] or 'real') for x,j in zip(X,J)]);R.to_pickle(sys.argv[2]);print(round(time.time()-t),'s')
    T=table(R,['yr','feats','cfg'])
    for c in ('MAE','sesgo','sdmod','cob'):print(c);print(T[c].to_string())
