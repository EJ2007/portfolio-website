// Track geometry and the ideal speed around it. No graphics here, so it can be tested on its own.
import { ROWS } from "./track-data.js";
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, t) => a + (b - a) * t;

/* Car: rough figures for a modern F1 car in low-downforce trim */
export const SPECS = {
  // Formula SAE limits power to 80 kW. Mass and grip are estimates; lift and drag are the figures the team published for MFE 1.5.
  mfe: {
    mass: 262,
    power: 80e3,
    eff: 0.92,
    ClA: 3.3,
    CdA: 1.1,
    mu: 1.62,
    trac: 0.88,
    vmax: 46,
    kMax: 0.24,
    half: 0.74,
    len: 2.95,
    wall: 0.8,
  },
  f1: {
    mass: 800,
    power: 640e3,
    eff: 1,
    ClA: 3.4,
    CdA: 1.12,
    mu: 1.68,
    trac: 0.62,
    vmax: 98,
    kMax: 0.115,
    half: 0.98,
    len: 5.4,
    wall: 1.05,
  },
};
export const CAR = { rho: 1.225, g: 9.81, ...SPECS.f1 };
export const load = (v) => CAR.g + (0.5 * CAR.rho * CAR.ClA * v * v) / CAR.mass; // vertical load per kg
export const gripA = (v) => CAR.mu * load(v); // most acceleration the tyres allow
export const dragA = (v) => (0.5 * CAR.rho * CAR.CdA * v * v) / CAR.mass + 0.12;
export const engineA = (v) =>
  Math.min((CAR.power * CAR.eff) / Math.max(v, 6) / CAR.mass, CAR.trac * gripA(v)) *
  clamp((CAR.vmax + 1.5 - v) / 3, 0, 1);

/* Centreline: Catmull-Rom through the survey points, then one sample per metre.
   x is east, z is south, right-hand side is positive d. */
const n0 = ROWS.length / 5,
  at = (i, k) => ROWS[(((i % n0) + n0) % n0) * 5 + k] / 10;
const cr = (i, t, k) => {
  const a = at(i - 1, k),
    b = at(i, k),
    c = at(i + 1, k),
    d = at(i + 2, k);
  return (
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t)
  );
};
const fine = [];
for (let i = 0; i < n0; i++)
  for (let j = 0; j < 20; j++) fine.push([cr(i, j / 20, 0), -cr(i, j / 20, 1), i + j / 20]);
const cum = [0];
for (let i = 1; i <= fine.length; i++) {
  const a = fine[i - 1],
    b = fine[i % fine.length];
  cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
export const LEN = cum.at(-1),
  N = Math.round(LEN),
  DS = LEN / N;
const arr = () => new Float32Array(N);
export const X = arr(),
  Z = arr(),
  TX = arr(),
  TZ = arr(),
  K = arr(),
  WR = arr(),
  WL = arr(),
  RL = arr(),
  BR = arr(),
  BL = arr(),
  KR = arr(),
  KL = arr(),
  VREF = arr();
const w = (i) => ((i % N) + N) % N;
{
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * DS;
    while (cum[j + 1] < s) j++;
    const t = (s - cum[j]) / (cum[j + 1] - cum[j]),
      a = fine[j],
      b = fine[(j + 1) % fine.length];
    X[i] = lerp(a[0], b[0], t);
    Z[i] = lerp(a[1], b[1], t);
    const u = a[2] + t * 0.05,
      q = Math.floor(u),
      f = u - q;
    WR[i] = lerp(at(q, 2), at(q + 1, 2), f);
    WL[i] = lerp(at(q, 3), at(q + 1, 3), f);
    RL[i] = lerp(at(q, 4), at(q + 1, 4), f);
  }
}
function smooth(a, r, pass = 2) {
  for (let p = 0; p < pass; p++) {
    const o = a.slice();
    let s = 0;
    for (let i = -r; i <= r; i++) s += o[w(i)];
    for (let i = 0; i < N; i++) {
      a[i] = s / (2 * r + 1);
      s += o[w(i + r + 1)] - o[w(i - r)];
    }
  }
}
smooth(X, 3);
smooth(Z, 3);
smooth(WR, 8);
smooth(WL, 8);
smooth(RL, 5);
for (let i = 0; i < N; i++) {
  const a = w(i - 1),
    b = w(i + 1),
    x = X[b] - X[a],
    z = Z[b] - Z[a],
    l = Math.hypot(x, z);
  TX[i] = x / l;
  TZ[i] = z / l;
}
for (let i = 0; i < N; i++) {
  const a = w(i - 3),
    b = w(i + 3);
  K[i] = (TX[a] * TZ[b] - TZ[a] * TX[b]) / (6 * DS);
} // positive turns right
smooth(K, 3);

/** Look up any per-metre array at distance s */
export const get = (a, s) => {
  s = (((s / DS) % N) + N) % N;
  const i = s | 0,
    t = s - i;
  return a[i] * (1 - t) + a[(i + 1) % N] * t;
};
/** World position at distance s, offset d to the right */
export function place(s, d = 0, o = {}) {
  const tx = get(TX, s),
    tz = get(TZ, s),
    l = Math.hypot(tx, tz);
  o.tx = tx / l;
  o.tz = tz / l;
  o.x = get(X, s) - o.tz * d;
  o.z = get(Z, s) + o.tx * d;
  return o;
}
/** Nearest track distance to a point, searching around a known one */
export function locate(x, z, hint, span = 40) {
  let b = 0,
    m = 1e9;
  const c = Math.round(hint / DS),
    r = span < 0 ? N / 2 : span;
  for (let i = (c - r) | 0; i <= c + r; i++) {
    const k = w(i),
      q = (x - X[k]) ** 2 + (z - Z[k]) ** 2;
    if (q < m) {
      m = q;
      b = k;
    }
  }
  const e = (x - X[b]) * TX[b] + (z - Z[b]) * TZ[b],
    s = (((b * DS + e) % LEN) + LEN) % LEN;
  return { s, d: -(x - X[b]) * TZ[b] + (z - Z[b]) * TX[b], i: b };
}

/* Barriers: street-circuit tight, with more room on the outside of the corners */
{
  const spread = (f, r) => {
    const o = arr();
    for (let i = 0; i < N; i++) {
      let m = 0;
      for (let j = -r; j <= r; j += 2) m = Math.max(m, f(w(i + j)));
      o[i] = m;
    }
    return o;
  };
  const outL = spread((i) => clamp((K[i] - 0.011) / 0.02, 0, 1), 34),
    outR = spread((i) => clamp((-K[i] - 0.011) / 0.02, 0, 1), 34);
  for (let i = 0; i < N; i++) {
    BR[i] = 3.2 + 9 * outR[i];
    BL[i] = 3.2 + 9 * outL[i];
  }
  // the last corner exits right beside its famous wall
  for (let s = 3975; s < 4090; s++) {
    const i = w(Math.round(s / DS));
    BR[i] = lerp(BR[i], 1.3, clamp((s - 3975) / 25, 0, 1) * clamp((4090 - s) / 40, 0, 1));
  }
  smooth(BR, 9);
  smooth(BL, 9);
  for (let i = 0; i < N; i++)
    for (let j = -14; j <= 14; j++) {
      const k = K[w(i + j)];
      if (k > 0.004) BR[i] = Math.min(BR[i], Math.max(0.9, 0.8 / k - WR[i]));
      if (k < -0.004) BL[i] = Math.min(BL[i], Math.max(0.9, 0.8 / -k - WL[i]));
    }
  smooth(BR, 5);
  smooth(BL, 5);
  const kr = spread((i) => (K[i] > 0.0085 ? 1 : 0), 6),
    kl = spread((i) => (K[i] < -0.0085 ? 1 : 0), 6);
  for (let i = 0; i < N; i++) {
    KR[i] = Math.max(kr[i], kl[w(i - 22)] * 0.99);
    KL[i] = Math.max(kl[i], kr[w(i - 22)] * 0.99);
  }
}

/* Ideal speed on the racing line: corner limit, then braking backwards, then power forwards */
export let LAP = 0;
export function tune(spec) {
  Object.assign(CAR, spec);
  LAP = 0;
  const px = arr(),
    pz = arr(),
    k = arr(),
    ds = arr();
  for (let i = 0; i < N; i++) {
    px[i] = X[i] - TZ[i] * RL[i];
    pz[i] = Z[i] + TX[i] * RL[i];
  }
  for (let i = 0; i < N; i++) ds[i] = Math.hypot(px[w(i + 1)] - px[i], pz[w(i + 1)] - pz[i]);
  for (let i = 0; i < N; i++) {
    const a = w(i - 6),
      b = w(i + 6),
      ax = px[i] - px[a],
      az = pz[i] - pz[a],
      bx = px[b] - px[i],
      bz = pz[b] - pz[i];
    k[i] =
      (2 * (ax * bz - az * bx)) /
      (Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(ax + bx, az + bz));
  }
  smooth(k, 4);
  for (let i = 0; i < N; i++) {
    const c = Math.abs(k[i]) / CAR.mu - (0.5 * CAR.rho * CAR.ClA) / CAR.mass;
    VREF[i] = c > 0 ? Math.min(CAR.vmax, Math.sqrt(CAR.g / c)) : CAR.vmax;
  }
  const spare = (v, i) => Math.sqrt(Math.max(0, 1 - ((v * v * Math.abs(k[i])) / gripA(v)) ** 2));
  for (let q = 0; q < 2; q++)
    for (let i = N - 1; i >= 0; i--) {
      const v = VREF[w(i + 1)];
      VREF[i] = Math.min(
        VREF[i],
        Math.sqrt(v * v + 2 * ds[i] * (gripA(v) * 0.92 * spare(v, i) + dragA(v))),
      );
    }
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < N; i++) {
      const j = w(i + 1),
        v = VREF[i];
      VREF[j] = Math.min(
        VREF[j],
        Math.sqrt(
          Math.max(
            9,
            v * v + 2 * ds[i] * (Math.min(engineA(v), gripA(v) * spare(v, i)) - dragA(v)),
          ),
        ),
      );
    }
  for (let i = 0; i < N; i++) LAP += ds[i] / VREF[i];
}
tune(SPECS.f1);
