// The opening scene: a valley in Korea or Canada, built in 3D and drawn under
// the visitor's own sky. It draws into a texture first, so the last step can
// soften the edges and dissolve the picture into triangles.
// createScene(gl, small) gives back { draw, mosaic, camera }.
{
  const { PI, sin, cos, abs, floor, sqrt, exp, log, hypot, min, max, random } = Math, TAU = PI * 2;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

  // Sky colours for key hours, the same as the site: hour, top, bottom, land, darkness.
  const KEYS = [[0, '#081433', '#1d3a75', '#0a1734', 1], [4.5, '#0c1c45', '#33508f', '#0d1d40', 1], [6.2, '#27407f', '#f0a79a', '#2a3563', .55], [8.5, '#2a68b0', '#b4daf3', '#3d6a8f', 0], [13, '#1f62b3', '#a5d4f4', '#3f7396', 0], [17, '#2a5ca5', '#f3cda6', '#46648a', .05], [19, '#2b2f70', '#e8776f', '#2a2c5c', .6], [21, '#0d1d48', '#3b4c8f', '#0e1d42', 1], [24, '#081433', '#1d3a75', '#0a1734', 1]];
  function skyAt(hour, aspect = 1.6) {
    const n = max(1, KEYS.findIndex(k => k[0] >= hour)), a = KEYS[n - 1], b = KEYS[n], t = (hour - a[0]) / (b[0] - a[0]), dark = a[4] + (b[4] - a[4]) * t;
    // The sun rises and sets behind the ridges and is above the frame in
    // between, so it never sits behind the words. The moon stays on the right.
    const day = hour > 5.6 && hour < 19.4, k = (hour - 12.5) / 6.9, low = abs(k) ** 1.5, narrow = min(1, aspect / 1.6);
    const at = day ? [k * .3 * narrow, .66 - .69 * low, -1] : [.27 * narrow, .165, -1], l = hypot(...at), warm = smooth(.45, .95, abs(k));
    return { top: blend(rgb(a[1]), rgb(b[1]), t), low: blend(rgb(a[2]), rgb(b[2]), t), land: blend(rgb(a[3]), rgb(b[3]), t), dark, sun: at.map(c => c / l), light: day ? blend([1, .97, .9], [1, .62, .38], warm).map(c => c * (1.15 - .55 * dark)) : [.3, .4, .64], day: day ? 1 : 0 };
  }

  // ---- Noise ----
  const grid = new Float32Array(65536).map(() => random()), at = (x, y) => grid[((y & 255) << 8) | (x & 255)];
  const noise = (x, y) => { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  const fbm = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
  const ridged = (x, y, n = 5) => { let s = 0, a = .55, w = 1; for (let i = 0; i < n; i++) { const r = (1 - abs(2 * noise(x, y) - 1)) ** 2; s += a * r * w; w = min(1, r * 1.4); x = x * 2.07 + 31; y = y * 2.07 + 7; a *= .5; } return s; };

  // ---- The land ----
  const GROUND = -.77, FLOOR = -10, bend = z => 7 * sin(z * .045 + .4) - 2;
  const knoll = (x, z) => GROUND - .03 * max(0, z - 1.4) ** 1.35 - .34 * max(0, -z - 1.7) ** 1.6 - .085 * max(0, abs(x) - 2.3) ** 1.75 + .16 * (fbm(x * .7 + 5, z * .7, 3) - .45) * smooth(1.5, 3, hypot(x, z));
  const HEIGHT = {
    kr(x, z) {
      const s = abs(x - bend(z)), back = smooth(-1, -20, z), side = smooth(2.5, 30, s);
      let y = FLOOR - .5 + 1.1 * fbm(x * .2, z * .2, 3) + side * back * (7.5 + 10 * fbm(x * .055, z * .055 + 3) + 5.5 * ridged(x * .07 + 9, z * .07));
      y += smooth(-58, -100, z) * (2 + 23 * ridged(x * .017 + 4.2, z * .02 + 1)) * (.55 + .45 * smooth(0, 40, s));
      return join(knoll(x, z), y);
    },
    ca(x, z) {
      const s = abs(x - bend(z) * .5 + 1), back = smooth(-1, -20, z), side = smooth(9, 36, s);
      let y = FLOOR - 1.5 * smooth(17, 6, s) + .8 * fbm(x * .2, z * .2, 3) + side * back * (5.5 + 9 * fbm(x * .06, z * .06 + 8) + 7 * ridged(x * .06 + 2, z * .06));
      y += smooth(-62, -112, z) * (4 + 37 * ridged(x * .0165 + 7.7, z * .018 + 2.6)) * (.4 + .6 * smooth(0, 55, s));
      return join(knoll(x, z), y);
    },
  };
  function join(a, b) { const h = clamp(.5 + (a - b) / 3); return b + (a - b) * h + 1.5 * h * (1 - h); }
  const pathAt = z => .5 + .55 * sin(z * .55 - .3) + .1 * z;

  function land(height, small) {
    const NX = small ? 190 : 300, NZ = small ? 170 : 250, v = new Float32Array((NX + 1) * (NZ + 1) * 6), idx = new Uint32Array(NX * NZ * 6);
    let k = 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const d = 2 * 85 ** (j / NZ), z = 16 - d, x = (2 * i / NX - 1) * (.85 * d + 6); v[k] = x; v[k + 1] = height(x, z); v[k + 2] = z; k += 6; }
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const p = (a, b) => ((clamp(b, 0, NZ) * (NX + 1)) + clamp(a, 0, NX)) * 6, l = p(i - 1, j), r = p(i + 1, j), n = p(i, j + 1), f = p(i, j - 1), o = p(i, j);
      const ax = v[r] - v[l], ay = v[r + 1] - v[l + 1], az = v[r + 2] - v[l + 2], bx = v[n] - v[f], by = v[n + 1] - v[f + 1], bz = v[n + 2] - v[f + 2];
      const c = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], q = hypot(...c) * (c[1] < 0 ? -1 : 1); v[o + 3] = c[0] / q; v[o + 4] = c[1] / q; v[o + 5] = c[2] / q;
    }
    k = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6; }
    return { v, idx };
  }

  // Trees: x, y, z, height, picture (0 to 5), shade. Nearest first.
  function trees(place, height, small) {
    const out = [], want = small ? 5200 : 15000;
    for (let i = 0; i < want * 3 && out.length < want; i++) {
      const d = 12 * 9.5 ** (random() ** .8), z = 13 - d, x = (random() * 2 - 1) * (.62 * d + 5); if (z > -5 && abs(x) < 7.5) continue;
      const y = height(x, z), slope = abs(height(x + .4, z) - y) / .4; if (y < FLOOR + .55 || slope > 1.5) continue;
      const wood = fbm(x * .09 + 40, z * .09, 3); if (wood < (y < FLOOR + 1.6 ? .5 : .3)) continue; if (place === 'ca' && y > 5 + 5 * wood) continue; if (y > 13) continue;
      out.push([x, y - .06, z, (.85 + .75 * random()) * (place === 'ca' ? 1.15 : .95), place === 'ca' ? floor(random() * 2) : wood > .52 ? 2 + floor(random() * 2) : 4 + floor(random() * 2), random()]);
    }
    const near = place === 'ca' ? [[-3.3, -1.5, 3, 0], [-4.4, -.4, 2.3, 1], [2.9, -2.1, 3.3, 1], [3.9, -1, 2.5, 0], [5.6, -.3, 3.4, 0], [-6.3, -1.2, 3.7, 1], [7.5, -1.6, 3, 1], [-8.2, -.2, 3.1, 0], [-2.1, -2.6, 2.2, 1]]
      : [[-2.75, -1.6, 2.9, 2], [3.5, -1.9, 2.3, 3], [-5.4, -1.3, 2.7, 3], [5.9, -1, 3.1, 2], [-7.7, -.6, 3, 4], [8, -1.8, 2.8, 5], [-4, -2.6, 1.9, 5], [4.8, -2.9, 1.9, 4]];
    for (const [x, z, h, kind] of near) out.push([x, height(x, z) - .05, z, h, kind, .35 + random() * .3]);
    return out.sort((a, b) => b[2] - a[2]).flat();
  }

  function grass(place, height, small) {
    const out = [], want = (small ? 9000 : 26000) * (place === 'ca' ? .035 : 1);
    for (let i = 0; i < want * 4 && out.length < want; i++) {
      const z = 8.5 - 11.5 * random() ** .8, x = (random() * 2 - 1) * (4 + .3 * (9 - z)), q = x * cos(.5) - z * sin(.5), w = x * sin(.5) + z * cos(.5);
      if (abs(q) < 1.12 && abs(w) < .86) continue; if (abs(x - pathAt(z)) < .34 && z > .3) continue;
      const clump = fbm(x * 1.6, z * 1.6 + 60, 3); if (clump < .26 + .26 * random()) continue;
      out.push([x, height(x, z) - .01, z, (.05 + .23 * random() * clump * clump * 3) * (place === 'ca' ? 1.3 : 1), random() * TAU, random()]);
    }
    return out.flat();
  }

  // ---- The house ----
  // Same curves as the triangle hanok in constellation-shapes.js.
  function builder() {
    const v = [], idx = [], sub = (a, b) => a.map((c, i) => c - b[i]);
    const plane = (nu, nw, f, mat, uv = (u, w) => [u, w]) => { const base = v.length / 9, e = .002; for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nw, a = sub(f(u + e, w), f(u - e, w)), b = sub(f(u, w + e), f(u, w - e)), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = hypot(...n) || 1; v.push(...f(u, w), ...n.map(c => c / l), ...uv(u, w), mat); } for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const p = base + j * (nu + 1) + i, q = p + nu + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); } };
    const box = (x0, x1, y0, y1, z0, z1, mat) => { const X = u => x0 + (x1 - x0) * u, Y = u => y0 + (y1 - y0) * u, Z = u => z0 + (z1 - z0) * u; for (const s of [0, 1]) { plane(1, 1, (u, w) => [X(u), Y(w), Z(s)], mat, (u, w) => [X(u) * 8, Y(w) * 8]); plane(1, 1, (u, w) => [X(s), Y(w), Z(u)], mat, (u, w) => [Z(u) * 8, Y(w) * 8]); plane(1, 1, (u, w) => [X(u), Y(s), Z(w)], mat, (u, w) => [X(u) * 8, Z(w) * 8]); } };
    const tube = (n, f, r, mat, tall = 1) => plane(n, 7, (u, w) => { const [x, y, z] = f(u), a = w * TAU, t = sub(f(u + .01), f(u - .01)), l = hypot(t[0], t[2]) || 1; return [x + cos(a) * r * -t[2] / l, y + sin(a) * r * tall, z + cos(a) * r * t[0] / l]; }, mat);
    return { v, idx, plane, box, tube, turn(a) { const c = cos(a), s = sin(a); for (let i = 0; i < v.length; i += 9) for (const o of [0, 3]) { const x = v[i + o], z = v[i + o + 2]; v[i + o] = x * c + z * s; v[i + o + 2] = -x * s + z * c; } return { v: new Float32Array(v), idx: new Uint32Array(idx) }; } };
  }
  const HOUSE = {
    kr() {
      const m = builder(), X = v => v < .42 ? .62 + .1 * v : .662 + .56 * max(0, (v - .42) / .58) ** 1.15, Z = v => .86 * v, Y = v => .06 + .62 * max(0, 1 - v) ** 1.6, up = (v, k) => .2 * v * v * abs(k) ** 3.2, rib = .058;
      for (const f of [1, -1]) {
        m.plane(40, 16, (u, v) => [(2 * u - 1) * X(v), Y(v) + up(v, 2 * u - 1), f * Z(v)], 0, (u, v) => [(2 * u - 1) * X(v) / rib, v * 16]);
        m.plane(26, 12, (u, w) => { const v = .42 + .58 * w; return [f * X(v), Y(v) + up(v, 2 * u - 1), (2 * u - 1) * Z(v)]; }, 0, (u, w) => [(2 * u - 1) * Z(.42 + .58 * w) / rib, w * 10]);
        m.plane(12, 6, (u, w) => [f * (X(.36) - .02), Y(.42) + (Y(.42 * abs(2 * u - 1)) - Y(.42)) * w, (2 * u - 1) * Z(.42)], 2);
        // The edge of the eaves, and the painted rafters below it.
        m.plane(40, 1, (u, w) => { const k = 2 * u - 1; return [k * X(1), Y(1) + up(1, k) - .05 * w, f * Z(1)]; }, 9, (u, w) => [(2 * u - 1) * X(1) / rib, w]); m.plane(26, 1, (u, w) => { const k = 2 * u - 1; return [f * X(1), Y(1) + up(1, k) - .05 * w, k * Z(1)]; }, 9, (u, w) => [(2 * u - 1) * Z(1) / rib, w]);
        m.plane(40, 2, (u, w) => { const k = 2 * u - 1; return [k * (X(1) - .38 * w) * .995, Y(1) + up(1, k) * (1 - w) - .05 + .03 * w, f * (Z(1) - .36 * w) * .995]; }, 8, (u, w) => [(2 * u - 1) * X(1) / .075, w]); m.plane(26, 2, (u, w) => { const k = 2 * u - 1; return [f * (X(1) - .38 * w) * .995, Y(1) + up(1, k) * (1 - w) - .05 + .03 * w, k * (Z(1) - .36 * w) * .995]; }, 8, (u, w) => [(2 * u - 1) * Z(1) / .075, w]);
        for (const g of [1, -1]) { m.tube(14, u => { const v = .42 + .56 * u; return [f * X(v), Y(v) + up(v, 1) + .022, g * Z(v)]; }, .026, 7, 1.5); m.tube(8, u => { const v = .4 * u + .02; return [f * (X(v) - .02), Y(v) + .022, g * Z(v)]; }, .026, 7, 1.5); }
        m.plane(1, 1, (u, w) => [(2 * u - 1) * .84, -.6 + .7 * w, f * .5], 1, (u, w) => [u * 5, w]); m.plane(1, 1, (u, w) => [f * .84, -.6 + .7 * w, (2 * u - 1) * .5], 1, (u, w) => [u * 3, w]);
        for (let i = 0; i < 6; i++) m.tube(1, u => [-.84 + .336 * i, -.6 + .7 * u, f * .5], .024, 2);
      }
      for (let i = 0; i < 6; i++) m.box(-.862 + .336 * i, -.818 + .336 * i, -.6, .1, .49, .535, 2);
      m.tube(26, u => { const k = 2 * u - 1; return [k * .655, Y(0) + .035 + .1 * abs(k) ** 3, 0]; }, .032, 7, 2.1);
      m.box(-.8, .8, -.62, -.585, .5, .7, 2); m.box(-1.02, 1.02, GROUND - .3, -.62, -.68, .78, 3); m.box(-.3, .3, GROUND - .3, -.69, .78, .95, 3);
      const out = m.turn(-.5), jars = builder();
      // Onggi: the big clay jars that stand outside many Korean homes.
      for (const [x, z, r, h] of [[1.62, .12, .125, .36], [1.9, -.12, .11, .32], [1.82, .4, .1, .26], [2.1, .16, .09, .22], [1.6, .56, .075, .17]]) { const y = GROUND - .02; jars.plane(18, 14, (u, w) => { const a = u * TAU, q = w < .8 ? r * (.6 + .42 * sin((w / .8) ** .75 * PI * .86)) : w < .86 ? r * .8 : r * .84 * sqrt(max(0, 1 - ((w - .86) / .14) ** 2)); return [x + q * cos(a), y + h * w, z + q * sin(a)]; }, 6); }
      return merge(out, jars.turn(0));
    },
    ca() {
      const m = builder(), peak = .66, eave = -.1, deep = .66, wide = .98;
      for (const f of [1, -1]) {
        m.plane(1, 1, (u, w) => [(2 * u - 1) * .82, -.72 + .72 * w, f * .5], 5, (u, w) => [u * 8.2, w * 8]); m.plane(8, 8, (u, w) => [f * .82, -.72 + (.72 + .56 * (1 - abs(2 * u - 1))) * w, (2 * u - 1) * .5], 5, (u, w) => [u * 5, (.72 + .56 * (1 - abs(2 * u - 1))) * w * 11]);
        // The roof carries a thick, soft layer of snow.
        m.plane(20, 12, (u, w) => { const k = 2 * u - 1, puff = .11 * (1 - k ** 10) * (1 - (2 * w - 1) ** 12) + .02 * sin(u * 23) * sin(w * PI); return [k * wide, peak + (eave - peak) * w + puff, f * deep * w * (1 + .04 * sin(u * 17 + f))]; }, 4); m.plane(20, 1, (u, w) => [(2 * u - 1) * wide, eave + .012 - .055 * w, f * deep * 1.005], 4); m.plane(1, 1, (u, w) => [(2 * u - 1) * wide * .99, peak - .03 + (eave - peak) * w, f * deep * w * .99], 2);
        for (const g of [1, -1]) m.tube(1, u => [f * wide, peak - .015 + (eave - peak) * u, g * deep * u], .025, 2);
      }
      for (const x of [-.46, .46]) { m.box(x - .19, x + .19, -.44, -.14, .5, .52, 2); m.plane(1, 1, (u, w) => [x - .16 + .32 * u, -.41 + .24 * w, .525], 10); m.box(x - .2, x + .2, -.46, -.43, .5, .57, 4); }
      m.box(-.13, .13, -.72, -.16, .5, .525, 7); m.box(-.95, .95, -.76, -.7, .4, .92, 2); for (const x of [-.9, .9]) m.box(x - .025, x + .025, -.72, -.1, .86, .91, 2);
      m.plane(16, 4, (u, w) => [(2 * u - 1) * .97, -.02 - .1 * w + .05 * (1 - (2 * w - 1) ** 4), .5 + .47 * w], 4); m.plane(1, 1, (u, w) => [(2 * u - 1) * .96, -.03 - .1 * w, .5 + .46 * w], 2);
      m.box(.42, .62, .1, .82, -.36, -.16, 3); m.box(.405, .635, .81, .88, -.375, -.145, 4); m.box(-.86, .86, GROUND - .3, -.7, -.54, .5, 3);
      return m.turn(-.5);
    },
  };
  function merge(a, b) { const v = new Float32Array(a.v.length + b.v.length), idx = new Uint32Array(a.idx.length + b.idx.length); v.set(a.v); v.set(b.v, a.v.length); idx.set(a.idx); idx.set(b.idx.map(i => i + a.v.length / 9), a.idx.length); return { v, idx }; }

  // ---- Tree pictures ----
  // Six trees painted once with thousands of strokes. Red holds the light,
  // green holds the snow and blue holds the trunk.
  function paintTrees() {
    const S = 512, c = document.createElement('canvas'); c.width = S * 3; c.height = S * 2; const g = c.getContext('2d'), r = (a, b) => a + (b - a) * random(), stroke = (x0, y0, x1, y1, w, l, snow = 0, wood = 0) => { g.strokeStyle = `rgb(${l * 255},${snow * 255},${wood * 255})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, min(y0, y1) + abs(y1 - y0) * .2, x1, y1); g.stroke(); }; g.lineCap = 'round';
    const cell = i => { g.save(); g.beginPath(); g.rect(i % 3 * S, floor(i / 3) * S, S, S); g.clip(); g.translate(i % 3 * S + S / 2, floor(i / 3) * S); };
    for (const i of [0, 1]) { cell(i); const wide = i ? 118 : 146; stroke(0, 20, 0, S, 7, .2, 0, 1);
      for (let k = 0; k < 2300; k++) { const t = (k / 2300) ** .8, tier = .74 + .26 * (1 - (t * 15 % 1)) + r(-.08, .08), y = 12 + t * 474, w = (5 + wide * t) * tier * r(.45, 1), s = random() < .5 ? -1 : 1, x0 = s * w * r(0, .62); stroke(x0, y, s * w, y + 8 + w * .24 * r(.6, 1.3), r(1.2, 3.6), clamp(.2 + .45 * random() + .16 * s * -1 - (1 - abs(x0) / (w + 1)) * .1)); if (random() < .3) stroke(x0 * 1.1, y - 3, s * w * .96, y + 4 + w * .22, r(1.5, 4.5), r(.75, 1), 1); } g.restore(); }
    // Korean red pine: a bent trunk with flat, cloud-shaped crowns.
    for (const i of [2, 3]) { cell(i); const b = i === 2 ? 1 : -1, trunk = t => [b * (34 * sin(t * 3.4) - 46 * t), S - t * 400]; for (let t = 0; t < .96; t += .012) { const [x, y] = trunk(t), [p, q] = trunk(t + .014); stroke(x, y, p, q, 17 * (1 - t * .72), .34 + .14 * sin(t * 90), 0, 1); }
      const tufts = Array.from({ length: 19 }, (_, k) => { const t = .5 + .5 * (k / 18) ** .8, side = k % 2 ? 1 : -1, reach = (k > 15 ? 34 : 150) * (1.22 - t * .72); return [t, side * r(.25, 1) * reach, r(-34, 6), r(38, 66) * (1.25 - t * .3)]; }).sort((a, b) => a[2] - b[2]);
      for (const [t, dx, dy, w] of tufts) { const [x, y] = trunk(t * .97), X = clamp(x + dx, -176, 176), Y = max(46, y + dy), h = w * .5; stroke(x, y + 14, X, Y + h * .4, 4.5 * (1.3 - t), .26, 0, 1);
        for (let k = 0; k < 520; k++) { const a = r(0, TAU), q = sqrt(random()) * (.82 + .18 * sin(a * 5 + t * 40)), px = X + cos(a) * q * w, py = Y + sin(a) * q * h * (sin(a) > 0 ? .5 : 1), l = clamp(.33 - (py - Y) / h * .27 + r(-.15, .17) - (px - X) / w * .1), out = (px - X) / w; stroke(px, py + 3, px + out * 9 + r(-4, 4), py - r(3, 11), r(1, 2.1), l); } } g.restore(); }
    for (const i of [4, 5]) { cell(i); stroke(0, S, 6, 250, 15, .28, 0, 1); const blobs = Array.from({ length: 24 }, () => { const a = r(0, TAU), q = sqrt(random()); return [cos(a) * q * 104, 205 + sin(a) * q * 128, r(34, 66)]; }); for (const [x, y, q] of blobs) stroke(0, 400, x * .7, y + q * .4, 5, .26, 0, 1); for (let k = 0; k < 9000; k++) { const [x, y, q] = blobs[k % 24], a = r(0, TAU), d = sqrt(random()) * q, px = x + cos(a) * d, py = y + sin(a) * d * .85; g.fillStyle = `rgb(${255 * clamp(.44 - sin(a) * d / q * .3 - cos(a) * d / q * .12 + r(-.18, .18))},0,0)`; g.beginPath(); g.ellipse(px, py, r(1.6, 4), r(1.3, 3), r(0, 3), 0, TAU); g.fill(); } g.restore(); }
    return c;
  }

  // ---- Shaders ----
  const COMMON = `
    precision highp float; precision highp sampler2D;
    uniform mat4 V; uniform vec2 lens; uniform vec3 eye, sun, light, skyTop, skyLow, landCol; uniform float dark, day, time, snow, pack, sway; uniform sampler2D grain;`;
  const PLACE = `vec4 put(vec3 p) { vec3 e = (V * vec4(p, 1.)).xyz; return vec4(e.xy * lens, e.z * -1.00188 - .6006, -e.z); }`;
  const AIR = `
    out vec4 colour;
    // Haze gets thicker with distance and gathers low in the valley, and noise
    // moving through it makes the mist drift.
    vec3 air(vec3 c, vec3 p) {
      vec3 r = p - eye; float d = length(r); vec3 v = r / d;
      float drift = texture(grain, p.xz * .011 + vec2(time * .0021, p.y * .02)).r + .6 * texture(grain, p.xz * .034 + vec2(-time * .004, p.y * .05)).g;
      float low = exp(-max(0., p.y + 10. - 6.5 * (drift - .72)) * .3);
      float f = 1. - exp(-max(0., d - 7.) * (.0052 + .06 * low * (.35 + drift * .8)));
      vec3 a = mix(mix(landCol, skyLow, .74), light * 1.02, pow(max(dot(v, sun), 0.), 7.) * .62 * (1. - dark * .5));
      return mix(c, a, min(f, .955));
    }
    vec3 lamp(vec3 p) { vec2 q = p.xz; return vec3(1., .66, .3) * dark * .62 * exp(-dot(q, q) * .2); }
    void finish(vec3 c, vec3 p) { if (pack > .5) { float d = clamp(length(p - eye) / 300., 0., .999) * 255.; colour = vec4(floor(d) / 255., fract(d), 0., 1.); } else colour = vec4(air(c, p), 1.); }`;

  const PROGRAMS = {
    sky: [`out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(at, .99999, 1.); }`, `
      in vec2 at; out vec4 colour;
      void main() {
        if (pack > .5) { colour = vec4(92. / 300., 0., 0., 1.); return; }
        vec3 v = normalize(transpose(mat3(V)) * vec3(at / lens, -1.)); float h = max(v.y, 0.);
        vec3 c = mix(skyLow, skyTop, smoothstep(-.02, .3, h));
        float near = max(dot(v, sun), 0.); c += light * (pow(near, 14.) * .2 + pow(near, 120.) * .34) * (1. - dark * .45);
        // Long clouds, lit from the side the sun is on.
        vec2 q = v.xz / (h + .16) * vec2(.028, .05) + vec2(time * .0009, 0.);
        float k = texture(grain, q).r * .7 + texture(grain, q * 2.7 + .3).g * .36 - .05 * texture(grain, q * 7.).b; float cloud = smoothstep(.47, .82, k) * smoothstep(.0, .1, h);
        vec3 lit = mix(mix(skyLow, vec3(1.), .35) * (1. - dark * .72), light * 1.1, .28 + .5 * pow(near, 3.)); c = mix(c, lit, cloud * (.62 - .3 * dark));
        if (dark > .3) { vec2 s = v.xy / -v.z * 95.; vec2 i = floor(s), f = fract(s) - .5; float r = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); c += vec3(.9, .95, 1.) * step(.93, r) * smoothstep(.22, .0, length(f + (fract(r * vec2(91.7, 57.3)) - .5) * .5)) * (dark - .3) * (1. - cloud) * smoothstep(.02, .25, h) * fract(r * 311.) * 1.5; }
        // The sun or the moon.
        float disc = smoothstep(.99935, .99955, dot(v, sun)); c = mix(c, mix(vec3(.9, .94, 1.) * (.84 + .16 * texture(grain, at * 3.).r), mix(vec3(1., .66, .42), vec3(1., .95, .86), 1. - dark), day), disc * (1. - cloud * .5));
        colour = vec4(c, 1.);
      }`],
    land: [`in vec3 pos, norm; out vec3 p, n; ${PLACE} void main() { p = pos; n = norm; gl_Position = put(pos); }`, `
      in vec3 p, n; ${AIR}
      void main() {
        vec3 g1 = texture(grain, p.xz * .13).rgb, g2 = texture(grain, p.xz * .61 + p.y * .1).rgb, g3 = texture(grain, p.xz * 2.7).rgb;
        vec3 m = normalize(n + vec3(g2.r - g2.g, 0., g2.g - g2.b) * .7 + vec3(g3.r - g3.g, 0., g3.b - g3.g) * .35); float steep = 1. - n.y, home = smoothstep(9., 5., length(p.xz * vec2(.7, 1.))) * smoothstep(-5., -3., p.z);
        vec3 forest = mix(vec3(.045, .105, .085), vec3(.13, .21, .13), g1.g * .7 + g2.r * .5), meadow = mix(vec3(.1, .16, .075), vec3(.33, .37, .17), g2.g * .6 + g3.r * .55);
        vec3 c = mix(forest, vec3(.3, .33, .4) * (.6 + .6 * g2.r), smoothstep(.42, .62, steep + g1.r * .16)); c = mix(c, meadow, home);
        // A trodden path up to the house.
        float trail = smoothstep(.36, .2, abs(p.x - (.5 + .55 * sin(p.z * .55 - .3) + .1 * p.z)) + g2.r * .12) * smoothstep(.3, .9, p.z) * home; c = mix(c, vec3(.42, .36, .27) * (.6 + .6 * g3.g), trail * (1. - snow) * .85);
        float white = snow * clamp(smoothstep(.62, .3, steep + (g1.r - .5) * .3) * mix(smoothstep(-6., 7., p.y + g1.g * 7.), 1., home) + home, 0., 1.); c = mix(c, vec3(.6, .68, .8) * (.82 + .24 * g2.r) * (1. - trail * .16), white);
        float sunlit = max(dot(m, sun * vec3(1., 1., -.35) + vec3(0., .25, .1)), 0.); vec3 sky = mix(skyLow, skyTop, .45);
        vec3 lit = c * (sky * (.5 + .55 * m.y) * (1.05 - .25 * dark) + light * sunlit * .95 + lamp(p) * 1.7);
        // Water in the valley mirrors the sky.
        float level = -9.93 + .28 * snow; if (p.y < level) { vec3 v = normalize(p - eye); float wave = texture(grain, p.xz * vec2(.08, .5) + time * .006).g; lit = mix(mix(skyLow, skyTop, .3 + .35 * wave), light, .22 * pow(max(dot(reflect(v, vec3(0., 1., 0.)), sun), 0.), 5.)) * .92; }
        finish(lit, p);
      }`],
    tree: [`in vec3 pos; in float tall, kind, shade; out vec3 p; out vec2 uv; flat out vec2 look; ${PLACE}
      void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float flip = shade > .5 ? 1. : -1.; p = pos + vec3((q.x - .5) * tall * (.92 + .2 * shade) * flip, q.y * tall, 0.); p.x += sin(time * .9 + pos.x * 1.7 + pos.z) * .012 * q.y * q.y * tall * sway;
        uv = (vec2(mod(kind, 3.), floor(kind / 3.)) + vec2(q.x * .992 + .004, .996 - q.y * .992)) / vec2(3., 2.); look = vec2(kind, shade); gl_Position = put(p); }`, `
      in vec3 p; in vec2 uv; flat in vec2 look; uniform sampler2D leaves; ${AIR}
      void main() {
        vec4 t = texture(leaves, uv); float a = t.a; a = clamp((a - .32) / max(fwidth(a), .0001) * .9 + .5, 0., 1.); if (a < .35) discard; t.rgb /= max(t.a, .05);
        vec3 tint = look.x < 1.5 ? mix(vec3(.05, .16, .15), vec3(.1, .27, .22), look.y) : look.x < 3.5 ? mix(vec3(.08, .2, .12), vec3(.17, .32, .16), look.y) : mix(vec3(.15, .27, .12), look.y > .91 ? vec3(.42, .26, .15) : vec3(.26, .34, .17), look.y);
        vec3 sky = mix(skyLow, skyTop, .45), c = mix(tint * (.35 + 1.75 * t.r), vec3(.4, .23, .16) * (.4 + t.r), step(.5, t.b)); c = mix(c, vec3(.82, .89, .98) * (.55 + .5 * t.r), t.g * snow);
        c *= sky * (.62 + .5 * t.r) + light * (.18 + .85 * t.r * t.r) + lamp(p) * 1.4; finish(c, p); if (pack < .5) colour.a = a;
      }`],
    blade: [`in vec3 pos; in float tall, kind, shade; out vec3 p; out vec2 look; ${PLACE}
      void main() { float h = float(gl_VertexID / 2) * .5, s = float(gl_VertexID & 1) * 2. - 1.; if (gl_VertexID == 4) s = 0.; float gust = texture(grain, pos.xz * .05 + time * .016).r - .4; vec2 lean = vec2(cos(kind), sin(kind)) * (.35 + shade * .4) + vec2(.9, .1) * gust * 1.3 * sway;
        p = pos + vec3(lean.x * h * h * tall + s * .0068 * (1. - h) * (1. + tall * 2.), h * tall * (1. - .12 * dot(lean, lean)), lean.y * h * h * tall); look = vec2(h, shade); gl_Position = put(p); }`, `
      in vec3 p; in vec2 look; ${AIR}
      void main() { vec3 c = mix(vec3(.05, .1, .045), mix(vec3(.3, .4, .14), vec3(.56, .5, .26), look.y), look.x); c = mix(c, vec3(.45, .38, .27) * (.5 + look.x * .6), snow); if (look.y > .965 && look.x > .72) c = vec3(.98, .9, .94);
        finish(c * (mix(skyLow, skyTop, .4) * (.5 + .6 * look.x) + light * (.18 + .8 * look.x) + lamp(p) * 1.9), p); }`],
    house: [`in vec3 pos, norm; in vec3 skin; out vec3 p, n; out vec2 uv; flat out float mat; ${PLACE} void main() { p = pos; n = norm; uv = skin.xy; mat = skin.z; gl_Position = put(pos); }`, `
      in vec3 p, n; in vec2 uv; flat in float mat; ${AIR}
      float bars(float x, float wide) { float f = abs(fract(x) - .5) * 2., w = fwidth(x) * 2.; return smoothstep(1. - wide - w, 1. - wide + w, f); }
      void main() {
        vec3 v = normalize(eye - p), m = normalize(n); if (dot(m, v) < 0.) m = -m; vec3 c = vec3(.5), glow = vec3(0.); float g = texture(grain, p.xz * .9 + p.y * .7).r, fine = texture(grain, uv * .11).g; int k = int(mat + .5);
        if (k == 0) { float r = abs(fract(uv.x) - .5) * 2., w = clamp(fwidth(uv.x) * 1.5, 0., 1.); c = mix(mix(vec3(.12, .15, .22), vec3(.37, .43, .55), smoothstep(.3, .85, r)), vec3(.24, .29, .39), w); c *= (.84 + .16 * smoothstep(.0, .25, fract(uv.y))) * (.78 + .5 * g); m = normalize(m + vec3(0., (r - .5) * .35 * (1. - w), 0.)); }
        else if (k == 1) { float b = fract(uv.x); vec2 q = vec2((b - .15) / .7, (uv.y - .2) / .62); bool win = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.; vec3 wood = vec3(.36, .17, .12) * (.7 + .6 * fine); c = vec3(.86, .83, .76) * (.86 + .24 * g); if (uv.y > .92) c = vec3(.12, .4, .36); if (uv.y < .1) c = wood;
          if (win) { float frame = max(max(bars(q.x * 4. + .5, .13), bars(q.y * 5. + .5, .13)), max(step(.96, abs(q.x - .5) * 2.), step(.95, abs(q.y - .5) * 2.))); frame = max(frame, step(abs(q.x - .5), .025)); c = mix(vec3(.95, .92, .84), wood, frame); glow = vec3(1., .72, .36) * dark * 1.05 * (1. - frame * .86) * (.72 + .4 * q.y); } }
        else if (k == 2) c = vec3(.34, .17, .115) * (.65 + .7 * fine);
        else if (k == 3) { vec2 s = uv * vec2(.8, 1.7); s.x += .5 * floor(s.y); c = vec3(.42, .44, .48) * (.7 + .5 * g) * (1. - .45 * max(bars(s.x + .5, .07), bars(s.y + .5, .1))); }
        else if (k == 4) c = vec3(.58, .67, .8) * (.9 + .18 * g);
        else if (k == 5) { float r = abs(fract(uv.y) - .5) * 2.; c = mix(vec3(.46, .235, .15), vec3(.13, .06, .05), smoothstep(.45, 1., r)) * (.7 + .6 * fine); }
        else if (k == 6) { c = vec3(.15, .085, .06) * (.8 + .4 * g) * (1. - .5 * step(.8, uv.y) * step(uv.y, .84)); c += light * .3 * pow(max(dot(reflect(-v, m), normalize(sun + vec3(0., .6, .6))), 0.), 16.); }
        else if (k == 7) c = mix(vec3(.16, .19, .26), vec3(.62, .64, .68), snow > .5 ? 0. : smoothstep(.55, .8, abs(m.y) * .2 + bars(uv.y * 4., .3))) * (.8 + .3 * g);
        else if (k == 8) { float i = floor(uv.x), b = abs(fract(uv.x) - .5) * 2.; c = mix(vec3(.1, .34, .31), uv.y < .22 ? vec3(.74, .2, .18) : vec3(.2, .45, .4), step(b, .55)) * .8; }
        else if (k == 9) { float b = length(vec2((fract(uv.x) - .5) * 1.1, (uv.y - .5))); c = mix(vec3(.13, .16, .23), vec3(.55, .6, .68), smoothstep(.5, .3, b)); }
        else { vec2 f = abs(fract(uv * 2.) - .5) * 2.; float bar = max(step(.86, f.x), step(.84, f.y)); c = mix(vec3(.6, .72, .82), vec3(.3, .15, .1), bar); glow = vec3(1., .72, .36) * dark * 1.1 * (1. - bar * .85); }
        if (snow > .5 && k == 7) c = vec3(.45, .12, .1) * (.7 + .5 * fine);
        float shade = mix(1., .5, smoothstep(.16, -.02, p.y) * smoothstep(-.45, .05, p.y) * float(k == 1 || k == 2 || k == 5));
        vec3 sky = mix(skyLow, skyTop, .4); c *= (sky * (.62 + .4 * m.y) + light * (.95 * max(dot(m, sun * vec3(1., 1., -.45) + vec3(0., .2, .35)), 0.) + .12)) * shade + lamp(p) * .6; finish(c + glow * (1. - pack), p);
      }`],
    mist: [`in vec3 pos, box; out vec3 p; out vec2 uv; flat out float seed; ${PLACE} void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = q; seed = box.z; p = pos + vec3((q.x - .5) * box.x, (q.y - .5) * box.y, 0.); gl_Position = put(p); }`, `
      in vec3 p; in vec2 uv; flat in float seed; out vec4 colour;
      void main() { vec2 q = p.xy * vec2(.02, .055) + vec2(time * (.0022 + .0016 * fract(seed * 3.7)) + seed, seed * .37); float k = texture(grain, q).r * .72 + texture(grain, q * 2.9 + time * .002).g * .4; float a = smoothstep(.45, .92, k) * smoothstep(0., .4, uv.y) * smoothstep(1., .5, uv.y) * smoothstep(0., .15, uv.x) * smoothstep(1., .85, uv.x);
        vec3 v = normalize(p - eye), c = mix(mix(landCol, skyLow, .86), mix(skyLow, vec3(1.), .4), .35 * (1. - dark)); c = mix(c, light, pow(max(dot(v, sun), 0.), 6.) * .55 * (1. - dark * .5)); a *= .8; colour = vec4(c * a, a); }`],
    speck: [`in vec4 dot4; out float a; uniform float px; ${PLACE} void main() { vec3 p = dot4.xyz; if (snow > .5) { p.y = mod(p.y - time * (.28 + dot4.w * .3), 7.) - 2.4; p.x += sin(time * .5 + dot4.w * 40.) * .3; } else p += vec3(sin(time * .4 + dot4.w * 50.), .6 * sin(time * .6 + dot4.w * 90.), cos(time * .3 + dot4.w * 70.)) * .35; vec4 c = put(p); gl_Position = c; gl_PointSize = clamp((snow > .5 ? .03 + .03 * dot4.w : .085) * px * lens.y / c.w, 1.5, 40.); a = (snow > .5 ? .75 : dark * (.5 + .5 * sin(time * 1.7 + dot4.w * 60.))) * smoothstep(.6, 2., c.w); }`, `
      in float a; out vec4 colour; void main() { float d = length(gl_PointCoord - .5) * 2.; float k = a * (snow > .5 ? smoothstep(1., .3, d) : exp(-d * d * 7.)); vec3 c = snow > .5 ? mix(skyLow, vec3(1.), .6) : vec3(1., .86, .45); colour = vec4(c * k, snow > .5 ? k : 0.); }`],
    // The last step: soft edges, a shade behind the words, and the dissolve.
    show: [`out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`, `
      in vec2 uv; out vec4 colour; uniform sampler2D picture; uniform vec2 size; uniform float melt, open, dip, shadeAt, wideShade;
      void main() {
        float aspect = size.x / size.y; vec2 q = (uv - vec2(.5, .47)) * vec2(1., 1.06); float edge = smoothstep(.3, .74, length(q)), soft = max(edge * 4.2, melt * 3.2);
        vec3 c = vec3(0.); if (soft < .25) c = textureLod(picture, uv, 0.).rgb; else { float spin = texture(grain, gl_FragCoord.xy / 256.).b * 6.283; for (int i = 0; i < 10; i++) { float a = spin + float(i) * 2.4, r = sqrt((float(i) + .5) / 10.) * exp2(soft) * 1.25; c += textureLod(picture, uv + vec2(cos(a), sin(a)) * r / size, max(0., soft - .35)).rgb; } c /= 10.; }
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.08); c = c * (.93 + .16 * c); vec3 navy = vec3(.028, .07, .19);
        c = mix(c, navy, smoothstep(.34, .95, length(q * vec2(1.05, 1.1))) * .62); c = mix(c, navy, smoothstep(.74, 1.04, uv.y) * .5); c = mix(c, navy, smoothstep(.2, -.06, uv.y) * .6);
        vec2 s = (uv - vec2(.5, shadeAt)) * vec2(min(aspect, 1.9) * wideShade, 2.5); c *= mix(vec3(1.), vec3(.3, .36, .52), exp(-dot(s, s) * 2.1) * (1. - .45 * dark));
        float keep = 1. - length((uv - vec2(.5, .4)) * vec2(aspect, 1.25)) * .72 + (texture(grain, uv * vec2(aspect, 1.) * .8).r - .5) * .7; float a = 1. - smoothstep(-.35, 0., melt * 1.75 - .35 - keep);
        a *= smoothstep(open, open - .22, abs(uv.x - .5) * 1.0) * dip; c += (texture(grain, gl_FragCoord.xy / 256.).a - .5) * .016; colour = vec4(max(c, 0.) * a, a);
      }`],
  };

  function link(gl, [v, f]) {
    const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + COMMON + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src.slice(0, 80)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const spots = {}; return { p, u: n => spots[n] ??= gl.getUniformLocation(p, n), a: n => gl.getAttribLocation(p, n) };
  }

  window.createScene = (gl, small) => {
    const prog = Object.fromEntries(Object.entries(PROGRAMS).map(([k, src]) => [k, link(gl, src)])), blank = gl.createVertexArray();
    const tex = (source, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
    // Noise that repeats without a seam. Red and green are soft, blue is finer, alpha is dust.
    const N = 256, data = new Uint8Array(N * N * 4), tile = (x, y, from, seed) => { let s = 0, a = .5, total = 0; for (let f = from; f <= 128; f *= 2) { const u = x * f / N, v = y * f / N, i = floor(u), j = floor(v), e = u - i, g = v - j, k = e * e * (3 - 2 * e), l = g * g * (3 - 2 * g), q = (m, n) => at((m % f) + seed, (n % f) + seed * 3); s += a * ((q(i, j) * (1 - k) + q(i + 1, j) * k) * (1 - l) + (q(i, j + 1) * (1 - k) + q(i + 1, j + 1) * k) * l); total += a; a *= .55; } return clamp(((s / total) - .5) * 1.7 + .5); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) data.set([tile(x, y, 4, 3) * 255, tile(x, y, 4, 61) * 255, tile(x, y, 32, 97) * 255, random() * 255], (y * N + x) * 4);
    const grain = tex(data, N, N); const leaves = tex(paintTrees());

    const buffer = (d, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, d, gl.STATIC_DRAW); return b; };
    // One vertex array per thing: which numbers go to which shader input.
    function thing(name, d, layout, { idx, each } = {}) { const vao = gl.createVertexArray(), stride = layout.reduce((s, l) => s + l[1], 0); gl.bindVertexArray(vao); buffer(d); let from = 0; for (const [n, size] of layout) { const a = prog[name].a(n); if (a >= 0) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, stride * 4, from * 4); if (each) gl.vertexAttribDivisor(a, 1); } from += size; } if (idx) buffer(idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { name, vao, count: idx ? idx.length : d.length / stride, idx: !!idx }; }
    const TREE = [['pos', 3], ['tall', 1], ['kind', 1], ['shade', 1]], places = {};
    function build(place) {
      const height = HEIGHT[place], l = land(height, small), h = HOUSE[place](), clouds = [];
      for (const [i, z] of [-88, -66, -50, -38, -28, -20, -13].entries()) { const d = 11 - z; clouds.push(0, FLOOR + 3.4 + (i % 3) * .9 + d * .02, z, d * 1.5 + 12, 9 + d * .06, i * .37 + .1); }
      const specks = Array.from({ length: place === 'ca' ? (small ? 260 : 620) : 46 }, () => place === 'ca' ? [(random() * 2 - 1) * 9, random() * 7, 9 - random() * 15, random()] : [(random() * 2 - 1) * 4.5, -.6 + random() * .8, 4 - random() * 6, random()]).flat();
      return { house: thing('house', h.v, [['pos', 3], ['norm', 3], ['skin', 3]], { idx: h.idx }), land: thing('land', l.v, [['pos', 3], ['norm', 3]], { idx: l.idx }), tree: thing('tree', new Float32Array(trees(place, height, small)), TREE, { each: 1 }), blade: thing('blade', new Float32Array(grass(place, height, small)), TREE, { each: 1 }), mist: thing('mist', new Float32Array(clouds), [['pos', 3], ['box', 3]], { each: 1 }), speck: thing('speck', new Float32Array(specks), [['dot4', 4]]) };
    }

    // ---- Where the camera is ----
    // `push` goes from 0 (the whole valley) to 1 (right in front of the house).
    const ZOOM = 1 / Math.tan(17.5 * PI / 180);
    function camera(push, aspect, lookX = 0, lookY = 0) {
      const far = aspect < 1 ? 15.5 : aspect < 1.35 ? 11 : 9.6, y0 = aspect < 1 ? 2 : 1.45, e = push, x = lookX * .4 * (1 - e * .6), y = y0 + (.28 - y0) * e + lookY * .16 * (1 - e * .6), z = far + (4.3 - far) * e, pitch = -.055 * (1 - e) - (aspect < 1 ? .012 : 0), yaw = lookX * .028;
      const cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw);
      // The camera's right, up and back directions.
      const r = [[cy, 0, sy], [-sy * sp, cp, cy * sp], [-sy * cp, -sp, cy * cp]];
      const t = r.map(q => -(q[0] * x + q[1] * y + q[2] * z)); return { eye: [x, y, z], r, view: new Float32Array([r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, t[0], t[1], t[2], 1]), lens: [ZOOM / aspect, ZOOM] };
    }

    // ---- Drawing ----
    let target = null;
    function room(w, h) { if (target && target.w === w && target.h === h) return target; if (target) { gl.deleteFramebuffer(target.fb); gl.deleteFramebuffer(target.out); gl.deleteTexture(target.tex); target.bufs.forEach(b => gl.deleteRenderbuffer(b)); } const samples = min(4, gl.getParameter(gl.MAX_SAMPLES)), bufs = [gl.RGBA8, gl.DEPTH_COMPONENT24].map(f => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, w, h); return b; }), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, bufs[0]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, bufs[1]); const t = tex(null, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const out = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return target = { w, h, fb, out, tex: t, bufs }; }

    function world(o, cam, h, pack) {
      const s = skyAt(o.hour, o.w / o.h), set = places[o.place] ??= build(o.place), winter = o.place === 'ca' ? 1 : 0; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, leaves); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grain);
      const use = name => { const { p, u } = prog[name]; gl.useProgram(p); gl.uniformMatrix4fv(u('V'), false, cam.view); gl.uniform2fv(u('lens'), cam.lens); gl.uniform3fv(u('eye'), cam.eye); gl.uniform3fv(u('sun'), s.sun); gl.uniform3fv(u('light'), s.light); gl.uniform3fv(u('skyTop'), s.top); gl.uniform3fv(u('skyLow'), s.low); gl.uniform3fv(u('landCol'), s.land); gl.uniform1f(u('dark'), s.dark); gl.uniform1f(u('day'), s.day); gl.uniform1f(u('time'), o.time + 40); gl.uniform1f(u('snow'), winter); gl.uniform1f(u('pack'), pack); gl.uniform1f(u('sway'), o.still ? 0 : 1); gl.uniform1i(u('grain'), 0); gl.uniform1i(u('leaves'), 1); gl.uniform1f(u('px'), h * .5); };
      const put = (t, how, n) => { use(t.name); gl.bindVertexArray(t.vao); t.idx ? gl.drawElements(gl.TRIANGLES, t.count, gl.UNSIGNED_INT, 0) : n ? gl.drawArraysInstanced(how, 0, n, t.count) : gl.drawArrays(how, 0, t.count); };
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
      put(set.house); put(set.blade, gl.TRIANGLE_STRIP, 5); put(set.land); if (!pack) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); put(set.tree, gl.TRIANGLE_STRIP, 4); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      use('sky'); gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!pack) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); put(set.mist, gl.TRIANGLE_STRIP, 4); put(set.speck, gl.POINTS); gl.depthMask(true); }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return s;
    }

    return {
      camera, skyAt, ready: place => { places[place] ??= build(place); },
      // o: place, hour, time, still, push, lookX, lookY, w, h (canvas pixels), limit, melt, open, dip, shadeAt, wideShade
      draw(o) {
        const k = min(1, sqrt(o.limit / (o.w * o.h))), w = floor(o.w * k), h = floor(o.h * k), r = room(w, h), cam = camera(o.push, o.w / o.h, o.lookX, o.lookY);
        gl.bindFramebuffer(gl.FRAMEBUFFER, r.fb); gl.viewport(0, 0, w, h); const s = world(o, cam, h, 0);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.out); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, o.w, o.h);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grain);
        const { p, u } = prog.show; gl.useProgram(p); gl.uniform1i(u('grain'), 0); gl.uniform1i(u('picture'), 1); gl.uniform2f(u('size'), w, h); gl.uniform3fv(u('skyTop'), s.top); gl.uniform1f(u('dark'), s.dark); for (const n of ['melt', 'open', 'dip', 'shadeAt', 'wideShade']) gl.uniform1f(u(n), o[n]); gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      // Turns the picture into `count` particles that sit exactly where the
      // things in it are, so the picture can break apart in 3D.
      mosaic(o, count) {
        const aspect = o.w / o.h, w = aspect > 1 ? 480 : 270, h = Math.round(w / aspect), cam = camera(o.push, aspect), fb = gl.createFramebuffer(), t = gl.createTexture(), z = gl.createRenderbuffer(), shots = [];
        gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.viewport(0, 0, w, h);
        for (const pack of [0, 1]) { world(o, cam, h, pack); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); shots.push(px); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); gl.deleteRenderbuffer(z); gl.viewport(0, 0, o.w, o.h);
        const cols = Math.ceil(sqrt(count * aspect)), rows = Math.ceil(count / cols), list = [], each = (o.dot ?? 13) / o.cssHeight * 2 / (.064 * ZOOM);
        for (let i = 0; i < count; i++) {
          const u = clamp((i % cols + .5 + (random() - .5) * .9) / cols, 0, .999), v = clamp((floor(i / cols) + .5 + (random() - .5) * .9) / rows, 0, .999), k = (floor(v * h) * w + floor(u * w)) * 4, c = [0, 1, 2].map(j => shots[0][k + j] / 255), dist = (shots[1][k] + shots[1][k + 1] / 255) / 255 * 300;
          const e = [(u * 2 - 1) / cam.lens[0], (v * 2 - 1) / cam.lens[1], -1], l = hypot(...e), q = e.map(a => a / l * dist), p = [0, 1, 2].map(j => cam.r[0][j] * q[0] + cam.r[1][j] * q[1] + cam.r[2][j] * q[2] + cam.eye[j]), bright = .28 + max(...c) * .8, top = max(...c, .02);
          list.push([p[0], p[1], p[2], each * -q[2], 0, 0, 0, 1, ...c.map(a => min(.94, a / top * bright)), u]);
        }
        list.sort((a, b) => a[11] - b[11]); const out = new Float32Array(count * 11); list.forEach((p, i) => out.set(p.slice(0, 11), i * 11)); return out;
      },
    };
  };
}
