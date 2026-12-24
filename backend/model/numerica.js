'use strict';
/** Valores y vectores propios de una matriz simétrica chica (Jacobi). */
function propios(M) {
  const n = M.length, A = M.map(f => f.slice()), V = M.map((_, i) => M.map((_, j) => +(i === j)));
  for (let k = 0; k < 60; k++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) off += A[i][j] ** 2; if (off < 1e-18) break;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j]) < 1e-15) continue;
      const t0 = (A[j][j] - A[i][i]) / (2 * A[i][j]), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.sqrt(t0 * t0 + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let q = 0; q < n; q++) { const x = A[q][i], y = A[q][j]; A[q][i] = c * x - s * y; A[q][j] = s * x + c * y; }
      for (let q = 0; q < n; q++) { const x = A[i][q], y = A[j][q]; A[i][q] = c * x - s * y; A[j][q] = s * x + c * y; }
      for (let q = 0; q < n; q++) { const x = V[q][i], y = V[q][j]; V[q][i] = c * x - s * y; V[q][j] = s * x + c * y; }
    }
  }
  return A.map((f, i) => ({ l: f[i], v: V.map(r => r[i]) })).sort((x, y) => y.l - x.l);
}

/** Matriz de covarianza válida más cercana: quita valores propios negativos y conserva la diagonal. */
function covValida(S) {
  const n = S.length, sd = S.map((f, i) => Math.sqrt(f[i])), C = S.map((f, i) => f.map((x, j) => x / (sd[i] * sd[j]))), E = propios(C), R = C.map((_, i) => C.map((__, j) => E.reduce((s, e) => s + Math.max(e.l, 1e-3) * e.v[i] * e.v[j], 0)));
  return R.map((f, i) => f.map((x, j) => x / Math.sqrt(R[i][i] * R[j][j]) * sd[i] * sd[j]));
}
module.exports = { propios, covValida };
