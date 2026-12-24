import csv,sys,gzip;csv.field_size_limit(10**9)
def leer(f):
    o=[]
    for x in csv.DictReader((gzip.open(f,'rt',encoding='utf-8-sig') if f.endswith('.gz') else open(f,encoding='utf-8-sig'))):
        for c in('dist','prov','dept','pais','ext'):
            x[c]=[(p[0],int(p[1]),int(p[2]),float(p[3]) if len(p)>3 and p[3] else None) for p in (z.split(':') for z in (x[c] or '').split(';')) if len(p)>=3]
        assert len(x['dist'])==int(x['n_dist']),('truncado',x['id']);o.append(x)
    assert len(o)==int(o[0]['total_filas']),('faltan filas',len(o),o[0]['total_filas']);return o
