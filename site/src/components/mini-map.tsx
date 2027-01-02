import { PLAN } from "@/lib/goals-map";
import styles from "./mini-map.module.css";

const ROAD = `M${PLAN.map((point) => point.join(" ")).join("L")}Z`;

/** The circuit from straight above, with a dot for the car in the film. */
export function MiniMap({ place }: { place: number }) {
  const along = Math.min(place, 0.9999) * PLAN.length;
  const [x, y] = PLAN[Math.floor(along)];
  const [nextX, nextY] = PLAN[(Math.floor(along) + 1) % PLAN.length];
  const part = along % 1;
  const left = x + (nextX - x) * part;
  const top = y + (nextY - y) * part;
  return (
    <svg className={styles.map} viewBox="0 0 92 250" aria-hidden="true">
      <path className={styles.edge} d={ROAD} />
      <path className={styles.road} d={ROAD} />
      <circle
        className={styles.car}
        r="4.6"
        style={{ transform: `translate(${left}px, ${top}px)` }}
      />
    </svg>
  );
}

/** The same map, drawn by the race, which knows where all six cars are. */
export function RaceMiniMap({
  drawOn,
}: {
  drawOn: (canvas: HTMLCanvasElement | null) => void;
}) {
  return (
    <canvas
      ref={drawOn}
      className={styles.map}
      width={184}
      height={500}
      aria-hidden="true"
    />
  );
}
