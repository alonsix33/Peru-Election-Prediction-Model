import pandas as pd,numpy as np,json,gzip
from scipy.stats import norm
T=pd.read_pickle('data/T.pkl')
if 'sm' not in T:
    m=pd.read_pickle('data/m21.pkl');m=m[m.v2_validos.fillna(0)>0];m['d']=m.v2_CCODI_UBIGEO.str[:2]+'0000';m['s']=100*m.v2_fp/(m.v2_fp+m.v2_perulibre);m['w']=m.v2_fp+m.v2_perulibre
    T['sm']=m.groupby('d').apply(lambda x:np.sqrt(np.average((x.s-np.average(x.s,weights=x.w))**2,weights=x.w)));T.to_pickle('data/T.pkl')
U=T.index.tolist();S21=T.s21.values;SM=T.sm.values;V21=T.V21.values;nd=len(U)
EXT=pd.read_pickle('data/ext.pkl')
g=lambda f:norm.pdf(norm.ppf(1-f))/f
TRUE=100*9223396/(9223396+9173755)
P0=dict(sa=4.0,sb=0.15,su=2.5,r0=0.2,sr0=0.15,sr=0.2,eps=0.10,growth=1.04,sg=0.05,sv=0.03,ext_s=66.2,ext_sd=4.0,ext_v=307000,ext_vcv=0.12,use21=True,base=None)
def fit(dept,ext_obs,P,pr=P0):
    """dept: {ubigeo:(kf,rsp,pct|nan)}  devuelve media, sd nacional"""
    base=S21 if pr['base'] is None else pr['base']
    kf=np.array([dept.get(u,(0,0,np.nan))[0] for u in U],float);rs=np.array([dept.get(u,(0,0,np.nan))[1] for u in U],float);pc=np.array([dept.get(u,(0,0,np.nan))[2] for u in U],float)
    v=kf+rs;Vp=V21*pr['growth']
    p=np.where(np.isfinite(pc)&(pc>0),pc/100,np.clip(v/Vp,1e-3,.995))
    # total final esperado: mezcla prior y v/p
    wV=np.clip(p,0,1)**1.0;V=np.exp((1-wV)*np.log(Vp)+wV*np.log(np.maximum(v,1)/np.maximum(p,1e-3)));V=np.maximum(V,v);f=np.clip(v/np.maximum(V,1),1e-3,.9995)
    ob=v>200;c=base-50
    # parametros: a, b, u_d(25), r0, r_d(25)
    n=2+nd+1+nd;K0=np.r_[pr['sa']**2,pr['sb']**2,np.full(nd,pr['su']**2),pr['sr0']**2,np.full(nd,pr['sr']**2)];mu0=np.zeros(n);mu0[2+nd]=pr['r0']
    H=np.zeros((nd,n));G=SM*g(f);H[:,0]=1;H[:,1]=c;H[range(nd),range(2,2+nd)]=1;HS=H.copy();H[:,2+nd]=G;H[range(nd),range(3+nd,3+2*nd)]=G
    s=np.where(v>0,100*kf/np.maximum(v,1),50);nm=np.maximum(v/200,1);R=(pr['eps']*G)**2+SM**2*15/nm*(1-f)+1e-6
    Ho=H[ob];y=s[ob]-base[ob]-Ho@mu0;Sg=(Ho*K0)@Ho.T+np.diag(R[ob]);Kg=np.linalg.solve(Sg,Ho*K0).T
    mu=mu0+Kg@y;C=np.diag(K0)-Kg@(Ho*K0)
    # share final por depto: base + HS*theta ; pero respeta lo ya contado -> restante
    Sd=base+HS@mu;Cd=HS@C@HS.T
    rem=V-v;srem=np.where(f<.999,(V*Sd-100*kf)/np.maximum(rem,1),s);srem=np.clip(srem,0,100)
    dk=kf+rem*srem/100;tk=dk.sum();tv=V.sum()
    gr=np.array(V)/tv
    # exterior
    ek,ev,evar,evv=ext_obs if ext_obs else (pr['ext_s']/100*pr['ext_v'],pr['ext_v'],(pr['ext_sd'])**2,(pr['ext_vcv']*pr['ext_v'])**2)
    NV=tv+ev;m=100*(tk+ek)/NV;w=V/NV;var=w@Cd@w
    # incertidumbre de volumen: sv por depto*(1-p), palanca = (S_d - m)
    var+=((w*(Sd-m)*pr['sv']*(1-f))**2).sum()+(ev/NV)**2*evar+((100*ek/max(ev,1)-m)/NV)**2*evv
    return m,np.sqrt(var),Sd,np.sqrt(np.diag(Cd)),mu
def ext_state(s,pr=P0):
    pb={str(x['ubigeo']):x for x in (s['pais_breakdown'] or [])}
    if not pb:
        k=sum(e['keiko_votos'] for e in s['ext_breakdown']);r=sum(e['sanchez_votos'] for e in s['ext_breakdown'])
        if k+r==0:return None
        rem=max(pr['ext_v']-(k+r),0);return k+rem*pr['ext_s']/100,k+r+rem,(pr['ext_sd']*rem/(k+r+rem))**2,(pr['ext_vcv']*rem)**2
    sh=[];K=N=0;varR=0;rows=[]
    for u,e in EXT.iterrows():
        x=pb.get(u);k=(x or {}).get('keiko_votos') or 0;r=(x or {}).get('sanchez_votos') or 0;q=(x.get('pct_actas') or 0)/100 if x else 0
        s21=e.s21 if np.isfinite(e.s21) else 66.;v0=(e.V21 if np.isfinite(e.V21) else 50)*pr['ext_v']/333259
        tot=(k+r)/q if q>.2 else max(v0,k+r);rows.append((k,r,max(tot-(k+r),0),s21,k+r));
        if k+r>300:sh.append((100*k/(k+r)-s21,k+r))
    sw=(sum(a*b for a,b in sh)/(sum(b for a,b in sh)+20000)) if sh else 0
    for k,r,rem,s21,n in rows:
        w=n/(n+1500);sc=(1-w)*(s21+sw)+w*(100*k/max(n,1));K+=k+rem*sc/100;N+=k+r+rem;varR+=(rem*4*(1-w)+rem*1.5)**2
    remt=sum(x[2] for x in rows);return K,N,varR/N**2*1.0+(1.5*remt/N)**2,(0.08*remt)**2
def load():
    S=json.load(gzip.open('../../scripts/historico_2026/data/snapshots_export_r2_2026.json.gz'))['snapshots'];S=[s for s in S if float(s['pct_actas'] or 0)>1];S.sort(key=lambda s:s['captured_at']);o=[];seen=set()
    for s in S:
        if s['pct_actas'] in seen:continue
        seen.add(s['pct_actas']);o.append(s)
    return o
def dd(s):return {d['ubigeo']:(d['keiko_votos'],d['sanchez_votos'],np.nan if d['pct_actas'] is None else d['pct_actas']) for d in s['dept_breakdown']}
def runall(pr=P0,S=None):
    out=[]
    for s in S or load():
        m,sd,*_=fit(dd(s),ext_state(s,pr),float(s['pct_actas']),pr);k=int(s['keiko_votos'])+sum(e['keiko_votos'] for e in s['ext_breakdown']);r=int(s['sanchez_votos'])+sum(e['sanchez_votos'] for e in s['ext_breakdown'])
        out.append((s['captured_at'],float(s['pct_actas']),100*k/(k+r),m,sd,norm.cdf((m-50)/sd)))
    return pd.DataFrame(out,columns='t P raw m sd pw'.split())
B=[0,20,50,70,88,93,95,98]
def summ(r):
    r=r.copy();r['e']=r.m-TRUE;r['c']=(abs(r.e)<1.96*r.sd);r['z']=r.e/r.sd;q=r.groupby(pd.cut(r.P,B,right=False));return pd.DataFrame(dict(n=q.size(),MAE=q.e.apply(lambda x:abs(x).mean()),sesgo=q.e.mean(),sd=q.sd.mean(),cob=100*q.c.mean(),raw=q.raw.apply(lambda x:abs(x-TRUE).mean()))).round(2)
if __name__=='__main__':
    S=load();r=runall(P0,S);print(summ(r).to_string())
    for z in (4.52,6.76,9.6,12.99,16.91,25.27,34.73,41.71,50.08,60.33,69.67,79.99,92.13,93.98,95.99,97.16):
        x=r.iloc[(r.P-z).abs().idxmin()];print('%6.2f raw %.2f  v3-lite %.2f ± %.2f  P(KF)=%.0f%%'%(x.P,x.raw,x.m,1.96*x.sd,100*x.pw))
    print('\nSENSIBILIDAD (MAE por tramo / cobertura media)')
    for n,k in {'base':{},'rho0 difuso (0±0.5)':dict(r0=0,sr0=.5),'rho0=0.1':dict(r0=.1),'rho0=0.3':dict(r0=.3),'su=1.5':dict(su=1.5),'su=4':dict(su=4.),'sa=10':dict(sa=10.),'b fijo 1':dict(sb=1e-4),'sb=.4':dict(sb=.4),'sr=.1':dict(sr=.1),'sin 2021 (base R1 bilateral)':dict(base=T.bil26.values,sa=15.,sb=.5,su=6.)}.items():
        q=runall({**P0,**k},S);z=summ(q);print(f'{n:30s}',z.MAE.tolist(),'cob',z.cob.round(0).tolist(),'| 1er corte %.2f±%.2f'%(q.m[0],1.96*q.sd[0]))
