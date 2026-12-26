import { TAEGEUK_RADIUS, TAEGEUK_RED, TAEGEUK_TILT } from "@/lib/logo-shapes";

/** The flag's taegeuk, radius 12 around 0,0, tilted along the flag's diagonal. */
export function Taegeuk({ red, blue }: { red: string; blue: string }) {
  return (
    <g transform={`rotate(${TAEGEUK_TILT})`}>
      <circle r={TAEGEUK_RADIUS} fill={blue} />
      <path fill={red} d={TAEGEUK_RED} />
    </g>
  );
}
