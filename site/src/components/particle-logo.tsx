"use client";

import { useMediaQuery } from "@/lib/browser-state";
import { useStage } from "@/lib/use-stage";
import { EjLogo } from "./ej-logo";
import styles from "./particle-logo.module.css";

const load = () =>
  import("@/lib/particle-logo").then((module) => module.startParticleLogo);

/**
 * The plain logo, swapped for one made of particles when it is about to scroll
 * into view. The plain one stays with reduced motion, without JavaScript, or if
 * the browser can't draw in 3D.
 */
export function ParticleLogo() {
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { panel, stage } = useStage(load, calm);

  return (
    <div ref={panel} className={styles.panel} data-ready={stage !== null}>
      <div className={styles.plain}>
        <EjLogo />
      </div>
    </div>
  );
}
