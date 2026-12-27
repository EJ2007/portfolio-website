// Builds the opening valley as plain lists of numbers: the land, its trees and
// grass, and a hanok or a log cabin. This takes a while, so it runs in
// build.worker.ts, away from the page. valley.ts does the drawing.

import { clamp, smooth, TAU } from "./maths";

export type Place = "kr" | "ca";

/** `points` holds several numbers per corner. `faces` joins corners up. */
export type Mesh = {
  points: Float32Array<ArrayBuffer>;
  faces: Uint32Array<ArrayBuffer>;
};

export type ValleyParts = {
  land: Mesh;
  house: Mesh;
  trees: Float32Array<ArrayBuffer>;
  grass: Float32Array<ArrayBuffer>;
  mist: Float32Array<ArrayBuffer>;
  specks: Float32Array<ArrayBuffer>;
};

type Height = (x: number, z: number) => number;
/** A bent sheet: gives the point at u, w, which both go from 0 to 1. */
type Sheet = (u: number, w: number) => number[];

const { PI, sin, cos, abs, floor, sqrt, hypot, min, max, random } = Math;

// Each part of a house has a number that picks its look in the house shader:
// 0 roof tiles, 1 paper wall, 2 wood, 3 stone, 4 snow, 5 logs, 6 clay, 7 door,
// 8 painted rafters, 9 edge of the eaves, 10 window.

// ---- Noise ----
const grid = new Float32Array(65536).map(() => random());
const at = (x: number, y: number) => grid[((y & 255) << 8) | (x & 255)];
const noise = (x: number, y: number) => {
  const i = floor(x);
  const j = floor(y);
  let u = x - i;
  let v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
    (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  );
};
/** Soft hills: several sizes of noise added up. */
const fbm = (x: number, y: number, n = 5) => {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y);
    x = x * 2.03 + 17;
    y = y * 2.03 + 9;
    a *= 0.5;
  }
  return s;
};
/** The same with sharp crests, for mountains. */
const ridged = (x: number, y: number, n = 5) => {
  let s = 0;
  let a = 0.55;
  let w = 1;
  for (let i = 0; i < n; i++) {
    const r = (1 - abs(2 * noise(x, y) - 1)) ** 2;
    s += a * r * w;
    w = min(1, r * 1.4);
    x = x * 2.07 + 31;
    y = y * 2.07 + 7;
    a *= 0.5;
  }
  return s;
};

// ---- The land ----
const GROUND = -0.77;
const FLOOR = -10;
const bend = (z: number) => 7 * sin(z * 0.045 + 0.4) - 2;
/** The hill the house stands on. */
const knoll = (x: number, z: number) =>
  GROUND -
  0.03 * max(0, z - 1.4) ** 1.35 -
  0.34 * max(0, -z - 1.7) ** 1.6 -
  0.085 * max(0, abs(x) - 2.3) ** 1.75 +
  0.16 * (fbm(x * 0.7 + 5, z * 0.7, 3) - 0.45) * smooth(1.5, 3, hypot(x, z));
const HEIGHT: Record<Place, Height> = {
  kr(x, z) {
    const s = abs(x - bend(z));
    const back = smooth(-1, -20, z);
    const side = smooth(2.5, 30, s);
    let y =
      FLOOR -
      0.5 +
      1.1 * fbm(x * 0.2, z * 0.2, 3) +
      side *
        back *
        (7.5 +
          10 * fbm(x * 0.055, z * 0.055 + 3) +
          5.5 * ridged(x * 0.07 + 9, z * 0.07));
    y +=
      smooth(-58, -100, z) *
      (2 + 23 * ridged(x * 0.017 + 4.2, z * 0.02 + 1)) *
      (0.55 + 0.45 * smooth(0, 40, s));
    return join(knoll(x, z), y);
  },
  ca(x, z) {
    const s = abs(x - bend(z) * 0.5 + 1);
    const back = smooth(-1, -20, z);
    const side = smooth(9, 36, s);
    let y =
      FLOOR -
      1.5 * smooth(17, 6, s) +
      0.8 * fbm(x * 0.2, z * 0.2, 3) +
      side *
        back *
        (5.5 +
          9 * fbm(x * 0.06, z * 0.06 + 8) +
          7 * ridged(x * 0.06 + 2, z * 0.06));
    y +=
      smooth(-62, -112, z) *
      (4 + 37 * ridged(x * 0.0165 + 7.7, z * 0.018 + 2.6)) *
      (0.4 + 0.6 * smooth(0, 55, s));
    return join(knoll(x, z), y);
  },
};
/** The higher of two heights, with a rounded join. */
function join(a: number, b: number) {
  const h = clamp(0.5 + (a - b) / 3);
  return b + (a - b) * h + 1.5 * h * (1 - h);
}
/** Where the path to the house runs. */
const pathAt = (z: number) => 0.5 + 0.55 * sin(z * 0.55 - 0.3) + 0.1 * z;

function buildLand(height: Height, small: boolean): Mesh {
  const NX = small ? 190 : 300;
  const NZ = small ? 170 : 250;
  const v = new Float32Array((NX + 1) * (NZ + 1) * 6);
  const idx = new Uint32Array(NX * NZ * 6);
  let k = 0;
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const d = 2 * 85 ** (j / NZ);
      const z = 16 - d;
      const x = ((2 * i) / NX - 1) * (0.85 * d + 6);
      v[k] = x;
      v[k + 1] = height(x, z);
      v[k + 2] = z;
      k += 6;
    }
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const p = (a: number, b: number) =>
        (clamp(b, 0, NZ) * (NX + 1) + clamp(a, 0, NX)) * 6;
      const l = p(i - 1, j);
      const r = p(i + 1, j);
      const n = p(i, j + 1);
      const f = p(i, j - 1);
      const o = p(i, j);
      const ax = v[r] - v[l];
      const ay = v[r + 1] - v[l + 1];
      const az = v[r + 2] - v[l + 2];
      const bx = v[n] - v[f];
      const by = v[n + 1] - v[f + 1];
      const bz = v[n + 2] - v[f + 2];
      const c = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const q = hypot(...c) * (c[1] < 0 ? -1 : 1);
      v[o + 3] = c[0] / q;
      v[o + 4] = c[1] / q;
      v[o + 5] = c[2] / q;
    }
  k = 0;
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i;
      const b = a + NX + 1;
      idx.set([a, a + 1, b, b, a + 1, b + 1], k);
      k += 6;
    }
  return { points: v, faces: idx };
}

// Trees: x, y, z, height, picture (0 to 5), shade. Nearest first.
function plantTrees(place: Place, height: Height, small: boolean): number[] {
  const out: number[][] = [];
  const want = small ? 5200 : 15000;
  for (let i = 0; i < want * 3 && out.length < want; i++) {
    const d = 12 * 9.5 ** (random() ** 0.8);
    const z = 13 - d;
    const x = (random() * 2 - 1) * (0.62 * d + 5);
    if (z > -5 && abs(x) < 7.5) continue;
    const y = height(x, z);
    const slope = abs(height(x + 0.4, z) - y) / 0.4;
    if (y < FLOOR + 0.55 || slope > 1.5) continue;
    const wood = fbm(x * 0.09 + 40, z * 0.09, 3);
    if (wood < (y < FLOOR + 1.6 ? 0.5 : 0.3)) continue;
    if (place === "ca" && y > 5 + 5 * wood) continue;
    if (y > 13) continue;
    out.push([
      x,
      y - 0.06,
      z,
      (0.85 + 0.75 * random()) * (place === "ca" ? 1.15 : 0.95),
      place === "ca"
        ? floor(random() * 2)
        : wood > 0.52
          ? 2 + floor(random() * 2)
          : 4 + floor(random() * 2),
      random(),
    ]);
  }
  const near =
    place === "ca"
      ? [
          [-3.3, -1.5, 3, 0],
          [-4.4, -0.4, 2.3, 1],
          [2.9, -2.1, 3.3, 1],
          [3.9, -1, 2.5, 0],
          [5.6, -0.3, 3.4, 0],
          [-6.3, -1.2, 3.7, 1],
          [7.5, -1.6, 3, 1],
          [-8.2, -0.2, 3.1, 0],
          [-2.1, -2.6, 2.2, 1],
        ]
      : [
          [-2.75, -1.6, 2.9, 2],
          [3.5, -1.9, 2.3, 3],
          [-5.4, -1.3, 2.7, 3],
          [5.9, -1, 3.1, 2],
          [-7.7, -0.6, 3, 4],
          [8, -1.8, 2.8, 5],
          [-4, -2.6, 1.9, 5],
          [4.8, -2.9, 1.9, 4],
        ];
  for (const [x, z, h, kind] of near)
    out.push([x, height(x, z) - 0.05, z, h, kind, 0.35 + random() * 0.3]);
  return out.sort((a, b) => b[2] - a[2]).flat();
}

function plantGrass(place: Place, height: Height, small: boolean): number[] {
  const out: number[][] = [];
  const want = (small ? 9000 : 26000) * (place === "ca" ? 0.035 : 1);
  for (let i = 0; i < want * 4 && out.length < want; i++) {
    const z = 8.5 - 11.5 * random() ** 0.8;
    const x = (random() * 2 - 1) * (4 + 0.3 * (9 - z));
    const q = x * cos(0.5) - z * sin(0.5);
    const w = x * sin(0.5) + z * cos(0.5);
    if (abs(q) < 1.12 && abs(w) < 0.86) continue;
    if (abs(x - pathAt(z)) < 0.34 && z > 0.3) continue;
    const clump = fbm(x * 1.6, z * 1.6 + 60, 3);
    if (clump < 0.26 + 0.26 * random()) continue;
    out.push([
      x,
      height(x, z) - 0.01,
      z,
      (0.05 + 0.23 * random() * clump * clump * 3) * (place === "ca" ? 1.3 : 1),
      random() * TAU,
      random(),
    ]);
  }
  return out.flat();
}

// ---- The house ----
// Same curves as the triangle hanok in shapes.ts.
function builder() {
  const v: number[] = [];
  const idx: number[] = [];
  const sub = (a: number[], b: number[]) => a.map((c, i) => c - b[i]);
  const plane = (
    nu: number,
    nw: number,
    f: Sheet,
    mat: number,
    uv: Sheet = (u, w) => [u, w],
  ) => {
    const base = v.length / 9;
    const e = 0.002;
    for (let j = 0; j <= nw; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const w = j / nw;
        const a = sub(f(u + e, w), f(u - e, w));
        const b = sub(f(u, w + e), f(u, w - e));
        const n = [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ];
        const l = hypot(...n) || 1;
        v.push(...f(u, w), ...n.map((c) => c / l), ...uv(u, w), mat);
      }
    for (let j = 0; j < nw; j++)
      for (let i = 0; i < nu; i++) {
        const p = base + j * (nu + 1) + i;
        const q = p + nu + 1;
        idx.push(p, p + 1, q, q, p + 1, q + 1);
      }
  };
  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: number,
  ) => {
    const X = (u: number) => x0 + (x1 - x0) * u;
    const Y = (u: number) => y0 + (y1 - y0) * u;
    const Z = (u: number) => z0 + (z1 - z0) * u;
    for (const s of [0, 1]) {
      plane(
        1,
        1,
        (u, w) => [X(u), Y(w), Z(s)],
        mat,
        (u, w) => [X(u) * 8, Y(w) * 8],
      );
      plane(
        1,
        1,
        (u, w) => [X(s), Y(w), Z(u)],
        mat,
        (u, w) => [Z(u) * 8, Y(w) * 8],
      );
      plane(
        1,
        1,
        (u, w) => [X(u), Y(s), Z(w)],
        mat,
        (u, w) => [X(u) * 8, Z(w) * 8],
      );
    }
  };
  const tube = (
    n: number,
    f: (u: number) => number[],
    r: number,
    mat: number,
    tall = 1,
  ) =>
    plane(
      n,
      7,
      (u, w) => {
        const [x, y, z] = f(u);
        const a = w * TAU;
        const t = sub(f(u + 0.01), f(u - 0.01));
        const l = hypot(t[0], t[2]) || 1;
        return [
          x + (cos(a) * r * -t[2]) / l,
          y + sin(a) * r * tall,
          z + (cos(a) * r * t[0]) / l,
        ];
      },
      mat,
    );
  return {
    v,
    idx,
    plane,
    box,
    tube,
    /** Turns everything so far, and hands it over. */ turn(a: number): Mesh {
      const c = cos(a);
      const s = sin(a);
      for (let i = 0; i < v.length; i += 9)
        for (const o of [0, 3]) {
          const x = v[i + o];
          const z = v[i + o + 2];
          v[i + o] = x * c + z * s;
          v[i + o + 2] = -x * s + z * c;
        }
      return { points: new Float32Array(v), faces: new Uint32Array(idx) };
    },
  };
}
const HOUSE: Record<Place, () => Mesh> = {
  kr() {
    const m = builder();
    const X = (v: number) =>
      v < 0.42
        ? 0.62 + 0.1 * v
        : 0.662 + 0.56 * max(0, (v - 0.42) / 0.58) ** 1.15;
    const Z = (v: number) => 0.86 * v;
    const Y = (v: number) => 0.06 + 0.62 * max(0, 1 - v) ** 1.6;
    const up = (v: number, k: number) => 0.2 * v * v * abs(k) ** 3.2;
    const rib = 0.058;
    for (const f of [1, -1]) {
      m.plane(
        40,
        16,
        (u, v) => [(2 * u - 1) * X(v), Y(v) + up(v, 2 * u - 1), f * Z(v)],
        0,
        (u, v) => [((2 * u - 1) * X(v)) / rib, v * 16],
      );
      m.plane(
        26,
        12,
        (u, w) => {
          const v = 0.42 + 0.58 * w;
          return [f * X(v), Y(v) + up(v, 2 * u - 1), (2 * u - 1) * Z(v)];
        },
        0,
        (u, w) => [((2 * u - 1) * Z(0.42 + 0.58 * w)) / rib, w * 10],
      );
      m.plane(
        12,
        6,
        (u, w) => [
          f * (X(0.36) - 0.02),
          Y(0.42) + (Y(0.42 * abs(2 * u - 1)) - Y(0.42)) * w,
          (2 * u - 1) * Z(0.42),
        ],
        2,
      );
      // The edge of the eaves, and the painted rafters below it.
      m.plane(
        40,
        1,
        (u, w) => {
          const k = 2 * u - 1;
          return [k * X(1), Y(1) + up(1, k) - 0.05 * w, f * Z(1)];
        },
        9,
        (u, w) => [((2 * u - 1) * X(1)) / rib, w],
      );
      m.plane(
        26,
        1,
        (u, w) => {
          const k = 2 * u - 1;
          return [f * X(1), Y(1) + up(1, k) - 0.05 * w, k * Z(1)];
        },
        9,
        (u, w) => [((2 * u - 1) * Z(1)) / rib, w],
      );
      m.plane(
        40,
        2,
        (u, w) => {
          const k = 2 * u - 1;
          return [
            k * (X(1) - 0.38 * w) * 0.995,
            Y(1) + up(1, k) * (1 - w) - 0.05 + 0.03 * w,
            f * (Z(1) - 0.36 * w) * 0.995,
          ];
        },
        8,
        (u, w) => [((2 * u - 1) * X(1)) / 0.075, w],
      );
      m.plane(
        26,
        2,
        (u, w) => {
          const k = 2 * u - 1;
          return [
            f * (X(1) - 0.38 * w) * 0.995,
            Y(1) + up(1, k) * (1 - w) - 0.05 + 0.03 * w,
            k * (Z(1) - 0.36 * w) * 0.995,
          ];
        },
        8,
        (u, w) => [((2 * u - 1) * Z(1)) / 0.075, w],
      );
      for (const g of [1, -1]) {
        m.tube(
          14,
          (u) => {
            const v = 0.42 + 0.56 * u;
            return [f * X(v), Y(v) + up(v, 1) + 0.022, g * Z(v)];
          },
          0.026,
          7,
          1.5,
        );
        m.tube(
          8,
          (u) => {
            const v = 0.4 * u + 0.02;
            return [f * (X(v) - 0.02), Y(v) + 0.022, g * Z(v)];
          },
          0.026,
          7,
          1.5,
        );
      }
      m.plane(
        1,
        1,
        (u, w) => [(2 * u - 1) * 0.84, -0.6 + 0.7 * w, f * 0.5],
        1,
        (u, w) => [u * 5, w],
      );
      m.plane(
        1,
        1,
        (u, w) => [f * 0.84, -0.6 + 0.7 * w, (2 * u - 1) * 0.5],
        1,
        (u, w) => [u * 3, w],
      );
      for (let i = 0; i < 6; i++)
        m.tube(
          1,
          (u) => [-0.84 + 0.336 * i, -0.6 + 0.7 * u, f * 0.5],
          0.024,
          2,
        );
    }
    for (let i = 0; i < 6; i++)
      m.box(-0.862 + 0.336 * i, -0.818 + 0.336 * i, -0.6, 0.1, 0.49, 0.535, 2);
    m.tube(
      26,
      (u) => {
        const k = 2 * u - 1;
        return [k * 0.655, Y(0) + 0.035 + 0.1 * abs(k) ** 3, 0];
      },
      0.032,
      7,
      2.1,
    );
    m.box(-0.8, 0.8, -0.62, -0.585, 0.5, 0.7, 2);
    m.box(-1.02, 1.02, GROUND - 0.3, -0.62, -0.68, 0.78, 3);
    m.box(-0.3, 0.3, GROUND - 0.3, -0.69, 0.78, 0.95, 3);
    const out = m.turn(-0.5);
    const jars = builder();
    // Onggi: the big clay jars that stand outside many Korean homes.
    for (const [x, z, r, h] of [
      [1.62, 0.12, 0.125, 0.36],
      [1.9, -0.12, 0.11, 0.32],
      [1.82, 0.4, 0.1, 0.26],
      [2.1, 0.16, 0.09, 0.22],
      [1.6, 0.56, 0.075, 0.17],
    ]) {
      const y = GROUND - 0.02;
      jars.plane(
        18,
        14,
        (u, w) => {
          const a = u * TAU;
          const q =
            w < 0.8
              ? r * (0.6 + 0.42 * sin((w / 0.8) ** 0.75 * PI * 0.86))
              : w < 0.86
                ? r * 0.8
                : r * 0.84 * sqrt(max(0, 1 - ((w - 0.86) / 0.14) ** 2));
          return [x + q * cos(a), y + h * w, z + q * sin(a)];
        },
        6,
      );
    }
    return merge(out, jars.turn(0));
  },
  ca() {
    const m = builder();
    const peak = 0.66;
    const eave = -0.1;
    const deep = 0.66;
    const wide = 0.98;
    for (const f of [1, -1]) {
      m.plane(
        1,
        1,
        (u, w) => [(2 * u - 1) * 0.82, -0.72 + 0.72 * w, f * 0.5],
        5,
        (u, w) => [u * 8.2, w * 8],
      );
      m.plane(
        8,
        8,
        (u, w) => [
          f * 0.82,
          -0.72 + (0.72 + 0.56 * (1 - abs(2 * u - 1))) * w,
          (2 * u - 1) * 0.5,
        ],
        5,
        (u, w) => [u * 5, (0.72 + 0.56 * (1 - abs(2 * u - 1))) * w * 11],
      );
      // The roof carries a thick, soft layer of snow.
      m.plane(
        20,
        12,
        (u, w) => {
          const k = 2 * u - 1;
          const puff =
            0.11 * (1 - k ** 10) * (1 - (2 * w - 1) ** 12) +
            0.02 * sin(u * 23) * sin(w * PI);
          return [
            k * wide,
            peak + (eave - peak) * w + puff,
            f * deep * w * (1 + 0.04 * sin(u * 17 + f)),
          ];
        },
        4,
      );
      m.plane(
        20,
        1,
        (u, w) => [
          (2 * u - 1) * wide,
          eave + 0.012 - 0.055 * w,
          f * deep * 1.005,
        ],
        4,
      );
      m.plane(
        1,
        1,
        (u, w) => [
          (2 * u - 1) * wide * 0.99,
          peak - 0.03 + (eave - peak) * w,
          f * deep * w * 0.99,
        ],
        2,
      );
      for (const g of [1, -1])
        m.tube(
          1,
          (u) => [f * wide, peak - 0.015 + (eave - peak) * u, g * deep * u],
          0.025,
          2,
        );
    }
    for (const x of [-0.46, 0.46]) {
      m.box(x - 0.19, x + 0.19, -0.44, -0.14, 0.5, 0.52, 2);
      m.plane(
        1,
        1,
        (u, w) => [x - 0.16 + 0.32 * u, -0.41 + 0.24 * w, 0.525],
        10,
      );
      m.box(x - 0.2, x + 0.2, -0.46, -0.43, 0.5, 0.57, 4);
    }
    m.box(-0.13, 0.13, -0.72, -0.16, 0.5, 0.525, 7);
    m.box(-0.95, 0.95, -0.76, -0.7, 0.4, 0.92, 2);
    for (const x of [-0.9, 0.9])
      m.box(x - 0.025, x + 0.025, -0.72, -0.1, 0.86, 0.91, 2);
    m.plane(
      16,
      4,
      (u, w) => [
        (2 * u - 1) * 0.97,
        -0.02 - 0.1 * w + 0.05 * (1 - (2 * w - 1) ** 4),
        0.5 + 0.47 * w,
      ],
      4,
    );
    m.plane(
      1,
      1,
      (u, w) => [(2 * u - 1) * 0.96, -0.03 - 0.1 * w, 0.5 + 0.46 * w],
      2,
    );
    m.box(0.42, 0.62, 0.1, 0.82, -0.36, -0.16, 3);
    m.box(0.405, 0.635, 0.81, 0.88, -0.375, -0.145, 4);
    m.box(-0.86, 0.86, GROUND - 0.3, -0.7, -0.54, 0.5, 3);
    return m.turn(-0.5);
  },
};
function merge(a: Mesh, b: Mesh): Mesh {
  const points = new Float32Array(a.points.length + b.points.length);
  const faces = new Uint32Array(a.faces.length + b.faces.length);
  points.set(a.points);
  points.set(b.points, a.points.length);
  faces.set(a.faces);
  faces.set(
    b.faces.map((i) => i + a.points.length / 9),
    a.faces.length,
  );
  return { points, faces };
}

// ---- Tree pictures ----
// Six trees painted once with thousands of strokes. Red holds the light,
// green holds the snow and blue holds the trunk.
export function paintTrees(): ImageData {
  const S = 512;
  const c = new OffscreenCanvas(S * 3, S * 2);
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("No 2D canvas");
  const r = (a: number, b: number) => a + (b - a) * random();
  const stroke = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    w: number,
    l: number,
    snow = 0,
    wood = 0,
  ) => {
    g.strokeStyle = `rgb(${l * 255},${snow * 255},${wood * 255})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, min(y0, y1) + abs(y1 - y0) * 0.2, x1, y1);
    g.stroke();
  };
  g.lineCap = "round";
  const cell = (i: number) => {
    g.save();
    g.beginPath();
    g.rect((i % 3) * S, floor(i / 3) * S, S, S);
    g.clip();
    g.translate((i % 3) * S + S / 2, floor(i / 3) * S);
  };
  for (const i of [0, 1]) {
    cell(i);
    const wide = i ? 118 : 146;
    stroke(0, 20, 0, S, 7, 0.2, 0, 1);
    for (let k = 0; k < 2300; k++) {
      const t = (k / 2300) ** 0.8;
      const tier = 0.74 + 0.26 * (1 - ((t * 15) % 1)) + r(-0.08, 0.08);
      const y = 12 + t * 474;
      const w = (5 + wide * t) * tier * r(0.45, 1);
      const s = random() < 0.5 ? -1 : 1;
      const x0 = s * w * r(0, 0.62);
      stroke(
        x0,
        y,
        s * w,
        y + 8 + w * 0.24 * r(0.6, 1.3),
        r(1.2, 3.6),
        clamp(
          0.2 + 0.45 * random() + 0.16 * s * -1 - (1 - abs(x0) / (w + 1)) * 0.1,
        ),
      );
      if (random() < 0.3)
        stroke(
          x0 * 1.1,
          y - 3,
          s * w * 0.96,
          y + 4 + w * 0.22,
          r(1.5, 4.5),
          r(0.75, 1),
          1,
        );
    }
    g.restore();
  }
  // Korean red pine: a bent trunk with flat, cloud-shaped crowns.
  for (const i of [2, 3]) {
    cell(i);
    const b = i === 2 ? 1 : -1;
    const trunk = (t: number) => [
      b * (34 * sin(t * 3.4) - 46 * t),
      S - t * 400,
    ];
    for (let t = 0; t < 0.96; t += 0.012) {
      const [x, y] = trunk(t);
      const [p, q] = trunk(t + 0.014);
      stroke(x, y, p, q, 17 * (1 - t * 0.72), 0.34 + 0.14 * sin(t * 90), 0, 1);
    }
    const tufts = Array.from({ length: 19 }, (_, k) => {
      const t = 0.5 + 0.5 * (k / 18) ** 0.8;
      const side = k % 2 ? 1 : -1;
      const reach = (k > 15 ? 34 : 150) * (1.22 - t * 0.72);
      return [
        t,
        side * r(0.25, 1) * reach,
        r(-34, 6),
        r(38, 66) * (1.25 - t * 0.3),
      ];
    }).sort((a, b) => a[2] - b[2]);
    for (const [t, dx, dy, w] of tufts) {
      const [x, y] = trunk(t * 0.97);
      const X = clamp(x + dx, -176, 176);
      const Y = max(46, y + dy);
      const h = w * 0.5;
      stroke(x, y + 14, X, Y + h * 0.4, 4.5 * (1.3 - t), 0.26, 0, 1);
      for (let k = 0; k < 520; k++) {
        const a = r(0, TAU);
        const q = sqrt(random()) * (0.82 + 0.18 * sin(a * 5 + t * 40));
        const px = X + cos(a) * q * w;
        const py = Y + sin(a) * q * h * (sin(a) > 0 ? 0.5 : 1);
        const l = clamp(
          0.33 - ((py - Y) / h) * 0.27 + r(-0.15, 0.17) - ((px - X) / w) * 0.1,
        );
        const out = (px - X) / w;
        stroke(
          px,
          py + 3,
          px + out * 9 + r(-4, 4),
          py - r(3, 11),
          r(1, 2.1),
          l,
        );
      }
    }
    g.restore();
  }
  for (const i of [4, 5]) {
    cell(i);
    stroke(0, S, 6, 250, 15, 0.28, 0, 1);
    const blobs = Array.from({ length: 24 }, () => {
      const a = r(0, TAU);
      const q = sqrt(random());
      return [cos(a) * q * 104, 205 + sin(a) * q * 128, r(34, 66)];
    });
    for (const [x, y, q] of blobs)
      stroke(0, 400, x * 0.7, y + q * 0.4, 5, 0.26, 0, 1);
    for (let k = 0; k < 9000; k++) {
      const [x, y, q] = blobs[k % 24];
      const a = r(0, TAU);
      const d = sqrt(random()) * q;
      const px = x + cos(a) * d;
      const py = y + sin(a) * d * 0.85;
      g.fillStyle = `rgb(${255 * clamp(0.44 - ((sin(a) * d) / q) * 0.3 - ((cos(a) * d) / q) * 0.12 + r(-0.18, 0.18))},0,0)`;
      g.beginPath();
      g.ellipse(px, py, r(1.6, 4), r(1.3, 3), r(0, 3), 0, TAU);
      g.fill();
    }
    g.restore();
  }
  return g.getImageData(0, 0, c.width, c.height);
}

/** Everything in one valley. `small` is for phones. */
export function buildValley(place: Place, small: boolean): ValleyParts {
  const height = HEIGHT[place];
  const mist: number[] = [];
  const winter = place === "ca";
  for (const [i, z] of [-88, -66, -50, -38, -28, -20, -13].entries()) {
    const d = 11 - z;
    mist.push(
      0,
      FLOOR + 3.4 + (i % 3) * 0.9 + d * 0.02,
      z,
      d * 1.5 + 12,
      9 + d * 0.06,
      i * 0.37 + 0.1,
    );
  }
  // Snowflakes in Canada, fireflies in Korea.
  const specks = Array.from(
    { length: winter ? (small ? 260 : 620) : 46 },
    () =>
      winter
        ? [(random() * 2 - 1) * 9, random() * 7, 9 - random() * 15, random()]
        : [
            (random() * 2 - 1) * 4.5,
            -0.6 + random() * 0.8,
            4 - random() * 6,
            random(),
          ],
  ).flat();
  return {
    land: buildLand(height, small),
    house: HOUSE[place](),
    trees: new Float32Array(plantTrees(place, height, small)),
    grass: new Float32Array(plantGrass(place, height, small)),
    mist: new Float32Array(mist),
    specks: new Float32Array(specks),
  };
}

export const GRAIN_SIZE = 256;
/** Noise that repeats without a seam. Red and green are soft, blue is finer, alpha is dust. */
export function paintGrain(): Uint8Array<ArrayBuffer> {
  const N = GRAIN_SIZE;
  const data = new Uint8Array(N * N * 4);
  const tile = (x: number, y: number, from: number, seed: number) => {
    let s = 0;
    let a = 0.5;
    let total = 0;
    for (let f = from; f <= 128; f *= 2) {
      const u = (x * f) / N;
      const v = (y * f) / N;
      const i = floor(u);
      const j = floor(v);
      const e = u - i;
      const g = v - j;
      const k = e * e * (3 - 2 * e);
      const l = g * g * (3 - 2 * g);
      const q = (m: number, n: number) =>
        at((m % f) + seed, (n % f) + seed * 3);
      s +=
        a *
        ((q(i, j) * (1 - k) + q(i + 1, j) * k) * (1 - l) +
          (q(i, j + 1) * (1 - k) + q(i + 1, j + 1) * k) * l);
      total += a;
      a *= 0.55;
    }
    return clamp((s / total - 0.5) * 1.7 + 0.5);
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      data.set(
        [
          tile(x, y, 4, 3) * 255,
          tile(x, y, 4, 61) * 255,
          tile(x, y, 32, 97) * 255,
          random() * 255,
        ],
        (y * N + x) * 4,
      );
  return data;
}
