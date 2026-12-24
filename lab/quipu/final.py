import numpy as np,pandas as pd,gp,twin,lite,time;from scipy.stats import norm;from multiprocessing import Pool
S=twin.grid(lite.load());EK,EV=195388,309121
def world(m,w):
    if w=='real':return m
    m=m.copy();v=m.k+m.r;s=np.clip(m.k/v,.01,.99);L=np.log(s/(1-s));z=m.d.str[:2]
    if w=='KF+8':L=L+.36
    if w=='RSP+8':L=L-.36
    if w=='sur gira':L=L+np.where(z.isin(['03','04','05','07','08','17','20','22']),.9,0)
    if w=='costa gira':L=L-np.where(z.isin(['14','24','10','13','12','19']),.35,0)
    if w=='patrón roto':L=L+np.random.default_rng(5).normal(0,.45,m.u.nunique())[pd.factorize(m.u)[0]]
    m['k']=v/(1+np.exp(-L));m['r']=v-m.k;return m
def run(a):
    w,fe,seed=a;m=world(pd.read_pickle('data/mesas26.pkl'),w);ar=twin.arrival(m,S,seed,'26' if w=='real' else '21');M=gp.Model('26',fe);h=None;hist={};o=[];D=m.k.sum(),(m.k+m.r).sum()
    # exterior: en mundos alternos se usa prior sin observar (conservador)
    for j,sn in enumerate(S):
        x=twin.feed(m,ar,j).reindex(M.U).fillna(0);dp={q['ubigeo']:(np.nan if q['pct_actas'] is None else q['pct_actas']/100) for q in sn['dept_breakdown']};r=M.project(x.k.values,x.r.values,dp,h0=h,hist=hist);h=r['h']
        e=lite.ext_state(sn) if w=='real' else None;ek,ev,evar,evv=e or (.662*307000,307000,16.,(.12*307000)**2);NT=r['N']+ev;mn=100*(r['kk'].sum()+ek)/NT
        sd=np.sqrt((r['sd']*r['N']/NT)**2+(ev/NT)**2*evar+((100*ek/ev-mn)/NT)**2*evv);T=100*(D[0]+EK)/(D[1]+EV);o.append((w,fe,seed,float(sn['pct_actas']),mn,sd,T,norm.cdf((mn-50)/sd),r['m'],100*D[0]/D[1]))
    return o
if __name__=='__main__':
    t=time.time();J=[('real',f,s) for f in('21','r1') for s in range(6)]+[(w,'21',s) for w in('KF+8','RSP+8','sur gira','costa gira','patrón roto') for s in range(2)]
    with Pool(4) as p:R=pd.DataFrame(sum(p.map(run,J,chunksize=1),[]),columns='w f seed P m sd T pw dom domT'.split())
    R.to_pickle('data/final.pkl');R['e']=R.m-R['T'];print(round(time.time()-t),'s')
    x=R[R.w=='real'].groupby(['f','P']).agg(m=('m','mean'),T=('T','mean'),e=('e','mean'),peor=('e',lambda z:abs(z).max()),sd=('sd','mean'),pw=('pw','mean')).round(3);print(x.loc['21'].to_string());print(x.loc['r1'][['e','peor','sd','pw']].to_string())
    q=R[R.w!='real'];q['c']=abs(q.e)<1.96*q.sd;print(q.groupby(['w','P']).agg(e=('e','mean')).unstack('w').round(2).to_string());print(q.groupby('w').agg(T=('T','mean'),cob=('c','mean')).round(2).to_string());print('primer P con prob correcta >=95% y estable');
    for (w,s),z in q.groupby(['w','seed']):
        win=(z.pw if z['T'].iloc[0]>50 else 1-z.pw).values;i=[k for k in range(len(win)) if (win[k:]>=.95).all()];print(w,s,'T %.2f'%z['T'].iloc[0],z.P.values[i[0]] if i else None)
