import pickle,numpy as np,pandas as pd,json,lite
R=pickle.load(open('data/real.pkl','rb'));TRUE=lite.TRUE
FIN=[x for x in R if x['pct_actas']=='99.99'][0];fd={u:(k,r) for u,k,r,_ in FIN['dist']}
def carry(cuts=R):
    """rellena huecos distritales: último valor visto, escalado al total provincial vigente"""
    last={};out=[]
    for x in cuts:
        cur={u:(k,r) for u,k,r,_ in x['dist']};pv={u:(k,r) for u,k,r,_ in x['prov']};d=dict(cur);miss=[u for u in last if u not in cur];by={}
        for u in miss:by.setdefault(u[:4]+'00',[]).append(u)
        seen={u[:4]+'00' for u in cur}
        for p,us in by.items():
            if p not in pv:
                for u in us:d[u]=last[u]
                continue
            ck=pv[p][0]-sum(v[0] for u,v in cur.items() if u[:4]+'00'==p);cr=pv[p][1]-sum(v[1] for u,v in cur.items() if u[:4]+'00'==p);lk=sum(last[u][0] for u in us);lr=sum(last[u][1] for u in us)
            fk=max(ck,lk)/max(lk,1);fr=max(cr,lr)/max(lr,1)
            for u in us:d[u]=(last[u][0]*fk,last[u][1]*fr)
        last=dict(d);out.append(d)
    return out
def snap(x):
    return dict(captured_at=x['captured_at'],pct_actas=x['pct_actas'],keiko_votos=int(x['k']),sanchez_votos=int(x['r']),actas_total=int(x['actas_total']),
      dept_breakdown=[dict(ubigeo=u,nombre='',keiko_votos=k,sanchez_votos=r,pct_actas=p) for u,k,r,p in x['dept']],province_breakdown=[dict(ubigeo=u,deptUbigeo=u[:2]+'0000',keiko_votos=k,sanchez_votos=r) for u,k,r,p in x['prov']],
      district_breakdown=[dict(ubigeo=u,provUbigeo=u[:4]+'00',deptUbigeo=u[:2]+'0000',keiko_votos=k,sanchez_votos=r) for u,k,r,p in x['dist']],ext_breakdown=[dict(ubigeo=u,keiko_votos=k,sanchez_votos=r) for u,k,r,p in x['ext']],
      pais_breakdown=[dict(ubigeo=u,keiko_votos=k,sanchez_votos=r,pct_actas=p) for u,k,r,p in x['pais']])
if __name__=='__main__':
    json.dump([snap(x) for x in R],open('data/realfeed.json','w'))
