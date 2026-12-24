"""¿Sirve el motor v3 para una primera vuelta? Votos reales de R1, con el orden de llegada real por distrito del 7J 2026.
A) R1 2026: Keiko y Sánchez, con referencia 2021 (Keiko y Castillo).  B) R1 2021: todos, SIN ninguna referencia previa."""
import numpy as np,pandas as pd,pickle,json,v32,twin;from realfeed import R,carry
C=carry(R);fin={u:k+r for u,(k,r) in C[-1].items()};PC=np.array([float(x['pct_actas']) for x in R]);CUT=[int(abs(PC-p).argmin()) for p in (4.52,9.6,16.91,25.27,36.74,50.08,65.43,79.99,92.13,97.16)]
LB=json.load(open('data/linea_base_v3.json'));reg={d['u']:d['reg'] for d in LB['distritos']};sdw={d['u']:d['sd'] for d in LB['distritos']};g=v32.g
def base(U,ref,V,X,xs,esc):return dict(distritos=[dict(u=u,reg=reg[u],ref=float(r),v=float(v),sd=max(2.,sdw[u]*esc)) for u,r,v in zip(U,ref,V)],X=np.round(X,3).tolist(),xs=xs,paises=[])
def corre(U,V,Y,B,par,rng):
    M=v32.Modelo(B,par=par);est={};o=[];T=(V*Y).sum()/V.sum()
    for j in range(max(CUT)+1):
        if j not in CUT and j%2:continue
        f=np.array([min(1,sum(C[j].get(u,(0,0)))/max(fin.get(u,1),1)) for u in U]);s=np.where((f>0)&(f<1),Y+.05*np.array([x['sd'] for x in B['distritos']])*g(np.clip(f,.01,.99)),Y);n=V*f;s=np.clip(s+rng.normal(0,1,len(U))*np.sqrt(np.clip(Y*(100-Y),1,None)*4/np.maximum(n,1))*np.sqrt(1-f),0,100);k=n*s/100;dp={u:p/100 if p else np.nan for u,_,_,p in R[j]['dept']}
        D=M.domestico(k,n-k,{u[:2]:q for u,q in dp.items()},est)
        if j in CUT:o.append((PC[j],D['m'],D['var']**.5,T,100*k.sum()/n.sum(),D['phi']))
    return o
rng=np.random.default_rng(3);D=pd.read_pickle('data/d26.pkl');D=D[D.kfPct.notna()&D.v1_validos.gt(0)&D.v2_fp.notna()&(D.totalVotosValidos>0)];D=D[[u in reg and u in fin for u in D.index]];U=D.index.tolist();p21=lambda c:(100*D[c]/D.v1_validos).values;s21=(100*D.v2_fp/(D.v2_fp+D.v2_perulibre)).values;par=dict(sa=6.,t_esp=3.,t_reg=4.,t_dep=2.5,t_prov=1.5,t_dist=2.)
print('A) R1 2026, distritos',len(U));J={'A':{},'B':[]}
for n,Y,ref in (('Keiko',100*D.kfV/D.totalVotosValidos,p21('v1_fp')),('Sánchez',100*D.rspV/D.totalVotosValidos,p21('v1_perulibre'))):
    X=np.column_stack([ref-ref.mean(),s21-50,np.log(D.totalVotosValidos)-8]);o=corre(U,D.totalVotosValidos.values.astype(float),Y.values.astype(float),base(U,ref,D.totalVotosValidos.values,X,[.3,.1,.5],.6),par,rng);J['A'][n]=dict(real=o[0][3],cortes=[[float(p),float(c),float(m),float(1.96*s)] for p,m,s,t,c,_ in o]);print(n,'real %.2f'%o[0][3]);print('  '+' | '.join(f'{p:.0f}%: crudo {c-t:+.2f} mod {m-t:+.2f} ±{1.96*s:.2f}' for p,m,s,t,c,_ in o))
m=twin.mesas21();A=m.groupby('u')[twin.V1+['v1_validos']].sum();A=A[np.array([u in reg and u in fin for u in A.index])&(A.v1_validos>0).values];U=A.index.tolist();V=A.v1_validos.values.astype(float);nac=(A[twin.V1].sum()/V.sum()*100).sort_values(ascending=False);top=nac.index[:8];NOM=dict(v1_perulibre='Castillo',v1_fp='Keiko',v1_rp='López Aliaga',v1_avpais='De Soto',v1_ap='Lescano',v1_jpp='Mendoza',v1_app='Acuña',v1_vn='Forsyth',v1_pp='Urresti')
print('\nB) R1 2021 SIN referencia, distritos',len(U));res={}
for c in top:
    Y=100*A[c].values/V;ref=np.full(len(U),12.);X=np.column_stack([np.log(V)-8]);esc=.6;res[c]=corre(U,V,Y.astype(float),base(U,ref,V,X,[1.5],esc),dict(sa=12.,t_esp=.5,t_reg=6.,t_dep=5.,t_prov=3.,t_dist=3.,kap=0.),rng)
for i,p in enumerate(CUT):
    mm=np.array([res[c][i][1] for c in top]);ss=np.array([res[c][i][2] for c in top]);tt=np.array([res[c][i][3] for c in top]);cr=np.array([res[c][i][4] for c in top]);Z=mm+ss*rng.normal(size=(20000,len(top)));o2=np.argsort(-Z,1)[:,:2];pr=[(o2==k).any(1).mean() for k in range(len(top))];J['B'].append(dict(p=float(PC[p]),cand={NOM[c]:dict(prob=float(q),crudo=float(a),mod=float(b),ic=float(1.96*d),real=float(t)) for c,q,a,b,d,t in zip(top,pr,cr,mm,ss,tt)}));print(f'{PC[p]:5.1f}% crudo top2: {NOM[top[np.argsort(-cr)[0]]]}, {NOM[top[np.argsort(-cr)[1]]]} (err medio {abs(cr-tt).mean():.2f}) | modelo: {NOM[top[np.argsort(-mm)[0]]]}, {NOM[top[np.argsort(-mm)[1]]]} err {abs(mm-tt).mean():.2f} ±{1.96*ss.mean():.2f} dentro {100*(abs(mm-tt)<1.96*ss).mean():.0f}% | P(top2) '+' '.join(f'{NOM[c]} {100*q:.0f}' for c,q in zip(top[:5],pr)))
print('real',{NOM[c]:round(nac[c],2) for c in top})

json.dump(J,open('data/primera_vuelta.json','w'),ensure_ascii=False)
