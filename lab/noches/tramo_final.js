'use strict';
/**
 * Exploración: el tramo final acta por acta, en 2016, 2021 y 2026.   SALIDA=carpeta node tramo_final.js && SALIDA=carpeta python3 tramo_final.py
 * 8 noches por año (llegadas de junio y de abril, con variaciones). No es un examen: sirve para decidir si vale la pena construirlo.
 */
const R=require('path').join(__dirname,'../..')+'/',W=require(R+'lab/noches/mundo'),Q=require(R+'backend/model/quipu'),LB=require(R+'backend/model/lineaBase'),fs=require('fs'),D=(process.env.SALIDA||'/tmp')+'/';
const E={2016:['fp','ppk',{}],2021:['fp','perulibre',{}],2026:['8','10',{anterior:'r2_2021',a_ant:'fp',b_ant:'perulibre'}]},QS=[.5,.7,.8,.85,.88,.9,.92,.94,.96,.98,.99],out={};
for(const y in E){const[a,b,q]=E[y],X=W.leerMesas('r2_'+y),arm=W.armador(X,a,b),T=arm.final(),j=W.ordenReal(X),ab=W.ordenReal(X,'12a'),mod=Q.crear(LB.armarSegunda({primera:'r1_'+y,a,b,...q}));out[y]={T,L:[]};
for(let s=0;s<8;s++){const r=W.azar(9300+s),M=new Map(),de=(k,z)=>{if(!M.has(k))M.set(k,z*r.n());return M.get(k)},f=r.entre(.1,.6),B=s%2?ab:j,o=Float64Array.from(X.u,(u,i)=>B[i]+(s>1?.4*f*de('d'+u.slice(0,2),1)+.15*f*de(u,1)+.05*r.n():0));fs.writeFileSync(D+`o_${y}_${s}.f64`,Buffer.from(o.buffer));const est={};out[y].L.push(W.porOrden(o,[.05,.1,.2,.3,.4,...QS]).map(sel=>{const z=mod.proyectar(arm.corte(sel),est);return[z.m-T,z.sd]}).slice(5));}}
fs.writeFileSync(D+'q.json',JSON.stringify({QS,out}));console.log('ok');
