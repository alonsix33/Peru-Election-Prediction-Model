import numpy as np,pandas as pd,scipy.sparse as sp,twin,lite,sys,time
from multiprocessing import Pool
m=pd.read_pickle('data/mesas21.pkl');m['v']=m.k+m.r;pc=(m[twin.V1].div(m.v1_validos.replace(0,np.nan),axis=0)*100).fillna(0)
A=m.groupby('u')[twin.V1+['v1_validos']].sum();ad=(A[twin.V1].div(A.v1_validos,axis=0)*100).loc[m.u].values
def des(use_dist_only=False,ctx=True):
    X=ad if use_dist_only else (np.column_stack([pc.values,ad]) if ctx else pc.values);X=X-np.average(X,axis=0,weights=m.v);xs=np.full(X.shape[1],.3)
    cols=[sp.csr_matrix(np.column_stack([np.ones(len(m)),X]))];K=[np.r_[15.,xs]**2]
    for key,sd in (('d',2.),('pv',2.),('u',1.8)):
        c=(m.u.str[:4] if key=='pv' else m[key]);i=pd.factorize(c)[0];cols.append(sp.csr_matrix((np.ones(len(m)),(range(len(m)),i))));K.append(np.full(i.max()+1,sd**2))
    return sp.hstack(cols).tocsr(),np.concatenate(K)
s=(100*m.k/m.v).values;v=m.v.values;tru=100*m.k.sum()/v.sum();S=twin.grid(lite.load());vex=(m.v1_validos*1.22).fillna(200).clip(20).values
def run(a):
    seed,kind=a;H,K=des(kind=='dist',ctx=True);ar=twin.arrival(m,S,seed,'21');out=[]
    for j in range(0,len(S)):
        q=ar<=j;D=1/(5.0**2+2500/v[q]);Hq=H[q];M=(Hq.T.multiply(D)@Hq).toarray();M[np.diag_indices_from(M)]+=1/K;b=np.linalg.solve(M,Hq.T@(D*(s[q]-50)));y=np.clip(50+H@b,1,99);vr=vex[~q]*(v[q].sum()/vex[q].sum());k=m.k.values[q].sum()+(vr*y[~q]).sum()/100
        out.append((kind,seed,float(S[j]['pct_actas']),100*k/(v[q].sum()+vr.sum())-tru))
    return out
if __name__=='__main__':
    t=time.time();print('mesas',len(m),'locales',m['loc'].nunique())
    # R2 fuera de muestra por local
    H,K=des();rng=np.random.default_rng(0);f=rng.integers(0,5,m['loc'].nunique())[pd.factorize(m['loc'])[0]]
    for nm,kind in (('distrito','dist'),('mesa','mesa')):
        H,K=des(kind=='dist');e=np.zeros(len(m))
        for z in range(1):
            q=f!=z;D=1/(25+2500/v[q]);Hq=H[q];M=(Hq.T.multiply(D)@Hq).toarray();M[np.diag_indices_from(M)]+=1/K;b=np.linalg.solve(M,Hq.T@(D*(s[q]-50)));e=(50+H[~q]@b)-s[~q];print(nm,'RMSE por mesa fuera de muestra %.2f pp'%np.sqrt(np.average(e**2,weights=v[~q])))
    with Pool(4) as p:R=pd.DataFrame(sum(p.map(run,[(i,k) for i in range(2) for k in('mesa','dist')],chunksize=1),[]),columns='kind seed P e'.split())
    g=pd.read_pickle('data/res3.pkl');g=g[(g.yr=='21')&(g.cfg=='real')];g['e']=g.m-g['T'];X=R.groupby(['P','kind']).e.mean().unstack();X['v3 distrital']=g.groupby('P').e.mean();X['crudo']=(g.raw-g['T']).groupby(g.P).mean();print(X.round(2).to_string(),round(time.time()-t),'s');X.to_pickle('data/mesa.pkl')
