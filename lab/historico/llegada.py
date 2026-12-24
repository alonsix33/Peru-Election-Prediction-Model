# Primera vez que cada mesa aparece Contabilizada en las fotos del repo público (solo lectura de git)
import subprocess,csv,io,sys,time
import os,gzip;A=os.path.dirname(os.path.abspath(__file__));R=os.environ.get('FUENTES','/home/user')+'/oscarzamora/onpe-scraper-2026-2'
g=lambda *a:subprocess.run(['git','-C',R,*a],capture_output=True,timeout=120)
L=[l.split(' ') for l in g('log','origin/HEAD','--reverse','--format=%H %cI','--','output/mesas_data.txt').stdout.decode().split('\n') if l]
from datetime import datetime,timezone
T=[(h,datetime.fromisoformat(t).astimezone(timezone.utc)) for h,t in L]
print(len(T),T[0][1],T[-1][1]);t0=time.time()
# toda foto de las primeras 36 h; luego una cada ~3 h
sel=[];u=None
for h,t in T:
    p=(t-datetime(2026,6,8,tzinfo=timezone.utc)).total_seconds()/3600   # horas desde las 19:00 de Lima del 7J
    if t<datetime(2026,6,7,23,55,tzinfo=timezone.utc):continue
    if u is None or p<44 or (t-u).total_seconds()>3*3600:sel.append((h,t));u=t
if sel[-1]!=T[-1]:sel.append(T[-1])
print('fotos',len(sel));vis={};ult={};n=0
H1=[]
for i,(h,t) in enumerate(sel):
    b=g('show',f'{h}:output/mesas_data.txt').stdout.decode('utf-8','replace').split('\n')
    H=b[0].lstrip('\ufeff').split('\t')
    if 'codigo_mesa' not in H:continue
    ie=H.index('codigo_estado_acta');c=0
    for l in b[1:]:
        f=l.rstrip('\r').split('\t')
        if len(f)<=ie:continue
        if f[ie]=='C':
            c+=1
            if f[0] not in vis:vis[f[0]]=1;H1.append((f[0],t.strftime('%Y-%m-%dT%H:%MZ')))
    n+=1
    if i%12==0:print(t,c,len(vis),round(time.time()-t0),flush=True)
print('fin',len(vis),n)

H1.sort()
with gzip.GzipFile(A+'/llegada_7j.csv.gz','wb',9,mtime=0) as z:z.write(('mesa,llegada\n'+''.join(f'{a},{b}\n' for a,b in H1)).encode())
