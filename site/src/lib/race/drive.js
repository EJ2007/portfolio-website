// How the player's car moves. Fixed 120 Hz steps, no graphics.
import {
  clamp,
  lerp,
  LEN,
  CAR,
  gripA,
  dragA,
  engineA,
  get,
  place,
  locate,
  K,
  WR,
  WL,
  BR,
  BL,
  RL,
  VREF,
} from "./track.js";
export const STEP = 1 / 120;
export function newCar(s, d) {
  const p = place(s, d);
  return {
    s,
    d,
    x: p.x,
    z: p.z,
    hx: p.tx,
    hz: p.tz,
    v: 0,
    slip: 0,
    steer: 0,
    yaw: 0,
    lap: 0,
    ax: 0,
    ay: 0,
    off: 0,
    hit: 0,
    lock: 0,
    gear: 1,
    rpm: 0.2,
  };
}

/** inp: steer -1..1 (right positive), gas 0..1, brake 0..1, assist true/false */
export function step(c, inp, dt = STEP) {
  c.steer += clamp(inp.steer - c.steer, -dt * 4.5, dt * 4.5);
  let gas = inp.gas,
    brake = inp.brake;
  const v = c.v,
    off = Math.max(c.d - get(WR, c.s) - 1, -get(WL, c.s) - 1 - c.d, 0);
  c.off = off;
  const grass = clamp(off / 1.2, 0, 1),
    A =
      gripA(v) *
      lerp(1, 0.5, grass) *
      (1 - 0.16 * (inp.wet || 0) * clamp(Math.abs(c.d - get(RL, c.s)) / 2.5, 0.15, 1));
  if (inp.assist) {
    // brake for the corner ahead if the driver doesn't
    const lim = get(VREF, c.s + v * 0.1) * 0.935;
    if (v > lim) {
      gas = 0;
      brake = Math.max(brake, clamp((v - lim) / 3, 0, 1));
    }
  }
  // steering asks for a curvature; the tyres decide how much of it they can give
  const kMax = Math.min(CAR.kMax, (1.04 * A) / Math.max(v * v, 25));
  let k = c.steer * kMax;
  if (inp.assist) {
    // follow the road, and lean gently towards the racing line while the wheel is free
    const p = place(c.s),
      e = p.tx * c.hz - p.tz * c.hx,
      free = 1 - Math.abs(c.steer),
      look = clamp(v * 0.32, 7, 26);
    const dd = get(RL, c.s + look) - c.d,
      aim = clamp(dd / look, -0.35, 0.35);
    k +=
      clamp(
        get(K, c.s + v * 0.08) * (0.35 + 0.65 * free) +
          ((aim * free - e * (0.35 + 0.65 * free)) * 2) / look,
        -kMax,
        kMax,
      ) * 0.96;
    k = clamp(k, -kMax, kMax);
  }
  let ay = k * v * v;
  const used = clamp(Math.abs(ay) / A, 0, 1),
    spare = Math.sqrt(1 - used * used * 0.96);
  let ax = gas * Math.min(engineA(v), A * CAR.trac) * Math.max(spare, 0.25);
  const b = brake * A * 0.92 * Math.max(spare, 0.3);
  if (v > 0.5) ax -= b + dragA(v) + grass * (0.8 + v * 0.17);
  else if (brake) ax = Math.max(ax - b, -v / dt);
  c.lock = brake > 0.95 && v > 12 && used > 0.45 ? 1 : 0;
  c.v = Math.max(0, v + ax * dt);
  c.slip = lerp(
    c.slip,
    clamp(k * 3.2 * (0.4 + used) + (used > 0.98 ? Math.sign(k) * 0.03 : 0), -0.16, 0.16),
    1 - Math.exp(-dt * 7),
  );
  c.yaw = k * c.v;
  const a = c.yaw * dt,
    cs = Math.cos(a),
    sn = Math.sin(a),
    hx = c.hx * cs - c.hz * sn;
  c.hz = c.hx * sn + c.hz * cs;
  c.hx = hx;
  c.x += c.hx * c.v * dt;
  c.z += c.hz * c.v * dt;
  c.ax = lerp(c.ax, ax, 0.08);
  c.ay = lerp(c.ay, ay, 0.08);
  // where that leaves us on the track
  const q = locate(c.x, c.z, c.s, 14);
  let ds = q.s - c.s;
  if (ds < -LEN / 2) {
    ds += LEN;
    c.lap++;
  } else if (ds > LEN / 2) {
    ds -= LEN;
    c.lap--;
  }
  c.s = q.s;
  c.d = q.d;
  c.hit = 0;
  const br = get(BR, c.s),
    bl = get(BL, c.s),
    r = get(WR, c.s) + br - CAR.wall - (br > 7 ? 0.7 : 0),
    l = -get(WL, c.s) - bl + CAR.wall + (bl > 7 ? 0.7 : 0),
    over = c.d > r ? c.d - r : c.d < l ? c.d - l : 0;
  if (over) {
    const p = place(c.s, c.d - over);
    c.x = p.x;
    c.z = p.z;
    c.d -= over;
    const into = (-p.tz * c.hx + p.tx * c.hz) * Math.sign(over); // how squarely we hit the wall
    if (into > 0) {
      c.hit = into * c.v;
      c.v *= 1 - clamp(into * 0.75, 0, 0.6);
      const f = Math.sign(over) * into * 1.15;
      c.hx += p.tz * f;
      c.hz -= p.tx * f;
      const m = Math.hypot(c.hx, c.hz);
      c.hx /= m;
      c.hz /= m;
    }
    c.v *= 1 - dt * 0.9;
  }
  const kmh = c.v * 3.6,
    G = [0, 82, 122, 160, 198, 238, 280, 322, 400];
  let g = 1;
  while (kmh > G[g] && g < 8) g++;
  c.gear = g;
  c.rpm = lerp(
    c.rpm,
    0.35 + 0.65 * clamp((kmh - G[g - 1] * 0.72) / (G[g] - G[g - 1] * 0.72), 0, 1),
    0.15,
  );
}
