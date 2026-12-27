"use client";

import { useEffect, useId, useMemo, useRef, type ReactNode } from "react";
import type { SiteContent } from "@/content/types";
import { useHour, useMediaQuery, useRemembered } from "@/lib/browser-state";
import { drawScene } from "@/lib/scene";
import { startTrail } from "@/lib/trail";
import { Gate, replayGate } from "./gate";
import styles from "./hero.module.css";

type Props = {
  text: SiteContent["scene"];
  /** The words that sit on top of the scene. */
  children: ReactNode;
};

/** The opening scene. */
export function Hero({ text, children }: Props) {
  const [place, setPlace] = useRemembered("place", ["kr", "ca"]);
  const [trail, setTrail] = useRemembered("trail", ["on", "off"]);
  const hour = useHour();
  const tall = useMediaQuery("(max-width: 999px), (max-aspect-ratio: 1/1)");
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);

  // The server doesn't know the visitor's hour, so only the browser draws.
  const scene = useMemo(
    () => (hour === null ? "" : drawScene({ place, hour, tall, id })),
    [place, hour, tall, id],
  );

  useEffect(() => {
    if (trail === "off" || !canvas.current) return;
    return startTrail(canvas.current, place === "kr" ? "trigrams" : "snow");
  }, [trail, place]);

  return (
    <section id="top" className={styles.hero}>
      <div className={styles.sky} dangerouslySetInnerHTML={{ __html: scene }} />
      <div className={styles.text}>{children}</div>
      <canvas ref={canvas} className={styles.trail} aria-hidden="true" />
      <div className={styles.controls}>
        <div className={styles.places} role="group" aria-label={text.label}>
          <button
            type="button"
            aria-pressed={place === "kr"}
            onClick={() => setPlace("kr")}
          >
            {text.korea}
          </button>
          <button
            type="button"
            aria-pressed={place === "ca"}
            onClick={() => setPlace("ca")}
          >
            {text.canada}
          </button>
        </div>
        <button
          type="button"
          className={styles.trailButton}
          aria-pressed={trail === "on"}
          onClick={() => setTrail(trail === "on" ? "off" : "on")}
        >
          {text.trail}
        </button>
        <button
          type="button"
          className={styles.replayButton}
          onClick={replayGate}
        >
          {text.replayGate}
        </button>
      </div>
      <Gate />
    </section>
  );
}
