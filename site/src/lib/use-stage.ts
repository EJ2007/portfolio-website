"use client";

import { useEffect, useRef, useState } from "react";

type Start<T> = (panel: HTMLElement, onLost: () => void) => T;

/**
 * Starts a 3D piece just before its panel scrolls into view. three.js is large,
 * so nothing is downloaded until then.
 *
 * `load` must be a function defined outside the component. `off` keeps the 3D
 * piece away completely.
 */
export function useStage<T extends { stop: () => void }>(
  load: () => Promise<Start<T>>,
  off = false,
) {
  const panel = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<T | null>(null);
  /** True when the browser can't draw in 3D, or the download failed. */
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const holder = panel.current;
    if (!holder || off) return;
    let gone = false;
    let running: T | undefined;

    async function begin(target: HTMLElement) {
      try {
        const start = await load();
        if (gone) return;
        running = start(target, () => {
          running = undefined;
          setStage(null);
          setFailed(true);
        });
        setStage(running);
      } catch {
        if (!gone) setFailed(true);
      }
    }

    const nearby = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        nearby.disconnect();
        begin(holder);
      },
      { rootMargin: "300px" },
    );
    nearby.observe(holder);

    return () => {
      gone = true;
      nearby.disconnect();
      running?.stop();
      setStage(null);
    };
  }, [load, off]);

  return { panel, stage, failed };
}
