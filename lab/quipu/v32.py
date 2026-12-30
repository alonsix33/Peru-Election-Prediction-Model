"""Proyector v3.2: regresión jerárquica bayesiana (lineal-gaussiana, sin simulación ni aleatoriedad).

  share final distrito i = ref_i + nacional + covariables + espectro(ref_i) + región + depto + provincia + residuo_i
  share contado          = share final + rho_depto * sd_i * g(f_i) + ruido          (g: sesgo de llegada, 0 al 100%)
Todo se resuelve con un sistema lineal; la incertidumbre sale del mismo sistema."""
import json,numpy as np
from math import erf,sqrt,pi,log
from scipy.stats import norm
P=dict(kap=.10,max_vacio=.15,max_sel=8.,max_eta=.2,umbral=.975,s_forma=.3,sesgo_dep=.25,max_incoh=.4,sa=8.,s_ref=.15,s_r1=.10,s_kf=.10,s_rsp=.10,s_tam=.7,t_esp=4.,l_esp=18.,t_reg=6.,t_dep=3.,t_prov=1.5,t_dist=2.,eta=.3,s_eta=.4,s_rho=.10,s_rho_d=.10,
       eps=.15,deff=4.,crec=.05,dc=.8,dc3=1.6,dd=1.,dd3=3.,piso=.02,ext_sd=10.,ext_pais=8.,ext_vol=.12,ext_tarde=1.5)
KN=np.arange(5,100,10.)
g=lambda f:norm.pdf(norm.ppf(1-f))/f
def num(x):
    try:x=float(x)
    except(TypeError,ValueError):return 0.
    return x if np.isfinite(x) and x>0 else 0.
class Modelo:
    def __init__(s,base='data/linea_base_v3.json',ref='2021',par=None,extra=None):
        B=json.load(open(base)) if isinstance(base,str) else base;s.p={**P,**(par or {})};p=s.p;d=B['distritos'];s.U=[x['u'] for x in d];s.ix={u:i for i,u in enumerate(s.U)};n=len(d);s.U4=np.array([u[:4] for u in s.U]);s.porprov={q:[u for u in s.U if u[:4]==q] for q in sorted(set(s.U4))};col=lambda k:np.array([x[k] for x in d],float)
        s.V0=np.maximum(col('v'),50.);s.sw=np.clip(col('sd'),2,20)
        if 'X' in B:s.ref=col('ref');X=[(x,q) for x,q in zip(np.array(B['X']).T,B['xs'])]
        else:
            r1=col('r1');s.ref=col('ref') if ref=='2021' else 50+.75*(r1-50);X=[(s.ref-50,p['s_ref']),(r1-50,p['s_r1']),(col('kf')-15,p['s_kf']),(col('rsp')-15,p['s_rsp']),(np.log(s.V0)-8,p['s_tam'])]
        hat=np.maximum(0,1-abs(np.clip(s.ref,5,95)[:,None]-KN)/10);K=np.exp(-.5*((KN[:,None]-KN)/p['l_esp'])**2)+1e-6*np.eye(len(KN));Bs=hat@np.linalg.cholesky(K)
        reg=np.array([x['reg'] for x in d]);dep=np.array([u[:2] for u in s.U]);prov=np.array([u[:4] for u in s.U]);s.dl,s.di=np.unique(dep,return_inverse=True);one=lambda a:(np.unique(a)[:,None]==a).T.astype(float)
        s.Z=one(dep);bl=[(np.ones((n,1)),p['sa']),*[(x[:,None],q) for x,q in X],(Bs,p['t_esp']),(one(reg),p['t_reg']),(s.Z,p['t_dep']),(one(prov),p['t_prov'])]
        s.H=np.column_stack([b for b,_ in bl]);s.k0=np.concatenate([np.full(b.shape[1],q**2) for b,q in bl]);s.pa=B.get('paises',[]);s.previo=None;s.relleno=0.;z0=np.zeros(n);D0=s.domestico(z0,z0,{});s.previo=(D0['m'],D0['vi'])
    def limpiar(s,snap,est):
        """normaliza el corte: ignora basura, rellena distritos ausentes con el último valor visto escalado a su provincia"""
        rd=lambda L:{str(x.get('ubigeo')):(num(x.get('keiko_votos')),num(x.get('sanchez_votos'))) for x in (L or []) if isinstance(x,dict)}
        cur={u:v for u,v in rd(snap.get('district_breakdown')).items() if u in s.ix and v[0]+v[1]>0};pv=rd(snap.get('province_breakdown'));last=est.setdefault('last',{});d=dict(cur);by={}
        for u in last:
            if u not in cur:by.setdefault(u[:4],[]).append(u)
        for q,us in by.items():
            t=pv.get(q+'00');lk=sum(last[u][0] for u in us);lr=sum(last[u][1] for u in us);fk=fr=1.
            if t:
                ck=t[0]-sum(v[0] for u,v in cur.items() if u[:4]==q);cr=t[1]-sum(v[1] for u,v in cur.items() if u[:4]==q);fk=max(ck,lk)/max(lk,1);fr=max(cr,lr)/max(lr,1)
            for u in us:d[u]=(last[u][0]*fk,last[u][1]*fr)
        # votos que la provincia tiene y sus distritos no: de un distrito fuera de catálogo, van a 'extra'; de una provincia sin ningún distrito, se reparten
        # según lo esperado; el resto queda suelto (el corte trajo atrasado al distrito) y se descuenta de lo que falta, sin cambiarle el % a nadie
        fuera={}
        for u,v in rd(snap.get('district_breakdown')).items():
            if u not in s.ix:a=fuera.setdefault(u[:4],[0.,0.]);a[0]+=v[0];a[1]+=v[1]
        extra={};suelto={};sup=set();rell=0.  # votos sin detalle distrital, repartidos por supuesto
        sm={}
        for u,v in d.items():a=sm.setdefault(u[:4],[0.,0.]);a[0]+=v[0];a[1]+=v[1]
        for q,t in pv.items():
            q=q[:4]
            if q[:2] not in s.dl:continue
            a=sm.get(q,[0.,0.]);xk,xr=max(t[0]-a[0],0.),max(t[1]-a[1],0.);x=xk+xr
            if x<=0 or t[0]+t[1]<=a[0]+a[1]:continue
            L=s.porprov.get(q,[]);libres=[u for u in L if u not in d]
            if L and len(libres)==len(L):
                j=[s.ix[u] for u in libres];w=s.V0[j]/s.V0[j].sum();c=100*xk/x;sh=np.clip(s.ref[j]+c-(w*s.ref[j]).sum(),1,99)/100
                rell+=.5*x
                for u,wi,si in zip(libres,w,sh):d[u]=(x*wi*si,x*wi*(1-si));sup.add(u)
            else:
                nv=fuera.get(q,[0.,0.]);ek=min(xk,nv[0]) if L else xk;er=min(xr,nv[1]) if L else xr
                if ek+er>0:e=extra.setdefault(q[:2],[0.,0.]);e[0]+=ek;e[1]+=er
                if x-ek-er>0:
                    suelto[q]=(xk-ek,xr-er)
                    if libres and x>.15*(t[0]+t[1]):rell+=.5*x
        est['last']={u:v for u,v in d.items() if u not in sup};k=np.zeros(len(s.U));r=k.copy()
        for u,(a,b) in d.items():k[s.ix[u]],r[s.ix[u]]=a,b
        dp={}
        for x in snap.get('dept_breakdown') or []:
            if not isinstance(x,dict):continue
            q=num(x.get('pct_actas'));dp[str(x.get('ubigeo'))[:2]]=min(q,100)/100 if q>0 else np.nan
        # depto con votos pero sin ningún distrito visto: se reparte según lo esperado
        for x in snap.get('dept_breakdown') or []:
            if not isinstance(x,dict):continue
            u=str(x.get('ubigeo'))[:2];a,b=num(x.get('keiko_votos')),num(x.get('sanchez_votos'))
            if u in s.dl and a+b>0:
                q=s.di==list(s.dl).index(u)
                if (k+r)[q].sum()<.02*(a+b):
                    w=s.V0[q]/s.V0[q].sum();t=100*a/(a+b);sh=np.clip(s.ref[q]+t-(w*s.ref[q]).sum(),1,99)/100;k[q]=(a+b)*w*sh;r[q]=(a+b)*w*(1-sh);rell+=a+b
        s.relleno=rell/max((k+r).sum()+sum(a+b for a,b in suelto.values()),1.)
        return k,r,dp,extra,suelto,sup
    def sostiene(s,est,d,f,x):
        """¿la relación entre votos y % de actas de un depto sigue igual mientras avanza? Un dato corrupto no se sostiene"""
        M=est.setdefault('actas',{});a=M.get(d)
        if a is None or abs(x-a[1])>.1 or f<a[0]-.02:M[d]=[f,x,0];return False
        if f-a[0]>=.05 or (f>=.999 and a[0]>=.999):a[2]=1
        return a[2]==1
    def domestico(s,k,r,dp,est=None,tray=True,extra=None,suelto=None,sup=()):
        # v: los votos de la foto de cada distrito, de donde se aprende. ya, yaA: todo lo ya contado ahí, con su parte de los sueltos de la provincia
        p=s.p;est={} if est is None else est;v=k+r;ya=v.astype(float).copy();yaA=k.astype(float).copy();V=s.V0.copy();nd=len(s.dl)
        for i,d in enumerate(s.dl):
            q=s.di==i;f=dp.get(d,np.nan);mios=[x for x in (suelto or {}).items() if x[0][:2]==d];vd=v[q].sum()+sum(a+b for _,(a,b) in mios);t0=V[q].sum();t=t0
            hay=np.isfinite(f) and f>.02;cuadra=hay and vd>0 and abs(log(vd/f/t0))<p['max_incoh'];cree=hay and not cuadra and s.sostiene(est,d,f,vd/f/t0)
            if cuadra or cree:s1=.10*(1-f)+.004;w=1. if cree else (1/s1**2)/(1/s1**2+1/p['crec']**2);t=np.exp(w*np.log(vd/f/(1+.05*(1-f)))+(1-w)*np.log(t0)) if vd>0 else 0.
            t=max(t,vd);ff=f if np.isfinite(f) else 0.
            for pr,(a,b) in mios:jj=s.U4==pr;w=np.maximum(V[jj]*t/t0-v[jj],.02*s.V0[jj]);w=w/w.sum();ya[jj]+=(a+b)*w;yaA[jj]+=a*w   # caen donde falta más por contar
            rem=np.maximum(V[q]*t/t0-ya[q],.02*V[q]*(1-ff));S=rem.sum();V[q]=ya[q]+(rem*(t-vd)/S if S>0 else 0)
        V=np.maximum(V,np.maximum(ya,1.));f=np.clip(v/V,1e-3,1);ob=v>30;G=s.sw*g(np.clip(f,1e-3,.9995));o=np.where(v>0,100*k/np.maximum(v,1),50.);nm=np.maximum(v/200,1)
        R=s.sw**2*p['deff']/nm*(1-f)+(p['eps']*G*(f<.995))**2+(.03*s.sw)**2+.01+2500*4/np.maximum(v,1)*(1-f)
        # sesgo de llegada OBSERVADO entre distritos de cada depto -> cuánto esperar (y dudar) del sesgo dentro de cada distrito
        rb=np.zeros(nd)
        for i in range(nd):
            q=s.di==i;fd=ya[q].sum()/V[q].sum()
            if fd>0:mr=(V[q]*s.ref[q]).sum()/V[q].sum();sr_=max(sqrt((V[q]*(s.ref[q]-mr)**2).sum()/V[q].sum()),3.);rb[i]=np.clip(((ya[q]*s.ref[q]).sum()/ya[q].sum()-mr)/(sr_*g(np.clip(fd,.005,.97))),-1,1)
        r0=p['eta']*rb[s.di]
        # 1) sesgo de llegada rho_depto = global + eta * sesgo entre distritos + propio del depto. eta es COMÚN al país: su duda no se promedia: SOLO con la trayectoria entre cortes. La foto fija confunde
        #    "distrito poco contado" con "distrito distinto", así que nunca se usa para aprender rho.
        W=np.column_stack([np.ones(len(v)),rb[s.di],s.Z]);Pr=np.diag(1/np.r_[p['s_rho']**2,p['s_eta']**2,np.full(nd,p['s_rho_d']**2)]);br=np.zeros(nd+2);n=len(v)
        if 'v0' not in est:est['v0']=np.zeros(n);est['o0']=np.zeros(n)
        if tray:
            v0,o0=est['v0'],est['o0'];real=np.array([u not in sup for u in s.U]);ok=real&(v0>0)&(v>v0*1.15);dg=s.sw*(g(np.clip(f,1e-3,.9995))-g(np.clip(v0/V,1e-3,.99)));dz=o-o0-dg*r0;Rp=4*s.sw**2*200*(1/np.maximum(v0,100)-1/np.maximum(v,100))+(p['eps']*dg)**2+.05
            Q=(dg[:,None]*W)[ok];Pr=Pr+(Q/Rp[ok][:,None]).T@Q;br=(Q/Rp[ok][:,None]).T@dz[ok];new=real&(v0==0)&(v>np.maximum(.04*V,150));v0[new]=v[new];o0[new]=o[new]
        Cr=np.linalg.inv(Pr);dr=Cr@br;rho=r0+W@dr
        # 2) voto por distrito dado rho; la dispersión residual t_dist se elige por verosimilitud marginal
        A=s.H[ob];z=(o-s.ref)[ob]-G[ob]*rho[ob];best=None
        for t in (1.,2.,4.,7.):
            te=t*t+15000/s.V0;Dg=te[ob]+R[ob];At=(A/Dg[:,None]).T;M_=At@A+np.diag(1/s.k0);Lc=np.linalg.cholesky(M_);bb=At@z;x=np.linalg.solve(Lc,bb);ll=-.5*(np.log(Dg).sum()+2*np.log(np.diag(Lc)).sum()+(z*z/Dg).sum()-x@x)-.5*(log(t/p['t_dist'])/.7)**2
            if best is None or ll>best[0]:best=(ll,t,te,Dg,M_,bb,(z*z/Dg).sum()-x@x)
        _,td,te,Dg,M_,bb,chi=best;C=np.linalg.inv(M_);mu=C@bb;phi2=max(1.,chi/len(z)) if len(z)>=10 else 1.
        kap=np.zeros(n);kap[ob]=te[ob]/Dg;rr=np.where(ob,o-s.ref-G*rho-s.H@mu,0.);Jr=C@((A/Dg[:,None]).T@(-G[ob][:,None]*W[ob]))   # d mu / d rho
        y=s.ref+s.H@mu+kap*rr;Aq=s.H*(1-kap)[:,None];Ar=Aq@Jr-(kap*G)[:,None]*W;ve=te*(1-kap);rem=V-ya;sr=np.where(f<.98,(y-f*o)/np.maximum(1-f,.02),o);sr=np.clip(np.where(ob,sr,y),1,99);kk=yaA+rem*sr/100;N=V.sum();m=100*kk.sum()/N;w=np.where(f<.98,V*np.where(ya>v,rem/np.maximum(V-v,1e-9),1.),rem)/N;q=w@Aq;qr=w@Ar;var=phi2*(q@C@q+(w*w*ve).sum())+qr@Cr@qr;vi=float(var);var+=(p['s_forma']*float(qr@np.r_[dr[0],p['eta']+dr[1],dr[2:]]))**2  # duda sobre la forma de la curva de llegada, proporcional a cuánto corrige

        for i in range(nd):
            t=s.di==i;pd=ya[t].sum()/V[t].sum();rd=rem[t].sum()/N;var+=((rem[t]*(sr[t]-m)).sum()/N*.03)**2+((rem[t]/N)**2*(sr[t]-m)**2*.15**2).sum()+((p['dd']+p['dd3']*pd**3)*rd)**2
        # selección: qué tan distinto (según la referencia) es lo contado de lo que falta, dentro de cada depto y en el país
        md=lambda t:((ya[t]*s.ref[t]).sum()/max(ya[t].sum(),1e-9)-(rem[t]*s.ref[t]).sum()/max(rem[t].sum(),1e-9)) if ya[t].sum()>0 and rem[t].sum()>0 else 0.
        sel_d=sum(rem[s.di==i].sum()*md(s.di==i) for i in range(nd))/N;sel_n=md(slice(None))*rem.sum()/N;S2=sel_d**2+sel_n**2;var+=(p['kap']*td/p['t_dist']*(1+S2**.5/p['max_sel']))**2*S2   # crece más que proporcional: mientras más atípico lo contado, más se extrapola
        pt=ya.sum()/N;var+=((p['dc']+p['dc3']*pt**3)*rem.sum()/N)**2+p['piso']**2
        # sin detalle distrital no se ve qué zonas llegaron: duda igual al sesgo típico dentro de un departamento
        rl=getattr(s,'relleno',0.);var+=(rl*p['sesgo_dep']*10*g(np.clip(pt,.005,.9995)))**2
        # representatividad: % de votos esperados en deptos con casi nada contado
        vac=sum(V[s.di==i].sum() for i in range(nd) if ya[s.di==i].sum()<.03*V[s.di==i].sum())/N
        # Lo contado nunca puede dejarnos sabiendo menos que sin contar nada. Se separa lo que aportan los datos de lo que ya se
        # creía, y la duda sobre los datos (selección, forma, volumen) degrada solo a los datos. Sin votos queda la creencia inicial.
        K=kk.sum();N0=N
        if s.previo:
            m0,p0=s.previo[0],1/s.previo[1];pd_=1/vi-p0
            if pd_<=1e-9:mf,var=m0,s.previo[1]
            else:vd_=1/pd_;w_=1/(vd_+max(var-vi,0.));var=1/(w_+p0);mf=var*((m/vi-m0*p0)*vd_*w_+m0*p0)
            K+=N*(mf-m)/100
        for d,(a,b) in (extra or {}).items():fe=dp.get(d,np.nan);fe=max(fe,.2) if np.isfinite(fe) else 1.;K+=a/fe;N+=(a+b)/fe
        m=100*K/N
        return dict(m=m,var=var,vi=vi,N=N,K=K,y=y,V=V,vacio=vac,contado=ya.sum(),relleno=rl,mu=mu,phi=phi2**.5,rho_med=float((rho*rem).sum()/max(rem.sum(),1)),rho=dr[0],eta=p['eta']+dr[1],s_eta=Cr[1,1]**.5,td=td,sel=(sel_d,sel_n))
    def exterior(s,pais,cont=None):
        """cada país por separado: su referencia 2021, su % de actas y sus votos; comparten un ajuste común del exterior"""
        p=s.p;pb={}
        for x in pais or []:
            if isinstance(x,dict):pb[str(x.get('ubigeo'))]=(num(x.get('keiko_votos')),num(x.get('sanchez_votos')),min(num(x.get('pct_actas')),100)/100)
        ref=np.array([x['ref'] for x in s.pa]);v0=np.array([x['v'] for x in s.pa]);O=np.array([pb.get(x['u'],(0,0,0)) for x in s.pa]).reshape(-1,3);n=O[:,0]+O[:,1];q=O[:,2]
        if n.sum()==0 and cont:
            ck=sum(num(x.get('keiko_votos')) for x in cont if isinstance(x,dict));cr=sum(num(x.get('sanchez_votos')) for x in cont if isinstance(x,dict));T=max(v0.sum(),ck+cr);re=T-ck-cr;rf=(ref*v0).sum()/v0.sum()
            return ck+re*rf/100,T,(p['ext_sd']*re/T)**2,(p['ext_vol']*re)**2,ck+cr
        tot=np.where(q>.2,n/np.maximum(q,.01),np.maximum(v0,n));tot=np.where(q>=.999,n,np.maximum(tot,n));re=tot-n;ob=n>30;f=np.clip(n/np.maximum(tot,1),0,1)
        sh=np.where(n>0,100*O[:,0]/np.maximum(n,1),0);R=2500*4/np.maximum(n,1)+(p['ext_tarde']*(1-f))**2;t2=p['ext_pais']**2+3e4/np.maximum(v0,100);w=np.where(ob,1/(t2+R),0);vc=1/(1/p['ext_sd']**2+w.sum());c=vc*(w*(sh-ref)).sum();ka=np.where(ob,t2/(t2+R),0)
        y=ref+c+ka*(sh-ref-c);y=np.clip(y,1,99);N=tot.sum();K=O[:,0].sum()+(re*y).sum()/100;a=re/N;var=(a*(1-ka)).sum()**2*vc+(a*a*t2*(1-ka)).sum()+(p['ext_tarde']*re.sum()/N)**2*(n.sum()>0);ve=((np.where(q>.2,.05,p['ext_vol'])*re).sum())**2
        return K,N,var,ve,n.sum()
    def motivo(s,pw,D):
        """por qué todavía NO se puede llamar ('' = se puede)"""
        if D['vacio']>=s.p['max_vacio']:return 'falta representación: hay departamentos grandes sin contar'
        if D['relleno']>.15:return 'faltan los votos por distrito'
        if sqrt(D['sel'][0]**2+D['sel'][1]**2)>s.p['max_sel']:return 'lo contado no se parece a lo que falta'
        if D['s_eta']>s.p['max_eta'] and D['contado']<.9*D['N']:return 'faltan cortes: con una sola foto no se distingue el sesgo de llegada'
        return '' if max(pw,1-pw)>s.p['umbral'] else 'diferencia dentro del margen'
    def proyectar(s,snap,est=None,tray=True):
        est={} if est is None else est;k,r,dp,ex,su,sup=s.limpiar(snap,est);D=s.domestico(k,r,dp,est,tray,ex,su,sup);K,N,va,vv,nx=s.exterior(snap.get('pais_breakdown'),snap.get('ext_breakdown'));T=D['N']+N;m=100*(D['K']+K)/T;sd=sqrt((D['N']/T)**2*D['var']+(N/T)**2*va+((100*K/max(N,1)-m)/T)**2*vv)
        pw=float(norm.cdf((m-50)/sd));return dict(m=m,sd=sd,pw=pw,vacio=D['vacio'],rho=D['rho'],eta=D['eta'],s_eta=D['s_eta'],motivo=s.motivo(pw,D),llamable=s.motivo(pw,D)=='',phi=D['phi'],sel=D['sel'],dom=D,ext=(K,N))
