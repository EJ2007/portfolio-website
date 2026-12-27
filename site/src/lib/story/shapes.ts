// The shapes the triangles make: a gate, a hanok, a hand and so on. Each one is
// worked out as a list of small pieces. It runs in build.worker.ts, away from
// the page, and field.ts draws the result.

import map from "../circuit.json";
import world from "../land.json";
import { LOGO_BALL, LOGO_LETTERS, TAEGEUK_RADIUS } from "../logo-shapes";
import { clamp, TAU, toRgb, type Vec3 } from "./maths";
import { isLight, PALETTES, type Colour, type SkyName } from "./skies";

export type ShapeName =
  | "closed"
  | "opened"
  | "korea"
  | "canada"
  | "hand"
  | "form"
  | "dumbbell"
  | "globe"
  | "ball"
  | "circuit"
  | "logo";

/** Numbers per triangle: place (3), size, facing (3), brightness, colour (3). */
export const STRIDE = 11;

/** Place x, y, z, the way it faces x, y, z, colour, size and brightness. */
type Piece = [
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  colour: Colour,
  size: number,
  glow: number,
];

/** A share of the triangles, and a function that turns two even numbers from 0 to 1 into one of them. */
type Part = [share: number, make: (u: number, v: number) => Piece];

/** How a shape sits. The angles are its resting place, and it sways around them. */
type Pose = {
  size: number;
  turn: number;
  tip: number;
  roll?: number;
  sway?: number;
  spin?: number;
  y?: number;
  middle?: boolean;
};

/** How far a shape reaches from its own middle, at every angle it sways to. */
type Reach = { x: number; y: number; width: number; height: number };

export type Shape = Pose & {
  triangles: Float32Array<ArrayBuffer>;
  reach: Reach;
};

type LonLat = [lon: number, lat: number];

const { PI, sin, cos, abs, round, floor, sqrt, hypot, min, max } = Math;

// Random numbers that come out the same every time, so shapes never change.
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const pick = <T extends Colour | number>(...list: T[]): T =>
  list[floor(rnd() * list.length)];

/** True while making shapes for a light sky. */
let light = false;

const RAFTERS: Colour[] = ["red", "green", "deep"];

const scale = (n: Vec3, by: number): Vec3 => [n[0] * by, n[1] * by, n[2] * by];

/** A flat list of x, z, x, z... becomes points. */
const pairs = (list: number[], by: number) =>
  Array.from({ length: list.length / 2 }, (_, i) => [
    list[i * 2] * by,
    list[i * 2 + 1] * by,
  ]);

// ---- Shapes ----
// A shape is a list of parts. Each part has a share of the particles and a
// function that turns two even numbers from 0 to 1 into one particle:
// [x, y, z, normal x, y, z, colour, size, brightness]
// Particles that face away from you are dimmed, which is what gives depth.
const line = (
  share: number,
  a: number[],
  b: number[],
  colour: Colour,
  size = 0.8,
  n: Vec3 = [0, 0, 0],
  loose = 0.012,
): Part => [
  share * 0.6,
  (u) => [
    a[0] + (b[0] - a[0]) * u + (rnd() - 0.5) * loose,
    a[1] + (b[1] - a[1]) * u + (rnd() - 0.5) * loose,
    a[2] + (b[2] - a[2]) * u + (rnd() - 0.5) * loose,
    ...n,
    colour,
    size,
    1,
  ],
];
const ball = (
  share: number,
  [x, y, z]: number[],
  r: number,
  paint: (...n: Vec3) => Colour,
  size = 0.9,
): Part => [
  share,
  (u, v) => {
    const a = u * TAU;
    const h = 1 - 2 * v;
    const k = sqrt(1 - h * h);
    const n: Vec3 = [k * cos(a), h, k * sin(a)];
    return [
      x + n[0] * r,
      y + n[1] * r,
      z + n[2] * r,
      ...n,
      paint(...n),
      size,
      1,
    ];
  },
];

// The taegeuk on a disc: which colour is at x, y (radius 1)?
function taegeuk(x: number, y: number): Colour {
  const t = 0.588;
  const a = x * cos(t) - y * sin(t);
  const b = x * sin(t) + y * cos(t);
  return (a < 0
    ? hypot(a + 0.5, b) < 0.5
    : !(hypot(a - 0.5, b) < 0.5) && b > 0) ||
    (a < 0 && b > 0)
    ? "red"
    : "blue";
}

/** The gate at the start, shut (0) or open (1). */
function gate(open: number): Part[] {
  const W = 0.78;
  const top = 0.82;
  const low = -0.95;
  const parts: Part[] = [];
  for (const s of [-1, 1]) {
    const turn = s * open * 1.32;
    const at = (d: number, y: number, out = 0): Vec3 => [
      s * W - s * d * cos(turn) + out * sin(turn),
      y,
      -d * abs(sin(turn)) + out * cos(turn),
    ];
    const n: Vec3 = [sin(turn), 0, cos(turn)];
    // Planks, with half of the taegeuk on each door.
    parts.push([
      3.4,
      (u, v) => {
        const d = W * u;
        const y = low + (top - low) * v;
        const r = 0.52;
        const x = s * (W - d);
        const inside = hypot(x, y + 0.06) < r;
        return [
          ...at(
            inside ? d : ((floor((d / W) * 6) + pick(0.04, 0.5, 0.96)) * W) / 6,
            y,
          ),
          ...n,
          inside
            ? taegeuk(x / r, (y + 0.06) / r)
            : pick("wood", "wood", "lamp"),
          inside ? 1.05 : 0.8,
          inside ? 1 : 0.65,
        ];
      },
    ]);
    for (const y of [low, -0.62, 0.62, top])
      parts.push([0.22, (u) => [...at(W * u, y, 0.02), ...n, "lamp", 0.8, 1]]);
    parts.push(
      line(
        0.5,
        [s * (W + 0.07), low - 0.05, 0],
        [s * (W + 0.07), top + 0.1, 0],
        "wood",
        1.1,
        [0, 0, 0],
        0.05,
      ),
    );
  }
  return [...parts, ...roof(0.62, 1.02, 1.15, 0.5, 2)];
}

// A tiled hanok roof: steep at the ridge, flat at the eaves, corners turned up.
function roof(
  s: number,
  y0: number,
  stretch: number,
  deep: number,
  weight: number,
): Part[] {
  const X = (v: number) =>
    (v < 0.42 ? 0.62 + 0.1 * v : 0.662 + 0.56 * ((v - 0.42) / 0.58) ** 1.15) *
    stretch *
    s;
  const Z = (v: number) => 0.86 * v * s * (deep + 0.5);
  const Y = (v: number) => y0 + 0.62 * (1 - v) ** 1.6 * s;
  const up = (v: number, k: number) => 0.2 * v * v * abs(k) ** 3.2 * s;
  const rib = 0.052 * s;
  const tile = () => pick("sky", "sky", "blue", "white", "deep");
  const parts: Part[] = [];
  for (const f of [1, -1]) {
    parts.push([
      4.2 * weight,
      (u, v) => {
        v = v ** 0.8;
        const x = round(((2 * u - 1) * X(v)) / rib) * rib;
        const k = x / X(v);
        return [
          x,
          Y(v) + up(v, k),
          f * Z(v),
          0,
          0.8,
          f * (0.35 + 0.9 * (1 - v)),
          tile(),
          0.92,
          1,
        ];
      },
    ]);
    parts.push([
      1.6 * weight,
      (u, v) => {
        v = 0.42 + 0.58 * v;
        const z = round(((2 * u - 1) * Z(v)) / rib) * rib;
        const k = z / Z(v);
        return [
          f * X(v),
          Y(v) + up(v, k),
          z,
          f * (0.4 + 0.7 * (1 - v)),
          0.8,
          0,
          tile(),
          0.92,
          1,
        ];
      },
    ]);
    // The eaves: a bright edge, with painted rafter ends below it.
    parts.push([
      0.36 * weight,
      (u) => {
        const k = 2 * u - 1;
        return [
          k * X(1),
          Y(1) + up(1, k) - 0.012,
          f * Z(1),
          0,
          0,
          0,
          pick("white", "lamp", "white"),
          1,
          1,
        ];
      },
    ]);
    parts.push([
      0.26 * weight,
      (u) => {
        const k = 2 * u - 1;
        return [
          f * X(1),
          Y(1) + up(1, k) - 0.012,
          k * Z(1),
          0,
          0,
          0,
          pick("white", "lamp"),
          1,
          1,
        ];
      },
    ]);
    parts.push([
      0.6 * weight,
      (u, v) => {
        const k = round((2 * u - 1) * 22) / 22;
        return [
          k * X(1) * 0.97,
          Y(1) + up(1, k) * 0.9 - 0.05 * s,
          f * Z(1) * (0.97 - 0.14 * v),
          0,
          -0.2,
          f,
          RAFTERS[abs(round(k * 22)) % 3],
          0.8,
          1,
        ];
      },
    ]);
    // The gable wall and the four ridges that run down to the corners.
    parts.push([
      0.22 * weight,
      (u, v) => {
        v = 0.42 * v ** 0.6;
        return [
          f * X(0.3),
          Y(0.42) + (Y(v) - Y(0.42)) * u,
          (rnd() * 2 - 1) * Z(v) * 0.9,
          f,
          0,
          0,
          pick("wood", "lamp"),
          0.7,
          0.8,
        ];
      },
    ]);
    for (const g of [1, -1])
      parts.push([
        0.11 * weight,
        (u) => [
          f * X(u),
          Y(u) + up(u, 1) + 0.03 * s,
          g * Z(u),
          0,
          0,
          0,
          "white",
          1,
          1,
        ],
      ]);
  }
  parts.push([
    0.32 * weight,
    (u, v) => {
      const k = 2 * u - 1;
      return [
        k * X(0) * 1.04,
        Y(0) + (0.03 + 0.05 * round(v) + 0.1 * abs(k) ** 3) * s,
        0,
        0,
        0,
        0,
        "white",
        1.05,
        1,
      ];
    },
  ]);
  return parts;
}

function hanok(day: boolean): Part[] {
  const parts: Part[] = [...roof(1, 0.06, 1, 0.5, 1)];
  const w = 0.84;
  const d = 0.5;
  const low = -0.6;
  const high = 0.1;
  const lit: Colour = light ? "lamp" : day ? "white" : "lamp";
  // Posts, and paper windows that are lit from inside after dark.
  for (const f of [1, -1]) {
    for (let i = 0; i < 6; i++)
      parts.push(
        line(
          0.13,
          [-w + w * 0.4 * i, low, f * d],
          [-w + w * 0.4 * i, high, f * d],
          "wood",
          0.95,
          [0, 0, f],
          0.035,
        ),
      );
    for (let i = 0; i < 4; i++)
      parts.push(
        line(
          0.11,
          [f * w, low, -d + (d * i * 2) / 3],
          [f * w, high, -d + (d * i * 2) / 3],
          "wood",
          0.95,
          [f, 0, 0],
          0.035,
        ),
      );
    parts.push([
      1.5,
      (u, v) => {
        const bay = floor(u * 5);
        const a = (u * 5) % 1;
        const across = rnd() < 0.5;
        return [
          -w + w * 0.4 * (bay + 0.14 + 0.72 * (across ? a : round(a * 4) / 4)),
          low + 0.1 + 0.42 * (across ? round(v * 5) / 5 : v),
          f * d,
          0,
          0,
          f,
          bay === 2 ? pick(lit, "red") : lit,
          0.68,
          1,
        ];
      },
    ]);
    parts.push([
      0.6,
      (u, v) => {
        const bay = floor(u * 3);
        const a = (u * 3) % 1;
        const across = rnd() < 0.5;
        return [
          f * w,
          low + 0.1 + 0.42 * (across ? round(v * 5) / 5 : v),
          -d +
            ((d * 2) / 3) *
              (bay + 0.14 + 0.72 * (across ? a : round(a * 4) / 4)),
          f,
          0,
          0,
          lit,
          0.68,
          1,
        ];
      },
    ]);
    parts.push(
      line(
        0.2,
        [-w, high, f * d],
        [w, high, f * d],
        "green",
        0.9,
        [0, 0, f],
        0.03,
      ),
      line(
        0.2,
        [-w, low, f * d],
        [w, low, f * d],
        "wood",
        0.9,
        [0, 0, f],
        0.03,
      ),
    );
    // The stone base.
    parts.push(
      [
        0.42,
        (u, v) => [
          (2 * u - 1) * 1.05,
          low - 0.02 - 0.055 * floor(v * 3),
          f * 0.7,
          0,
          0,
          f,
          pick("sky", "white", "deep"),
          0.8,
          0.8,
        ],
      ],
      [
        0.28,
        (u, v) => [
          f * 1.05,
          low - 0.02 - 0.055 * floor(v * 3),
          (2 * u - 1) * 0.7,
          f,
          0,
          0,
          pick("sky", "deep"),
          0.8,
          0.8,
        ],
      ],
    );
  }
  // The courtyard, fading out, and a sun or moon behind the roof.
  parts.push([
    1.5,
    (u, v) => {
      const r = 1.05 + 1.35 * v ** 0.7;
      const a = u * TAU;
      return [
        r * cos(a),
        low - 0.16,
        r * sin(a),
        0,
        0,
        0,
        pick("sky", "deep", "blue"),
        0.75,
        0.75 * (1 - v) + 0.08,
      ];
    },
  ]);
  parts.push(
    ball(
      0.62,
      [-1.02, 1.0, -1.25],
      0.27,
      () => (day ? pick("lamp", "lamp", "white") : pick("white", "sky")),
      0.85,
    ),
  );
  return parts;
}

// The log cabin from the Canada scene, with a spruce on each side.
function cabin(day: boolean): Part[] {
  const parts: Part[] = [];
  const peak = 0.66;
  const eave = -0.1;
  const deep = 0.66;
  const wide = 0.98;
  const lit: Colour = light ? "lamp" : day ? "white" : "lamp";
  const snow = () =>
    light ? pick("sky", "sky", "blue") : pick("white", "white", "white", "sky");
  const low = -0.72;
  for (const f of [1, -1]) {
    parts.push([
      3,
      (u, v) => [
        (2 * u - 1) * wide,
        peak + (eave - peak) * v + 0.08 * (1 - (2 * v - 1) ** 8),
        f * deep * v,
        0,
        0.75,
        f * 0.66,
        snow(),
        0.95,
        1,
      ],
    ]);
    parts.push([
      0.28,
      (u) => [(2 * u - 1) * wide, eave, f * deep, 0, 0, 0, "white", 1, 1],
    ]);
    parts.push([
      1.7,
      (u, v) => {
        const row = floor(v * 8) / 8;
        return [
          (2 * u - 1) * 0.82,
          low + 0.74 * row + 0.02,
          f * 0.5,
          0,
          0,
          f,
          pick("wood", "wood", "red", "lamp"),
          0.9,
          0.95,
        ];
      },
    ]);
    parts.push([
      1.5,
      (u, v) => {
        const z = 2 * u - 1;
        const top = 0.74 + 0.54 * (1 - abs(z));
        return [
          f * 0.82,
          low + (floor(v * 13) / 13) * top,
          z * 0.5,
          f,
          0,
          0,
          pick("wood", "wood", "red"),
          0.9,
          0.95,
        ];
      },
    ]);
    for (const g of [1, -1])
      parts.push([
        0.12,
        (u) => [
          f * wide,
          peak + (eave - peak) * u,
          g * deep * u,
          0,
          0,
          0,
          "white",
          1,
          1,
        ],
      ]);
    parts.push([
      0.42,
      (u, v) => {
        const cross = rnd() < 0.5;
        const a = cross ? u : round(u * 2) / 2;
        const b = cross ? round(v * 2) / 2 : v;
        return [
          f * 0.46 - 0.15 + 0.3 * a,
          -0.42 + 0.26 * b,
          0.53,
          0,
          0,
          1,
          lit,
          0.8,
          1,
        ];
      },
    ]);
    parts.push([
      1.6,
      (u, v) => {
        const r = 0.36 * v ** 1.1 * (0.7 + 0.3 * (1 - ((v * 7) % 1)));
        const a = u * TAU;
        const y = 1.0 - 1.8 * v;
        return [
          f * 1.38 + r * cos(a),
          y * 0.92 - 0.02,
          -0.35 * f + r * sin(a),
          cos(a),
          0.4,
          sin(a),
          (v * 7) % 1 < 0.3 ? "white" : pick("green", "green", "deep"),
          0.9,
          1,
        ];
      },
    ]);
  }
  parts.push([
    0.35,
    (u, v) => {
      const a = u * 4;
      const s = floor(a);
      const t = a % 1;
      const p = [
        [t, 0],
        [1, t],
        [1 - t, 1],
        [0, 1 - t],
      ][s % 4];
      return [
        0.42 + 0.2 * p[0],
        0.12 + 0.7 * v,
        -0.36 + 0.2 * p[1],
        0,
        0,
        0,
        pick("sky", "white", "blue"),
        0.85,
        0.9,
      ];
    },
  ]);
  // Smoke, and snow on the ground that fades out.
  parts.push([
    0.42,
    (u, v) => {
      const r = 0.05 + 0.17 * v;
      return [
        0.52 + 0.5 * v * v + r * cos(u * TAU),
        0.9 + 0.85 * v,
        -0.26 + r * sin(u * TAU),
        0,
        0,
        0,
        pick("white", "sky"),
        0.8,
        0.8 * (1 - v),
      ];
    },
  ]);
  parts.push([
    1.6,
    (u, v) => {
      const r = 0.9 + 1.35 * v ** 0.7;
      const a = u * TAU;
      return [
        r * cos(a),
        low - 0.04,
        r * sin(a),
        0,
        0,
        0,
        pick("sky", "white", "blue"),
        0.75,
        0.75 * (1 - v) + 0.08,
      ];
    },
  ]);
  return parts;
}

// A raised hand, a laptop, and the sound that travels between them.
function hand(): Part[] {
  const at = [0.62, 0.1, 0];
  const skin = () => pick("lamp", "white", "red", "lamp", "white");
  const parts: Part[] = [];
  const finger = (share: number, a: number[], b: number[], r: number) => {
    const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = hypot(...dir);
    const n = dir.map((v) => v / len);
    const side = [n[1], -n[0], 0];
    const k = hypot(...side);
    const s = side.map((v) => v / k);
    const t = [
      n[1] * s[2] - n[2] * s[1],
      n[2] * s[0] - n[0] * s[2],
      n[0] * s[1] - n[1] * s[0],
    ];
    parts.push([
      share,
      (u, v) => {
        const l = v * (len + r * 1.3);
        const tip = max(0, l - len) / (r * 1.3);
        const q = r * (1 - 0.12 * v) * sqrt(max(0, 1 - tip * tip));
        const A = u * TAU;
        const out = (i: number) => s[i] * cos(A) + t[i] * sin(A);
        const place = (i: number) => at[i] + a[i] + n[i] * l + out(i) * q;
        const facing = (i: number) => out(i) * (1 - tip) + n[i] * tip;
        return [
          place(0),
          place(1),
          place(2),
          facing(0),
          facing(1),
          facing(2),
          skin(),
          0.85,
          1,
        ];
      },
    ]);
  };
  // The palm faces the laptop, so the fingers spread along z.
  finger(1.0, [0, 0.3, 0.235], [0.02, 0.8, 0.33], 0.072);
  finger(1.1, [0, 0.34, 0.08], [0.0, 0.94, 0.11], 0.076);
  finger(1.05, [0, 0.32, -0.075], [0.0, 0.88, -0.1], 0.074);
  finger(0.85, [0, 0.25, -0.22], [0.02, 0.66, -0.31], 0.066);
  finger(1.0, [-0.02, -0.12, 0.27], [-0.05, 0.2, 0.58], 0.084);
  parts.push([
    3.3,
    (u, v) => {
      const a = u * TAU;
      const y = -0.36 + 0.72 * v;
      const wide = 0.2 + 0.12 * sin((min(1, v * 1.5) * PI) / 2);
      const p = 2.6;
      const c = cos(a);
      const s = sin(a);
      const q = (abs(c) ** p + abs(s) ** p) ** (-1 / p);
      return [
        at[0] + 0.1 * c * q,
        at[1] + y,
        wide * s * q,
        c,
        0,
        s * 0.6,
        skin(),
        0.85,
        1,
      ];
    },
  ]);
  parts.push([
    1.1,
    (u, v) => {
      const a = u * TAU;
      return [
        at[0] + 0.1 * cos(a),
        at[1] - 0.36 - 0.5 * v,
        0.17 * sin(a),
        cos(a),
        0,
        sin(a),
        skin(),
        0.8,
        1 - 0.85 * v,
      ];
    },
  ]);
  const L = [-1.05, -0.62];
  const screen = (v: number) => [L[0] - 0.2 * v, L[1] + 0.62 * v];
  parts.push([
    1.7,
    (u, v) => {
      const [x, y] = screen(v);
      return [
        x,
        y,
        (2 * u - 1) * 0.5,
        1,
        0.3,
        0,
        pick("blue", "deep", "sky"),
        0.75,
        0.8,
      ];
    },
  ]);
  parts.push([
    1.1,
    (u, v) => {
      const key = v < 0.75;
      return [
        L[0] + 0.03 + (key ? round(v * 8) / 8 : v) * 0.62,
        L[1] - 0.01,
        (key ? round((2 * u - 1) * 9) / 9 : 2 * u - 1) * 0.47,
        0,
        0,
        0,
        pick("sky", "white"),
        0.7,
        0.8,
      ];
    },
  ]);
  for (const [a, b] of [
    [
      [...screen(0), -0.5],
      [...screen(1), -0.5],
    ],
    [
      [...screen(0), 0.5],
      [...screen(1), 0.5],
    ],
    [
      [...screen(1), -0.5],
      [...screen(1), 0.5],
    ],
    [
      [...screen(0), -0.5],
      [...screen(0), 0.5],
    ],
    [
      [L[0] + 0.66, L[1], -0.5],
      [L[0] + 0.66, L[1], 0.5],
    ],
    [
      [...screen(0), -0.5],
      [L[0] + 0.66, L[1], -0.5],
    ],
    [
      [...screen(0), 0.5],
      [L[0] + 0.66, L[1], 0.5],
    ],
  ])
    parts.push(line(0.24, a, b, "white", 0.9));
  for (let i = 0; i < 7; i++) {
    const x = -0.92 + i * 0.2;
    const r = 0.1 + i * 0.095;
    parts.push([
      0.2 + i * 0.075,
      (u) => {
        const a = u * TAU;
        return [
          x + 0.12 * (1 - cos(a - 0.4)) * 0.3,
          -0.22 + i * 0.055 + r * sin(a),
          r * cos(a),
          0,
          0,
          0,
          i % 3 === 2 ? "red" : pick("sky", "blue"),
          0.85,
          1 - i * 0.07,
        ];
      },
    ]);
  }
  return parts;
}

// A form where every row but one is filled in. That one is left for you.
function form(): Part[] {
  const parts: Part[] = [];
  const w = 0.82;
  const h = 1.02;
  const rows = 6;
  const bend = (x: number) => -0.1 * x * x;
  const flat = (
    share: number,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    colour: Colour | (() => Colour),
    z = 0,
    size = 0.8,
    glow = 1,
  ) =>
    parts.push([
      share,
      (u, v) => {
        const x = x0 + (x1 - x0) * u;
        return [
          x,
          y0 + (y1 - y0) * v,
          z + bend(x),
          0,
          0,
          1,
          typeof colour === "function" ? colour() : colour,
          size,
          glow,
        ];
      },
    ]);
  const box = (
    share: number,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    colour: Colour,
    z: number,
    dash = false,
  ) =>
    parts.push([
      share,
      (u) => {
        const a = x1 - x0;
        const b = y1 - y0;
        const len = 2 * (a + b);
        let l = u * len;
        if (dash) l = (floor(l / 0.09) + 0.55 * ((l / 0.09) % 1)) * 0.09;
        const p =
          l < a
            ? [x0 + l, y0]
            : l < a + b
              ? [x1, y0 + l - a]
              : l < 2 * a + b
                ? [x1 - (l - a - b), y1]
                : [x0, y1 - (l - 2 * a - b)];
        return [p[0], p[1], z + bend(p[0]), 0, 0, 0, colour, 0.85, 1];
      },
    ]);
  for (let layer = 0; layer < 3; layer++)
    box(
      0.62 - layer * 0.18,
      -w,
      w,
      -h,
      h,
      layer ? "deep" : "white",
      -0.13 * layer,
    );
  flat(1.3, -w, w, -h, h, () => pick("deep", "blue"), -0.02, 0.6, 0.4);
  flat(0.36, -w + 0.12, 0.05, h - 0.2, h - 0.11, "white", 0.05, 0.95);
  for (let i = 0; i < rows; i++) {
    const y = h - 0.42 - i * 0.27;
    const left = i === rows - 1;
    flat(
      0.3,
      -w + 0.12,
      -w + 0.12 + 0.28 + (0.1 * ((i * 7) % 3)) / 2,
      y + 0.02,
      y + 0.07,
      "sky",
      0.04,
      0.8,
    );
    box(
      left ? 0.5 : 0.34,
      -0.24,
      w - 0.12,
      y - 0.03,
      y + 0.13,
      left ? "red" : "sky",
      0.1,
      left,
    );
    if (!left) {
      flat(
        0.4,
        -0.18,
        -0.18 + 0.34 + (0.3 * ((i * 5) % 4)) / 3,
        y + 0.025,
        y + 0.075,
        () => pick("white", "white", "blue"),
        0.14,
        0.9,
      );
      parts.push([
        0.2,
        (u) => {
          const k = u < 0.35 ? u / 0.35 : (u - 0.35) / 0.65;
          const p =
            u < 0.35
              ? [k * 0.035, -k * 0.035]
              : [0.035 + k * 0.07, -0.035 + k * 0.09];
          return [
            w - 0.27 + p[0],
            y + 0.055 + p[1],
            0.2 + bend(0.6),
            0,
            0,
            0,
            "lamp",
            0.85,
            1,
          ];
        },
      ]);
    }
  }
  return parts;
}

function dumbbell(): Part[] {
  const parts: Part[] = [];
  const disc = (
    share: number,
    x: number,
    r: number,
    wide: number,
    paint: () => Colour,
  ) => {
    parts.push([
      share,
      (u, v) => {
        const a = u * TAU;
        return [
          x + wide * (round(v * 5) / 5 - 0.5),
          r * cos(a),
          r * sin(a),
          0,
          cos(a),
          sin(a),
          paint(),
          0.95,
          1,
        ];
      },
    ]);
    for (const s of [-1, 1]) {
      parts.push([
        share * 0.8,
        (u, v) => {
          const a = u * TAU;
          const q = r * (0.24 + 0.76 * sqrt(v));
          return [
            x + (s * wide) / 2,
            q * cos(a),
            q * sin(a),
            s,
            0,
            0,
            paint(),
            0.85,
            0.9,
          ];
        },
      ]);
      parts.push([
        share * 0.15,
        (u) => {
          const a = u * TAU;
          return [
            x + (s * wide) / 2,
            r * cos(a),
            r * sin(a),
            0,
            0,
            0,
            "white",
            1,
            1,
          ];
        },
      ]);
      parts.push([
        share * 0.09,
        (u) => {
          const a = u * TAU;
          return [
            x + ((s * wide) / 2) * 1.02,
            r * 0.62 * cos(a),
            r * 0.62 * sin(a),
            s,
            0,
            0,
            "white",
            0.9,
            1,
          ];
        },
      ]);
    }
  };
  for (const s of [-1, 1]) {
    disc(3, s * 0.62, 0.62, 0.2, () => pick("red", "red", "red", "white"));
    disc(2.1, s * 0.87, 0.47, 0.17, () => pick("blue", "blue", "sky", "deep"));
    disc(0.5, s * 1.03, 0.13, 0.12, () => pick("white", "lamp"));
  }
  parts.push([
    1.7,
    (u, v) => {
      const x = (2 * v - 1) * 0.52;
      const a = u * TAU;
      const r = 0.085 + 0.015 * cos(x * 5);
      return [
        x,
        r * cos(a),
        r * sin(a),
        0,
        cos(a),
        sin(a),
        pick("white", "lamp", "sky"),
        0.8,
        1,
      ];
    },
  ]);
  return parts;
}

const onGlobe = (lon: number, lat: number, r = 1): Vec3 => {
  const a = (lon * PI) / 180;
  const b = (lat * PI) / 180;
  return [r * cos(b) * sin(a), r * sin(b), r * cos(b) * cos(a)];
};
function globe(): Part[] {
  const parts: Part[] = [];
  const from = (
    list: number[],
    share: number,
    colour: () => Colour,
    size: number,
  ) =>
    parts.push([
      share,
      (u) => {
        const i = floor((u * list.length) / 2) * 2;
        const p = onGlobe(list[i] + (rnd() - 0.5) * 0.6, list[i + 1]);
        return [...p, ...p, colour(), size, 1];
      },
    ]);
  from(world.land, 6.5, () => pick("sky", "white", "sky", "blue"), 0.8);
  from(world.korea, 0.55, () => "red", 0.75);
  from(world.china, 1.3, () => pick("lamp", "white"), 0.8);
  from(world.canada, 1.8, () => pick("red", "white"), 0.8);
  parts.push([
    1.6,
    (u, v) => {
      const a = u * TAU;
      const h = 1 - 2 * v;
      const k = sqrt(1 - h * h);
      const n: Vec3 = [k * cos(a), h, k * sin(a)];
      return [...scale(n, 0.985), ...n, "deep", 0.55, 0.6];
    },
  ]);
  const SEONGNAM: LonLat = [127.1, 37.4];
  const CHONGQING: LonLat = [106.5, 29.6];
  const MONTREAL: LonLat = [-73.6, 45.5];
  // The way home to home, as arcs over the map.
  for (const [a, b, high] of [
    [SEONGNAM, CHONGQING, 0.08],
    [CHONGQING, MONTREAL, 0.2],
  ] as const)
    parts.push([
      high > 0.2 ? 0.5 : 0.2,
      (u) => {
        const A = onGlobe(...a);
        const B = onGlobe(...b);
        const w = Math.acos(A.reduce((s, c, i) => s + c * B[i], 0));
        const far = 1.01 + high * sin(u * PI);
        const along = (i: number) =>
          ((sin((1 - u) * w) * A[i] + sin(u * w) * B[i]) / sin(w)) * far;
        return [along(0), along(1), along(2), 0, 0, 0, "red", 1, 1];
      },
    ]);
  for (const c of [SEONGNAM, CHONGQING, MONTREAL])
    parts.push(ball(0.14, onGlobe(...c, 1.02), 0.03, () => "white", 1));
  return parts;
}

function soccerBall(): Part[] {
  const g = (1 + sqrt(5)) / 2;
  const k = hypot(1, g);
  const tips: Vec3[] = [];
  for (const a of [-1, 1])
    for (const b of [-g, g])
      tips.push([0, a / k, b / k], [a / k, b / k, 0], [b / k, 0, a / k]);
  const near = (n: Vec3) =>
    tips
      .map((t) => Math.acos(min(1, t[0] * n[0] + t[1] * n[1] + t[2] * n[2])))
      .sort((a, b) => a - b);
  const paint = (...n: Vec3): Colour =>
    near(n)[0] < 0.345
      ? light
        ? "white"
        : pick("deep", "blue", "deep")
      : light
        ? pick("sky", "sky", "blue")
        : pick("white", "white", "white", "sky");
  // Seams: keep trying points until one lands on an edge.
  const seam: Part = [
    2.6,
    () => {
      for (;;) {
        const a = rnd() * TAU;
        const h = 1 - 2 * rnd();
        const q = sqrt(1 - h * h);
        const n: Vec3 = [q * cos(a), h, q * sin(a)];
        const d = near(n);
        if (abs(d[0] - 0.355) < 0.012 || (d[0] > 0.355 && d[1] - d[0] < 0.012))
          return [...scale(n, 1.004), ...n, "red", 0.85, 1];
      }
    },
  ];
  // A little out of line, or they form stripes from top to bottom.
  const [share, even] = ball(5.5, [0, 0, 0], 1, paint, 0.9);
  const loose = () => (rnd() - 0.5) * 0.03;
  return [[share, (u, v) => even(u + loose(), clamp(v + loose()))], seam];
}

function circuit(flags: number[]): Part[] {
  const S = 1 / 900;
  const pts = pairs(map.track, S);
  // How far around the lap each corner is, so flags land on their real dates.
  const far = [0];
  for (const [i, a] of pts.entries()) {
    const b = pts[(i + 1) % pts.length];
    far.push(far[i] + hypot(b[0] - a[0], b[1] - a[1]));
  }
  const at = (u: number) => {
    const goal = (u % 1) * far[pts.length];
    let i = 0;
    let end = pts.length;
    while (end - i > 1) {
      const half = (i + end) >> 1;
      if (far[half] <= goal) i = half;
      else end = half;
    }
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const t = (goal - far[i]) / (far[i + 1] - far[i] || 1);
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = hypot(dx, dz) || 1;
    return [a[0] + dx * t, a[1] + dz * t, dz / l, -dx / l];
  };
  const parts: Part[] = [];
  const road = 0.042;
  parts.push([
    2.4,
    (u, v) => {
      const [x, z, nx, nz] = at(u);
      const k = (2 * v - 1) * road;
      return [
        x + nx * k,
        0,
        z + nz * k,
        0,
        0,
        0,
        pick("deep", "blue"),
        0.7,
        0.8,
      ];
    },
  ]);
  for (const s of [-1, 1])
    parts.push([
      1.5,
      (u) => {
        const [x, z, nx, nz] = at(u);
        return [
          x + nx * road * s,
          0.006,
          z + nz * road * s,
          0,
          0,
          0,
          floor(u * 90) % 6 < 2 ? "red" : "white",
          0.85,
          1,
        ];
      },
    ]);
  // The islands, as a sparse floor with a clear shoreline.
  for (const [n, isle] of map.lands.entries()) {
    const P = pairs(isle, S);
    const inside = (x: number, z: number) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (
          P[i][1] > z !== P[j][1] > z &&
          x <
            ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) +
              P[i][0]
        )
          c = !c;
      return c;
    };
    parts.push([
      n ? 0.7 : 2.2,
      () => {
        for (let i = 0; i < 400; i++) {
          const x = -1.1 + 2.2 * rnd();
          const z = -1.2 + 2.4 * rnd();
          if (inside(x, z))
            return [
              x,
              -0.02,
              z,
              0,
              0,
              0,
              pick("green", "deep", "green"),
              0.62,
              0.6,
            ];
        }
        return [0, -9, 0, 0, 0, 0, "deep", 0, 0];
      },
    ]);
  }
  // A flag at each goal, and the car on the start line.
  for (const [i, f] of flags.entries()) {
    const [x, z, nx, nz] = at(f);
    const crowded = i > 0 && f - flags[i - 1] < 0.04;
    const tall = 0.24 + (crowded ? 0.13 : 0);
    const px = x + nx * 0.08;
    const pz = z + nz * 0.08;
    parts.push(line(0.1, [px, 0, pz], [px, tall, pz], "white", 0.7));
    parts.push([
      0.32,
      (u, v) => [
        px + u * 0.15,
        tall - 0.1 * v,
        pz + 0.012 * sin(u * 6),
        0,
        0,
        0,
        "red",
        0.8,
        1,
      ],
    ]);
  }
  const [cx, cz] = at(0);
  parts.push(ball(0.3, [cx, 0.03, cz], 0.035, () => pick("white", "red"), 0.9));
  return parts;
}

function logo(): Part[] {
  const parts: Part[] = [];
  const c = new OffscreenCanvas(1, 1).getContext("2d");
  const letters = new Path2D(LOGO_LETTERS);
  const S = 1 / 27;
  const inside: number[][] = [];
  const edge: number[][] = [];
  if (!c) throw new Error("No 2D canvas");
  for (let y = 4; y <= 40; y += 0.62)
    for (let x = 0; x <= 58; x += 0.62)
      if (c.isPointInPath(letters, x, y)) {
        inside.push([x, y]);
      }
  for (let y = 3.8; y <= 40.2; y += 0.2)
    for (let x = -0.2; x <= 58.2; x += 0.2)
      if (
        c.isPointInPath(letters, x, y) &&
        !(
          c.isPointInPath(letters, x - 0.22, y) &&
          c.isPointInPath(letters, x + 0.22, y) &&
          c.isPointInPath(letters, x, y - 0.22) &&
          c.isPointInPath(letters, x, y + 0.22)
        )
      )
        edge.push([x, y]);
  const put = (
    [x, y]: number[],
    z: number,
    n: number,
    colour: Colour,
    size: number,
    glow: number,
  ): Piece => [(x - 29) * S, (22 - y) * S, z, 0, 0, n, colour, size, glow];
  for (const s of [1, -1]) {
    parts.push([
      4,
      (u) =>
        put(
          inside[floor(u * inside.length)],
          s * 0.14,
          s,
          pick("white", "white", "sky"),
          0.85,
          0.95,
        ),
    ]);
    parts.push([
      0.8,
      (u) => put(edge[floor(u * edge.length)], s * 0.14, 0, "white", 0.8, 1),
    ]);
  }
  parts.push([
    1,
    (u, v) =>
      put(
        edge[floor(u * edge.length)],
        (round(v * 4) / 4 - 0.5) * 0.28,
        0,
        pick("blue", "deep"),
        0.7,
        0.8,
      ),
  ]);
  parts.push([
    2.2,
    (u, v) => {
      const a = u * TAU;
      const r = sqrt(v);
      const x = r * cos(a);
      const y = r * sin(a);
      const R = TAEGEUK_RADIUS * LOGO_BALL.scale;
      return [
        (LOGO_BALL.x + x * R - 29) * S,
        (22 - LOGO_BALL.y + y * R) * S,
        (0.05 + 0.14 * sqrt(1 - r * r)) * pick(1, 1, -1),
        0,
        0,
        0,
        taegeuk(x, y),
        0.9,
        1,
      ];
    },
  ]);
  return parts;
}

type Amounts = Partial<Record<Colour, number>>;

/** Fuller dark colours and a little less white. Thin blues and reds got lost. */
const FULLER: Amounts = {
  blue: 1.5,
  deep: 1.7,
  red: 1.4,
  wood: 1.6,
  green: 1.4,
  white: 0.82,
};

/** On the ball, the patches have to stand out from the rest. */
const PATCHES: Record<"dark" | "light", Amounts> = {
  dark: { blue: 2.6, deep: 2.6, white: 0.8, sky: 0.8 },
  light: { white: 2.6, sky: 0.8, blue: 0.8 },
};

/** Leaves space between the triangles, so you can see each one. */
const SHARE = { screen: 0.24, phone: 0.3, gate: 0.42 };
const GROW = 1.12;

/**
 * Turns a shape's parts into exactly `count` triangles, spread evenly. A few
 * are left over as dust around the shape, and the rest wait, invisible.
 */
function sample(
  parts: Part[],
  count: number,
  share: number,
  sorted: boolean,
  amounts: Amounts = {},
) {
  const total = parts.reduce((sum, [part]) => sum + part, 0);
  const wanted = round(count * share);
  const most = max(1, ...Object.values(amounts));
  const list: { piece: Piece; own: boolean; key: number }[] = [];
  const owed: Amounts = {};
  // Skips some of each colour evenly, to reach the amounts asked for.
  const keep = (colour: Colour) => {
    const sum = (owed[colour] ?? rnd()) + (amounts[colour] ?? 1) / most;
    owed[colour] = sum < 1 ? sum : sum - 1;
    return sum >= 1;
  };
  let done = 0;
  let sum = 0;
  for (const [part, make] of parts) {
    sum += part;
    const upTo = round((sum / total) * wanted);
    const n = upTo - done;
    done = upTo;
    for (let i = 0; i < n * most; i++) {
      const piece = make(
        (0.5 + i * 0.7548776662) % 1,
        (0.5 + i * 0.569840291) % 1,
      );
      if (most === 1 || keep(piece[6])) list.push({ piece, own: true, key: 0 });
    }
  }
  const lit = list.length + round(count * 0.03);
  while (list.length < count) {
    const a = rnd() * TAU;
    const r = 1.1 + 1.5 * rnd();
    const glow = list.length < lit ? 0.25 + 0.5 * rnd() : 0;
    list.push({
      piece: [
        r * cos(a),
        (rnd() - 0.5) * 2.6,
        r * sin(a),
        0,
        0,
        0,
        pick("sky", "blue", "red", "lamp", "white"),
        0.85,
        glow,
      ],
      own: false,
      key: 0,
    });
  }
  list.length = count;
  // From left to right, so a triangle's next place is usually near.
  if (sorted) {
    for (const item of list) item.key = item.piece[0] + rnd() * 0.5;
    list.sort((a, b) => a.key - b.key);
  }
  return list;
}

/** Dust and fading ground don't count, so they may run off the screen. */
function measure(
  list: ReturnType<typeof sample>,
  { turn, tip, roll = 0, sway = 0, spin }: Pose,
): Reach {
  const across: number[] = [];
  const up: number[] = [];
  for (const side of spin ? [0] : [-1, 0, 1]) {
    const yaw = turn + side * (sway + 0.1);
    const [cy, sy, cx, sx, cz, sz] = [
      cos(yaw),
      sin(yaw),
      cos(tip),
      sin(tip),
      cos(roll),
      sin(roll),
    ];
    for (const {
      piece: [x, y, z, , , , , , glow],
      own,
    } of list) {
      if (!own || glow < 0.5) continue;
      const a = x * cz - y * sz;
      const b = x * sz + y * cz;
      const c = a * cy + z * sy;
      const d = -a * sy + z * cy;
      const near = 6 / (6 - (b * sx + d * cx));
      across.push(c * near);
      up.push((b * cx - d * sx) * near);
    }
  }
  across.sort((a, b) => a - b);
  up.sort((a, b) => a - b);
  // A few stray pieces at each end don't count either.
  const at = (sorted: number[], k: number) =>
    sorted[floor((sorted.length - 1) * k)];
  const left = at(across, 0.004);
  const right = at(across, 0.996);
  const low = at(up, 0.004);
  const high = at(up, 0.996);
  return {
    x: (left + right) / 2,
    y: (low + high) / 2,
    width: (right - left) / 2,
    height: (high - low) / 2,
  };
}

export type ShapeOptions = {
  sky: SkyName;
  /** True when the valley is in daylight, so the paper windows aren't lit. */
  bright: boolean;
  count: number;
  small: boolean;
  /** Where the goals are on the lap, from 0 to 1, in order. */
  flags: number[];
};

export function buildShapes(
  names: ShapeName[],
  { sky, bright, count, small, flags }: ShapeOptions,
): Partial<Record<ShapeName, Shape>> {
  light = isLight(sky);
  const colours = Object.fromEntries(
    Object.entries(PALETTES[sky]).map(([name, hex]) => [name, toRgb(hex)]),
  ) as Record<Colour, Vec3>;
  const plans: Record<
    ShapeName,
    Pose & { parts: () => Part[]; amounts?: Amounts }
  > = {
    closed: {
      parts: () => gate(0),
      size: 1.06,
      turn: 0,
      tip: 0.02,
      y: -0.2,
      middle: true,
    },
    opened: {
      parts: () => gate(1),
      size: 1.2,
      turn: 0,
      tip: 0.02,
      y: -0.2,
      middle: true,
    },
    korea: {
      parts: () => hanok(bright),
      amounts: FULLER,
      size: 0.87,
      turn: -0.56,
      tip: 0.2,
      sway: 0.16,
    },
    canada: {
      parts: () => cabin(bright),
      size: 0.94,
      turn: -0.56,
      tip: 0.16,
      sway: 0.16,
    },
    hand: { parts: hand, size: 0.98, turn: 0.62, tip: 0.14, sway: 0.16 },
    form: { parts: form, size: 1.02, turn: -0.5, tip: 0.1, sway: 0.22 },
    dumbbell: {
      parts: dumbbell,
      amounts: FULLER,
      size: 1.02,
      turn: 0.5,
      tip: 0.24,
      roll: 0.4,
      sway: 0.26,
    },
    globe: { parts: globe, size: 1.12, turn: 2.7, tip: 0.62, sway: 0.32 },
    ball: {
      parts: soccerBall,
      amounts: light ? PATCHES.light : PATCHES.dark,
      size: 1.06,
      turn: 0,
      tip: 0.3,
      roll: 0.3,
      spin: 0.22,
    },
    circuit: {
      parts: () => circuit(flags),
      size: 1.14,
      turn: 0.5,
      tip: 0.86,
      sway: 0.14,
    },
    logo: { parts: logo, size: 0.96, turn: 0.3, tip: 0.08, sway: 0.2 },
  };
  return Object.fromEntries(
    names.map((name) => {
      const { parts, amounts, ...pose } = plans[name];
      const list = sample(
        parts(),
        count,
        pose.middle ? SHARE.gate : small ? SHARE.phone : SHARE.screen,
        !pose.middle,
        amounts,
      );
      const triangles = new Float32Array(count * STRIDE);
      for (const [
        i,
        {
          piece: [x, y, z, nx, ny, nz, colour, size, glow],
        },
      ] of list.entries())
        triangles.set(
          [x, y, z, size * GROW, nx, ny, nz, glow, ...colours[colour]],
          i * STRIDE,
        );
      return [name, { ...pose, triangles, reach: measure(list, pose) }];
    }),
  );
}

/** Loose triangles that float all around the page. A few are close and large. */
export function buildLoose(count: number, sky: SkyName) {
  const triangles = new Float32Array(count * STRIDE);
  const seeds = new Float32Array(count * 4).map(() => rnd());
  for (let i = 0; i < count; i++) {
    const close = i % 7 === 0;
    const z = close ? 1.2 + rnd() * 2.4 : -2.2 + rnd() * 3.4;
    const k = (6 - z) / 6;
    triangles.set(
      [
        (rnd() * 2 - 1) * 4 * k,
        (rnd() * 2 - 1) * 2.3 * k,
        z,
        close ? 2 + rnd() * 1.6 : 0.9 + rnd() * 1.1,
        0,
        0,
        0,
        close ? 0.34 : 0.5,
        ...toRgb(
          PALETTES[sky][pick("sky", "blue", "red", "lamp", "white", "deep")],
        ),
      ],
      i * STRIDE,
    );
    // Some of the close ones are 건곤감리, the trigrams from the Korean flag.
    if (close) seeds[i * 4] = rnd() < 0.3 ? 0.95 : 0.4;
  }
  return { triangles, seeds };
}
