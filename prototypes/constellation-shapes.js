// Every shape the triangles can take. A shape is a list of parts, and
// sample() turns those parts into a fixed number of particles.
{
  // The circuit and its island in metres, from OpenStreetMap (ODbL).
  const TRACK = [208,431,249,623,249,624,256,658,259,689,260,716,259,727,259,746,256,771,254,783,248,833,247,841,245,858,244,866,245,872,248,877,252,883,258,887,284,898,291,902,296,905,299,908,302,912,305,916,306,922,307,929,306,935,303,941,299,947,295,951,289,955,284,957,280,959,274,960,268,960,263,959,256,959,246,957,234,954,216,948,188,940,169,934,154,927,139,920,125,912,109,900,92,887,64,864,39,842,1,807,-7,800,-10,795,-12,792,-12,786,-12,780,-10,774,-5,759,-3,753,-2,747,-2,740,-2,736,-3,732,-5,727,-8,722,-50,671,-80,632,-85,626,-90,620,-96,615,-104,610,-119,601,-126,595,-134,589,-141,582,-146,575,-152,566,-156,558,-161,546,-165,536,-168,524,-170,513,-171,501,-171,489,-171,473,-169,358,-169,350,-170,344,-172,339,-174,336,-177,331,-180,328,-183,326,-187,324,-192,323,-198,322,-203,322,-208,323,-214,325,-222,328,-228,329,-233,329,-239,328,-246,327,-253,324,-259,320,-265,316,-271,310,-278,302,-284,294,-287,287,-290,280,-294,268,-300,244,-304,220,-306,202,-308,174,-310,142,-315,65,-315,40,-315,20,-315,6,-315,1,-314,-25,-311,-63,-308,-88,-305,-112,-302,-132,-299,-149,-296,-166,-292,-181,-288,-199,-263,-289,-254,-319,-252,-327,-250,-330,-248,-333,-244,-334,-241,-335,-239,-335,-228,-335,-220,-336,-215,-337,-208,-339,-202,-343,-196,-347,-194,-349,-190,-353,-186,-358,-183,-363,-180,-368,-177,-374,-173,-385,-168,-398,-166,-406,-161,-422,-152,-455,-147,-473,-140,-501,-140,-502,-134,-530,-129,-556,-123,-589,-118,-618,-115,-632,-114,-647,-112,-658,-110,-684,-108,-726,-108,-740,-108,-769,-109,-780,-110,-789,-112,-802,-115,-813,-115,-814,-140,-929,-140,-934,-140,-940,-138,-945,-136,-950,-132,-952,-127,-954,-122,-955,-117,-954,-114,-952,-111,-950,-108,-947,-106,-944,-104,-939,-100,-924,-98,-909,-96,-895,-95,-869,-95,-863,-94,-855,-93,-850,-91,-844,-88,-834,-84,-824,-84,-823,-79,-813,-70,-795,-54,-762,-48,-749,-43,-737,-20,-678,18,-577,43,-510,47,-500,50,-489,52,-479,55,-468,56,-460,62,-432,79,-348,105,-223,141,-56,154,8,161,39,179,126,190,178,190,186,190,190,189,194,187,196,184,199,179,201,174,204,169,207,166,211,165,215,164,219,164,224,167,234];
  const ISLES = [[-141,-2211,-165,-2210,-166,-2181,-92,-1824,-164,-1786,-232,-1796,-246,-1775,-240,-1641,-188,-1046,-175,-826,-177,-694,-317,-139,-331,-50,-336,45,-313,275,-268,428,-166,633,-105,716,-21,811,131,957,287,1040,408,1096,504,1116,473,1021,575,971,523,805,392,198,376,195,186,-702,15,-1463,-32,-1703,-17,-1722,-28,-1771,-49,-1781], [-598,-70,-532,-105,-482,-262,-403,-542,-369,-690,-348,-860,-307,-982,-362,-1375,-411,-1525,-462,-2213,-470,-2220,-492,-2206,-551,-2249,-619,-2264,-640,-2364,-675,-2386,-729,-2394,-763,-2423,-763,-2455,-749,-2472,-672,-2509,-643,-2563,-520,-2553,-489,-2591,-513,-2819,-560,-2859,-622,-2863,-647,-2855,-699,-2792,-1001,-2215,-1024,-2148,-1062,-1935,-1060,-1876,-1074,-1866,-1029,-1783,-1027,-1709,-965,-1482,-970,-1425,-958,-1350,-985,-914,-883,-466,-866,-414,-680,-95]];

  const C = { white: '#ffffff', sky: '#8fb8ee', blue: '#4a90e8', deep: '#2563c4', red: '#e8404c', lamp: '#ffe2a8', wood: '#b0493c', green: '#3a9a8b' };
  // The same colour names in each sky. On a light sky "white" means dark ink.
  const PALETTES = {
    night: C,
    day: { white: '#0b1b3d', sky: '#3d86dc', blue: '#0047a0', deep: '#1c4c96', red: '#cd2e3a', lamp: '#d98a12', wood: '#8a3a2c', green: '#1f6f63' },
    sunrise: { white: '#1d2b5e', sky: '#3f6fd0', blue: '#1e4aa8', deep: '#3a3f86', red: '#cf2f45', lamp: '#d9662a', wood: '#8a3a3a', green: '#1f6f63' },
    sunset: { white: '#fff1e6', sky: '#ffc6a8', blue: '#a9b8ff', deep: '#9a7fe0', red: '#ff6f6a', lamp: '#ffd27a', wood: '#ff9a7a', green: '#7fd0bd' },
  };
  const RGB = {}; let light = false;
  window.setPalette = name => { light = name === 'day' || name === 'sunrise'; for (const [k, h] of Object.entries(PALETTES[name])) RGB[k] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  setPalette('night');
  const { PI, sin, cos, abs, round, floor, sqrt, sign, hypot, min, max } = Math, TAU = PI * 2;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (...list) => list[floor(rnd() * list.length)];

  // ---- Shapes ----
  // A shape is a list of parts. Each part has a share of the particles and a
  // function that turns two even numbers from 0 to 1 into one particle:
  // [x, y, z, normal x, y, z, colour, size, brightness]
  // Particles that face away from you are dimmed, which is what gives depth.
  const line = (share, a, b, colour, size = .8, n = [0, 0, 0], loose = .012) => [share * .6, u => [a[0] + (b[0] - a[0]) * u + (rnd() - .5) * loose, a[1] + (b[1] - a[1]) * u + (rnd() - .5) * loose, a[2] + (b[2] - a[2]) * u + (rnd() - .5) * loose, ...n, typeof colour === 'function' ? colour() : colour, size, 1]];
  const ball = (share, [x, y, z], r, paint, size = .9) => [share, (u, v) => { const a = u * TAU, h = 1 - 2 * v, k = sqrt(1 - h * h), n = [k * cos(a), h, k * sin(a)]; return [x + n[0] * r, y + n[1] * r, z + n[2] * r, ...n, paint(...n), size, 1]; }];

  // The taegeuk on a disc: which colour is at x, y (radius 1)?
  function taegeuk(x, y) { const t = .588, a = x * cos(t) - y * sin(t), b = x * sin(t) + y * cos(t); return (a < 0 ? hypot(a + .5, b) < .5 : !(hypot(a - .5, b) < .5) && b > 0) || (a < 0 && b > 0) ? 'red' : 'blue'; }

  function gate(open) {
    const W = .78, top = .82, low = -.95, parts = [];
    for (const s of [-1, 1]) {
      const turn = s * open * 1.32, at = (d, y, out = 0) => [s * W - s * d * cos(turn) + out * sin(turn), y, -d * abs(sin(turn)) + out * cos(turn)], n = [sin(turn), 0, cos(turn)];
      // Planks, with half of the taegeuk on each door.
      parts.push([3.4, (u, v) => { const d = W * u, y = low + (top - low) * v, r = .52, x = s * (W - d), inside = hypot(x, y + .06) < r; return [...at(inside ? d : (floor(d / W * 6) + pick(.04, .5, .96)) * W / 6, y), ...n, inside ? taegeuk(x / r, (y + .06) / r) : pick('wood', 'wood', 'lamp'), inside ? 1.05 : .8, inside ? 1 : .65]; }]);
      for (const y of [low, -.62, .62, top]) parts.push([.22, u => [...at(W * u, y, .02), ...n, 'lamp', .8, 1]]);
      parts.push(line(.5, [s * (W + .07), low - .05, 0], [s * (W + .07), top + .1, 0], 'wood', 1.1, [0, 0, 0], .05));
    }
    return [...parts, ...roof(.62, 1.02, 1.15, .5, 2)];
  }

  // A tiled hanok roof: steep at the ridge, flat at the eaves, corners turned up.
  function roof(s, y0, stretch, deep, weight) {
    const X = v => (v < .42 ? .62 + .1 * v : .662 + .56 * ((v - .42) / .58) ** 1.15) * stretch * s, Z = v => .86 * v * s * (deep + .5), Y = v => y0 + .62 * (1 - v) ** 1.6 * s, up = (v, k) => .2 * v * v * abs(k) ** 3.2 * s, rib = .052 * s;
    const tile = () => pick('sky', 'sky', 'blue', 'white', 'deep'), parts = [];
    for (const f of [1, -1]) {
      parts.push([4.2 * weight, (u, v) => { v = v ** .8; const x = round((2 * u - 1) * X(v) / rib) * rib, k = x / X(v); return [x, Y(v) + up(v, k), f * Z(v), 0, .8, f * (.35 + .9 * (1 - v)), tile(), .92, 1]; }]);
      parts.push([1.6 * weight, (u, v) => { v = .42 + .58 * v; const z = round((2 * u - 1) * Z(v) / rib) * rib, k = z / Z(v); return [f * X(v), Y(v) + up(v, k), z, f * (.4 + .7 * (1 - v)), .8, 0, tile(), .92, 1]; }]);
      // The eaves: a bright edge, with painted rafter ends below it.
      parts.push([.36 * weight, u => { const k = 2 * u - 1; return [k * X(1), Y(1) + up(1, k) - .012, f * Z(1), 0, 0, 0, pick('white', 'lamp', 'white'), 1, 1]; }]);
      parts.push([.26 * weight, u => { const k = 2 * u - 1; return [f * X(1), Y(1) + up(1, k) - .012, k * Z(1), 0, 0, 0, pick('white', 'lamp'), 1, 1]; }]);
      parts.push([.6 * weight, (u, v) => { const k = round((2 * u - 1) * 22) / 22; return [k * X(1) * .97, Y(1) + up(1, k) * .9 - .05 * s, f * Z(1) * (.97 - .14 * v), 0, -.2, f, ['red', 'green', 'deep'][abs(round(k * 22)) % 3], .8, 1]; }]);
      // The gable wall and the four ridges that run down to the corners.
      parts.push([.22 * weight, (u, v) => { v = .42 * v ** .6; return [f * X(.3), Y(.42) + (Y(v) - Y(.42)) * u, (rnd() * 2 - 1) * Z(v) * .9, f, 0, 0, pick('wood', 'lamp'), .7, .8]; }]);
      for (const g of [1, -1]) parts.push([.11 * weight, u => [f * X(u), Y(u) + up(u, 1) + .03 * s, g * Z(u), 0, 0, 0, 'white', 1, 1]]);
    }
    parts.push([.32 * weight, (u, v) => { const k = 2 * u - 1; return [k * X(0) * 1.04, Y(0) + (.03 + .05 * round(v) + .1 * abs(k) ** 3) * s, 0, 0, 0, 0, 'white', 1.05, 1]; }]);
    return parts;
  }

  function hanok(day) {
    const parts = [...roof(1, .06, 1, .5, 1)], w = .84, d = .5, low = -.6, high = .1, lit = light ? 'lamp' : day ? 'white' : 'lamp';
    // Posts, and paper windows that are lit from inside after dark.
    for (const f of [1, -1]) {
      for (let i = 0; i < 6; i++) parts.push(line(.13, [-w + w * .4 * i, low, f * d], [-w + w * .4 * i, high, f * d], 'wood', .95, [0, 0, f], .035));
      for (let i = 0; i < 4; i++) parts.push(line(.11, [f * w, low, -d + d * i * 2 / 3], [f * w, high, -d + d * i * 2 / 3], 'wood', .95, [f, 0, 0], .035));
      parts.push([1.5, (u, v) => { const bay = floor(u * 5), a = (u * 5) % 1, across = rnd() < .5; return [-w + w * .4 * (bay + .14 + .72 * (across ? a : round(a * 4) / 4)), low + .1 + .42 * (across ? round(v * 5) / 5 : v), f * d, 0, 0, f, bay === 2 ? pick(lit, 'red') : lit, .68, 1]; }]);
      parts.push([.6, (u, v) => { const bay = floor(u * 3), a = (u * 3) % 1, across = rnd() < .5; return [f * w, low + .1 + .42 * (across ? round(v * 5) / 5 : v), -d + d * 2 / 3 * (bay + .14 + .72 * (across ? a : round(a * 4) / 4)), f, 0, 0, lit, .68, 1]; }]);
      parts.push(line(.2, [-w, high, f * d], [w, high, f * d], 'green', .9, [0, 0, f], .03), line(.2, [-w, low, f * d], [w, low, f * d], 'wood', .9, [0, 0, f], .03));
      // The stone base.
      parts.push([.42, (u, v) => [(2 * u - 1) * 1.05, low - .02 - .055 * floor(v * 3), f * .7, 0, 0, f, pick('sky', 'white', 'deep'), .8, .8]], [.28, (u, v) => [f * 1.05, low - .02 - .055 * floor(v * 3), (2 * u - 1) * .7, f, 0, 0, pick('sky', 'deep'), .8, .8]]);
    }
    // The courtyard, fading out, and a sun or moon behind the roof.
    parts.push([1.5, (u, v) => { const r = 1.05 + 1.35 * v ** .7, a = u * TAU; return [r * cos(a), low - .16, r * sin(a), 0, 0, 0, pick('sky', 'deep', 'blue'), .75, .75 * (1 - v) + .08]; }]);
    parts.push(ball(.62, [-1.02, 1.0, -1.25], .27, () => day ? pick('lamp', 'lamp', 'white') : pick('white', 'sky'), .85));
    return parts;
  }

  // The log cabin from the Canada scene, with a spruce on each side.
  function cabin(day) {
    const parts = [], peak = .66, eave = -.1, deep = .66, wide = .98, lit = light ? 'lamp' : day ? 'white' : 'lamp', snow = () => light ? pick('sky', 'sky', 'blue') : pick('white', 'white', 'white', 'sky'), low = -.72;
    for (const f of [1, -1]) {
      parts.push([3, (u, v) => [(2 * u - 1) * wide, peak + (eave - peak) * v + .08 * (1 - (2 * v - 1) ** 8), f * deep * v, 0, .75, f * .66, snow(), .95, 1]]);
      parts.push([.28, u => [(2 * u - 1) * wide, eave, f * deep, 0, 0, 0, 'white', 1, 1]]);
      parts.push([1.7, (u, v) => { const row = floor(v * 8) / 8; return [(2 * u - 1) * .82, low + .74 * row + .02, f * .5, 0, 0, f, pick('wood', 'wood', 'red', 'lamp'), .9, .95]; }]);
      parts.push([1.5, (u, v) => { const z = 2 * u - 1, top = .74 + .54 * (1 - abs(z)); return [f * .82, low + floor(v * 13) / 13 * top, z * .5, f, 0, 0, pick('wood', 'wood', 'red'), .9, .95]; }]);
      for (const g of [1, -1]) parts.push([.12, u => [f * wide, peak + (eave - peak) * u, g * deep * u, 0, 0, 0, 'white', 1, 1]]);
      parts.push([.42, (u, v) => { const cross = rnd() < .5, a = cross ? u : round(u * 2) / 2, b = cross ? round(v * 2) / 2 : v; return [f * .46 - .15 + .3 * a, -.42 + .26 * b, .53, 0, 0, 1, lit, .8, 1]; }]);
      parts.push([1.6, (u, v) => { const r = .36 * v ** 1.1 * (.7 + .3 * (1 - (v * 7) % 1)), a = u * TAU, y = 1.0 - 1.8 * v; return [f * 1.38 + r * cos(a), y * .92 - .02, -.35 * f + r * sin(a), cos(a), .4, sin(a), (v * 7) % 1 < .3 ? 'white' : pick('green', 'green', 'deep'), .9, 1]; }]);
    }
    parts.push([.35, (u, v) => { const a = u * 4, s = floor(a), t = a % 1, p = [[t, 0], [1, t], [1 - t, 1], [0, 1 - t]][s]; return [.42 + .2 * p[0], .12 + .7 * v, -.36 + .2 * p[1], 0, 0, 0, pick('sky', 'white', 'blue'), .85, .9]; }]);
    // Smoke, and snow on the ground that fades out.
    parts.push([.42, (u, v) => { const r = .05 + .17 * v; return [.52 + .5 * v * v + r * cos(u * TAU), .9 + .85 * v, -.26 + r * sin(u * TAU), 0, 0, 0, pick('white', 'sky'), .8, .8 * (1 - v)]; }]);
    parts.push([1.6, (u, v) => { const r = .9 + 1.35 * v ** .7, a = u * TAU; return [r * cos(a), low - .04, r * sin(a), 0, 0, 0, pick('sky', 'white', 'blue'), .75, .75 * (1 - v) + .08]; }]);
    return parts;
  }

  // A raised hand, a laptop, and the sound that travels between them.
  function hand() {
    const at = [.62, .1, 0], skin = () => pick('lamp', 'white', 'red', 'lamp', 'white'), parts = [];
    const finger = (share, a, b, r) => { const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = hypot(...dir), n = dir.map(v => v / len), side = [n[1], -n[0], 0], k = hypot(...side), s = side.map(v => v / k), t = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]];
      parts.push([share, (u, v) => { const l = v * (len + r * 1.3), tip = max(0, l - len) / (r * 1.3), q = r * (1 - .12 * v) * sqrt(max(0, 1 - tip * tip)), A = u * TAU, m = [0, 1, 2].map(i => (s[i] * cos(A) + t[i] * sin(A)) * (1 - tip) + n[i] * tip); return [...[0, 1, 2].map(i => at[i] + a[i] + n[i] * l + (s[i] * cos(A) + t[i] * sin(A)) * q), ...m, skin(), .85, 1]; }]); };
    // The palm faces the laptop, so the fingers spread along z.
    finger(1.0, [0, .3, .235], [.02, .8, .33], .072); finger(1.1, [0, .34, .08], [.0, .94, .11], .076); finger(1.05, [0, .32, -.075], [.0, .88, -.1], .074); finger(.85, [0, .25, -.22], [.02, .66, -.31], .066); finger(1.0, [-.02, -.12, .27], [-.05, .2, .58], .084);
    parts.push([3.3, (u, v) => { const a = u * TAU, y = -.36 + .72 * v, wide = (.2 + .12 * sin(min(1, v * 1.5) * PI / 2)) , p = 2.6, c = cos(a), s = sin(a), q = (abs(c) ** p + abs(s) ** p) ** (-1 / p); return [at[0] + .1 * c * q, at[1] + y, wide * s * q, c, 0, s * .6, skin(), .85, 1]; }]);
    parts.push([1.1, (u, v) => { const a = u * TAU; return [at[0] + .1 * cos(a), at[1] - .36 - .5 * v, .17 * sin(a), cos(a), 0, sin(a), skin(), .8, 1 - .85 * v]; }]);
    const L = [-1.05, -.62], screen = v => [L[0] - .2 * v, L[1] + .62 * v];
    parts.push([1.7, (u, v) => { const [x, y] = screen(v); return [x, y, (2 * u - 1) * .5, 1, .3, 0, pick('blue', 'deep', 'sky'), .75, .8]; }]);
    parts.push([1.1, (u, v) => { const key = v < .75; return [L[0] + .03 + (key ? round(v * 8) / 8 : v) * .62, L[1] - .01, (key ? round((2 * u - 1) * 9) / 9 : 2 * u - 1) * .47, 0, 0, 0, pick('sky', 'white'), .7, .8]; }]);
    for (const [a, b] of [[[...screen(0), -.5], [...screen(1), -.5]], [[...screen(0), .5], [...screen(1), .5]], [[...screen(1), -.5], [...screen(1), .5]], [[...screen(0), -.5], [...screen(0), .5]], [[L[0] + .66, L[1], -.5], [L[0] + .66, L[1], .5]], [[...screen(0), -.5], [L[0] + .66, L[1], -.5]], [[...screen(0), .5], [L[0] + .66, L[1], .5]]]) parts.push(line(.24, a, b, 'white', .9));
    for (let i = 0; i < 7; i++) { const x = -.92 + i * .2, r = .1 + i * .095; parts.push([.2 + i * .075, u => { const a = u * TAU; return [x + .12 * (1 - cos(a - .4)) * .3, -.22 + i * .055 + r * sin(a), r * cos(a), 0, 0, 0, i % 3 === 2 ? 'red' : pick('sky', 'blue'), .85, 1 - i * .07]; }]); }
    return parts;
  }

  // A form where every row but one is filled in. That one is left for you.
  function form() {
    const parts = [], w = .82, h = 1.02, rows = 6, bend = x => -.1 * x * x;
    const flat = (share, x0, x1, y0, y1, colour, z = 0, size = .8, glow = 1) => parts.push([share, (u, v) => { const x = x0 + (x1 - x0) * u; return [x, y0 + (y1 - y0) * v, z + bend(x), 0, 0, 1, typeof colour === 'function' ? colour() : colour, size, glow]; }]);
    const box = (share, x0, x1, y0, y1, colour, z, dash) => parts.push([share, u => { const a = x1 - x0, b = y1 - y0, len = 2 * (a + b); let l = u * len; if (dash) l = (floor(l / .09) + .55 * ((l / .09) % 1)) * .09; const p = l < a ? [x0 + l, y0] : l < a + b ? [x1, y0 + l - a] : l < 2 * a + b ? [x1 - (l - a - b), y1] : [x0, y1 - (l - 2 * a - b)]; return [p[0], p[1], z + bend(p[0]), 0, 0, 0, colour, .85, 1]; }]);
    for (let layer = 0; layer < 3; layer++) box(.62 - layer * .18, -w, w, -h, h, layer ? 'deep' : 'white', -.13 * layer);
    flat(1.3, -w, w, -h, h, () => pick('deep', 'blue'), -.02, .6, .4); flat(.36, -w + .12, .05, h - .2, h - .11, 'white', .05, .95);
    for (let i = 0; i < rows; i++) { const y = h - .42 - i * .27, left = i === rows - 1;
      flat(.3, -w + .12, -w + .12 + .28 + .1 * (i * 7 % 3) / 2, y + .02, y + .07, 'sky', .04, .8);
      box(left ? .5 : .34, -.24, w - .12, y - .03, y + .13, left ? 'red' : 'sky', .1, left);
      if (!left) { flat(.4, -.18, -.18 + .34 + .3 * (i * 5 % 4) / 3, y + .025, y + .075, () => pick('white', 'white', 'blue'), .14, .9); parts.push([.2, u => { const k = u < .35 ? u / .35 : (u - .35) / .65, p = u < .35 ? [k * .035, -k * .035] : [.035 + k * .07, -.035 + k * .09]; return [w - .27 + p[0], y + .055 + p[1], .2 + bend(.6), 0, 0, 0, 'lamp', .85, 1]; }]); } }
    return parts;
  }

  function dumbbell() {
    const parts = [], disc = (share, x, r, wide, paint) => { parts.push([share, (u, v) => { const a = u * TAU; return [x + wide * (round(v * 5) / 5 - .5), r * cos(a), r * sin(a), 0, cos(a), sin(a), paint(), .95, 1]; }]); for (const s of [-1, 1]) { parts.push([share * .8, (u, v) => { const a = u * TAU, q = r * (.24 + .76 * sqrt(v)); return [x + s * wide / 2, q * cos(a), q * sin(a), s, 0, 0, paint(), .85, .9]; }]); parts.push([share * .15, u => { const a = u * TAU; return [x + s * wide / 2, r * cos(a), r * sin(a), 0, 0, 0, 'white', 1, 1]; }]); parts.push([share * .09, u => { const a = u * TAU; return [x + s * wide / 2 * 1.02, r * .62 * cos(a), r * .62 * sin(a), s, 0, 0, 'white', .9, 1]; }]); } };
    for (const s of [-1, 1]) { disc(3, s * .62, .62, .2, () => pick('red', 'red', 'red', 'white')); disc(2.1, s * .87, .47, .17, () => pick('blue', 'blue', 'sky', 'deep')); disc(.5, s * 1.03, .13, .12, () => pick('white', 'lamp')); }
    parts.push([1.7, (u, v) => { const x = (2 * v - 1) * .52, a = u * TAU, r = .085 + .015 * cos(x * 5); return [x, r * cos(a), r * sin(a), 0, cos(a), sin(a), pick('white', 'lamp', 'sky'), .8, 1]; }]);
    return parts;
  }

  const onGlobe = (lon, lat, r = 1) => { const a = lon * PI / 180, b = lat * PI / 180; return [r * cos(b) * sin(a), r * sin(b), r * cos(b) * cos(a)]; };
  function globe() {
    const parts = [], from = (list, share, colour, size) => parts.push([share, u => { const i = floor(u * list.length / 2) * 2, p = onGlobe(list[i] + (rnd() - .5) * .6, list[i + 1]); return [...p, ...p, colour(), size, 1]; }]);
    from(LAND.land, 6.5, () => pick('sky', 'white', 'sky', 'blue'), .8); from(LAND.kr, .55, () => 'red', .75); from(LAND.cn, 1.3, () => pick('lamp', 'white'), .8); from(LAND.ca, 1.8, () => pick('red', 'white'), .8);
    parts.push([1.6, (u, v) => { const a = u * TAU, h = 1 - 2 * v, k = sqrt(1 - h * h), n = [k * cos(a), h, k * sin(a)]; return [...n.map(c => c * .985), ...n, 'deep', .55, .6]; }]);
    const cities = [[127.1, 37.4], [106.5, 29.6], [-73.6, 45.5]];
    // The way home to home, as arcs over the map.
    for (const [a, b, high] of [[0, 1, .08], [1, 2, .2]]) parts.push([high > .2 ? .5 : .2, u => { const A = onGlobe(...cities[a]), B = onGlobe(...cities[b]), w = Math.acos(A.reduce((s, c, i) => s + c * B[i], 0)), p = A.map((c, i) => (sin((1 - u) * w) * c + sin(u * w) * B[i]) / sin(w)); return [...p.map(c => c * (1.01 + high * sin(u * PI))), 0, 0, 0, 'red', 1, 1]; }]);
    for (const c of cities) parts.push(ball(.14, onGlobe(...c, 1.02), .03, () => 'white', 1));
    return parts;
  }

  function soccerBall() {
    const g = (1 + sqrt(5)) / 2, k = hypot(1, g), tips = []; for (const a of [-1, 1]) for (const b of [-g, g]) tips.push([0, a / k, b / k], [a / k, b / k, 0], [b / k, 0, a / k]);
    const near = n => tips.map(t => Math.acos(min(1, t[0] * n[0] + t[1] * n[1] + t[2] * n[2]))).sort((a, b) => a - b);
    const paint = (...n) => near(n)[0] < .345 ? (light ? 'white' : pick('deep', 'blue', 'deep')) : light ? pick('sky', 'sky', 'blue') : pick('white', 'white', 'white', 'sky');
    // Seams: keep trying points until one lands on an edge.
    const seam = [1.5, () => { for (;;) { const a = rnd() * TAU, h = 1 - 2 * rnd(), q = sqrt(1 - h * h), n = [q * cos(a), h, q * sin(a)], d = near(n); if (abs(d[0] - .355) < .012 || (d[0] > .355 && d[1] - d[0] < .012)) return [...n.map(c => c * 1.004), ...n, 'red', .85, 1]; } }];
    return [ball(7, [0, 0, 0], 1, paint, .9), seam];
  }

  function circuit() {
    const S = 1 / 900, pts = []; for (let i = 0; i < TRACK.length; i += 2) pts.push([TRACK[i] * S, TRACK[i + 1] * S]);
    const at = u => { const f = u * pts.length, i = floor(f) % pts.length, a = pts[i], b = pts[(i + 1) % pts.length], t = f - floor(f), dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [a[0] + dx * t, a[1] + dz * t, dz / l, -dx / l]; };
    const parts = [], road = .042;
    parts.push([2.4, (u, v) => { const [x, z, nx, nz] = at(u), k = (2 * v - 1) * road; return [x + nx * k, 0, z + nz * k, 0, 0, 0, pick('deep', 'blue'), .7, .8]; }]);
    for (const s of [-1, 1]) parts.push([1.5, u => { const [x, z, nx, nz] = at(u); return [x + nx * road * s, .006, z + nz * road * s, 0, 0, 0, floor(u * 90) % 6 < 2 ? 'red' : 'white', .85, 1]; }]);
    // The islands, as a sparse floor with a clear shoreline.
    for (const [n, isle] of ISLES.entries()) { const P = []; for (let i = 0; i < isle.length; i += 2) P.push([isle[i] * S, isle[i + 1] * S]);
      const inside = (x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
      parts.push([n ? .7 : 2.2, () => { for (let i = 0; i < 400; i++) { const x = -1.1 + 2.2 * rnd(), z = -1.2 + 2.4 * rnd(); if (inside(x, z)) return [x, -.02, z, 0, 0, 0, pick('green', 'deep', 'green'), .62, .6]; } return [0, -9, 0, 0, 0, 0, 'deep', 0, 0]; }]); }
    // A flag at each goal, and the car on the start line.
    const start = .0, flags = [.045, .375, .79, .955, .975];
    for (const [i, f] of flags.entries()) { const [x, z, nx, nz] = at((f + start) % 1), tall = .24 + (i === 4 ? .13 : 0), px = x + nx * .08, pz = z + nz * .08; parts.push(line(.1, [px, 0, pz], [px, tall, pz], 'white', .7)); parts.push([.32, (u, v) => [px + u * .15, tall - .1 * v, pz + .012 * sin(u * 6), 0, 0, 0, 'red', .8, 1]]); }
    const [cx, cz] = at(start); parts.push(ball(.3, [cx, .03, cz], .035, () => pick('white', 'red'), .9));
    return parts;
  }

  function logo() {
    const parts = [], c = document.createElement('canvas').getContext('2d'), letters = new Path2D('M0 4h24v8H0zM0 18h24v8H0zM0 32h24v8H0zM34 4h24v22a14 14 0 0 1-28 0h8a6 6 0 0 0 12 0V12H34z'), S = 1 / 27, inside = [], edge = [];
    for (let y = 4; y <= 40; y += .62) for (let x = 0; x <= 58; x += .62) if (c.isPointInPath(letters, x, y)) { inside.push([x, y]); }
    for (let y = 3.8; y <= 40.2; y += .2) for (let x = -.2; x <= 58.2; x += .2) if (c.isPointInPath(letters, x, y) && !(c.isPointInPath(letters, x - .22, y) && c.isPointInPath(letters, x + .22, y) && c.isPointInPath(letters, x, y - .22) && c.isPointInPath(letters, x, y + .22))) edge.push([x, y]);
    const put = ([x, y], z, n, colour, size, glow) => [(x - 29) * S, (22 - y) * S, z, 0, 0, n, colour, size, glow];
    for (const s of [1, -1]) { parts.push([4, u => put(inside[floor(u * inside.length)], s * .14, s, pick('white', 'white', 'sky'), .85, .95)]); parts.push([.8, u => put(edge[floor(u * edge.length)], s * .14, 0, 'white', .8, 1)]); }
    parts.push([1, (u, v) => put(edge[floor(u * edge.length)], (round(v * 4) / 4 - .5) * .28, 0, pick('blue', 'deep'), .7, .8)]);
    parts.push([2.2, (u, v) => { const a = u * TAU, r = sqrt(v), x = r * cos(a), y = r * sin(a), R = 5.04; return [(43 + x * R - 29) * S, (22 - 21.5 + y * R) * S, (.05 + .14 * sqrt(1 - r * r)) * pick(1, 1, -1), 0, 0, 0, taegeuk(x, y), .9, 1]; }]);
    return parts;
  }

  // Turns a shape's parts into exactly `count` particles, spread evenly. A few
  // are left over as dust around the shape, and the rest wait, invisible.
  window.sample = (parts, count, { share = .66, sorted = true, amounts = {} } = {}) => {
    // `amounts` makes some colours denser and others sparser, spread evenly.
    const most = max(1, ...Object.values(amounts)), owed = {}, keep = colour => { owed[colour] = (owed[colour] ?? rnd()) + (amounts[colour] ?? 1) / most; if (owed[colour] < 1) return false; owed[colour]--; return true; };
    const total = parts.reduce((s, p) => s + p[0], 0), list = [], used = round(count * share), dust = round(count * .03); let done = 0, sum = 0;
    for (const [part, make] of parts) { sum += part; const upTo = round(sum / total * used), n = upTo - done; done = upTo; for (let i = 0; i < n * most; i++) { const p = make((.5 + i * .7548776662) % 1, (.5 + i * .5698402910) % 1); if (most > 1 && !keep(p[6])) continue; p.own = 1; list.push(p); } }
    const base = list.length;
    while (list.length < count) { const a = rnd() * TAU, r = 1.1 + 1.5 * rnd(), lit = list.length < base + dust; list.push([r * cos(a), (rnd() - .5) * 2.6, r * sin(a), 0, 0, 0, pick('sky', 'blue', 'red', 'lamp', 'white'), .85, lit ? .25 + .5 * rnd() : 0]); }
    // Sorted from left to right, so a particle's next place is usually near.
    if (sorted) { for (const p of list) p.key = p[0] + rnd() * .5; list.sort((p, q) => p.key - q.key); }
    const data = new Float32Array(count * 11); list.forEach((p, i) => data.set([p[0], p[1], p[2], p[7], p[3], p[4], p[5], p[8], ...RGB[p[6]]], i * 11)); data.own = list.map(p => p.own); return data;
  };

  // Where each shape sits. `turn`, `tip` and `roll` are its resting angles.
  // The darker colours were too thin next to the bright ones in these two.
  const FULLER = { blue: 1.5, deep: 1.7, red: 1.4, wood: 1.6, green: 1.4, white: .82 };
  window.makeShapes = day => ({
    closed: { parts: gate(0), size: 1.06, turn: 0, tip: .02, y: -.2, middle: true },
    opened: { parts: gate(1), size: 1.2, turn: 0, tip: .02, y: -.2, middle: true },
    kr: { amounts: FULLER, parts: hanok(day), size: .87, turn: -.56, tip: .2, y: -.06, sway: .16 },
    ca: { parts: cabin(day), size: .94, turn: -.56, tip: .16, y: -.1, sway: .16 },
    hand: { parts: hand(), size: .98, turn: .62, tip: .14, y: -.02, sway: .16 },
    form: { parts: form(), size: 1.02, turn: -.5, tip: .1, y: -.04, sway: .22 },
    dumbbell: { amounts: FULLER, parts: dumbbell(), size: 1.02, turn: .5, tip: .24, roll: .4, y: 0, sway: .26 },
    globe: { parts: globe(), size: 1.12, turn: 2.7, tip: .62, y: -.05, sway: .32 },
    ball: { parts: soccerBall(), size: 1.06, turn: 0, tip: .3, y: 0, spin: .22, roll: .3 },
    circuit: { parts: circuit(), size: 1.14, turn: .5, tip: .86, y: .02, sway: .14 },
    logo: { parts: logo(), size: .96, turn: .3, tip: .08, y: 0, sway: .2 },
  });
  window.LOOSE = (count, small) => { const loose = new Float32Array(count * 11), seeds = new Float32Array(count * 4).map(() => rnd()); for (let i = 0; i < count; i++) { const close = i % 7 === 0, z = close ? 1.2 + rnd() * 2.4 : -2.2 + rnd() * 3.4, k = (6 - z) / 6; loose.set([(rnd() * 2 - 1) * 4 * k, (rnd() * 2 - 1) * 2.3 * k, z, close ? 2 + rnd() * 1.6 : .9 + rnd() * 1.1, 0, 0, 0, close ? .34 : .5, ...RGB[pick('sky', 'blue', 'red', 'lamp', 'white', 'deep')]], i * 11); if (close) seeds[i * 4] = rnd() < .3 ? .95 : .4; } return { loose, seeds }; };
}
