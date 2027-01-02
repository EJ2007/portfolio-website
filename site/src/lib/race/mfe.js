/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
// McGill Formula Electric's MFE 26, modelled by eye from the team's published photos. Nose points to -x, y is up, metres.
// x0() takes distances measured from the front axle, scaled from the side photo by its 16-inch tyres.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  RAD = Math.PI / 180;
const WB = 1.535,
  x0 = (x) => x - WB / 2;

/** Q scales the mesh detail. Returns merged geometry per material, for the body and each wheel. */
export function buildMFE(Q = 1) {
  const M = new Proxy({}, { get: (_, k) => k });
  const car = new THREE.Group();
  const add = (geo, mat, parent = car) => {
    const m = new THREE.Mesh(geo);
    m.userData.mat = mat;
    parent.add(m);
    return m;
  };
  /* ───────── Geometry helpers ───────── */
  // smooth interpolation through key rows [x, a, b, …]
  function curve(keys) {
    const n = keys.length;
    return (x) => {
      let i = 0;
      while (i < n - 2 && x > keys[i + 1][0]) i++;
      const a = keys[Math.max(i - 1, 0)],
        b = keys[i],
        c = keys[i + 1],
        d = keys[Math.min(i + 2, n - 1)],
        h = c[0] - b[0],
        t = clamp((x - b[0]) / h, 0, 1);
      return b.map((_, k) => {
        // monotone cubic
        const s = (c[k] - b[k]) / h,
          s0 = b === a ? s : (b[k] - a[k]) / (b[0] - a[0]),
          s1 = d === c ? s : (d[k] - c[k]) / (d[0] - c[0]);
        const m0 =
            s0 * s <= 0
              ? 0
              : Math.sign(s) * Math.min(Math.abs(s0 + s) / 2, 3 * Math.abs(s), 3 * Math.abs(s0)),
          m1 =
            s * s1 <= 0
              ? 0
              : Math.sign(s) * Math.min(Math.abs(s + s1) / 2, 3 * Math.abs(s), 3 * Math.abs(s1));
        const t2 = t * t,
          t3 = t2 * t;
        return (
          (2 * t3 - 3 * t2 + 1) * b[k] +
          (t3 - 2 * t2 + t) * h * m0 +
          (3 * t2 - 2 * t3) * c[k] +
          (t3 - t2) * h * m1
        );
      });
    };
  }
  function grid(nu, nv, fn, wrap = false) {
    // fn(u,v)->[x,y,z]
    const p = [],
      ix = [],
      cols = wrap ? nv : nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j < cols; j++) p.push(...fn(i / nu, j / nv));
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = i * cols + j,
          b = i * cols + ((j + 1) % cols),
          c = a + cols,
          d = b + cols;
        ix.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  // body loft; keys: [x, zCentre, yCentre, halfWidth, up, down, squareness]
  function loft(keys, nu = 80, nv = 56, edit, side = 1) {
    nu = Math.max(14, Math.round(nu * Q));
    nv = Math.max(16, Math.round((nv * Q) / 2) * 2);
    const f = curve(keys),
      x0 = keys[0][0],
      x1 = keys.at(-1)[0];
    const at = (u, v) => {
      const [x, z, y, w, t, b, n] = f(lerp(x0, x1, u)),
        a = v * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a),
        e = 2 / n;
      const P = [
        x,
        y + (s > 0 ? t : b) * Math.sign(s) * Math.abs(s) ** e,
        side * (z + w * Math.sign(c) * Math.abs(c) ** e),
      ];
      return edit ? edit(P) : P;
    };
    return grid(nu, nv, (u, v) => at(u, side > 0 ? v : 1 - v), true);
  }
  // inverted aerofoil: leading edge at origin, trailing edge up by `deg`
  function foil(chord, deg, thick = 0.11, camber = 0.07) {
    const o = [],
      N = 18,
      ca = Math.cos(deg * RAD),
      sa = Math.sin(deg * RAD);
    for (let i = 0; i < 2 * N; i++) {
      const up = i < N,
        k = up ? i / N : 1 - (i - N) / N,
        t = (1 - Math.cos(k * Math.PI)) / 2;
      const th =
          5 *
          thick *
          (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4),
        cy = -4 * camber * t * (1 - t);
      const x = t * chord,
        y = (cy + (up ? th : -th)) * chord;
      o.push([x * ca - y * sa, x * sa + y * ca]);
    }
    return o;
  }
  // wing element from z0 to z1; at(s) -> {x,y,c,a}
  function wing(z0, z1, at, ns = 26) {
    const N = 36,
      p = [],
      ix = [];
    ns = Math.max(4, Math.round(ns * Q));
    for (let i = 0; i <= ns; i++) {
      const s = i / ns,
        z = lerp(z0, z1, s),
        o = at(z, s);
      for (const [x, y] of foil(o.c, o.a, o.t, o.m)) p.push(o.x + x, o.y + y, z);
    }
    for (let i = 0; i < ns; i++)
      for (let j = 0; j < N; j++) {
        const a = i * N + j,
          b = i * N + ((j + 1) % N),
          c = a + N,
          d = b + N;
        z1 > z0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  function plate(pts, z, th, mat, parent = car) {
    // flat panel in the x-y plane, rounded through its points
    const s = new THREE.Shape();
    pts.forEach((p, i) => {
      if (!i) s.moveTo(p[0], p[1]);
      else p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p);
    });
    const g = new THREE.ExtrudeGeometry(s, {
      depth: th,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 1,
      curveSegments: Q > 0.45 ? 8 : 4,
    });
    g.translate(0, 0, z - th / 2);
    return add(g, mat, parent);
  }
  function rod(a, b, w, h, mat = M.carbon) {
    // flattened suspension arm
    const d = b.clone().sub(a),
      g = new THREE.CylinderGeometry(1, 1, d.length(), 12);
    const m = add(g, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    const y = d.normalize(),
      x = V(1, 0, 0).addScaledVector(y, -y.x).normalize(),
      z = V(0, 0, 0).crossVectors(x, y);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    m.scale.set(w, 1, h);
    return m;
  }
  const tube = (pts, r, mat, closed = false, n = 60) =>
    add(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts, closed, "centripetal"),
        Math.round(n * Q),
        r,
        Q > 0.45 ? 10 : 6,
        closed,
      ),
      mat,
    );
  const ball = (p, s, mat) => {
    const m = add(new THREE.SphereGeometry(1, Q > 0.45 ? 24 : 14, Q > 0.45 ? 16 : 9), mat);
    m.position.set(...p);
    m.scale.set(...s);
    return m;
  };

  /* ── survival cell: shield-shaped nose, high front hoop, open cockpit, blunt rear ── */
  const K = (rows) => rows.map((r) => [x0(r[0]), ...r.slice(1)]),
    CK = { x: x0(0.71), rx: 0.33, rz: 0.205 };
  add(
    loft(
      K([
        [-0.635, 0, 0.35, 0.05, 0.018, 0.02, 3],
        [-0.6, 0, 0.352, 0.1, 0.04, 0.05, 3.2],
        [-0.45, 0, 0.372, 0.13, 0.08, 0.11, 3.2],
        [-0.2, 0, 0.405, 0.165, 0.14, 0.19, 3.3],
        [0.05, 0, 0.43, 0.2, 0.212, 0.26, 3.4],
        [0.27, 0, 0.435, 0.235, 0.285, 0.305, 3.4],
        [0.42, 0, 0.425, 0.268, 0.262, 0.315, 3.4],
        [0.75, 0, 0.405, 0.295, 0.228, 0.3, 3.6],
        [1.03, 0, 0.39, 0.285, 0.225, 0.285, 3.5],
        [1.28, 0, 0.345, 0.248, 0.17, 0.235, 3.4],
        [1.55, 0, 0.3, 0.23, 0.165, 0.185, 3.6],
        [1.72, 0, 0.29, 0.226, 0.165, 0.17, 4],
      ]),
      150,
      88,
      (P) => {
        const r = ((P[0] - CK.x) / CK.rx) ** 4 + (P[2] / CK.rz) ** 4;
        if (P[1] > 0.44 && r < 1.15) P[1] -= 0.36 * clamp((1.15 - r) / 0.25, 0, 1);
        return P;
      },
    ),
    M.paint,
  );
  {
    const rim = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a),
        x = CK.x + CK.rx * 1.02 * Math.sign(c) * Math.abs(c) ** 0.5,
        z = CK.rz * 1.04 * Math.sign(s) * Math.abs(s) ** 0.5;
      rim.push(V(x, 0.652 - (x - CK.x) * 0.1 + 0.022 * clamp((CK.x - 0.2 - x) * 8, 0, 1), z));
    }
    tube(rim, 0.017, M.carbon, true, 120);
    ball([CK.x, 0.36, 0], [0.33, 0.1, 0.19], M.dark);
  }
  // driver
  ball([x0(0.91), 0.545, 0], [0.12, 0.165, 0.185], M.suit);
  for (const s of [1, -1]) {
    tube(
      [V(x0(0.9), 0.63, s * 0.17), V(x0(0.72), 0.6, s * 0.2), V(x0(0.53), 0.655, s * 0.1)],
      0.045,
      M.suit,
      false,
      14,
    );
    ball([x0(0.505), 0.665, s * 0.092], [0.038, 0.042, 0.034], M.dark);
  }
  ball([x0(0.865), 0.862, 0], [0.142, 0.142, 0.122], M.pale);
  ball([x0(0.838), 0.868, 0], [0.1255, 0.06, 0.1165], M.visor);
  ball([x0(0.865), 0.868, 0], [0.1435, 0.1435, 0.02], M.hot);
  tube([V(x0(0.88), 0.7, 0), V(x0(0.875), 0.77, 0)], 0.062, M.dark, false, 4);
  {
    const w = add(new THREE.TorusGeometry(0.1, 0.013, 8, 28), M.carbon);
    w.position.set(x0(0.475), 0.655, 0);
    w.rotation.set(0, Math.PI / 2, 0);
    w.scale.y = 0.68;
    const d = add(new THREE.BoxGeometry(0.02, 0.07, 0.12), M.dark);
    d.position.set(x0(0.478), 0.655, 0);
  }

  /* ── roll hoop, braces, headrest and warning light ── */
  tube(
    [
      V(x0(1.0), 0.5, 0.245),
      V(x0(1.03), 0.75, 0.232),
      V(x0(1.065), 0.98, 0.195),
      V(x0(1.09), 1.13, 0.125),
      V(x0(1.1), 1.185, 0.04),
      V(x0(1.1), 1.185, -0.04),
      V(x0(1.09), 1.13, -0.125),
      V(x0(1.065), 0.98, -0.195),
      V(x0(1.03), 0.75, -0.232),
      V(x0(1.0), 0.5, -0.245),
    ],
    0.0165,
    M.frame,
    false,
    70,
  );
  for (const s of [1, -1]) {
    tube(
      [V(x0(1.075), 1.05, s * 0.165), V(x0(1.25), 0.8, s * 0.175), V(x0(1.45), 0.46, s * 0.18)],
      0.0125,
      M.frame,
      false,
      20,
    );
    tube([V(x0(1.035), 0.8, s * 0.23), V(x0(1.045), 0.92, s * 0.21)], 0.024, M.dark, false, 6);
    const e = add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 16), M.hot);
    e.rotation.z = Math.PI / 2;
    e.position.set(x0(1.075), 0.86, s * 0.245);
  }
  rod(V(x0(1.04), 0.8, -0.225), V(x0(1.04), 0.8, 0.225), 0.013, 0.013, M.frame);
  {
    const b = add(new THREE.BoxGeometry(0.055, 0.23, 0.2), M.badge);
    b.position.set(x0(1.015), 0.86, 0);
    b.rotation.z = -0.1;
    const t = add(new THREE.CylinderGeometry(0.02, 0.024, 0.045, 16), "tsal");
    t.position.set(x0(1.1), 1.155, 0);
  }

  /* ── front wing: stepped mainplane, three flaps a side, fences, tilted endplates ── */
  const HS = 0.7,
    step = (z) => {
      const k = clamp((Math.abs(z) - 0.13) / 0.09, 0, 1);
      return k * k * (3 - 2 * k);
    };
  const lead = (z) => [
    x0(-0.925 + 0.05 * step(z) + 0.035 * (Math.abs(z) / HS) ** 2),
    0.058 + 0.034 * step(z),
  ];
  add(
    wing(
      -HS,
      HS,
      (z) => {
        const [x, y] = lead(z);
        return { x, y, c: 0.335 - 0.05 * step(z), a: 3 + 4 * step(z), t: 0.09, m: 0.055 };
      },
      64,
    ),
    M.fw,
  );
  {
    const l = [];
    for (let i = 0; i <= 40; i++) {
      const z = lerp(-HS, HS, i / 40),
        [x, y] = lead(z);
      l.push(V(x + 0.004, y, z));
    }
    tube(l, 0.0125, M.hot, false, 80);
  }
  for (const s of [1, -1]) {
    [
      [-0.6, 0.135, 0.175, 20],
      [-0.452, 0.202, 0.15, 34],
      [-0.338, 0.288, 0.118, 49],
    ].forEach(([x, y, c, a], i) => {
      add(
        wing(
          s * 0.205,
          s * 0.462,
          (z) => {
            const k = (Math.abs(z) - 0.205) / 0.257;
            return {
              x: x0(x) + 0.02 * (1 - k),
              y: y - 0.03 * (1 - k) * (i + 1) * 0.5,
              c: c * (0.86 + 0.14 * k),
              a: a - 5 * (1 - k),
              t: 0.1,
              m: 0.08,
            };
          },
          14,
        ),
        M.fw,
      );
      add(
        wing(
          s * 0.474,
          s * 0.694,
          (z) => ({ x: x0(x + 0.02), y: y + 0.008, c: c * 0.95, a: a + 5, t: 0.1, m: 0.085 }),
          12,
        ),
        M.fw,
      );
    });
    for (const [z, h] of [
      [0.2, 0.24],
      [0.468, 0.36],
    ])
      plate(
        [
          [x0(-0.8), 0.085],
          [x0(-0.74), 0.13, x0(-0.52), h * 0.78],
          [x0(-0.36), h + 0.03, x0(-0.27), h + 0.035],
          [x0(-0.25), h - 0.05],
          [x0(-0.5), 0.1],
        ],
        s * z,
        0.004,
        M.carbon,
      );
    const e = new THREE.Group();
    car.add(e);
    e.position.set(0, 0.03, s * 0.704);
    e.rotation.x = s * 0.13;
    plate(
      [
        [x0(-0.905), 0.0],
        [x0(-0.9), 0.07, x0(-0.78), 0.15],
        [x0(-0.58), 0.29, x0(-0.33), 0.345],
        [x0(-0.235), 0.36, x0(-0.225), 0.32],
        [x0(-0.215), 0.0],
      ],
      0,
      0.005,
      M.fwEnd,
      e,
    );
    add(
      wing(
        s * 0.0,
        s * 0.075,
        () => ({ x: x0(-0.8), y: 0.004, c: 0.56, a: 2, t: 0.03, m: 0.02 }),
        4,
      ),
      M.carbon,
      e,
    );
    add(
      wing(
        s * 0.0,
        s * 0.085,
        () => ({ x: x0(-0.62), y: 0.15, c: 0.22, a: 20, t: 0.08, m: 0.07 }),
        4,
      ),
      M.carbon,
      e,
    );
    rod(V(x0(-0.52), 0.33, s * 0.09), V(x0(-0.66), 0.075, s * 0.085), 0.055, 0.006, M.carbon);
  }

  /* ── side wings, turning vanes and floor ── */
  for (const s of [1, -1]) {
    add(
      wing(
        s * 0.275,
        s * 0.672,
        (z) => {
          const k = (Math.abs(z) - 0.275) / 0.4;
          return {
            x: x0(0.5 + 0.05 * k),
            y: 0.372 + 0.012 * k,
            c: 0.37 - 0.05 * k,
            a: 7,
            t: 0.1,
            m: 0.075,
          };
        },
        16,
      ),
      M.sw,
    );
    add(
      wing(
        s * 0.275,
        s * 0.672,
        (z) => ({ x: x0(0.885), y: 0.452, c: 0.185, a: 29, t: 0.1, m: 0.085 }),
        12,
      ),
      M.sw,
    );
    add(
      wing(
        s * 0.275,
        s * 0.672,
        (z) => ({ x: x0(1.035), y: 0.55, c: 0.145, a: 45, t: 0.1, m: 0.085 }),
        12,
      ),
      M.sw,
    );
    add(
      wing(
        s * 0.265,
        s * 0.6,
        (z) => {
          const k = (Math.abs(z) - 0.265) / 0.335;
          return {
            x: x0(0.42 + 0.12 * k),
            y: 0.165 + 0.05 * k * k,
            c: 0.46 - 0.08 * k,
            a: 9 + 4 * k,
            t: 0.1,
            m: 0.085,
          };
        },
        14,
      ),
      M.sw,
    );
    add(
      wing(
        s * 0.2,
        s * 0.47,
        (z) => {
          const k = (Math.abs(z) - 0.2) / 0.27;
          return {
            x: x0(0.1 + 0.07 * k),
            y: 0.485 - 0.02 * k,
            c: 0.215 - 0.05 * k,
            a: 14 + 6 * k,
            t: 0.09,
            m: 0.085,
          };
        },
        10,
      ),
      M.carbon,
    );
    plate(
      [
        [x0(0.5), 0.34],
        [x0(0.52), 0.42, x0(0.7), 0.45],
        [x0(0.9), 0.5, x0(1.02), 0.62],
        [x0(1.1), 0.7, x0(1.165), 0.68],
        [x0(1.175), 0.5, x0(1.11), 0.36],
        [x0(1.05), 0.22, x0(0.86), 0.15],
        [x0(0.62), 0.14, x0(0.5), 0.34],
      ],
      s * 0.68,
      0.005,
      M.swEnd,
    );
    for (let i = 0; i < 3; i++)
      plate(
        [
          [x0(0.3 + i * 0.07), 0.045],
          [x0(0.31 + i * 0.07), 0.2, x0(0.47 + i * 0.07), 0.215],
          [x0(0.62 + i * 0.05), 0.12],
          [x0(0.66 + i * 0.05), 0.045],
        ],
        s * (0.36 + i * 0.1),
        0.004,
        M.carbon,
      );
  }
  {
    const w = curve([
      [x0(0.24), 0.3],
      [x0(0.42), 0.62],
      [x0(0.6), 0.69],
      [x0(1.1), 0.69],
      [x0(1.22), 0.5],
      [x0(1.62), 0.46],
    ]);
    for (const s of [1, -1])
      for (const [m, dy] of [
        [M.floor, 0],
        [M.deck, 0.01],
      ])
        add(
          grid(60, 14, (u, v) => {
            const x = lerp(x0(0.24), x0(1.62), u),
              W = w(x)[1],
              r = clamp((x - x0(1.05)) / 0.57, 0, 1),
              t = clamp((Math.abs(v * W) - 0.22) / 0.1, 0, 1);
            return [
              x,
              0.032 +
                dy +
                0.2 * r ** 1.45 * t +
                0.03 * Math.sin(clamp((x - x0(0.24)) / 0.4, 0, 1) * Math.PI) * t,
              s * v * W,
            ];
          }),
          m,
        );
    for (const z of [-0.46, -0.3, 0.3, 0.46])
      plate(
        [
          [x0(1.12), 0.034],
          [x0(1.63), 0.05],
          [x0(1.63), 0.24],
          [x0(1.38), 0.15, x0(1.12), 0.05],
        ],
        z,
        0.004,
        M.carbon,
      );
  }

  /* ── rear wing: four stacked elements between big notched endplates ── */
  {
    const R = 0.5;
    [
      [1.415, 0.8, 0.365, 11, 0.1, 0.085],
      [1.728, 0.905, 0.17, 31, 0.1, 0.085],
      [1.846, 1.0, 0.135, 47, 0.1, 0.085],
      [1.92, 1.092, 0.1, 60, 0.1, 0.08],
    ].forEach(([x, y, c, a, t, m], i) =>
      add(
        wing(
          -R,
          R,
          (z) => ({ x: x0(x), y: y + (i ? 0 : 0.035 * Math.exp(-((z / 0.17) ** 2))), c, a, t, m }),
          36,
        ),
        i === 3 ? M.rwText : M.rw,
      ),
    );
    const EP = [
      [x0(1.375), 0.52],
      [x0(1.385), 1.06],
      [x0(1.4), 1.12, x0(1.44), 1.125],
      [x0(1.57), 1.13],
      [x0(1.6), 1.05, x0(1.65), 1.045],
      [x0(1.74), 1.06, x0(1.8), 1.165],
      [x0(1.97), 1.185],
      [x0(1.99), 1.185, x0(1.99), 1.16],
      [x0(1.955), 0.505],
      [x0(1.95), 0.49, x0(1.92), 0.49],
      [x0(1.4), 0.5],
    ];
    const outline = (P, z, r, mat) => {
      const s = new THREE.Shape();
      P.forEach((p, i) => {
        if (!i) s.moveTo(p[0], p[1]);
        else p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p);
      });
      s.closePath();
      const l = s
          .getSpacedPoints(110)
          .slice(0, -1)
          .map((p) => V(p.x, p.y, z)),
        c = new THREE.CurvePath();
      l.forEach((p, i) => c.add(new THREE.LineCurve3(p, l[(i + 1) % l.length])));
      add(new THREE.TubeGeometry(c, Math.round(150 * Q), r, 6, true), mat);
    };
    for (const s of [1, -1]) {
      plate(EP, s * 0.507, 0.006, M.ep);
      outline(EP, s * 0.507, 0.0085, M.hot);
      plate(
        [
          [x0(1.24), 0.44],
          [x0(1.33), 0.66, x0(1.47), 0.8],
          [x0(1.6), 0.815],
          [x0(1.45), 0.66, x0(1.4), 0.42],
        ],
        s * 0.115,
        0.007,
        M.carbon,
      );
      rod(V(x0(1.3), 0.5, s * 0.17), V(x0(1.72), 0.9, s * 0.4), 0.007, 0.007, M.frame);
    }
  }

  /* ── tail: access panel, jacking bar, high-voltage cables, brake light ── */
  {
    const b = add(new THREE.BoxGeometry(0.012, 0.315, 0.435, 1, 1, 1), M.tail);
    b.position.set(x0(1.727), 0.288, 0);
    for (const z of [-0.2, 0, 0.2])
      for (const y of [0.145, 0.43]) {
        const q = add(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8), M.metal);
        q.rotation.z = Math.PI / 2;
        q.position.set(x0(1.735), y, z);
      }
    tube(
      [V(x0(1.745), 0.152, -0.19), V(x0(1.752), 0.15, 0), V(x0(1.745), 0.152, 0.19)],
      0.0125,
      M.orange,
      false,
      10,
    );
    for (const z of [-0.09, 0.09])
      rod(V(x0(1.72), 0.18, z), V(x0(1.748), 0.152, z), 0.008, 0.008, M.orange);
    const l = add(new THREE.BoxGeometry(0.018, 0.03, 0.13), "light");
    l.position.set(x0(1.735), 0.5, 0);
    const mb = add(new THREE.BoxGeometry(0.2, 0.11, 0.26), M.dark);
    mb.position.set(x0(1.47), 0.5, 0);
    mb.rotation.z = -0.1;
  }

  /* ── wheels: 16-inch slicks on 10-inch rims with the motor in the hub ── */
  const wheels = [];
  function wheel(x, z, w, s) {
    const g = new THREE.Group(),
      spin = new THREE.Group(),
      r = 0.203,
      h = w / 2,
      T = (geo, m, y = 0) => {
        const q = add(geo, m, spin);
        q.position.y = y;
        return q;
      };
    const c = new THREE.SplineCurve(
      [
        [0.128, -h * 0.8],
        [0.14, -h * 0.95],
        [0.16, -h],
        [0.184, -h * 0.95],
        [0.198, -h * 0.8],
        [r, -h * 0.5],
        [r, 0],
        [r, h * 0.5],
        [0.198, h * 0.8],
        [0.184, h * 0.95],
        [0.16, h],
        [0.14, h * 0.95],
        [0.128, h * 0.8],
      ].map((p) => new THREE.Vector2(...p)),
    ).getPoints(Q > 0.45 ? 34 : 16);
    T(new THREE.LatheGeometry(c, Q > 0.45 ? 48 : 24), M.tyre);
    T(new THREE.CylinderGeometry(0.129, 0.129, w * 0.84, 40, 1, true), M.rimm);
    for (const e of [-1, 1])
      T(new THREE.TorusGeometry(0.129, 0.0045, 8, 44).rotateX(Math.PI / 2), M.rimm, e * h * 0.84);
    for (let i = 0; i < 8; i++)
      for (const o of [-0.1, 0.1]) {
        const a = (i / 8) * 2 * Math.PI + o,
          b = T(new THREE.BoxGeometry(0.088, 0.012, 0.0085), M.rimm, s * h * 0.5);
        b.position.x = Math.cos(a) * 0.083;
        b.position.z = Math.sin(a) * 0.083;
        b.rotation.y = -a + o * 1.5;
        b.rotation.z = 0;
      }
    T(new THREE.CylinderGeometry(0.036, 0.046, 0.03, 20), M.rimm, s * h * 0.52);
    T(new THREE.CylinderGeometry(0.013, 0.017, 0.03, 6), M.hot, s * (h * 0.52 + 0.02));
    T(new THREE.CylinderGeometry(0.092, 0.092, 0.005, 40), M.disc, s * h * 0.12);
    T(new THREE.CircleGeometry(0.127, 32), M.dark, -s * h * 0.55).rotation.x = -Math.PI / 2;
    spin.rotation.x = Math.PI / 2;
    g.add(spin);
    g.userData.at = [x, r, z];
    wheels.push(g);
  }
  for (const s of [1, -1]) {
    wheel(x0(0), s * 0.605, 0.19, s);
    wheel(x0(WB), s * 0.585, 0.2, s);
    const f = (a, b, w = 0.01, h = 0.008, m = M.frame) =>
      rod(V(x0(a[0]), a[1], s * a[2]), V(x0(b[0]), b[1], s * b[2]), w, h, m);
    f([-0.2, 0.36, 0.155], [-0.005, 0.292, 0.505]);
    f([0.19, 0.385, 0.215], [0.005, 0.292, 0.505]);
    f([-0.2, 0.215, 0.14], [-0.005, 0.115, 0.515]);
    f([0.2, 0.19, 0.205], [0.005, 0.115, 0.515]);
    f([0.02, 0.125, 0.495], [0.1, 0.6, 0.185], 0.011, 0.011);
    f([-0.085, 0.245, 0.16], [-0.072, 0.205, 0.505], 0.008, 0.008);
    f([1.3, 0.375, 0.24], [WB - 0.005, 0.292, 0.485]);
    f([1.66, 0.36, 0.225], [WB + 0.005, 0.292, 0.485]);
    f([1.3, 0.165, 0.235], [WB - 0.005, 0.115, 0.495]);
    f([1.66, 0.16, 0.22], [WB + 0.005, 0.115, 0.495]);
    f([WB, 0.125, 0.475], [1.4, 0.47, 0.2], 0.011, 0.011);
    for (const [x, z] of [
      [0, 0.505],
      [WB, 0.485],
    ]) {
      const u = add(new THREE.CylinderGeometry(0.056, 0.056, 0.115, 24), M.metal);
      u.rotation.x = Math.PI / 2;
      u.position.set(x0(x), 0.203, s * (z - 0.045));
      const p = add(new THREE.BoxGeometry(0.05, 0.215, 0.022), M.metal);
      p.position.set(x0(x), 0.203, s * (z + 0.012));
    }
    tube(
      [V(x0(0.06), 0.33, s * 0.19), V(x0(0.03), 0.36, s * 0.32), V(x0(0.0), 0.235, s * 0.43)],
      0.0085,
      M.orange,
      false,
      16,
    );
    tube(
      [
        V(x0(1.6), 0.43, s * 0.13),
        V(x0(1.62), 0.47, s * 0.27),
        V(x0(1.58), 0.34, s * 0.38),
        V(x0(WB), 0.225, s * 0.425),
      ],
      0.0105,
      M.orange,
      false,
      20,
    );
  }

  const bake = (root) => {
    root.updateMatrixWorld(true);
    const by = {};
    root.traverse((o) => {
      if (!o.isMesh) return;
      let g = o.geometry;
      if (g.index) g = g.toNonIndexed();
      else g = g.clone();
      for (const k of Object.keys(g.attributes))
        if (k !== "position" && k !== "normal") g.deleteAttribute(k);
      g.applyMatrix4(o.matrixWorld);
      (by[o.userData.mat] ??= []).push(g);
    });
    return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, mergeGeometries(v)]));
  };
  return { body: bake(car), wheels: wheels.map((g) => ({ at: g.userData.at, parts: bake(g) })) };
}
