const {project}=require('../../backend/model/historico/electionNightProjector.js');const L=JSON.parse(require('fs').readFileSync(__dirname+'/data/twinfeed.json'));
const T=100*9223396/(9223396+9173755),A={};for(const s of L){const r=project(s).projected;(A[s.pct_actas]??=[]).push([r.kf_r2_share,r.ci_95.lo,r.ci_95.hi,r.prob_kf_win])}
const out=[];for(const p of Object.keys(A).map(Number).sort((a,b)=>a-b)){const x=A[p],m=i=>x.reduce((s,y)=>s+y[i],0)/x.length;out.push({P:p,proj:m(0),lo:m(1),hi:m(2),prob:m(3)});console.log(p,'proj',m(0).toFixed(2),'IC',m(1).toFixed(2),m(2).toFixed(2),'prob',m(3).toFixed(0),'err',(m(0)-T).toFixed(2),(T>=m(1)&&T<=m(2))?'':'FUERA')}
require('fs').writeFileSync(__dirname+'/data/cur.json',JSON.stringify(out))
