import { LOGO_BALL, LOGO_BOX, LOGO_LETTERS } from "@/lib/logo-shapes";
import styles from "./ej-logo.module.css";
import { Taegeuk } from "./taegeuk";

/** Logo 8. Its colours follow the --logo-* values of the place it sits in. */
export function EjLogo() {
  const { x, y, width, height } = LOGO_BOX;

  return (
    <svg
      className={styles.logo}
      viewBox={`${x} ${y} ${width} ${height}`}
      aria-hidden="true"
    >
      <path fill="var(--logo-ink)" d={LOGO_LETTERS} />
      <g
        transform={`translate(${LOGO_BALL.x} ${LOGO_BALL.y}) scale(${LOGO_BALL.scale})`}
      >
        <g className={styles.spin}>
          <Taegeuk red="var(--logo-red)" blue="var(--logo-blue)" />
        </g>
      </g>
    </svg>
  );
}
