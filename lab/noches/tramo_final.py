"""Segunda parte de tramo_final.js: cada acta que falta se estima con cómo votó esa misma mesa en primera vuelta."""
import csv,gzip,json,os,numpy as np
A=os.path.dirname(os.path.abspath(__file__))+'/../historico/mesas/';D=os.environ.get('SALIDA','/tmp')+'/';J=json.load(open(D+'q.json'));QS=J['QS'];F={'mesa','ubigeo','electores','emitidos','blancos','nulos','impugnados','llegada'};E={'2016':('fp','ppk'),'2021':('fp','perulibre'),'2026':('8','10')};lee=lambda e:list(csv.DictReader(gzip.open(A+e+'.csv.gz','rt')));n=lambda x:float(x or 0)
print('actas:',QS)
for y,(a,b) in E.items():
    P={r['mesa']:r for r in lee('r1_'+y)};S=lee('r2_'+y);C=[c for c in next(iter(P.values())) if c not in F];V=np.array([[n(P[r['mesa']][c]) if r['mesa'] in P else 0 for c in C+['blancos','nulos']] for r in S]);em=V.sum(1);K=np.array([[n(r[a]),n(r[b])] for r in S]);nv=K.sum(1);yy=K[:,0]/np.maximum(nv,1);ub=[r['ubigeo'] for r in S];niv=[np.unique([u[:k] for u in ub],return_inverse=True)[1] for k in(2,4,6)];X=V/np.maximum(em,1)[:,None]
    m=em>0;z=niv[2];sx=np.stack([np.bincount(z,V[:,j])for j in range(V.shape[1])],1);sx=sx/np.maximum(sx.sum(1),1)[:,None];X[~m]=sx[z[~m]];mm=np.bincount(z,em)/np.maximum(np.bincount(z,m),1);em2=np.where(m,em,np.where(mm[z]>0,mm[z],np.median(em[m])));T=J['out'][y]['T']
    def pro(sel):
        w=nv*sel;ok=sel&(nv>0);G=(X*w[:,None]).T;c=np.linalg.solve(G@X+np.eye(X.shape[1])*w.sum()*1e-5,G@yy);e=X@c;r=np.where(ok,yy-e,0)
        for z in niv:f=np.bincount(z,w*r)/(np.bincount(z,w)+3000);e=e+f[z];r=np.where(ok,r-f[z],0)
        z=niv[0];g=w.sum()/(em2*sel).sum();pa=(np.bincount(z,w)+3000*g)/(np.bincount(z,em2*sel)+3000);N=np.where(sel,nv,em2*pa[z]);return 100*(N*np.where(sel,yy,np.clip(e,.01,.99))).sum()/N.sum()
    ea=[]
    for s in range(8):
        o=np.fromfile(D+f'o_{y}_{s}.f64');rk=np.argsort(np.argsort(o,kind='stable'));ea.append([pro(rk<round(q*len(rk)))-T for q in QS])
    ea=np.array(ea);eq=np.array([[x[0] for x in L] for L in J['out'][y]['L']]);sq=np.array([[x[1] for x in L] for L in J['out'][y]['L']])
    print(y,'final',round(T,3));f=lambda v:' '.join(f'{x:6.3f}' for x in v);print('  acta por acta, error típico',f(np.sqrt((ea**2).mean(0))));print('  peor                       ',f(abs(ea).max(0)));print('  distrito, error típico     ',f(np.sqrt((eq**2).mean(0))));print('  distrito, duda declarada   ',f(sq.mean(0)))
