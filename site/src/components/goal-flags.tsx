"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import styles from "./goal-flags.module.css";

export type Flag = {
  place: number;
  done: boolean;
  title: string;
  /** The date in words. */
  when: string;
};

/** How wide an open flag is, in rem. */
const OPEN = 15;

type Props = {
  flags: Flag[];
  /** Which flags are on this pole, in order. */
  on: number[];
  /** The word for a goal that is done. */
  doneLabel: string;
  style: CSSProperties;
};

/**
 * One flag pole on the map. Its flags open to show their goals when the mouse
 * is over them, on a tap, and with the keyboard.
 */
export function GoalFlags({ flags, on, doneLabel, style }: Props) {
  const [open, setOpen] = useState(false);
  /** How far an open flag moves left to stay on the screen, in pixels. */
  const [shift, setShift] = useState(0);
  const pole = useRef<HTMLButtonElement>(null);

  function show() {
    if (pole.current) {
      const { left } = pole.current.getBoundingClientRect();
      const rem = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const room = document.documentElement.clientWidth - rem - left;
      setShift(Math.min(0, room - OPEN * rem));
    }
    setOpen(true);
  }

  const isMouse = (event: PointerEvent) => event.pointerType === "mouse";

  // Escape closes it, and so does a tap anywhere else.
  useEffect(() => {
    if (!open) return;
    const listening = new AbortController();
    const { signal } = listening;
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") setOpen(false);
      },
      { signal },
    );
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!pole.current?.contains(event.target as Node)) setOpen(false);
      },
      { signal },
    );
    return () => listening.abort();
  }, [open]);

  return (
    <button
      ref={pole}
      type="button"
      className={styles.pole}
      data-open={open}
      style={{ ...style, "--shift": `${shift}px` } as CSSProperties}
      onPointerEnter={(event) => isMouse(event) && show()}
      onPointerLeave={(event) => isMouse(event) && setOpen(false)}
      onPointerUp={(event) => {
        if (isMouse(event)) return;
        if (open) setOpen(false);
        else show();
      }}
      onFocus={(event) => event.target.matches(":focus-visible") && show()}
      onBlur={() => setOpen(false)}
    >
      {on.toReversed().map((i) => (
        <span key={i} className={styles.flag} data-done={flags[i].done}>
          <b>{i + 1}</b>
          <span className={styles.goal}>
            <strong>{flags[i].title}</strong>
            <span>
              {flags[i].when}
              {flags[i].done && ` · ${doneLabel}`}
            </span>
          </span>
        </span>
      ))}
    </button>
  );
}
