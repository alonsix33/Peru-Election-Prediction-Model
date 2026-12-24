"""Crea model/ con copias instrumentadas de los dos proyectores, para poder abrirlos por dentro. No toca producción."""
import os
A=os.path.dirname(os.path.abspath(__file__));R=os.path.join(A,'../../..');os.makedirs(A+'/model',exist_ok=True)
def parche(src,dst,cambios):
    s=open(os.path.join(R,src)).read()
    for a,b in cambios:assert s.count(a)==1,a[:60];s=s.replace(a,b)
    open(A+'/model/'+dst,'w').write(s)
parche('backend/model/historico/electionNightProjector.js','v2x.js',[
("path.join(__dirname, '..', '..', 'data', 'junio_2026')","path.join(__dirname, '../../../../backend/data/junio_2026')"),
("const remaining_vv = r1_vv * r2r1_scale * (1 - dept_pct_frac);","const remaining_vv = globalThis.__X?.vol ? globalThis.__X.vol[ubigeo.slice(0,2)] : r1_vv * r2r1_scale * (1 - dept_pct_frac);"),
("_da_sum_kf += remaining_vv * _clamp(r1.kf_r2_share + effective_shift, 0, 100);","const _X=globalThis.__X||{};let _rt=_clamp(r1.kf_r2_share + effective_shift, 0, 100);if(_X.obs&&deptShiftMap.has(ubigeo))_rt=r1.kf_r2_share+raw_shift;if(_X.real)_rt=_X.real[ubigeo.slice(0,2)];_da_sum_kf += remaining_vv * _rt;"),
("const zda_proj_kf_r2 = _clamp(ZDA_KF_R2_SHARE_R1 + national_shift, 0, 100);","const zda_proj_kf_r2 = globalThis.__X?.zda ? reg_proj_kf_r2 : _clamp(ZDA_KF_R2_SHARE_R1 + national_shift, 0, 100);"),
("  const R2_EXT_BILATERAL_EST =","  if(globalThis.__X?.ext)ext_proj_kf_r2=globalThis.__X.ext;\n  const R2_EXT_BILATERAL_EST =")])
parche('backend/model/quipu.js','v3x.js',[
("deptos, y, V };","deptos, y, V, _d: { mu, z, f: Float64Array.from(f), o: Float64Array.from(o), rho, G, ob, v, sr, L, td, phi2, R, partes: { varInfo, forma: (p.s_forma * forma) ** 2, rho: dot(lr, lr), stat: phi2 * (dot(lq, lq) + ve) } } };"),
("return { proyectar, limpiar, U, ref, params: p };","return { proyectar, limpiar, U, ref, params: p, filas, V0, cols: { cE, cR, cD, cP, m }, fwd };")])
