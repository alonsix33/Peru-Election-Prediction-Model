import numpy as np,pandas as pd,gp31 as G,realfeed,lite,json,time,twin;from examen import run;from realfeed import R,TRUE;from multiprocessing import Pool
B=[0,10,20,40,60,81,93,95,98,100.1]
def job(a):
    n,f,pk,gap=a
    if gap:
        import examen;examen.carry=lambda c:[{u:(k,r) for u,k,r,_ in x['dist']} for x in c]
    return n,run(G,f,**pk)
def j21(a):
    s,mode,l=a;m=pd.read_pickle('data/mesas21.pkl');S=twin.grid(lite.load());S=G.permute(S,s) if mode else S;ar=twin.arrival(m,S,s,'21',lvl=(l,1.));M=G.Model('21','all');h=None;hist={};T=100*m.k.sum()/(m.k+m.r).sum();o=[]
    for j,sn in enumerate(S):
        x=twin.feed(m,ar,j).reindex(M.U).fillna(0);dp={q['ubigeo']:(np.nan if q['pct_actas'] is None else q['pct_actas']/100) for q in sn['dept_breakdown']};z=M.project(x.k.values,x.r.values,dp,h0=h,hist=hist);h=z['h'];o.append((mode or 'real',float(sn['pct_actas']),z['m']-T,z['sd']))
    return o
if __name__=='__main__':
    t=time.time();J=[('v3.1','21',{},0),('sin 2021','r1',{},0),('sin trayectoria','21',dict(path=False),0),('sin rellenar huecos','21',{},1)]
    with Pool(4) as p:
        X=dict(p.map(job,J,chunksize=1));Y=pd.DataFrame(sum(p.map(j21,[(s,md,14.) for md in('','perm') for s in range(5)],chunksize=1),[]),columns='c P e sd'.split())
    for k,x in X.items():x.to_pickle(f'data/x_{k}.pkl'.replace(' ','_'))
    c=pd.DataFrame(json.load(open('data/curreal.json')));X={'crudo':X['v3.1'].assign(m=X['v3.1'].raw,sd=np.nan),'proyector actual':c.assign(sd=(c.hi-c.lo)/3.92),**X};l=pd.DataFrame([lite.fit({u:(k,r,np.nan if p is None else p) for u,k,r,p in x['dept']},lite.ext_state(realfeed.snap(x)),0)[:2]+(float(x['pct_actas']),) for x in R],columns=['m','sd','P']);X['solo deptos']=l
    A={}
    for k,x in X.items():
        g=pd.DataFrame(dict(b=pd.cut(x.P,B),a=abs(x.m-TRUE),w=1.96*x.sd,c=abs(x.m-TRUE)<=1.96*x.sd)).groupby('b');A[k]=g.a.mean().round(2).astype(str)+' ±'+g.w.mean().round(2).astype(str)+' '+(100*g.c.mean()).round(0).astype(int).astype(str)
    print(round(time.time()-t),'s');pd.set_option('display.width',250);print(pd.DataFrame(A).T.to_string())
    Y['b']=pd.cut(Y.P,B);Y['in']=abs(Y.e)<1.96*Y.sd;print('2021 gemelo concentrado');print(Y.groupby(['c','b']).agg(mae=('e',lambda v:abs(v).mean()),sesgo=('e','mean'),ic=('sd',lambda v:1.96*v.mean()),cob=('in',lambda v:100*v.mean())).round(2).to_string())
    x=X['v3.1'];s=[i for i in range(len(x)) if (x.pw[i:]>=.95).all()];print('P>=95% estable desde',x.P[s[0]] if s else None,'| peor error',abs(x.m-TRUE).max(),'| salto max',x.m.diff().abs().max(),'| P(KF)',[(p,round(100*x.pw[(x.P-p).abs().idxmin()])) for p in(4.5,10,25,50,80,92.2,95,97,99)]);cc=c.set_index('P').pw;print('actual P',[(p,cc.iloc[abs(cc.index-p).argmin()]) for p in(4.5,10,25,50,80,92.2,95,97,99)])
    print('margen minimo 95%',{p:round(2*1.645*x.sd[(x.P-p).abs().idxmin()],2) for p in(4.52,9.6,25.27,50.08,79.99,92.13,95.08,97.16)})
