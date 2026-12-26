"use client";

import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/lib/browser-state";
import { EjLogo } from "./ej-logo";
import styles from "./particle-logo.module.css";

/**
 * The plain logo, swapped for one made of particles when it is about to scroll
 * into view. The plain one stays with reduced motion, without JavaScript, or if
 * the browser can't draw in 3D.
 */
export function ParticleLogo() {
  const panel = useRef<HTMLDivElement>(null);
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const holder = panel.current;
    if (!holder || calm) return;
    let gone = false;
    let stop: (() => void) | undefined;

    async function load() {
      try {
        // three.js is large, so it is only downloaded here.
        const { startParticleLogo } = await import("@/lib/particle-logo");
        if (gone || !holder) return;
        stop = startParticleLogo(holder, () => {
          stop = undefined;
          setReady(false);
        });
        setReady(true);
      } catch {
        // No 3D, or the download failed. The plain logo is already there.
      }
    }

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        load();
      },
      { rootMargin: "300px" },
    );
    nearby.observe(holder);

    return () => {
      gone = true;
      nearby.disconnect();
      stop?.();
      setReady(false);
    };
  }, [calm]);

  return (
    <div ref={panel} className={styles.panel} data-ready={ready}>
      <div className={styles.plain}>
        <EjLogo />
      </div>
    </div>
  );
}
