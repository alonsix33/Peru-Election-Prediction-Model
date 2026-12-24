import numpy as np,pandas as pd,time;from multiprocessing import Pool;import gp_congelado as G;from realfeed import R,carry,fd
C=carry(R);PC=np.array([float(x['pct_actas']) for x in R]);CUTS=[int(abs(PC-p).argmin()) for p in (4.52,9.6,16.91,25.27,36.74,51.15,60.33,71.3,79.99,92.13)]
def sub(M,d):
    q=np.array([u[:2]+'0000'==d for u in M.U]);M.U=M.U[q];M.off=M.off[q];M.V0=M.V0[q];M.sw=M.sw[q];M.d=M.d[q];pv=np.array([u[:4] for u in M.U]);M.dl,M.di=np.unique(M.d,return_inverse=True);M.pl,pi=np.unique(pv,return_inverse=True);n=len(M.U);M.H=np.column_stack([M.H[q][:,:M.nf],np.eye(1)[M.di],np.eye(len(M.pl))[pi]]);return M
def run(a):
    d,f=a;M=sub(G.Model('26',f),d);h=None;hist={};o=[];tk=sum(v[0] for u,v in fd.items() if u[:2]+'0000'==d);tr=sum(v[1] for u,v in fd.items() if u[:2]+'0000'==d);T=100*tk/(tk+tr)
    for j in range(max(CUTS)+1):
        if j not in CUTS and j%3:continue
        k=np.array([C[j].get(u,(0,0))[0] for u in M.U],float);r=np.array([C[j].get(u,(0,0))[1] for u in M.U],float)
        if (k+r).sum()<=0:continue
        dp={u:(np.nan if p is None else p/100) for u,_,_,p in R[j]['dept']};z=M.project(k,r,dp,h0=h,hist=hist,dc=0.,dd=0.);h=z['h']
        if j in CUTS:rem=1-(k+r).sum()/(tk+tr);o.append((d,f,PC[j],z['m']-T,z['sd'],rem,100*k.sum()/(k+r).sum()-T,tk+tr))
    return o
if __name__=='__main__':
    t=time.time();ds=sorted({u[:2]+'0000' for u in fd})
    with Pool(4) as p:X=pd.DataFrame(sum(p.map(run,[(d,f) for f in('21','r1') for d in ds],chunksize=1),[]),columns='d f P e sd rem raw V'.split())
    X.to_pickle('data/minis.pkl');print(round(time.time()-t),'s')
    X['z']=X.e/X.sd;g=X.groupby(['f','P']);print(pd.DataFrame(dict(n=g.size(),rms_raw=g.raw.apply(lambda v:np.sqrt((v**2).mean())),rms_err=g.e.apply(lambda v:np.sqrt((v**2).mean())),sesgo=g.e.mean(),sd_mod=g.sd.apply(lambda v:np.sqrt((v**2).mean())),z_rms=g.z.apply(lambda v:np.sqrt((v**2).mean())),dentro95=g.z.apply(lambda v:100*(abs(v)<1.96).mean()),
      extra_sd_por_rem=g.apply(lambda v:np.sqrt(max(0,((v.e**2-v.sd**2)).sum()/(v.rem**2).sum()))))).round(2).to_string())
    print(X[(X.f=='21')&(X.P==9.6)].sort_values('z').round(2)[['d','e','sd','z','raw']].iloc[[0,1,2,-3,-2,-1]].to_string())
