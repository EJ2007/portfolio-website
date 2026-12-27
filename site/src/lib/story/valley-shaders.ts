// The small programs that colour the valley on the graphics card.
// The house shader picks a material by number. See LOOK in valley-build.ts.

export const COMMON = `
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

/** Each entry is a vertex shader, then a fragment shader. */
export const PROGRAMS = {
  sky: [
    `out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(at, .99999, 1.); }`,
    `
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
      }`,
  ],
  land: [
    `in vec3 pos, norm; out vec3 p, n; ${PLACE} void main() { p = pos; n = norm; gl_Position = put(pos); }`,
    `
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
      }`,
  ],
  tree: [
    `in vec3 pos; in float tall, kind, shade; out vec3 p; out vec2 uv; flat out vec2 look; ${PLACE}
      void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float flip = shade > .5 ? 1. : -1.; p = pos + vec3((q.x - .5) * tall * (.92 + .2 * shade) * flip, q.y * tall, 0.); p.x += sin(time * .9 + pos.x * 1.7 + pos.z) * .012 * q.y * q.y * tall * sway;
        uv = (vec2(mod(kind, 3.), floor(kind / 3.)) + vec2(q.x * .992 + .004, .996 - q.y * .992)) / vec2(3., 2.); look = vec2(kind, shade); gl_Position = put(p); }`,
    `
      in vec3 p; in vec2 uv; flat in vec2 look; uniform sampler2D leaves; ${AIR}
      void main() {
        vec4 t = texture(leaves, uv); float a = t.a; a = clamp((a - .32) / max(fwidth(a), .0001) * .9 + .5, 0., 1.); if (a < .35) discard; t.rgb /= max(t.a, .05);
        vec3 tint = look.x < 1.5 ? mix(vec3(.05, .16, .15), vec3(.1, .27, .22), look.y) : look.x < 3.5 ? mix(vec3(.08, .2, .12), vec3(.17, .32, .16), look.y) : mix(vec3(.15, .27, .12), look.y > .91 ? vec3(.42, .26, .15) : vec3(.26, .34, .17), look.y);
        vec3 sky = mix(skyLow, skyTop, .45), c = mix(tint * (.35 + 1.75 * t.r), vec3(.4, .23, .16) * (.4 + t.r), step(.5, t.b)); c = mix(c, vec3(.82, .89, .98) * (.55 + .5 * t.r), t.g * snow);
        c *= sky * (.62 + .5 * t.r) + light * (.18 + .85 * t.r * t.r) + lamp(p) * 1.4; finish(c, p); if (pack < .5) colour.a = a;
      }`,
  ],
  blade: [
    `in vec3 pos; in float tall, kind, shade; out vec3 p; out vec2 look; ${PLACE}
      void main() { float h = float(gl_VertexID / 2) * .5, s = float(gl_VertexID & 1) * 2. - 1.; if (gl_VertexID == 4) s = 0.; float gust = texture(grain, pos.xz * .05 + time * .016).r - .4; vec2 lean = vec2(cos(kind), sin(kind)) * (.35 + shade * .4) + vec2(.9, .1) * gust * 1.3 * sway;
        p = pos + vec3(lean.x * h * h * tall + s * .0068 * (1. - h) * (1. + tall * 2.), h * tall * (1. - .12 * dot(lean, lean)), lean.y * h * h * tall); look = vec2(h, shade); gl_Position = put(p); }`,
    `
      in vec3 p; in vec2 look; ${AIR}
      void main() { vec3 c = mix(vec3(.05, .1, .045), mix(vec3(.3, .4, .14), vec3(.56, .5, .26), look.y), look.x); c = mix(c, vec3(.45, .38, .27) * (.5 + look.x * .6), snow); if (look.y > .965 && look.x > .72) c = vec3(.98, .9, .94);
        finish(c * (mix(skyLow, skyTop, .4) * (.5 + .6 * look.x) + light * (.18 + .8 * look.x) + lamp(p) * 1.9), p); }`,
  ],
  house: [
    `in vec3 pos, norm; in vec3 skin; out vec3 p, n; out vec2 uv; flat out float mat; ${PLACE} void main() { p = pos; n = norm; uv = skin.xy; mat = skin.z; gl_Position = put(pos); }`,
    `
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
      }`,
  ],
  mist: [
    `in vec3 pos, box; out vec3 p; out vec2 uv; flat out float seed; ${PLACE} void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = q; seed = box.z; p = pos + vec3((q.x - .5) * box.x, (q.y - .5) * box.y, 0.); gl_Position = put(p); }`,
    `
      in vec3 p; in vec2 uv; flat in float seed; out vec4 colour;
      void main() { vec2 q = p.xy * vec2(.02, .055) + vec2(time * (.0022 + .0016 * fract(seed * 3.7)) + seed, seed * .37); float k = texture(grain, q).r * .72 + texture(grain, q * 2.9 + time * .002).g * .4; float a = smoothstep(.45, .92, k) * smoothstep(0., .4, uv.y) * smoothstep(1., .5, uv.y) * smoothstep(0., .15, uv.x) * smoothstep(1., .85, uv.x);
        vec3 v = normalize(p - eye), c = mix(mix(landCol, skyLow, .86), mix(skyLow, vec3(1.), .4), .35 * (1. - dark)); c = mix(c, light, pow(max(dot(v, sun), 0.), 6.) * .55 * (1. - dark * .5)); a *= .8; colour = vec4(c * a, a); }`,
  ],
  speck: [
    `in vec4 dot4; out float a; uniform float px; ${PLACE} void main() { vec3 p = dot4.xyz; if (snow > .5) { p.y = mod(p.y - time * (.28 + dot4.w * .3), 7.) - 2.4; p.x += sin(time * .5 + dot4.w * 40.) * .3; } else p += vec3(sin(time * .4 + dot4.w * 50.), .6 * sin(time * .6 + dot4.w * 90.), cos(time * .3 + dot4.w * 70.)) * .35; vec4 c = put(p); gl_Position = c; gl_PointSize = clamp((snow > .5 ? .03 + .03 * dot4.w : .085) * px * lens.y / c.w, 1.5, 40.); a = (snow > .5 ? .75 : dark * (.5 + .5 * sin(time * 1.7 + dot4.w * 60.))) * smoothstep(.6, 2., c.w); }`,
    `
      in float a; out vec4 colour; void main() { float d = length(gl_PointCoord - .5) * 2.; float k = a * (snow > .5 ? smoothstep(1., .3, d) : exp(-d * d * 7.)); vec3 c = snow > .5 ? mix(skyLow, vec3(1.), .6) : vec3(1., .86, .45); colour = vec4(c * k, snow > .5 ? k : 0.); }`,
  ],
  // The last step: soft edges, a shade behind the words, and the dissolve.
  show: [
    `out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`,
    `
      in vec2 uv; out vec4 colour; uniform sampler2D picture; uniform vec2 size; uniform float melt, open, dip, shadeAt, wideShade;
      void main() {
        float aspect = size.x / size.y; vec2 q = (uv - vec2(.5, .47)) * vec2(1., 1.06); float edge = smoothstep(.3, .74, length(q)), soft = max(edge * 4.2, melt * 3.2);
        vec3 c = vec3(0.); if (soft < .25) c = textureLod(picture, uv, 0.).rgb; else { float spin = texture(grain, gl_FragCoord.xy / 256.).b * 6.283; for (int i = 0; i < 10; i++) { float a = spin + float(i) * 2.4, r = sqrt((float(i) + .5) / 10.) * exp2(soft) * 1.25; c += textureLod(picture, uv + vec2(cos(a), sin(a)) * r / size, max(0., soft - .35)).rgb; } c /= 10.; }
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.08); c = c * (.93 + .16 * c); vec3 navy = vec3(.028, .07, .19);
        c = mix(c, navy, smoothstep(.34, .95, length(q * vec2(1.05, 1.1))) * .62); c = mix(c, navy, smoothstep(.74, 1.04, uv.y) * .5); c = mix(c, navy, smoothstep(.2, -.06, uv.y) * .6);
        vec2 s = (uv - vec2(.5, shadeAt)) * vec2(min(aspect, 1.9) * wideShade, 2.5); c *= mix(vec3(1.), vec3(.3, .36, .52), exp(-dot(s, s) * 2.1) * (1. - .45 * dark));
        float keep = 1. - length((uv - vec2(.5, .4)) * vec2(aspect, 1.25)) * .72 + (texture(grain, uv * vec2(aspect, 1.) * .8).r - .5) * .7; float a = 1. - smoothstep(-.35, 0., melt * 1.75 - .35 - keep);
        a *= smoothstep(open, open - .22, abs(uv.x - .5) * 1.0) * dip; c += (texture(grain, gl_FragCoord.xy / 256.).a - .5) * .016; colour = vec4(max(c, 0.) * a, a);
      }`,
  ],
} satisfies Record<string, [string, string]>;
