import csv,pandas as pd,numpy as np,pickle;csv.field_size_limit(10**9)
from leer import leer
R=[]
for f in 'abc':
    try:o=leer(f'data/real/{f}.csv.gz');print(f,'íntegro',len(o),o[0]['pct_actas'],'->',o[-1]['pct_actas'])
    except AssertionError as e:print(f,'FALLA',e);raise
    R+=o
R.sort(key=lambda x:x['captured_at']);pickle.dump(R,open('data/real.pkl','wb'))
print('cortes',len(R),'pct dup',len(R)-len({x['pct_actas'] for x in R}))
rows=[]
for x in R:
    k,r=int(x['k']),int(x['r']);dk=sum(t[1] for t in x['dist']);dr=sum(t[2] for t in x['dist']);pk=sum(t[1] for t in x['prov']);pr=sum(t[2] for t in x['prov']);ek=sum(t[1] for t in x['dept']);er=sum(t[2] for t in x['dept'])
    rows.append((x['id'],x['captured_at'][5:16],float(x['pct_actas']),k+r,100*k/(k+r),len(x['dist']),len(x['prov']),len(x['dept']),len(x['pais']),(dk+dr)/(k+r),(pk+pr)/(k+r),(ek+er)/(k+r),100*dk/max(dk+dr,1),len({t[0][:2] for t in x['dist']}),x['actas_total']))
D=pd.DataFrame(rows,columns='id t P V raw nd np ndep npais covD covP covDep rawD deptosD actT'.split());pd.set_option('display.width',250);print(D.round(3).to_string())
