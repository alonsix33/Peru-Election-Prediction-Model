import numpy as np,pandas as pd,gp,twin,lite,time;from scipy.stats import norm;from multiprocessing import Pool
S=twin.grid(lite.load());REAL={9.6:287,16.91:412,29.2:482,34.73:542,46.29:617,54.56:843,69.67:1013,79.99:1402}
def run(a):
    yr,fe,seed,l=a;m=pd.read_pickle(f'data/mesas{yr}.pkl');ar=twin.arrival(m,S,seed,yr,lvl=(l,1.));M=gp.Model(yr,fe);h=None;hist={};o=[];D=m.k.sum(),(m.k+m.r).sum()
    for j,sn in enumerate(S):
        x=twin.feed(m,ar,j);nd=len(x);x=x.reindex(M.U).fillna(0);dp={q['ubigeo']:(np.nan if q['pct_actas'] is None else q['pct_actas']/100) for q in sn['dept_breakdown']};r=M.project(x.k.values,x.r.values,dp,h0=h,hist=hist);h=r['h']
        o.append((yr,fe,l,seed,float(sn['pct_actas']),nd,r['m']-100*D[0]/D[1],r['sd'],100*x.k.sum()/(x.k+x.r).sum()-100*D[0]/D[1]))
    return o
if __name__=='__main__':
    t=time.time();J=[(y,f,s,l) for y,f in(('26','21'),('21','all')) for l in(1.,4.,8.,14.) for s in range(3)]
    with Pool(4) as p:R=pd.DataFrame(sum(p.map(run,J,chunksize=1),[]),columns='yr f l seed P nd e sd raw'.split())
    R.to_pickle('data/conc.pkl');print(round(time.time()-t),'s');q=R[R.yr=='26'].groupby(['P','l']).nd.mean().unstack().round(0);q['REAL(max tramo)']=pd.Series(REAL);print(q.dropna().to_string())
    R['c']=abs(R.e)<1.96*R.sd;R['b']=pd.cut(R.P,[0,8,20,40,60,85,98]).astype(str)
    for c,f in(('MAE','e'),('sesgo','e'),('sd','sd'),('cob','c')):
        g=R.groupby(['yr','l','b'],sort=False)[f];print(c);print((g.apply(lambda x:abs(x).mean()) if c=='MAE' else 100*g.mean() if c=='cob' else g.mean()).unstack('b').round(2).to_string())
