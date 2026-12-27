"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SiteContent } from "@/content/types";
import buttons from "./buttons.module.css";
import styles from "./shootout.module.css";

const SHOTS = 5;

/** `spot` is where the ball went, from 0 (top left) to 5 (bottom right). */
type Shot = { spot: number; dive: number; scored: boolean };

/** The keeper picks left, middle or right before seeing the shot. */
const guessSide = () => Math.floor(Math.random() * 3);

/**
 * A small hidden game: a soccer ball that opens a goal with six spots to shoot
 * at. The keeper guesses a side, and saves the ball when he guesses right.
 */
export function Shootout({ text }: { text: SiteContent["shootout"] }) {
  const [open, setOpen] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  /** The shot being shown. Null while the ball waits on its spot. */
  const [playing, setPlaying] = useState<Shot | null>(null);
  const game = useRef<HTMLDivElement>(null);
  const again = useRef<HTMLButtonElement>(null);

  const goals = shots.filter((shot) => shot.scored).length;
  const over = shots.length === SHOTS && !playing;
  const fill = (words: string) =>
    words
      .replace("{count}", String(SHOTS))
      .replace("{goals}", String(goals))
      .replace("{shots}", String(shots.length));

  // Put the ball back once everyone has seen what happened.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setPlaying(null), 1500);
    return () => window.clearTimeout(timer);
  }, [playing]);

  // The button that was just pressed goes away, so keep the keyboard's place.
  useEffect(() => {
    if (open) game.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (over) again.current?.focus({ preventScroll: true });
  }, [over]);

  function shoot(spot: number) {
    if (playing || shots.length === SHOTS) return;
    const dive = guessSide();
    const shot = { spot, dive, scored: spot % 3 !== dive };
    setShots([...shots, shot]);
    setPlaying(shot);
  }

  function restart() {
    setShots([]);
    game.current?.focus({ preventScroll: true });
  }

  if (!open) {
    return (
      <button
        type="button"
        className={styles.open}
        aria-label={text.open}
        title={text.open}
        onClick={() => setOpen(true)}
      >
        <Ball />
      </button>
    );
  }

  const place = playing && {
    "--ball-x": (playing.spot % 3) - 1,
    "--ball-y": playing.spot < 3 ? 0 : 1,
    "--dive": playing.dive - 1,
  };

  return (
    <div
      ref={game}
      className={styles.game}
      role="group"
      aria-label={text.open}
      tabIndex={-1}
    >
      <div
        className={styles.pitch}
        data-state={playing ? (playing.scored ? "goal" : "saved") : "ready"}
        style={(place ?? undefined) as CSSProperties | undefined}
      >
        <div className={styles.net} />
        <Keeper />
        <div className={styles.spots}>
          {text.spots.map((label, spot) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              // Not `disabled`, which would drop the keyboard's place.
              aria-disabled={playing !== null || over}
              onClick={() => shoot(spot)}
            />
          ))}
        </div>
        <div className={styles.ball}>
          <Ball />
        </div>
      </div>
      <div className={styles.bar}>
        <p role="status">
          {playing && (
            <strong>{playing.scored ? text.goal : text.saved} </strong>
          )}
          {shots.length === 0
            ? fill(text.aim)
            : fill(over ? text.result : text.score)}
        </p>
        {over && (
          <button
            ref={again}
            type="button"
            className={buttons.pill}
            onClick={restart}
          >
            {text.again}
          </button>
        )}
      </div>
    </div>
  );
}

function Ball() {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="11" fill="#fff" stroke="#0b1b3d" strokeWidth="1.5" />
      <path
        d="M0-4.6 4.4-1.4 2.7 3.7H-2.7L-4.4-1.4Z"
        fill="#0b1b3d"
        stroke="#0b1b3d"
        strokeLinejoin="round"
      />
      <path
        d="M0-4.6V-10.4M4.4-1.4 9.9-3.2M2.7 3.7 6.1 8.4M-2.7 3.7-6.1 8.4M-4.4-1.4-9.9-3.2"
        stroke="#0b1b3d"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function Keeper() {
  return (
    <svg className={styles.keeper} viewBox="0 0 60 80" aria-hidden="true">
      <g stroke="#f4c9a4" strokeWidth="6" strokeLinecap="round">
        <path d="M18 34 6 14M42 34 54 14" stroke="var(--red-on-dark)" />
        <path d="M6 14 5 11M54 14 55 11" stroke="#fff" strokeWidth="9" />
        <path d="M24 58V72M36 58V72" />
      </g>
      <rect
        x="17"
        y="28"
        width="26"
        height="24"
        rx="6"
        fill="var(--red-on-dark)"
      />
      <path d="M18 48H42V60H32L30 55 28 60H18Z" fill="#071230" />
      <circle cx="30" cy="18" r="8.5" fill="#f4c9a4" />
      <path
        d="M21.500 17A8.500 8.500 0 0 1 38.500 17Q30 12 21.500 17Z"
        fill="#111"
      />
    </svg>
  );
}
