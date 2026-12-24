import sys;sys.argv=['x'];import numpy as np,pandas as pd,estres as E,v32
E.ini();g=v32.g
for seed,tl in ((700026,.12),(700000,.12),(5,.04)):
    rng=np.random.default_rng(seed);y='21' if seed%5==1 else '26';m=E.MZ[y];M=E.MZ['M'+y];k,r=m.k.values,m.r.values;v=k+r;s=100*k/v;di,dl=pd.factorize(m.d);nd=len(dl);ini=rng.beta(.7,1.3,nd)*.3;vel=rng.uniform(.3,1,nd);ud=pd.factorize(m.u)[0];e=rng.gumbel(size=len(m))+rng.normal(0,1,ud.max()+1)[ud]*2+tl*s;rk=pd.Series(-e).groupby(di).rank(pct=True).values;t=ini[di]+rk*vel[di];uu=pd.Categorical(m.u,categories=M.U).codes;n=len(M.U);K=np.bincount(uu,weights=k,minlength=n);V=np.bincount(uu,weights=v,minlength=n);Y=100*K/np.maximum(V,1);est={}
    for q in(.03,.08,.16,.25,.35,.5,.65,.8):
        a=t<=np.quantile(t,q);kk=np.bincount(uu,weights=k*a,minlength=n);vv=np.bincount(uu,weights=v*a,minlength=n);D=M.domestico(kk,vv-kk,{d[:2]:x for d,x in zip(dl,np.bincount(di,weights=a)/np.bincount(di))},est)
        f=vv/np.maximum(V,1);ok=(vv>150)&(f<.95);z=(100*kk[ok]/vv[ok]-Y[ok]);G=M.sw[ok]*g(np.clip(f[ok],1e-3,.99));rt=(G*z*vv[ok]).sum()/(G*G*vv[ok]).sum();b=pd.cut(f[ok],[0,.1,.3,.6,.95]);rb_=pd.Series(z/G).groupby(b).median().round(2).tolist()
        print(seed,q,'rho real medio %.2f'%rt,'por f',rb_,'| modelo eta %.2f rho %.2f'%(D['eta'],D['rho']),'| err %.2f sd %.2f'%(D['m']-100*K.sum()/V.sum(),D['var']**.5),'rho medio modelo %.2f'%D['rho_med'])
