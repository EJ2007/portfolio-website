// Small 2D lattice-Boltzmann fluid solver (D2Q9, Smagorinsky subgrid model, rolling road).
class Fluid {
  constructor(W, H) {
    this.W = W; this.H = H; const n = W * H; this.f = Array.from({ length: 9 }, () => new Float32Array(n)); this.g = Array.from({ length: 9 }, () => new Float32Array(n));
    this.ux = new Float32Array(n); this.uy = new Float32Array(n); this.rho = new Float32Array(n).fill(1); this.solid = new Uint8Array(n); this.u0 = .09; this.nu = .006; this.drag = 0; this.lift = 0; this.reset();
  }
  reset() { for (let q = 0; q < 9; q++) this.f[q].fill(Fluid.eq(q, 1, this.u0, 0)); this.ux.fill(this.u0); this.uy.fill(0); this.rho.fill(1); this.drag = this.lift = 0 }
  static eq(q, r, x, y) { const e = 3 * (Fluid.cx[q] * x + Fluid.cy[q] * y); return Fluid.w[q] * r * (1 + e + e * e / 2 - 1.5 * (x * x + y * y)) }
  setSolid(s) { for (let i = 0; i < s.length; i++) if (this.solid[i] && !s[i]) for (let q = 0; q < 9; q++) this.f[q][i] = Fluid.eq(q, 1, 0, 0); this.solid.set(s) }
  step() { // the nine directions are written out by hand because the loop version is several times slower
    const { W, H, f, g, ux, uy, rho, solid, u0 } = this, t0 = .5 + 3 * this.nu; let Fx = 0, Fy = 0;
    const [f0, f1, f2, f3, f4, f5, f6, f7, f8] = f, [g0, g1, g2, g3, g4, g5, g6, g7, g8] = g;
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      if (solid[i]) { ux[i] = uy[i] = 0; continue }
      const p0 = f0[i]; let p1, p2, p3, p4, p5, p6, p7, p8;
      if (solid[i - 1]) { p1 = f3[i]; Fx -= 2 * p1 } else p1 = f1[i - 1];
      if (solid[i - W]) { p2 = f4[i]; Fy -= 2 * p2 } else p2 = f2[i - W];
      if (solid[i + 1]) { p3 = f1[i]; Fx += 2 * p3 } else p3 = f3[i + 1];
      if (solid[i + W]) { p4 = f2[i]; Fy += 2 * p4 } else p4 = f4[i + W];
      if (solid[i - 1 - W]) { p5 = f7[i]; Fx -= 2 * p5; Fy -= 2 * p5 } else p5 = f5[i - 1 - W];
      if (solid[i + 1 - W]) { p6 = f8[i]; Fx += 2 * p6; Fy -= 2 * p6 } else p6 = f6[i + 1 - W];
      if (solid[i + 1 + W]) { p7 = f5[i]; Fx += 2 * p7; Fy += 2 * p7 } else p7 = f7[i + 1 + W];
      if (solid[i - 1 + W]) { p8 = f6[i]; Fx -= 2 * p8; Fy += 2 * p8 } else p8 = f8[i - 1 + W];
      const r = p0 + p1 + p2 + p3 + p4 + p5 + p6 + p7 + p8; let a = (p1 - p3 + p5 - p6 - p7 + p8) / r, b = (p2 - p4 + p5 + p6 - p7 - p8) / r;
      const sp = a * a + b * b; if (sp > .06) { const k = Math.sqrt(.06 / sp); a *= k; b *= k }
      const a2 = 4.5 * a * a, b2 = 4.5 * b * b, c = 1 - 1.5 * (a * a + b * b), A = 3 * a, B = 3 * b, s = a + b, d = a - b, s2 = 4.5 * s * s, d2 = 4.5 * d * d, S = 3 * s, D = 3 * d, r9 = r / 9, r36 = r / 36;
      const e0 = r * 4 / 9 * c, e1 = r9 * (c + A + a2), e2 = r9 * (c + B + b2), e3 = r9 * (c - A + a2), e4 = r9 * (c - B + b2), e5 = r36 * (c + S + s2), e6 = r36 * (c - D + d2), e7 = r36 * (c - S + s2), e8 = r36 * (c + D + d2);
      const n5 = p5 - e5, n6 = p6 - e6, n7 = p7 - e7, n8 = p8 - e8, dg = n5 + n6 + n7 + n8, xx = p1 - e1 + p3 - e3 + dg, yy = p2 - e2 + p4 - e4 + dg, xy = n5 - n6 + n7 - n8;
      const om = 2 / (t0 + Math.sqrt(t0 * t0 + .7 * Math.sqrt(xx * xx + yy * yy + 2 * xy * xy) / r));
      g0[i] = p0 + (e0 - p0) * om; g1[i] = p1 + (e1 - p1) * om; g2[i] = p2 + (e2 - p2) * om; g3[i] = p3 + (e3 - p3) * om; g4[i] = p4 + (e4 - p4) * om; g5[i] = p5 - n5 * om; g6[i] = p6 - n6 * om; g7[i] = p7 - n7 * om; g8[i] = p8 - n8 * om;
      ux[i] = a; uy[i] = b; rho[i] = r;
    }
    for (let q = 0; q < 9; q++) { const G = g[q], e = Fluid.eq(q, 1, u0, 0); for (let x = 0; x < W; x++) { G[x] = e; G[(H - 1) * W + x] = e } for (let y = 1; y < H - 1; y++) { G[y * W] = e; G[y * W + W - 1] = G[y * W + W - 2] } }
    this.f = g; this.g = f; this.drag += (Fx - this.drag) * .0015; this.lift += (Fy - this.lift) * .0015; // +y is up here
  }
}
Fluid.cx = [0, 1, 0, -1, 0, 1, -1, -1, 1]; Fluid.cy = [0, 0, 1, 0, -1, 1, 1, -1, -1]; Fluid.w = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36]; Fluid.op = [0, 3, 4, 1, 2, 7, 8, 5, 6];
if (typeof module !== 'undefined') module.exports = Fluid;
