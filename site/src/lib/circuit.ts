// The shape of Circuit Gilles Villeneuve in Montréal, and tools for building
// things along it. One unit is 100 metres, and north is towards -z.
//
// circuit.json holds outlines in metres, x then z for each point. They come
// from OpenStreetMap (© OpenStreetMap contributors, openstreetmap.org/copyright).

import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Vector3,
} from "three";
import map from "./circuit.json";

export type Point = [x: number, z: number];

export function toPoints(metres: number[]): Point[] {
  return Array.from({ length: metres.length / 2 }, (_, i) => [
    metres[i * 2] / 100,
    metres[i * 2 + 1] / 100,
  ]);
}

/** How long the lap is, in units. */
export const LAP_LENGTH = 43.61;
/** The road is drawn about twice as wide as the real one, so it can be seen. */
export const HALF_ROAD = 0.12;
export const LAND_HEIGHT = 0.08;
export const ROAD_HEIGHT = 0.1;

/** The road is built from this many short pieces. */
export const PIECES = 1090;
const ROAD = new CatmullRomCurve3(
  toPoints(map.track).map(([x, z]) => new Vector3(x, ROAD_HEIGHT, z)),
  true,
).getSpacedPoints(PIECES);

/** The middle of the road, for any `t`. A whole lap is 1. */
export function middle(t: number): Vector3 {
  const along = (((t % 1) + 1) % 1) * PIECES;
  const from = Math.floor(along) % PIECES;
  return ROAD[from].clone().lerp(ROAD[from + 1], along % 1);
}

/** Which way each piece of road goes, worked out once. */
const AHEAD = ROAD.map((_, i) =>
  ROAD[(i + 1) % PIECES]
    .clone()
    .sub(ROAD[(i - 1 + PIECES) % PIECES])
    .normalize(),
);

/** Which way the road goes, and which way is to the driver's right. */
export function directions(t: number) {
  const along = (((t % 1) + 1) % 1) * PIECES;
  const from = Math.floor(along) % PIECES;
  const ahead = AHEAD[from].clone().lerp(AHEAD[from + 1], along % 1).normalize();
  const right = new Vector3(-ahead.z, 0, ahead.x);
  return { ahead, right };
}

/** A line along the road: how far to the driver's right, and how far up. */
export type Edge = { right: number; up?: number };

export function edgePoint(t: number, { right, up = 0 }: Edge): Vector3 {
  const point = middle(t).addScaledVector(directions(t).right, right);
  point.y += up;
  return point;
}

/** One stretch of surface between two edges, the left one first. */
export type Patch = { from: number; to: number; a: Edge; b: Edge };

export function surface(patches: Patch[]) {
  const position: number[] = [];
  const index: number[] = [];
  for (const { from, to, a, b } of patches) {
    const pieces = Math.max(1, Math.round((to - from) * PIECES));
    for (let i = 0; i <= pieces; i++) {
      const t = from + ((to - from) * i) / pieces;
      const at = position.length / 3;
      position.push(...edgePoint(t, a), ...edgePoint(t, b));
      if (i < pieces) index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export const wholeLap = (a: Edge, b: Edge) =>
  surface([{ from: 0, to: 1, a, b }]);

/** Red and white blocks on the inside of every real corner. */
export function kerbs() {
  const count = 364;
  const red: Patch[] = [];
  const white: Patch[] = [];
  for (let i = 0; i < count; i++) {
    const from = i / count;
    const to = (i + 1) / count;
    const { right } = directions((from + to) / 2);
    // Above zero where the road turns right.
    const turn = directions(to + 0.004)
      .ahead.sub(directions(from - 0.004).ahead)
      .dot(right);
    if (Math.abs(turn) < 0.2) continue;
    const [near, far] = [HALF_ROAD - 0.02, HALF_ROAD + 0.025];
    const [a, b] = turn > 0 ? [near, far] : [-far, -near];
    (i % 2 ? red : white).push({
      from,
      to,
      a: { right: a, up: 0.008 },
      b: { right: b, up: 0.008 },
    });
  }
  return { red: surface(red), white: surface(white) };
}

/** A thin line across the road where each month begins. */
export function monthLines() {
  return surface(
    Array.from({ length: 11 }, (_, i) => ({
      from: (i + 1) / 12 - 0.0004,
      to: (i + 1) / 12 + 0.0004,
      a: { right: -HALF_ROAD, up: 0.005 },
      b: { right: HALF_ROAD, up: 0.005 },
    })),
  );
}

/** Two rows of white squares, for the start and finish. */
export function startLine() {
  const across = 8;
  const wide = (2 * HALF_ROAD) / across;
  const long = 0.0008;
  const squares: Patch[] = [];
  for (let row = 0; row < 2; row++) {
    for (let i = row; i < across; i += 2) {
      squares.push({
        from: row * long,
        to: (row + 1) * long,
        a: { right: -HALF_ROAD + i * wide, up: 0.005 },
        b: { right: -HALF_ROAD + (i + 1) * wide, up: 0.005 },
      });
    }
  }
  return surface(squares);
}

/** The share of a lap covered after each share of the time, slower in corners. */
export function lapPace(): (time: number) => number {
  const slowness = Array.from({ length: PIECES }, (_, i) => {
    const before = directions(i / PIECES - 0.004).ahead;
    const after = directions(i / PIECES + 0.004).ahead;
    return 1 + Math.min(2.2, before.angleTo(after) * 2.4);
  });
  // Averaged with what is around it, so the car brakes and speeds up smoothly.
  const reach = 14;
  const elapsed = [0];
  for (let i = 0; i < PIECES; i++) {
    let sum = 0;
    for (let j = -reach; j <= reach; j++) {
      sum += slowness[(i + j + PIECES) % PIECES];
    }
    elapsed.push(elapsed[i] + sum);
  }
  const total = elapsed[PIECES];
  return (time) => {
    const goal = Math.max(0, Math.min(1, time)) * total;
    let low = 0;
    let high = PIECES;
    while (high - low > 1) {
      const half = (low + high) >> 1;
      if (elapsed[half] <= goal) low = half;
      else high = half;
    }
    const part = (goal - elapsed[low]) / (elapsed[high] - elapsed[low]);
    return (low + part) / PIECES;
  };
}
