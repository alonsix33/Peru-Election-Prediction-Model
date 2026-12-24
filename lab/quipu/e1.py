import pandas as pd,numpy as np,warnings;warnings.filterwarnings('ignore')
m=pd.read_pickle('data/m21.pkl');x=m[m.v1_CCODI_UBIGEO!=m.v2_CCODI_UBIGEO];print('mismatch',len(x),x[['v1_CCODI_UBIGEO','v2_CCODI_UBIGEO','v2_DEPARTAMENTO']].head(4).values.tolist(),x.v2_DEPARTAMENTO.value_counts().head(5).to_dict())
D=pd.read_pickle('data/d26.pkl');P=pd.read_pickle('data/p26.pkl')
print('nan vv por conocido',D.groupby('known').totalVotosValidos.apply(lambda s:s.isna().sum()).to_dict(), 'actas nan',D.totalActas.isna().sum(),D.totalActas.sum())
# ---- comparador de formas funcionales
from numpy.linalg import lstsq
def cv(Df,y,w,X,grp,deptcol=None,ridge=1.0,shr=None):
    """leave-province-out; efecto depto por contracción de residuos"""
    pr=np.zeros(len(y));G=Df[grp].values
    ug=np.unique(G);rng=np.random.default_rng(0);f=dict(zip(ug,rng.integers(0,10,len(ug))));F=np.array([f[g] for g in G])
    for k in range(10):
        tr=F!=k;te=~tr;sw=np.sqrt(w[tr])[:,None]
        A=X[tr]*sw;b=lstsq(np.vstack([A,np.eye(X.shape[1])*1e-3]),np.r_[y[tr]*sw[:,0],np.zeros(X.shape[1])],rcond=None)[0]
        p=X@b
        if deptcol is not None:
            res=(y-p);dd=Df[deptcol].values
            for d in np.unique(dd):
                s=tr&(dd==d);W=w[s].sum()
                if W>0:p[te&(dd==d)]+= (w[s]*res[s]).sum()/(W+shr)
        pr[te]=p[te]
    e=pr-y;return np.sqrt((w*e*e).sum()/w.sum()),(w*np.abs(e)).sum()/w.sum()
def run(Df,y,w,feats,name):
    print('\n==',name,'n=',len(y),'sd=%.2f'%np.sqrt(np.cov(y,aweights=w)))
    for k,X in feats.items():
        X=np.column_stack([np.ones(len(y)),X]);a=cv(Df,y,w,X,'prov');b=cv(Df,y,w,X,'prov','dept',shr=w.sum()/25*0.05)
        print(f'{k:44s} RMSE sin depto {a[0]:5.2f}  con depto {b[0]:5.2f}  MAE {b[1]:5.2f}')
    # forma actual: share bilateral R1 + shift
    return
# 2021
V=[c for c in D.columns if c.startswith('v1_') and c not in('v1_validos','v1_NNUME_HABILM')]
A=D[(D.v2_validos>0)&(D.v1_validos>0)].copy();A['prov']=A.provUbigeo;A['dept']=A.deptUbigeo
y=100*A.v2_fp/(A.v2_fp+A.v2_perulibre);w=(A.v2_fp+A.v2_perulibre).values.astype(float);bi=100*A.v1_fp/(A.v1_fp+A.v1_perulibre)
sh=A[V].div(A.v1_validos,axis=0)*100;logv=np.log(A.v1_NNUME_HABILM)
def slope1(Df,y,w,b,name):
    t=pd.DataFrame(dict(d=Df.dept.values,p=Df.prov.values,r=(y-b).values,w=w,y=y.values));
    P=t.groupby('p').apply(lambda s:pd.Series(dict(rw=(s.r*s.w).sum(),w=s.w.sum(),d=s.d.iloc[0])));Dp=P.groupby('d')[['rw','w']].sum()
    t=t.merge(P[['rw','w']].rename(columns={'rw':'prw','w':'pw'}),left_on='p',right_index=True).merge(Dp.rename(columns={'rw':'drw','w':'dw'}),left_on='d',right_index=True)
    o=t.dw-t.pw;s=np.where(o>0,(t.drw-t.prw)/o.replace(0,np.nan),t.rw if 'rw' in t else 0);s=np.nan_to_num(s.astype(float));e=t.r-s;print(f'{name:44s} RMSE con depto {np.sqrt((t.w*e*e).sum()/t.w.sum()):5.2f}  MAE {(t.w*abs(e)).sum()/t.w.sum():5.2f}')
run(A,y.values,w,{'share bilateral R1':bi.values[:,None],'KF%,rival% (2 var)':sh[['v1_fp','v1_perulibre']].values,'todos los candidatos R1':sh.values,'todos + tamaño':np.column_stack([sh.values,logv])},'2021: R2 desde R1');slope1(A,y,w,bi,'FORMA ACTUAL (bilateral + shift depto)')
# 2026
B=D[D.known&(D.k2+D.r2>0)&(D.kfPct>0)&D.v2_fp.notna()].copy();B['prov']=B.provUbigeo;B['dept']=B.deptUbigeo
y=100*B.k2/(B.k2+B.r2);w=(B.k2+B.r2).values.astype(float);s21=100*B.v2_fp/(B.v2_fp+B.v2_perulibre);sh=B[V].div(B.v1_validos,axis=0)*100;lv=np.log(B.v1_NNUME_HABILM)
c=lambda *a:np.column_stack(a)
run(B,y.values,w,{'share bilateral R1-26':B.kf_r2_share.values[:,None],'KF%,RSP% R1-26':c(B.kfPct,B.rspPct),'R2-2021 (KF vs Castillo)':s21.values[:,None],'R2-2021 + KF%,RSP% R1-26':c(s21,B.kfPct,B.rspPct),' ... + bilateral + tamaño':c(s21,B.kfPct,B.rspPct,B.kf_r2_share,lv),' ... + todos R1-2021':c(s21,B.kfPct,B.rspPct,B.kf_r2_share,lv,sh)},'2026: R2 final');slope1(B,y,w,B.kf_r2_share,'FORMA ACTUAL (bilateral + shift depto)');slope1(B,y,w,s21,'R2-2021 + shift depto')
print('swing medio 2021→2026 %.2f'%((w*(y-s21)).sum()/w.sum()),'corr',np.corrcoef(y,s21)[0,1],'corr R1bil',np.corrcoef(y,B.kf_r2_share)[0,1])
