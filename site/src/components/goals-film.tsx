"use client";

import { useEffect, useRef, useState } from "react";
import type { Language, SiteContent } from "@/content/types";
import type { ShownGoal } from "@/lib/goals";
import { placeInFilm } from "@/lib/goals-film";
import { monthNames, placeOnLap } from "@/lib/lap";
import styles from "./goals-film.module.css";
import { MiniMap } from "./mini-map";

type Props = {
  goals: ShownGoal[];
  text: SiteContent["goalsPage"];
  lang: Language;
  onClose: (failed: boolean) => void;
};

/**
 * A lap filmed in the race sim. It is only on the page while someone watches,
 * because the file is large. The month and the next goal are ordinary text on
 * top, so the film stays the same when the goals change.
 */
export function GoalsFilm({ goals, text, lang, onClose }: Props) {
  const [place, setPlace] = useState(0);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const exit = useRef<HTMLButtonElement>(null);

  useEffect(() => exit.current?.focus({ preventScroll: true }), []);

  const next = goals.find((goal) => placeOnLap(goal.date) > place);
  // Goals on the same day pass together.
  const titles = goals
    .filter((goal) => goal.date === next?.date)
    .map((goal) => goal.title)
    .join(", ");
  const month = monthNames(lang, "long")[Math.min(11, Math.floor(place * 12))];

  function toggle() {
    const player = video.current;
    if (!player) return;
    if (player.paused) player.play().catch(() => onClose(true));
    else player.pause();
  }

  function fill() {
    const player = video.current as
      (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.fullscreenEnabled) box.current?.requestFullscreen();
    // iPhones can only fill the screen with the video itself.
    else player?.webkitEnterFullscreen?.();
  }

  return (
    <div
      ref={box}
      className={styles.film}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose(false);
      }}
    >
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        aria-label={text.film.label}
        onTimeUpdate={(event) =>
          setPlace(placeInFilm(event.currentTarget.currentTime))
        }
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onEnded={() => onClose(false)}
      >
        <source
          media="(min-width: 700px)"
          src="/goals/lap-1080.mp4"
          type='video/mp4; codecs="hvc1.1.6.L123.B0"'
        />
        {/* Only the last one failing means that nothing can play. */}
        <source
          src="/goals/lap-720.mp4"
          type="video/mp4"
          onError={() => onClose(true)}
        />
      </video>

      <div className={styles.head}>
        <div className={styles.top}>
          <button ref={exit} type="button" onClick={() => onClose(false)}>
            {text.race.exit}
          </button>
          <button type="button" onClick={toggle}>
            {paused ? text.film.play : text.film.pause}
          </button>
          <button type="button" onClick={fill}>
            {text.race.full}
          </button>
        </div>
        <MiniMap place={place} />
      </div>

      {/* The list below has the same facts, so this stays visual only. */}
      <p className={styles.passing} aria-hidden="true">
        <strong>{month}</strong>
        {next ? text.nextGoal.replace("{goal}", titles) : text.noMoreGoals}
      </p>
    </div>
  );
}
