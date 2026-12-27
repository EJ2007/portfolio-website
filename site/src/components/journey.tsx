"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { SiteContent } from "@/content/types";
import type { GlobePlace } from "@/lib/globe";
import { useStage } from "@/lib/use-stage";
import styles from "./journey.module.css";

/** True with `npm run dev`, false on the live site. */
const showPlaceholders = process.env.NODE_ENV === "development";

const load = () => import("@/lib/globe").then((module) => module.startGlobe);

/**
 * The story of the places Eunjun has lived. A globe stays in view and flies to
 * each place as its text scrolls past. Without 3D or JavaScript, only the text
 * shows.
 */
export function Journey({ text }: { text: SiteContent["journey"] }) {
  const { heading, stops } = text;
  const { panel, stage: globe, failed } = useStage(load);
  const steps = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<GlobePlace>("space");

  // The current step is the one crossing a line a bit below the middle.
  useEffect(() => {
    const line = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting && target instanceof HTMLElement) {
            setPlace(target.dataset.place as GlobePlace);
          }
        }
      },
      { rootMargin: "-60% 0px -40% 0px" },
    );
    for (const step of steps.current?.children ?? []) line.observe(step);
    return () => line.disconnect();
  }, []);

  useEffect(() => globe?.goTo(place), [globe, place]);

  return (
    <section className={styles.journey} data-plain={failed}>
      <div ref={panel} className={styles.globe} />
      <div ref={steps} className={styles.steps}>
        <div className={styles.step} data-place="space">
          <h2>{heading}</h2>
        </div>
        {stops.map((stop) => (
          <div key={stop.place} className={styles.step} data-place={stop.place}>
            <h3>{stop.country}</h3>
            <p className={styles.city}>{stop.city}</p>
            <p className={styles.when}>{stop.when}</p>
            {stop.story ? (
              <p className={styles.story}>{stop.story}</p>
            ) : (
              showPlaceholders && (
                <p className={`${styles.story} ${styles.empty}`}>
                  {stop.placeholder.story}
                </p>
              )
            )}
            {stop.photos ? (
              <div className={styles.photos}>
                {stop.photos.map((photo) => (
                  <Image
                    key={photo.src}
                    {...photo}
                    alt={photo.alt}
                    sizes="(max-width: 799px) 92vw, 23rem"
                  />
                ))}
              </div>
            ) : (
              showPlaceholders && (
                <div className={styles.photos}>
                  {stop.placeholder.photos.map((label) => (
                    <div key={label} className={styles.empty}>
                      {label}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
