/** The flag's taegeuk, radius 12 around 0,0, tilted along the flag's diagonal. */
export function Taegeuk({ red, blue }: { red: string; blue: string }) {
  return (
    <g transform="rotate(33.69)">
      <circle r="12" fill={blue} />
      <path
        fill={red}
        d="M-12 0A12 12 0 0 1 12 0A6 6 0 0 0 0 0A6 6 0 0 1-12 0Z"
      />
    </g>
  );
}
