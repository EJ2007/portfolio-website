"use client";

import styles from "./gate.module.css";
import { Taegeuk } from "./taegeuk";

const EAVE_COLOURS = ["var(--red)", "var(--white)", "var(--blue)"];

export function replayGate() {
  const root = document.documentElement;
  delete root.dataset.gate;
  // Reading a size makes the browser notice the change, so CSS starts over.
  void root.offsetWidth;
  root.dataset.gate = "play";
}

export function Gate() {
  return (
    <div
      className={styles.gate}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          delete document.documentElement.dataset.gate;
        }
      }}
    >
      <Door side="left" />
      <Door side="right" />
      <Eave />
    </div>
  );
}

function Door({ side }: { side: "left" | "right" }) {
  return (
    <div className={`${styles.door} ${styles[side]}`}>
      <div className={`${styles.strap} ${styles.upper}`} />
      <div className={`${styles.strap} ${styles.lower}`} />
      <svg className={styles.taegeuk} viewBox="-13.08 -13.08 26.16 26.16">
        <circle r="13.08" fill="var(--white)" />
        <Taegeuk red="var(--red)" blue="var(--blue)" />
      </svg>
      <svg className={styles.ring} viewBox="-25 -20 50 72">
        <circle r="17" fill="#1c1a22" />
        <circle cy="24" r="21" fill="none" stroke="#1c1a22" strokeWidth="7" />
        <circle cx="-5" cy="-5" r="5" fill="#7d8192" />
      </svg>
    </div>
  );
}

/** The tiled roof edge, with painted rafter ends under it. */
function Eave() {
  return (
    <svg
      className={styles.eave}
      viewBox="0 0 1200 200"
      preserveAspectRatio="none"
    >
      <path d="M0 0H1200V128Q600 188 0 128Z" fill="var(--dancheong)" />
      <path d="M0 0H1200V92Q600 152 0 92Z" fill="#3b4760" />
      {Array.from({ length: 40 }, (_, i) => {
        const x = i * 30 + 15;
        const y = Math.round(92 + 120 * (x / 1200) * (1 - x / 1200));
        return (
          <g key={x}>
            <path d={`M${x} 0V${y - 6}`} stroke="#263149" strokeWidth="8" />
            <ellipse cx={x} cy={y - 4} rx="11" ry="10" fill="#5b6a88" />
            <ellipse cx={x} cy={y - 4} rx="5" ry="4.5" fill="#263149" />
            <rect
              x={x - 9}
              y={y + 10}
              width="18"
              height="16"
              fill={EAVE_COLOURS[i % 3]}
            />
          </g>
        );
      })}
    </svg>
  );
}
