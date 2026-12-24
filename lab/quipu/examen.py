import numpy as np,pandas as pd,sys,importlib,lite,time;from scipy.stats import norm;from realfeed import R,carry,snap,TRUE
def run(mod,feats,cuts=R,verbose=False,**pk):
    M=mod.Model('26',feats);h=None;hist={};o=[];C=carry(cuts)
    for x,d in zip(cuts,C):
        k=np.array([d.get(u,(0,0))[0] for u in M.U],float);r=np.array([d.get(u,(0,0))[1] for u in M.U],float);dp={u:(np.nan if p is None else p/100) for u,_,_,p in x['dept']}
        z=M.project(k,r,dp,h0=h,hist=hist,**pk);h=z['h'];sn=snap(x);e=lite.ext_state(sn);p0=lite.P0;ek,ev,evar,evv=e or (p0['ext_s']/100*p0['ext_v'],p0['ext_v'],p0['ext_sd']**2,(p0['ext_vcv']*p0['ext_v'])**2)
        NT=z['N']+ev;m=100*(z['kk'].sum()+ek)/NT;sd=np.sqrt((z['sd']*z['N']/NT)**2+(ev/NT)**2*evar+((100*ek/ev-m)/NT)**2*evv);xk=sum(t[1] for t in x['ext']);xr=sum(t[2] for t in x['ext'])
        o.append((float(x['pct_actas']),100*(int(x['k'])+xk)/(int(x['k'])+int(x['r'])+xk+xr),m,sd,norm.cdf((m-50)/sd),*np.exp(h),z['mu'][M.H.shape[1]]+M.r0,z['N']))
    return pd.DataFrame(o,columns='P raw m sd pw td tp te rho N'.split())
if __name__=='__main__':
    import gp_congelado as G;t=time.time();a=run(G,'21');b=run(G,'r1');a.to_pickle('data/ex_21.pkl');b.to_pickle('data/ex_r1.pkl');print(round(time.time()-t),'s')
    a['e']=a.m-TRUE;a['ic']=1.96*a.sd;a['dentro']=abs(a.e)<a.ic;a['e_r1']=b.m-TRUE;a['ic_r1']=1.96*b.sd;print(a[(a.P<92)|(a.index%5==0)].round(3).to_string())
