// Small helpers shared by the opening valley and the triangles.

export type Vec3 = [number, number, number];

export const TAU = Math.PI * 2;

export const clamp = (x: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, x));

/** Goes from 0 at `from` to 1 at `to`, easing in and out. */
export function smooth(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** "#ff8000" becomes [1, 0.5, 0]. */
export const toRgb = (hex: string): Vec3 => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
