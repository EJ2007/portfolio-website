/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
// Original open-wheel car, built from code. Nose points to -x, y is up, units are metres.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  RAD = Math.PI / 180;
const AXLE_F = -1.75,
  AXLE_R = 1.75;

/** Q scales the mesh detail. Returns merged geometry per material, for the body and each wheel. */
export function buildCar(Q = 1) {
  const M = new Proxy({}, { get: (_, k) => k }); // materials are just names here
  const car = new THREE.Group();
  const add = (geo, mat, parent = car) => {
    const m = new THREE.Mesh(geo);
    m.userData.mat = typeof mat === "string" ? mat : "light";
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

  /* ───────── The car ───────── */
  // nose, survival cell and tail, with a real cockpit opening
  const CK = { x: -0.22, rx: 0.44, rz: 0.205 };
  add(
    loft(
      [
        [-2.66, 0, 0.215, 0.012, 0.008, 0.008, 2.2],
        [-2.62, 0, 0.218, 0.075, 0.028, 0.028, 2.3],
        [-2.45, 0, 0.235, 0.118, 0.052, 0.05, 2.6],
        [-2.0, 0, 0.31, 0.15, 0.09, 0.09, 2.8],
        [-1.4, 0, 0.4, 0.195, 0.145, 0.15, 3],
        [-0.9, 0, 0.44, 0.245, 0.185, 0.24, 3.1],
        [-0.3, 0, 0.44, 0.315, 0.21, 0.32, 3.2],
        [0.3, 0, 0.44, 0.345, 0.22, 0.32, 3],
        [0.95, 0, 0.43, 0.31, 0.23, 0.3, 2.6],
        [1.55, 0, 0.41, 0.2, 0.19, 0.22, 2.4],
        [2.05, 0, 0.38, 0.095, 0.1, 0.1, 2.2],
        [2.2, 0, 0.37, 0.05, 0.05, 0.05, 2],
      ],
      190,
      96,
      (P) => {
        const r = ((P[0] - CK.x) / CK.rx) ** 4 + (P[2] / CK.rz) ** 4;
        if (P[1] > 0.5 && r < 1.15) P[1] -= 0.3 * clamp((1.15 - r) / 0.25, 0, 1);
        return P;
      },
    ),
    M.paint,
  );
  {
    // cockpit rim, padding, driver
    const rimPts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      const x = CK.x + CK.rx * 1.03 * Math.sign(c) * Math.abs(c) ** 0.5,
        z = CK.rz * 1.04 * Math.sign(s) * Math.abs(s) ** 0.5;
      rimPts.push(V(x, 0.64 + (x + 0.62) * 0.022, z));
    }
    tube(rimPts, 0.03, M.carbon, true, 160);
    ball([-0.22, 0.44, 0], [0.42, 0.1, 0.19], M.dark);
    ball([-0.02, 0.725, 0], [0.142, 0.142, 0.122], M.pale);
    ball([-0.058, 0.727, 0], [0.118, 0.052, 0.113], M.visor);
    const st = ball([-0.02, 0.733, 0], [0.1435, 0.1435, 0.022], M.hot);
    st.castShadow = false;
    ball([0.1, 0.63, 0], [0.17, 0.075, 0.19], M.carbon);
    const sw = add(new THREE.TorusGeometry(0.085, 0.014, 8, 28), M.carbon);
    sw.position.set(-0.44, 0.6, 0);
    sw.rotation.set(0, Math.PI / 2, 0);
    sw.scale.y = 0.6;
  }
  // airbox and engine cover
  add(
    loft(
      [
        [0.17, 0, 0.8, 0.098, 0.098, 0.13, 2.5],
        [0.3, 0, 0.79, 0.112, 0.118, 0.2, 2.4],
        [0.7, 0, 0.74, 0.125, 0.13, 0.25, 2.2],
        [1.2, 0, 0.66, 0.092, 0.115, 0.25, 2],
        [1.7, 0, 0.565, 0.045, 0.085, 0.2, 2],
        [2.02, 0, 0.5, 0.014, 0.05, 0.12, 2],
      ],
      70,
      48,
    ),
    M.paint,
  );
  {
    const m = add(new THREE.CircleGeometry(1, 32), M.dark);
    m.position.set(0.185, 0.792, 0);
    m.rotation.y = -Math.PI / 2;
    m.scale.set(0.086, 0.098, 1);
    const lip = add(new THREE.TorusGeometry(1, 0.09, 10, 40), M.carbon);
    lip.position.set(0.172, 0.79, 0);
    lip.rotation.y = -Math.PI / 2;
    lip.scale.set(0.096, 0.108, 0.12);
  }
  plate(
    [
      [0.75, 0.8],
      [1.2, 0.8, 1.92, 0.735],
      [1.99, 0.725, 2.0, 0.66],
      [2.0, 0.5],
      [1.0, 0.6],
    ],
    0,
    0.008,
    M.paint,
  );
  {
    const t = add(new THREE.CapsuleGeometry(0.026, 0.1, 6, 14), M.hot);
    t.rotation.x = Math.PI / 2;
    t.position.set(0.29, 0.945, 0);
    rod(V(0.3, 0.9, 0), V(0.3, 0.94, 0), 0.02, 0.012);
  }
  // halo
  tube(
    [
      V(0.17, 0.55, 0.262),
      V(0.1, 0.775, 0.258),
      V(-0.12, 0.842, 0.236),
      V(-0.36, 0.862, 0.165),
      V(-0.505, 0.866, 0),
      V(-0.36, 0.862, -0.165),
      V(-0.12, 0.842, -0.236),
      V(0.1, 0.775, -0.258),
      V(0.17, 0.55, -0.262),
    ],
    0.025,
    M.carbon,
    false,
    90,
  );
  rod(V(-0.5, 0.862, 0), V(-0.71, 0.625, 0), 0.028, 0.013);

  for (const s of [1, -1]) {
    // sidepod with undercut and inlet
    const pod = [
      [-0.3, 0.5, 0.455, 0.185, 0.105, 0.085, 3.6],
      [-0.16, 0.505, 0.445, 0.205, 0.135, 0.125, 3.6],
      [0.15, 0.5, 0.42, 0.225, 0.155, 0.17, 3.4],
      [0.55, 0.465, 0.385, 0.225, 0.155, 0.18, 3],
      [1.0, 0.375, 0.34, 0.195, 0.135, 0.17, 2.7],
      [1.45, 0.265, 0.3, 0.135, 0.1, 0.14, 2.4],
      [1.85, 0.17, 0.27, 0.06, 0.05, 0.08, 2.2],
    ];
    add(
      loft(
        pod,
        80,
        56,
        (P) => {
          const u = clamp((0.36 - P[1]) / 0.2, 0, 1);
          P[2] -=
            s *
            0.16 *
            u *
            u *
            clamp((Math.abs(P[2]) - 0.38) / 0.3, 0, 1) *
            clamp((1.2 - P[0]) / 0.8, 0, 1);
          return P;
        },
        s,
      ),
      M.paint,
    );
    const sh = new THREE.Shape(),
      lip = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * 2 * Math.PI,
        c = Math.cos(a),
        q = Math.sin(a),
        e = 2 / 3.6,
        z = 0.5 + 0.18 * Math.sign(c) * Math.abs(c) ** e,
        y = 0.455 + (q > 0 ? 0.1 : 0.08) * Math.sign(q) * Math.abs(q) ** e;
      i ? sh.lineTo(z, y) : sh.moveTo(z, y);
      if (i < 48) lip.push(V(-0.3, y, s * z));
    }
    const inlet = add(new THREE.ShapeGeometry(sh), M.dark);
    inlet.rotation.y = -Math.PI / 2;
    inlet.scale.x = s;
    inlet.position.x = -0.285;
    tube(lip, 0.009, M.carbon, true, 120);
    // mirrors
    ball([-0.5, 0.7, s * 0.47], [0.05, 0.034, 0.085], M.paint);
    rod(V(-0.48, 0.69, s * 0.44), V(-0.42, 0.57, s * 0.3), 0.018, 0.008);
    // floor-edge fences and engine-cover cooling louvres
    for (let i = 0; i < 4; i++) {
      const z = s * (0.3 + i * 0.1);
      plate(
        [
          [-1.02 + i * 0.05, 0.055],
          [-1.0 + i * 0.05, 0.21, -0.8 + i * 0.05, 0.215],
          [-0.45, 0.13],
          [-0.4, 0.055],
        ],
        z,
        0.006,
        M.carbon,
      );
    }
    for (let i = 0; i < 5; i++) {
      const m = add(new THREE.BoxGeometry(0.012, 0.006, 0.13 - 0.012 * i), M.dark);
      m.position.set(0.35 + i * 0.085, 0.538 - i * 0.0085 - i * i * 0.0012, s * (0.47 - i * 0.012));
      m.rotation.y = s * 0.25;
      m.castShadow = false;
    }
  }
  // floor and diffuser, one sheet per side
  {
    const w = curve([
      [-1.05, 0.26],
      [-0.85, 0.52],
      [-0.5, 0.7],
      [0.3, 0.76],
      [1.0, 0.74],
      [1.28, 0.56],
      [1.6, 0.535],
      [2.28, 0.535],
    ]);
    for (const s of [1, -1])
      for (const [mat, dy] of [
        [M.floor, 0],
        [M.deck, 0.016],
      ])
        add(
          grid(Math.round(90 * Q), Q > 0.45 ? 14 : 8, (u, v) => {
            const x = lerp(-1.05, 2.28, u),
              W = w(x)[1],
              r = clamp((x - 1.45) / 0.83, 0, 1),
              e = clamp((v - 0.86) / 0.14, 0, 1);
            return [
              x,
              0.05 + dy + 0.23 * r ** 1.5 + 0.03 * e * e * (1 - r) * clamp((x + 1) / 0.4, 0, 1),
              s * v * W,
            ];
          }),
          mat,
        );
    for (const z of [-0.535, -0.27, 0.27, 0.535])
      plate(
        [
          [1.5, 0.055],
          [2.29, 0.055],
          [2.29, 0.3],
          [1.95, 0.18, 1.5, 0.07],
        ],
        z,
        0.007,
        M.carbon,
      );
    plate(
      [
        [-0.95, 0.028],
        [1.5, 0.028],
        [1.5, 0.05],
        [-1.0, 0.05],
      ],
      0,
      0.3,
      M.dark,
    );
  }
  // front wing: fixed mainplane, moving flaps
  const fFlaps = new THREE.Group();
  {
    const HS = 0.925,
      arch = (z) => 0.035 * Math.exp(-((z / 0.28) ** 2));
    add(
      wing(
        -HS,
        HS,
        (z) => {
          const k = Math.abs(z) / HS;
          return {
            x: -2.77 + 0.13 * k * k,
            y: 0.085 + arch(z) + 0.012 * k,
            c: 0.27 - 0.05 * k,
            a: 3 + 3 * k,
            t: 0.1,
            m: 0.05,
          };
        },
        50,
      ),
      M.fw,
    );
    fFlaps.position.set(-2.54, 0.115, 0);
    car.add(fFlaps);
    const rows = [
      [0, 0, 0.155, 20, M.fw],
      [0.112, 0.05, 0.135, 29, M.fw],
      [0.205, 0.108, 0.105, 37, M.fwHot],
    ];
    for (const s of [1, -1])
      rows.forEach(([x, y, c, a, m], i) =>
        add(
          wing(
            s * 0.135,
            s * (HS - 0.008),
            (z) => {
              const k = Math.abs(z) / HS,
                q = clamp((k - 0.14) / 0.35, 0, 1),
                e = q * q * (3 - 2 * q);
              return {
                x: x * (0.8 + 0.2 * e) + 0.1 * k * k,
                y: y * (0.45 + 0.55 * e) + 0.012 * k,
                c: c * (0.72 + 0.28 * e) * (1 - 0.12 * k),
                a: a * (0.62 + 0.38 * e),
                t: 0.1,
                m: 0.075,
              };
            },
            30,
          ),
          m,
          fFlaps,
        ),
      );
    for (const s of [1, -1]) {
      plate(
        [
          [-2.7, 0.045],
          [-2.72, 0.1, -2.6, 0.17],
          [-2.42, 0.29, -2.17, 0.315],
          [-2.12, 0.3, -2.12, 0.24],
          [-2.12, 0.045],
        ],
        s * 0.93,
        0.01,
        M.paint,
      );
      plate(
        [
          [-2.62, 0.042],
          [-2.62, 0.054],
          [-2.12, 0.054],
          [-2.12, 0.042],
        ],
        s * 0.965,
        0.07,
        M.carbon,
      );
      plate(
        [
          [-2.62, 0.12],
          [-2.58, 0.205],
          [-2.4, 0.21],
          [-2.5, 0.11],
        ],
        s * 0.062,
        0.01,
        M.carbon,
      );
    }
  }
  // rear wing: main and flap turn together
  const rWing = new THREE.Group();
  {
    const HS = 0.485;
    rWing.position.set(2.1, 0.8, 0);
    car.add(rWing);
    add(
      wing(
        -HS,
        HS,
        (z) => {
          const k = Math.abs(z) / HS;
          return { x: 0, y: -0.035 * (1 - k * k), c: 0.27, a: 8, t: 0.12, m: 0.09 };
        },
        40,
      ),
      M.rw,
      rWing,
    );
    add(
      wing(
        -HS,
        HS,
        (z) => {
          const k = Math.abs(z) / HS;
          return { x: 0.245, y: 0.058 - 0.025 * (1 - k * k), c: 0.165, a: 30, t: 0.1, m: 0.08 };
        },
        40,
      ),
      M.rwHot,
      rWing,
    );
    add(
      wing(
        -0.46,
        0.46,
        (z) => ({ x: 2.1, y: 0.4 - 0.02 * Math.cos(z * 3), c: 0.16, a: 16, t: 0.11, m: 0.08 }),
        30,
      ),
      M.rw,
    );
    for (const s of [1, -1])
      plate(
        [
          [2.03, 0.92],
          [2.04, 0.965, 2.12, 0.97],
          [2.5, 0.99],
          [2.56, 0.985, 2.56, 0.92],
          [2.55, 0.7, 2.46, 0.56],
          [2.4, 0.4, 2.36, 0.27],
          [2.12, 0.27],
          [2.18, 0.5, 2.06, 0.68],
        ],
        s * 0.497,
        0.012,
        M.paint,
      );
    for (const s of [1, -1])
      plate(
        [
          [2.05, 0.36],
          [2.03, 0.6, 2.1, 0.775],
          [2.2, 0.775],
          [2.13, 0.6, 2.17, 0.36],
        ],
        s * 0.075,
        0.01,
        M.carbon,
      );
    const rl = add(
      new THREE.BoxGeometry(0.03, 0.085, 0.05),
      new THREE.MeshStandardMaterial({
        color: "#300",
        emissive: "#ff1a0a",
        emissiveIntensity: 2.2,
      }),
    );
    rl.position.set(2.215, 0.33, 0);
  }
  // wheels
  const wheels = [];
  function wheel(x, z, w, s) {
    const g = new THREE.Group(),
      r = 0.36,
      h = w / 2,
      pts = [
        [0.232, -h * 0.86],
        [0.262, -h * 0.97],
        [0.3, -h],
        [0.335, -h * 0.94],
        [0.353, -h * 0.8],
        [r, -h * 0.55],
        [r, 0],
        [r, h * 0.55],
        [0.353, h * 0.8],
        [0.335, h * 0.94],
        [0.3, h],
        [0.262, h * 0.97],
        [0.232, h * 0.86],
      ];
    const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(
        Q > 0.45 ? 30 : 14,
      ),
      spin = new THREE.Group();
    const T = (geo, m, y = 0) => {
      const q = add(geo, m, spin);
      q.position.y = y;
      return q;
    };
    T(new THREE.LatheGeometry(c, Q > 0.45 ? 48 : 26), M.tyre);
    // sidewall marks, so you can see it turn
    for (let k = 0; k < 2; k++) {
      const a = T(
        new THREE.RingGeometry(0.296, 0.312, 40, 1, k * Math.PI + 0.25, Math.PI * 0.62),
        M.hot,
        s * (h + 0.0015),
      );
      a.rotation.x = -Math.PI / 2;
      a.castShadow = false;
    }
    T(new THREE.CylinderGeometry(0.236, 0.236, w * 0.8, 48, 1, true), M.rimm);
    T(
      new THREE.LatheGeometry(
        [
          [0, 0.03],
          [0.05, 0.03],
          [0.06, 0.012],
          [0.2, -0.012],
          [0.226, 0.004],
          [0.236, 0.004],
        ].map((p) => new THREE.Vector2(p[0], s * p[1])),
        56,
      ),
      M.rimm,
      s * h * 0.8,
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * Math.PI,
        b = T(new THREE.BoxGeometry(0.125, 0.012, 0.02), M.carbon, s * (h * 0.8 + 0.006));
      b.position.x = Math.cos(a) * 0.135;
      b.position.z = Math.sin(a) * 0.135;
      b.rotation.y = -a + 0.35;
      b.castShadow = false;
    }
    T(new THREE.CylinderGeometry(0.028, 0.034, 0.03, 6), M.hot, s * (h * 0.8 + 0.035));
    T(new THREE.CircleGeometry(0.236, 40), M.dark, -s * h * 0.7).rotation.x = -Math.PI / 2;
    spin.rotation.x = Math.PI / 2;
    g.add(spin);
    g.userData.at = [x, r, z];
    wheels.push(g);
  }
  for (const s of [1, -1]) {
    wheel(AXLE_F, s * 0.8, 0.29, -s * -1);
    wheel(AXLE_R, s * 0.765, 0.37, s);
    // suspension
    const f = (a, b, w = 0.03, h = 0.008) =>
      rod(V(a[0], a[1], s * a[2]), V(b[0], b[1], s * b[2]), w, h);
    f([-1.98, 0.41, 0.13], [-1.77, 0.5, 0.68]);
    f([-1.42, 0.49, 0.17], [-1.73, 0.5, 0.68]);
    f([-1.98, 0.25, 0.12], [-1.77, 0.22, 0.68]);
    f([-1.42, 0.29, 0.16], [-1.73, 0.22, 0.68]);
    f([-1.5, 0.5, 0.15], [-1.75, 0.27, 0.62], 0.018, 0.01);
    f([-1.9, 0.34, 0.13], [-1.88, 0.36, 0.68], 0.02, 0.008);
    f([1.32, 0.46, 0.2], [1.72, 0.5, 0.6]);
    f([1.98, 0.43, 0.1], [1.78, 0.5, 0.6]);
    f([1.32, 0.26, 0.2], [1.72, 0.22, 0.6]);
    f([1.98, 0.29, 0.1], [1.78, 0.22, 0.6]);
    f([1.45, 0.52, 0.16], [1.72, 0.27, 0.56], 0.018, 0.01);
    f([1.75, 0.36, 0.1], [1.75, 0.36, 0.6], 0.022, 0.022);
    // brake ducts
    const d = add(new THREE.CylinderGeometry(0.19, 0.2, 0.05, 36), M.carbon);
    d.rotation.x = Math.PI / 2;
    d.position.set(AXLE_F, 0.36, s * 0.66);
    const e = add(new THREE.CylinderGeometry(0.19, 0.2, 0.05, 36), M.carbon);
    e.rotation.x = Math.PI / 2;
    e.position.set(AXLE_R, 0.36, s * 0.575);
  }

  fFlaps.rotation.z = -6 * RAD;
  rWing.rotation.z = -5 * RAD; // Montreal runs little wing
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
