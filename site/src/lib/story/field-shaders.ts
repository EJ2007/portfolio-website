// The small programs that draw the triangles on the graphics card. Every
// triangle knows its place in two shapes, a and b, and `mixed` moves it from one
// to the other. Large ones are pyramids, and a few are 건곤감리, the bars in
// threes from the Korean flag.

export const TRIANGLES: [string, string] = [
  `
      in vec4 aPos, bPos, aNorm, bNorm; in vec3 aTint, bTint; in vec4 seed;
      uniform mat4 A, B; uniform float mixed, burst, rush, time, high, zoom, line, glow, paper, growA, growB, still, fade, wide01; uniform vec2 wide; uniform vec3 mouse, pop;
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
        // A click bursts them outwards. pop is where, and how hard.
        vec2 gone = at - pop.xy * vec2(wide.x / wide.y, 1.); at += normalize(gone + 1e-4) * pop.z * exp(-dot(gone, gone) * 3.) * (.25 + seed.w);
        float size = mix(aPos.w * growA, bPos.w * growB, t) * (.72 + .56 * seed.w) * (1. + push * .8 + mid * .35);
        gl_PointSize = min(size * .064 * high * zoom / far * .5 + 1., 300.);
        float blur = smoothstep(.0, 1., abs(far - 6.) / 5.) * (1. - open);
        ink = vec4(mix(aTint, bTint, t) * light, fade * mix(aNorm.w, bNorm.w, t) * mix(.09, 1., face) * mix(smoothstep(8.6, 5.2, far), 1., open) * smoothstep(.5, 2.4, far));
        gl_Position = vec4(at / vec2(wide.x / wide.y, 1.), 0., 1.); if (far < .5 || ink.a < .012) gl_Position = vec4(9., 9., 0., 1.);
        pen = vec2(line * mix(1., 1.6, blur) / gl_PointSize * 2., (line * .8 + blur * blur * 5.) / gl_PointSize * 2.);
        pen2 = .16 * glow * (1. - open * .85);
        vec3 spin = seed.yzw * 6.28 + vec3(.5, .8, .25) * time * (.25 + seed.x * .6) * still;
        // Small triangles only tilt a little, so you never see them edge-on.
        if (size < 1.9 && seed.x < .93) spin.xy = .8 * sin(spin.xy);
        mat3 R = turn(spin + mid * 5.);
        vec3 q[12];
        if (seed.x < .93) { vec3 a = vec3(0., .82, 0.), b = vec3(-.72, -.42, .42), c = vec3(.72, -.42, .42), d = vec3(0., -.42, -.82); if (size < 1.9) q = vec3[12](a, b, a, c, b, c, a, b, a, c, b, c); else q = vec3[12](a, b, a, c, a, d, b, c, b, d, c, d); }
        else { int k = int(seed.z * 4.); vec3 gap = k == 0 ? vec3(0.) : k == 1 ? vec3(.17) : k == 2 ? vec3(.17, 0., .17) : vec3(0., .17, 0.);
          for (int i = 0; i < 3; i++) { float y = float(1 - i) * .5; q[i * 4] = vec3(-.78, y, 0.); q[i * 4 + 1] = vec3(-gap[i], y, 0.); q[i * 4 + 2] = vec3(gap[i], y, 0.); q[i * 4 + 3] = vec3(.78, y, 0.); } }
        for (int i = 0; i < 12; i++) { vec3 r = R * q[i]; q[i] = vec3(r.xy / (1. - r.z * .22), 0.); }
        s0 = vec4(q[0].xy, q[1].xy); s1 = vec4(q[2].xy, q[3].xy); s2 = vec4(q[4].xy, q[5].xy); e0 = vec4(q[6].xy, q[7].xy); e1 = vec4(q[8].xy, q[9].xy); e2 = vec4(q[10].xy, q[11].xy);
      }`,
  `
      precision highp float; flat in vec4 s0, s1, s2, e0, e1, e2, ink; flat in vec2 pen; flat in float pen2; uniform float paper; out vec4 colour;
      float to(vec2 p, vec4 s) { vec2 a = p - s.xy, b = s.zw - s.xy; return length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.)); }
      void main() {
        vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1.1, -1.1);
        float d = min(min(min(to(p, s0), to(p, s1)), min(to(p, s2), to(p, e0))), min(to(p, e1), to(p, e2)));
        // A thin line with a faint glow around it.
        float a = ink.a * (1. - smoothstep(pen.x * .5, pen.x * .5 + pen.y, d)), glow = ink.a * pen2 * smoothstep(1.05, .2, length(p)); if (a + glow < .006) discard;
        // Light adds up on a dark sky. On a light one it has to cover, like ink.
        float k = min(1., a + glow * .5); colour = mix(vec4(ink.rgb * (a + glow), a * .82), vec4(ink.rgb * k, k), paper);
      }`,
];
