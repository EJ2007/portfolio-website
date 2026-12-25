import styles from "./ej-logo.module.css";
import { Taegeuk } from "./taegeuk";

/** Logo 8 for dark backgrounds. The file version is logo/ej-8-on-dark.svg. */
export function EjLogo() {
  return (
    <svg className={styles.logo} viewBox="0 4 58 36" aria-hidden="true">
      <path
        fill="var(--white)"
        d="M0 4h24v8H0zM0 18h24v8H0zM0 32h24v8H0zM34 4h24v22a14 14 0 0 1-28 0h8a6 6 0 0 0 12 0V12H34z"
      />
      <g transform="translate(43 21.5) scale(.42)">
        <g className={styles.spin}>
          <Taegeuk red="var(--red-on-dark)" blue="var(--blue-on-dark)" />
        </g>
      </g>
    </svg>
  );
}
