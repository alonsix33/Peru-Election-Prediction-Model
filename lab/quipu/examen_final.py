"""Junta los resultados del examen final (noches y fotos) en data/examen.json"""
import pandas as pd,json,sys
n1,n2,f1,f2=sys.argv[1:5];P=lambda f:pd.read_pickle(f'data/{f}.pkl')
A=pd.concat([P(f'estres_v32_{f1}'),P(f'estres_v32_{f2}b')]);B=pd.concat([P(f'estres_gp31_{f1}'),P(f'estres_gp31_{f2}b')])
def r(X):ok=X['T']>50;L=X.ll.astype(bool);X['mal']=L&((X.m>50)!=ok);X['in']=abs(X.m-X['T'])<1.96*X.sd;X['cr']=(X.raw>50)!=ok;return X.groupby('fam',sort=False).agg(mal=('mal','mean'),cob=('in','mean'),cr=('cr','mean'))
o=r(A).join(r(B),rsuffix='_v31');N=pd.concat([P(f'noches_{n1}'),P(f'noches_{n2}x')]);ok=N['T']>50;N['cr']=(N.raw>50)!=ok;N['mal']=N.ll&((N.m>50)!=ok);N['in']=abs(N.m-N['T'])<1.96*N.sd;g=N.groupby('P').agg(cr=('cr','mean'),mal=('mal','mean'),ll=('ll','mean'))
R=P('x_v32');est=[i for i in range(len(R)) if R.ll[i:].all()][0]
D=dict(fam=[[f,*[round(100*float(v),1) for v in (x.cr,x.mal_v31,x.mal,x.cob_v31,x.cob)]] for f,x in o.iterrows()],noches=[[float(p),round(100*x.cr,1),round(100*x.mal,1),round(100*x.ll,1)] for p,x in g.iterrows()],cortes=len(N),nnoches=int(N.seed.nunique()),mal_cortes=int(N.mal.sum()),mal_noches=int(N.groupby('seed').mal.any().sum()),crudo=100*N.cr.mean(),cob_noches=100*N['in'].mean(),nfotos=len(A),mal_fotos=int(A.mal.sum()),v31_mal=100*B.mal.mean(),n_v31=len(B),fallas=int((A.err!='').sum()+A.m.isna().sum()+N.m.isna().sum()),estable_real=round(float(R.P[est]),1))
json.dump(D,open('data/examen.json','w'),ensure_ascii=False,indent=0);print({k:v for k,v in D.items() if k not in('fam','noches')});print((100*o[['mal_v31','mal','cob_v31','cob']]).round(1).to_string())
