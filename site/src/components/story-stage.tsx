"use client";

import { useEffect, useId, useState } from "react";
import { useHour, useMediaQuery, useRemembered } from "@/lib/browser-state";
import { startEarly } from "@/lib/story/builder";
import { skyName } from "@/lib/story/skies";
import { useStage } from "@/lib/use-stage";
import styles from "./story.module.css";

const load = () =>
  import("@/lib/story/field").then((module) => module.startStory);

// Runs as soon as this file arrives, without waiting for React. The gate only
// plays if the 3D is ready in time. Other pages may load this file early, so
// check that Home is really open.
if (typeof document !== "undefined" && document.querySelector("[data-shape]")) {
  load().catch(() => {});
  startEarly();
}

/** The moving picture behind Home. The sections in story.tsx sit on top of it. */
export function StoryStage({ flags }: { flags: number[] }) {
  const { panel, stage, failed } = useStage(load);
  const [place] = useRemembered("place", ["kr", "ca"]);
  const hour = useHour();

  useEffect(() => stage?.setPlace(place), [stage, place]);

  useEffect(() => {
    if (hour === null) return;
    document.documentElement.dataset.sky = skyName(hour);
    stage?.setHour(hour);
  }, [stage, hour]);

  // Without the 3D there is no gate to wait for.
  useEffect(() => {
    if (failed) delete document.documentElement.dataset.gate;
  }, [failed]);

  // The header is white on the valley, and gets a backing further down.
  useEffect(() => {
    const root = document.documentElement;
    const look = () =>
      root.toggleAttribute(
        "data-scrolled",
        window.scrollY > window.innerHeight * 0.2,
      );
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => {
      window.removeEventListener("scroll", look);
      root.removeAttribute("data-scrolled");
    };
  }, []);

  return (
    <>
      <div
        ref={panel}
        className={styles.panel}
        data-place={place}
        data-flags={JSON.stringify(flags)}
        data-failed={failed || undefined}
        aria-hidden="true"
      />
      {failed && hour !== null ? (
        <FlatScene place={place} hour={hour} />
      ) : (
        <div className={styles.sky} />
      )}
    </>
  );
}

/** A drawing of the same place, for browsers that can't show the 3D one. */
function FlatScene({ place, hour }: { place: "kr" | "ca"; hour: number }) {
  const [drawing, setDrawing] = useState("");
  const tall = useMediaQuery("(max-width: 999px), (max-aspect-ratio: 1/1)");
  const id = useId();

  useEffect(() => {
    let gone = false;
    import("@/lib/scene").then(({ drawScene }) => {
      if (!gone) setDrawing(drawScene({ place, hour, tall, id }));
    });
    return () => {
      gone = true;
    };
  }, [place, hour, tall, id]);

  return (
    <div
      className={styles.sky}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: drawing }}
    />
  );
}
