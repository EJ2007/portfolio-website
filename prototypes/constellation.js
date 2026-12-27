// Joins the two halves of the page: the 3D valley at the top, and the field of
// triangles behind everything after it.
{
  const { PI, sin, cos, exp, min, max, round, floor, sqrt } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const ask = new URLSearchParams(location.search), hourNow = () => { if (picked !== null) return picked; const d = new Date(); return ask.has('hour') ? clamp(+ask.get('hour'), 0, 23.99) : d.getHours() + d.getMinutes() / 60; };
  let picked = null;
  const canvas = document.getElementById('field'), calm = matchMedia('(prefers-reduced-motion: reduce)'), buttons = [...document.querySelectorAll('.places button')];
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  // Two looks to compare: ?look=clear has fewer, larger triangles with space
  // between them, and ?look=dense packs them tightly.
  const LOOKS = { clear: { share: small => small ? .3 : .24, gate: .42, grow: 1.12, glow: .25, line: .95, flat: 1 }, dense: { share: () => .66, gate: .86, grow: 1, glow: 1, line: 1.05, flat: 0 } };
  let look = ask.get('look') === 'dense' ? 'dense' : 'clear', LOOK = LOOKS[look];
  let place = ask.get('place') === 'ca' ? 'ca' : 'kr';
  if (gl) start(); else document.documentElement.classList.add('plain');

  function start() {
    const small = matchMedia('(max-width: 799px)').matches, COUNT = small ? 7600 : 13500, scene = createScene(gl, small), rnd = Math.random;
    let hour = hourNow(), sky = skyName(hour), SHAPES;

    // Every particle is a tiny wireframe pyramid, or one of the four bars-in-
    // threes from the Korean flag. Both have six strokes, turned in 3D in the
    // first part and drawn in the second.
    const program = link(`#version 300 es
      in vec4 aPos, bPos, aNorm, bNorm; in vec3 aTint, bTint; in vec4 seed;
      uniform mat4 A, B; uniform float mixed, burst, rush, time, high, zoom, line, glow, plain, paper, growA, growB, still, fade, wide01; uniform vec2 wide; uniform vec3 mouse;
      flat out vec4 s0, s1, s2; flat out vec4 e0, e1, e2; flat out vec4 ink; flat out vec2 pen; flat out float pen2;
      mat3 turn(vec3 a) { vec3 c = cos(a), s = sin(a); return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y); }
      void main() {
        float t = clamp(mixed * 1.45 - seed.x * .45, 0., 1.); t = t * t * (3. - 2. * t);
        float mid = sin(3.14159 * t), open = wide01 * (1. - t);
        vec3 p = mix((A * vec4(aPos.xyz, 1.)).xyz, (B * vec4(bPos.xyz, 1.)).xyz, t);
        vec3 drift = vec3(sin(seed.y * 40. + p.y * 2.), cos(seed.z * 40. + p.x * 2.), sin(seed.w * 40. + p.y));
        p += drift * mid * burst * (.25 + seed.w * .75) + vec3(0., 0., rush * mid * (.6 + seed.y * 2.2));
        p += drift * .006 * sin(time * (.5 + seed.y) + seed.z * 30.) * still;
        vec3 na = mat3(A) * aNorm.xyz, nb = mat3(B) * bNorm.xyz, n = mix(na, nb, t); float has = clamp(length(n) * 1.6, 0., 1.);
        n = normalize(n + vec3(0., 0., 1e-4)); vec3 eye = vec3(0., 0., 6.), look = normalize(eye - p);
        // Triangles that face away are dimmed, which is what gives depth.
        float face = mix(1., smoothstep(-.12, .3, dot(n, look)), has * (1. - mid * .7));
        float light = mix(1., .5 + .62 * max(0., dot(n, normalize(vec3(-.45, .7, .6)))) + .5 * pow(1. - abs(dot(n, look)), 3.), has); light = mix(light, min(1., .55 + light * .45), paper);
        float far = eye.z - p.z; vec2 at = p.xy * zoom / far;
        // The pointer pushes nearby particles aside.
        vec2 away = at - mouse.xy * vec2(wide.x / wide.y, 1.); float push = mouse.z * exp(-dot(away, away) * 22.) * (1. - open); at += normalize(away + 1e-4) * push * .11;
        float size = mix(aPos.w * growA, bPos.w * growB, t) * (.72 + .56 * seed.w) * (1. + push * .8 + mid * .35);
        gl_PointSize = min(size * .064 * high * zoom / far * .5 + 1., 300.);
        float blur = smoothstep(.0, 1., abs(far - 6.) / 5.) * (1. - open);
        ink = vec4(mix(aTint, bTint, t) * light, fade * mix(aNorm.w, bNorm.w, t) * mix(.09, 1., face) * mix(smoothstep(8.6, 5.2, far), 1., open) * smoothstep(.5, 2.4, far));
        gl_Position = vec4(at / vec2(wide.x / wide.y, 1.), 0., 1.); if (far < .5 || ink.a < .012) gl_Position = vec4(9., 9., 0., 1.);
        pen = vec2(line * mix(1., 1.6, blur) / gl_PointSize * 2., (line * .8 + blur * blur * 5.) / gl_PointSize * 2.);
        pen2 = .16 * glow * (1. - open * .85);
        vec3 spin = seed.yzw * 6.28 + vec3(.5, .8, .25) * time * (.25 + seed.x * .6) * still;
        // Plain triangles only tilt a little, so you never see them edge-on.
        if (plain > .5 && size < 1.9 && seed.x < .93) spin.xy = .8 * sin(spin.xy);
        mat3 R = turn(spin + mid * 5.);
        vec3 q[12];
        if (seed.x < .93) { vec3 a = vec3(0., .82, 0.), b = vec3(-.72, -.42, .42), c = vec3(.72, -.42, .42), d = vec3(0., -.42, -.82); if (plain > .5 && size < 1.9) q = vec3[12](a, b, a, c, b, c, a, b, a, c, b, c); else q = vec3[12](a, b, a, c, a, d, b, c, b, d, c, d); }
        else { int k = int(seed.z * 4.); vec3 gap = k == 0 ? vec3(0.) : k == 1 ? vec3(.17) : k == 2 ? vec3(.17, 0., .17) : vec3(0., .17, 0.);
          for (int i = 0; i < 3; i++) { float y = float(1 - i) * .5; q[i * 4] = vec3(-.78, y, 0.); q[i * 4 + 1] = vec3(-gap[i], y, 0.); q[i * 4 + 2] = vec3(gap[i], y, 0.); q[i * 4 + 3] = vec3(.78, y, 0.); } }
        for (int i = 0; i < 12; i++) { vec3 r = R * q[i]; q[i] = vec3(r.xy / (1. - r.z * .22), 0.); }
        s0 = vec4(q[0].xy, q[1].xy); s1 = vec4(q[2].xy, q[3].xy); s2 = vec4(q[4].xy, q[5].xy); e0 = vec4(q[6].xy, q[7].xy); e1 = vec4(q[8].xy, q[9].xy); e2 = vec4(q[10].xy, q[11].xy);
      }`, `#version 300 es
      precision highp float; flat in vec4 s0, s1, s2, e0, e1, e2, ink; flat in vec2 pen; flat in float pen2; uniform float paper; out vec4 colour;
      float to(vec2 p, vec4 s) { vec2 a = p - s.xy, b = s.zw - s.xy; return length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.)); }
      void main() {
        vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1.1, -1.1);
        float d = min(min(min(to(p, s0), to(p, s1)), min(to(p, s2), to(p, e0))), min(to(p, e1), to(p, e2)));
        // A thin line with a faint glow around it.
        float a = ink.a * (1. - smoothstep(pen.x * .5, pen.x * .5 + pen.y, d)), glow = ink.a * pen2 * smoothstep(1.05, .2, length(p)); if (a + glow < .006) discard;
        // Light adds up on a dark sky. On a light one it has to cover, like ink.
        float k = min(1., a + glow * .5); colour = mix(vec4(ink.rgb * (a + glow), a * .82), vec4(ink.rgb * k, k), paper);
      }`);

    const fill = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); return b; };
    const vao = gl.createVertexArray(), seedBuffer = fill(new Float32Array(COUNT * 4).map(() => rnd()));
    // The gate keeps its order, so each triangle swings with its own door.
    let LOOSE_COUNT = small ? 80 : 190, looseBuffer, looseSeeds;
    const picture = { kr: null, ca: null };
    function build() {
      if (SHAPES) for (const shape of Object.values(SHAPES)) gl.deleteBuffer(shape.buffer); if (looseBuffer) { gl.deleteBuffer(looseBuffer); gl.deleteBuffer(looseSeeds); }
      setPalette(sky); SHAPES = makeShapes(scene.skyAt(hour).dark < .4); document.documentElement.dataset.sky = sky;
      const extra = LOOSE(LOOSE_COUNT); looseBuffer = fill(extra.loose); looseSeeds = fill(extra.seeds);
      for (const shape of Object.values(SHAPES)) {
      const data = sample(shape.parts, COUNT, shape.middle ? { share: LOOK.gate, sorted: false } : { share: LOOK.share(small), amounts: look === 'clear' ? shape.amounts : {} });
      for (let i = 3; i < data.length; i += 11) data[i] *= LOOK.grow;
      shape.box = extent(shape, data); shape.buffer = fill(data);
      }
    }
    build();
    const spot = n => gl.getAttribLocation(program, n), spots = {}, U = n => spots[n] ??= gl.getUniformLocation(program, n);
    const attach = (buffer, side) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); for (const [n, size, from] of [['Pos', 4, 0], ['Norm', 4, 16], ['Tint', 3, 32]]) { const l = spot(side + n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 44, from); } };
    const attachSeed = buffer => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); const l = spot('seed'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); };

    // ---- Size, scrolling and pointer ----
    const ZOOM = 1 / Math.tan(17.5 * PI / 180), sections = [...document.querySelectorAll('main section')], words = document.querySelector('#home > div');
    let W, H, ratio = min(devicePixelRatio || 1, 2), limit = small ? 8e5 : 1.7e6, halfW, halfH, stops = [], stale = true;
    function measure() {
      W = innerWidth; H = canvas.clientHeight; canvas.width = round(W * ratio); canvas.height = round(H * ratio); stale = true;
      halfH = 6 / ZOOM; halfW = halfH * W / H; stops = sections.map(s => s.offsetTop + s.offsetHeight / 2 - H / 2); stops[0] = 0;
    }
    let settle; addEventListener('resize', () => { if (innerWidth === W && calm.matches === false && small) return; clearTimeout(settle); settle = setTimeout(measure, 80); }); document.fonts?.ready.then(measure); measure();
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, lx: 0, ly: 0, on: 0, want: 0 }; addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mouse.tx = e.clientX / W * 2 - 1; mouse.ty = 1 - e.clientY / H * 2; mouse.want = 1; }); document.documentElement.addEventListener('pointerleave', () => mouse.want = 0);
    // Which two shapes are on screen, and how far between them. The first step
    // follows the scroll exactly, and the others rest while you read.
    function where() { const y = scrollY; let i = 0; while (i < stops.length - 2 && y > stops[i + 1]) i++; const f = clamp((y - stops[i]) / (stops[i + 1] - stops[i])); return i + (i ? clamp((f - .22) / .56) : clamp(f / .94)); }

    // ---- Korea or Canada ----
    let dip = 1, next = null; const mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.place === (next ?? place)));
    for (const b of buttons) b.addEventListener('click', () => { if (b.dataset.place !== place) { next = b.dataset.place; mark(); } }); mark(); document.documentElement.classList.add('live');

    // ---- Every frame ----
    const GATE = { wait: .35, open: .75, pass: .8 }, gateTime = GATE.wait + GATE.open + GATE.pass;
    let shown = where(), began = 0, warm = 0, last = 0, slow = 0, frames = 0, key = '';
    let gateOn = !calm.matches && shown < .05 && !location.hash && ask.get('gate') !== 'off'; const root = document.documentElement; root.classList.toggle('opening', gateOn); const skip = () => { gateOn = false; root.classList.remove('opening'); }; addEventListener('keydown', skip); addEventListener('pointerdown', skip); addEventListener('wheel', skip, { passive: true });

    // How far a shape reaches from its middle, at every angle it sways to. Faint
    // pieces such as dust and fading ground don't count.
    function extent(shape, data) {
      const reach = [[], [], [], []], spins = shape.spin ? [0] : [-1, 0, 1].map(k => k * ((shape.sway || 0) + .1)), tip = shape.tip, roll = shape.roll || 0;
      for (const add of spins) { const yaw = shape.turn + add, [cy, sy, cx, sx, cz, sz] = [cos(yaw), sin(yaw), cos(tip), sin(tip), cos(roll), sin(roll)];
        for (let i = 0; i < data.length; i += 11) { if (!data.own[i / 11] || data[i + 7] < .5) continue; const x = data[i], y = data[i + 1], z = data[i + 2], a = x * cz - y * sz, b = x * sz + y * cz, c = a * cy + z * sy, d = -a * sy + z * cy, near = 6 / (6 - (b * sx + d * cx)); reach[0].push(c * near); reach[1].push((b * cx - d * sx) * near); } }
      const edge = (list, k) => list[floor((list.length - 1) * k)]; reach[0].sort((a, b) => a - b); reach[1].sort((a, b) => a - b);
      const [l, r, b, t] = [edge(reach[0], .004), edge(reach[0], .996), edge(reach[1], .004), edge(reach[1], .996)];
      return { x: (l + r) / 2, y: (b + t) / 2, w: (r - l) / 2, h: (t - b) / 2 };
    }

    function matrix(shape, index, time) {
      const phone = W < 800, right = shape.middle || phone ? 0 : sections[index]?.classList.contains('right') ? -1 : 1;
      const box = shape.box, room = phone ? [halfW * .9, halfH * .37] : [halfW * .4, halfH * .72];
      const size = shape.middle ? shape.size * min(halfW * .62, halfH * .74) : min(shape.size * (phone ? min(halfW * .7, halfH * .4) : min(halfW * .385, halfH * .74)), room[0] / box.w, room[1] / box.h);
      const shift = shape.middle ? [0, (shape.y || 0) * halfH] : [-box.x * size, (phone ? halfH * .4 : -halfH * .05) - box.y * size];
      const live = calm.matches ? 0 : 1, yaw = shape.turn + live * ((shape.sway || 0) * sin(time * .35) + (shape.spin || 0) * time) + mouse.lx * .22, tip = shape.tip - mouse.ly * .1, roll = shape.roll || 0;
      const [cy, sy, cx, sx, cz, sz] = [cos(yaw), sin(yaw), cos(tip), sin(tip), cos(roll), sin(roll)], m = [];
      for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const a = x * cz - y * sz, b = x * sz + y * cz, c = a * cy + z * sy, d = -a * sy + z * cy; m.push(c * size, (b * cx - d * sx) * size, (b * sx + d * cx) * size, 0); }
      const out = new Float32Array([...m, right * halfW * .5 + shift[0], shift[1], 0, 1]);
      // Triangles shrink with their shape, so they never clump in a narrow window.
      out.grow = shape.middle ? 1 : clamp(size / (halfH * .64), .5, 1.1); return out;
    }

    function draw(now) {
      requestAnimationFrame(draw); if (document.hidden) return;
      // The first frames build the valley, so the clock starts after them.
      now /= 1000; if (warm < 3) { warm++; began = now; } const time = calm.matches ? 6 : now - began, dt = clamp(now - last, .001, .05); if (time > gateTime + 1 && frames < 70) { slow += now - last; if (++frames === 70 && slow / 70 > .023) { if (limit > 6e5) { limit *= .5; frames = slow = 0; } if (ratio > 1.25) { ratio = 1.25; measure(); } } } last = now;

      const want = where(); shown = calm.matches ? round(want) : shown + (want - shown) * (1 - exp(-dt * (want < 1 && shown < 1 ? 9 : 7)));
      if (next) { dip = calm.matches ? 0 : max(0, dip - dt * 4.5); if (dip === 0) { place = next; next = null; stale = true; scene.ready(place); last = performance.now() / 1000; } } else dip = calm.matches ? 1 : min(1, dip + dt * 2.6);
      // With reduced motion the page only draws again when something changed.
      if (calm.matches) { const now = [shown, place, hour, LOOK.grow,  dip, canvas.width, canvas.height, shown ? 0 : scrollY, stale].join(); if (now === key) return; key = now; }
      const ease = (k, to, by) => mouse[k] += (to - mouse[k]) * by; ease('on', mouse.want, .08); ease('lx', mouse.tx * mouse.on, .05); ease('ly', mouse.ty * mouse.on, .05); ease('x', mouse.tx, .25); ease('y', mouse.ty, .25);

      const f = clamp(shown), atHome = shown < 1, push = smooth(-.12, .92, f) - smooth(-.12, .92, 0), melt = smooth(.38, .7, f), look = p => ({ place, hour, time, still: calm.matches, push: p, lookX: calm.matches ? 0 : mouse.lx, lookY: calm.matches ? 0 : mouse.ly, w: canvas.width, h: canvas.height, limit, cssHeight: H, dot: W < 800 ? 11 : 13 });
      const gateNow = gateOn && time < gateTime && want < .1; if (!gateNow) gateOn = false; if (!gateNow || time > GATE.wait + GATE.open * .55) root.classList.remove('opening');
      const opening = gateNow ? smooth(0, 1, (time - GATE.wait) / GATE.open) : 1, passing = gateNow ? clamp((time - GATE.wait - GATE.open) / GATE.pass) : 0;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (atHome && stale) { stale = false; const at = smooth(-.12, .92, .37) - smooth(-.12, .92, 0); gl.bindVertexArray(null); const data = scene.mosaic({ ...look(at), lookX: 0, lookY: 0, limit: 0 }, COUNT); if (picture.buffer) gl.deleteBuffer(picture.buffer); picture.buffer = fill(data); }
      if (atHome && melt < 1) { const box = words.getBoundingClientRect(); scene.draw({ ...look(push), melt, dip, open: gateNow ? opening * .22 + smooth(0, .8, passing) * .56 - .001 : 2, shadeAt: 1 - (box.top + box.height / 2) / H, wideShade: W < 800 ? .8 : 1.05 }); }

      gl.useProgram(program); gl.bindVertexArray(vao);
      const set = (o) => { for (const [k, v] of Object.entries(o)) gl.uniform1f(U(k), v); };
      set({ time, high: canvas.height, zoom: ZOOM, line: LOOK.line * ratio, glow: LOOK.glow, plain: LOOK.flat, paper: sky === 'day' || sky === 'sunrise' ? 1 : 0, still: calm.matches ? 0 : 1 }); gl.uniform2f(U('wide'), W, H); gl.uniform3f(U('mouse'), mouse.x, mouse.y, calm.matches ? 0 : mouse.on);
      const paint = (A, B, a, b, seeds, count, o) => { gl.uniformMatrix4fv(U('A'), false, A); gl.uniformMatrix4fv(U('B'), false, B); set({ mixed: 0, burst: 0, rush: 0, fade: 1, wide01: 0, growA: A.grow ?? 1, growB: B.grow ?? 1, ...o }); attach(a, 'a'); attach(b, 'b'); attachSeed(seeds); gl.drawArrays(gl.POINTS, 0, count); };

      // The loose ones first, sliding up slowly as you scroll.
      const arrive = atHome ? smooth(.36, .62, f) * dip : 1;
      if (arrive > 0) { const slide = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, .12 * sin(time * .1), sin(shown * 1.3) * .5 + .1 * sin(time * .13), 0, 1]); paint(slide, slide, looseBuffer, looseBuffer, looseSeeds, LOOSE_COUNT, { fade: arrive }); }
      if (gateNow) { const m = matrix(SHAPES.opened, 0, 0), k = 1 + passing * passing * 3.2; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[i] *= k; paint(matrix(SHAPES.closed, 0, 0), m, SHAPES.closed.buffer, SHAPES.opened.buffer, seedBuffer, COUNT, { mixed: opening, fade: smooth(0, .25, time) * (1 - smooth(.2, .95, passing)) }); }
      else if (atHome) { if (arrive > 0) { const cam = scene.camera(push, W / H, calm.matches ? 0 : mouse.lx, calm.matches ? 0 : mouse.ly), A = cam.view.slice(); A[14] += 6; paint(A, matrix(SHAPES[place], 1, time), picture.buffer, SHAPES[place].buffer, seedBuffer, COUNT, { mixed: smooth(.6, 1, f), burst: .5, rush: .5, wide01: 1, fade: smooth(.38, .6, f) * dip }); } }
      else { const i = min(floor(shown), sections.length - 2), t = shown - i, name = k => sections[k].dataset.shape === 'place' ? place : sections[k].dataset.shape, a = SHAPES[name(i)], b = SHAPES[name(i + 1)]; paint(matrix(a, i, time), matrix(b, i + 1, time), a.buffer, b.buffer, seedBuffer, COUNT, { mixed: t, burst: .34, rush: .25 }); }
      gl.bindVertexArray(null);
      canvas.style.setProperty('--glow', W < 800 ? '50%' : (sections[round(shown)]?.classList.contains('right') ? 26 : 74) + '%');
    }
    // The sky follows the clock, so look at it again every five minutes.
    function refresh() { hour = hourNow(); stale = true; if (skyName(hour) !== sky) { sky = skyName(hour); build(); } }
    setInterval(refresh, 3e5);

    // Only in this prototype: buttons to jump to another time or look.
    if (ask.get('tools') !== 'off') {
      const bar = document.createElement('div'); bar.className = 'tools'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Preview');
      const TIMES = { Now: null, Sunrise: 6.5, Day: 12.5, Sunset: 18.8, Night: 22 }, all = [], other = document.createElement('button');
      const show = () => { for (const b of all) b.setAttribute('aria-pressed', TIMES[b.textContent] === picked); other.textContent = look === 'clear' ? 'Try dense' : 'Try clear'; };
      for (const name of Object.keys(TIMES)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => { picked = TIMES[name]; refresh(); show(); }); all.push(b); bar.append(b); }
      other.type = 'button'; other.addEventListener('click', () => { look = look === 'clear' ? 'dense' : 'clear'; LOOK = LOOKS[look]; build(); show(); }); bar.append(other);
      if (ask.has('hour')) picked = Object.values(TIMES).find(t => t === +ask.get('hour')) ?? null; show(); document.body.append(bar);
    }
    requestAnimationFrame(draw);

    function link(v, f) { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src.trim()); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); return p; }
  }

  // The header gets a backing once you leave the top.
  const header = () => document.documentElement.classList.toggle('top', scrollY < innerHeight * .2); addEventListener('scroll', header, { passive: true }); header();

  // Marks the part of the page you are in.
  const links = [...document.querySelectorAll('nav a[href^="#"]')], group = { echo: 'echo', autoapply: 'echo', gym: 'echo', journey: 'journey', soccer: 'journey', goals: 'goals', contact: 'contact' };
  const watch = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { for (const l of links) l.hash === '#' + group[e.target.id] ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); } }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('main section').forEach(s => watch.observe(s));
}
