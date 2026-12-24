"""Noches completas simuladas: cada una con su propio orden loco de llegada, 24 cortes en secuencia y trayectoria.
Uso: python3 noches.py N semilla"""
import sys;AR=sys.argv[1:];sys.argv=['x'];import numpy as np,pandas as pd,time,estres as E,lite;from multiprocessing import Pool
def noche(seed):
    rng=np.random.default_rng(seed);w=['2026','2021','azar','azar','regional'][seed%5];y='21' if w=='2021' else '26';m=E.MZ[y];M=E.MZ['M21' if y=='21' else ('M26' if seed%2 else 'M26r1')];k,r=E.mundo(m,w,rng);v=k+r;s=100*k/v;X=lite.EXT;es=np.clip(X.F.values+(rng.normal(0,3)+rng.normal(0,3,len(X)) if w not in('2026','2021') else 0),3,97);ev=X.V.values
    di,dl=pd.factorize(m.d);nd=len(dl);ini=rng.beta(.7,1.3,nd)*rng.choice([.3,.8]);vel=rng.uniform(.15,1,nd);tilt=rng.normal(.03,.05,nd) if len(AR)<4 else np.clip(rng.choice([-1,1])*rng.uniform(.08,.16)+rng.normal(0,.02,nd),-.2,.2);ud=pd.factorize(m.u)[0];conc=rng.choice([0,2,8]);e=rng.gumbel(size=len(m))+rng.normal(0,1,ud.max()+1)[ud]*conc+tilt[di]*s
    rk=pd.Series(-e).groupby(di).rank(pct=True).values;t=ini[di]+rk*vel[di];te=rng.choice([0.,.5,1.])+rng.uniform(0,.6,len(X));T=100*(k.sum()+(es*ev).sum()/100)/(v.sum()+ev.sum());o=[];est={};uu=pd.Categorical(m.u,categories=M.U);dn=np.bincount(di)
    for q in(.01,.03,.05,.08,.12,.16,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.94,.97,.99):
        c=np.quantile(t,q);a=t<=c;kk=np.bincount(uu.codes,weights=k*a,minlength=len(M.U));rr=np.bincount(uu.codes,weights=r*a,minlength=len(M.U));pe=np.clip((c-te)/.4,0,1);fd=np.bincount(di,weights=a)/dn
        z=M.proyectar(dict(district_breakdown=[dict(ubigeo=M.U[i],keiko_votos=kk[i],sanchez_votos=rr[i]) for i in np.where(kk+rr>0)[0]],dept_breakdown=[dict(ubigeo=d,pct_actas=100*f) for d,f in zip(dl,fd)],pais_breakdown=[dict(ubigeo=u,pct_actas=100*p,keiko_votos=p*b*x/100,sanchez_votos=p*b*(1-x/100)) for u,p,b,x in zip(X.index,pe,ev,es) if p>0]),est)
        K=kk.sum()+(pe*ev*es).sum()/100;o.append((seed,w,q*100,100*K/(kk.sum()+rr.sum()+(pe*ev).sum()),z['m'],z['sd'],z['pw'],z['llamable'],T,z['eta'],z['phi']))
    return o
if __name__=='__main__':
    N,s0=int(AR[0]),int(AR[1]);t=time.time()
    with Pool(int(AR[2]) if len(AR)>2 else 4,E.ini) as p:X=pd.DataFrame(sum(p.map(noche,[s0*10**5+i for i in range(N)],chunksize=2),[]),columns='seed w P raw m sd pw ll T rho phi'.split())
    X.to_pickle(f'data/noches_{s0}{"x" if len(AR)>3 else ""}.pkl');X['e']=X.m-X['T'];X['in']=abs(X.e)<1.96*X.sd;X['mal']=X.ll&((X.m>50)!=(X['T']>50));X['rawmal']=(X.raw>50)!=(X['T']>50);print(len(X),'cortes',N,'noches',round(time.time()-t),'s')
    print(X.groupby('P').agg(crudo=('raw',lambda v:abs(v-X['T'][v.index]).mean()),err=('e',lambda v:abs(v).mean()),p95=('e',lambda v:abs(v).quantile(.95)),ic=('sd',lambda v:1.96*v.mean()),cob=('in',lambda v:100*v.mean()),llama=('ll',lambda v:100*v.mean()),MAL=('mal',lambda v:100*v.mean()),crudo_mal=('rawmal',lambda v:100*v.mean())).round(2).to_string())
    n=X.groupby('seed').agg(w=('w','first'),mal=('mal','any'),T=('T','first'));print('noches con alguna llamada mala: %d de %d'%(n.mal.sum(),N));print(n.groupby('w').mal.agg(['sum','size']).to_string());print(n[n.mal].to_string())
