import numpy as np,pandas as pd,gp,twin,lite,sys
yr,fe,j=sys.argv[1],sys.argv[2],int(sys.argv[3])
m=pd.read_pickle(f'data/mesas{yr}.pkl');S=twin.grid(lite.load());a=twin.arrival(m,S,0,yr);M=gp.Model(yr,fe);nt=m.groupby('u').size().reindex(M.U).fillna(1).values
x=twin.feed(m,a,j).reindex(M.U).fillna(0);dp={q['ubigeo']:q['pct_actas']/100 for q in S[j]['dept_breakdown']}
fin=m.groupby('u')[['k','r']].sum().reindex(M.U).fillna(0)
for act in (True,False):
    r=M.project(x.k.values,x.r.values,dp,act=(x.n.values/nt if act else None));v=(x.k+x.r).values;V=(fin.k+fin.r).values;rem=V-v;rt=(fin.k-x.k).values;re=r['V']-v;rk=r['kk']-x.k.values
    f=np.where(V>0,v/np.maximum(V,1),1);b=pd.cut(f,[-1,0,.25,.5,.75,.95,1]);t=pd.DataFrame(dict(b=b,rem=rem,rt=rt,re=re,rk=rk,k=x.k.values,v=v)).groupby('b').sum()
    t['share_real']=100*t.rt/t.rem;t['share_pred']=100*t.rk/t.re;t['obs']=100*t.k/t.v;print('P',S[j]['pct_actas'],'act',act,'m %.2f real %.2f'%(r['m'],100*fin.k.sum()/V.sum()),'hiper',np.exp(r['h']).round(2),'rho %.3f'%(r['mu'][M.H.shape[1]]+M.r0));print(t[['rem','re','share_real','share_pred','obs']].round(1).to_string())
    print('efecto si volumen real: %.2f | si share real: %.2f'%(100*(x.k.sum()+(np.where(re>0,rk/np.maximum(re,1e-9),.5)*rem).sum())/V.sum(),100*(x.k.sum()+(np.where(rem>0,rt/np.maximum(rem,1e-9),.5)*re).sum())/(v+re).sum()))
