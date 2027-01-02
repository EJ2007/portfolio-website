"use client";

import { useEffect, useRef, useState } from "react";
import type { Language, SiteContent } from "@/content/types";
import { useMediaQuery } from "@/lib/browser-state";
import type { ShownGoal } from "@/lib/goals";
import { dateLabel, monthNames, placeOnLap } from "@/lib/lap";
import type { RaceNews } from "@/lib/race/race";
import { useStage } from "@/lib/use-stage";
import styles from "./goals-race.module.css";
import { RaceMiniMap } from "./mini-map";

/** 83.4 seconds becomes "1:23.4". */
function clockTime(seconds: number) {
  const tenths = Math.floor(seconds * 10);
  const rest = (tenths % 600) / 10;
  return `${Math.floor(tenths / 600)}:${rest.toFixed(1).padStart(4, "0")}`;
}

type Props = {
  goals: ShownGoal[];
  text: SiteContent["goalsPage"];
  lang: Language;
  onReady: () => void;
  onClose: (failed: boolean) => void;
};

/**
 * One lap of the circuit in a race car, past the year's goals. It is only on the
 * page while someone races, because its pictures are about 6 MB.
 */
export function GoalsRace({ goals, text, lang, onReady, onClose }: Props) {
  const [news, setNews] = useState<RaceNews | null>(null);
  const finger = useMediaQuery("(pointer: coarse)");
  const box = useRef<HTMLDivElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const words = text.race;

  // useStage needs one function that stays the same.
  const [load] = useState(() => async () => {
    const { startRace } = await import("@/lib/race/race");
    const months = monthNames(lang, "short");
    const flags = goals.map(({ title, date, done }) => ({
      place: placeOnLap(date),
      title,
      when: dateLabel(date, lang),
      done,
    }));
    // The signs are drawn with the site's own font, whose Korean letters come
    // in pieces, so ask for the ones they need.
    const { fontFamily } = getComputedStyle(document.body);
    const letters = [...months, ...flags.flatMap((f) => [f.title, f.when])];
    await document.fonts.load(`600 1rem ${fontFamily}`, letters.join(""));
    return (panel: HTMLElement, onLost: () => void) =>
      startRace(panel, onLost, setNews, { laps: 1, goals: { flags, months } });
  });
  const { panel, stage: race, failed } = useStage(load);
  const ready = news?.ready ?? false;
  const raced = useRef(false);

  useEffect(() => exit.current?.focus({ preventScroll: true }), []);

  // Space is the brake, but on a focused button it would press the button. So
  // focus goes back to the race when it starts and after a click or tap. A
  // button pressed from the keyboard keeps its focus.
  const toRoad = () => box.current?.focus({ preventScroll: true });
  const afterClick = (event: React.MouseEvent) => {
    if (event.detail > 0) toRoad();
  };

  useEffect(() => {
    if (failed) onClose(true);
  }, [failed, onClose]);

  useEffect(() => {
    if (!race || !ready || raced.current) return;
    raced.current = true;
    onReady();
    race.drive();
    toRoad();
  }, [race, ready, onReady]);

  // Escape makes the race go back to its show, which here means leaving.
  const mode = news?.mode;
  const wasRacing = useRef(false);
  useEffect(() => {
    if (mode === "race") wasRacing.current = true;
    else if (wasRacing.current) onClose(false);
  }, [mode, onClose]);

  const hold = (control: "left" | "right" | "brake") => ({
    onPointerDown: () => race?.press(control, true),
    onPointerUp: () => race?.press(control, false),
    onPointerCancel: () => race?.press(control, false),
    onPointerLeave: () => race?.press(control, false),
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  });

  const goal = news && news.next >= 0 ? goals[news.next] : undefined;
  const months = monthNames(lang, "long");

  return (
    <div ref={box} className={styles.race} data-ready={ready} tabIndex={-1}>
      <div ref={panel} className={styles.panel} />

      <div className={styles.head}>
        <div className={styles.top} onClick={afterClick}>
          <button ref={exit} type="button" onClick={() => onClose(false)}>
            {words.exit}
          </button>
          {race && ready && news && (
            <>
              <button type="button" onClick={race.nextCamera}>
                {words.camera}: {words.cameras[news.camera]}
              </button>
              <button
                type="button"
                onClick={() => race.setCar(news.car === "mfe" ? "f1" : "mfe")}
              >
                {words.car}: {words.cars[news.car]}
              </button>
              <button
                type="button"
                onClick={() => race.setAssists(!news.assists)}
              >
                {news.assists ? words.assists.on : words.assists.off}
              </button>
              <button
                type="button"
                aria-pressed={news.wet}
                onClick={() => race.setWet(!news.wet)}
              >
                {words.rain}
              </button>
              <button
                type="button"
                aria-pressed={news.sound}
                onClick={() => race.setSound(!news.sound)}
              >
                {words.sound}
              </button>
              {document.fullscreenEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : box.current?.requestFullscreen()
                  }
                >
                  {words.full}
                </button>
              )}
            </>
          )}
        </div>
        {race && ready && <RaceMiniMap drawOn={race.drawMapOn} />}
      </div>

      {!ready && (
        <div className={styles.loading} role="status">
          <p>
            {words.loading.replace(
              "{percent}",
              String(Math.round((news?.loading ?? 0) * 100)),
            )}
          </p>
          <progress value={news?.loading ?? 0} aria-hidden="true" />
          <p>{finger ? words.touch : words.keys}</p>
          <p>{words.assists.about}</p>
        </div>
      )}

      {race && ready && news && (
        <>
          {/* Changes many times a second, so it stays visual only. The list
              below the race has the same goals. */}
          <div className={styles.facts} aria-hidden="true">
            <p className={styles.goal}>
              <strong>{months[news.month]}</strong>
              {goal
                ? text.nextGoal.replace("{goal}", goal.title)
                : text.noMoreGoals}
            </p>
            <p className={styles.speed}>
              <strong>
                {words.speed.replace("{speed}", String(news.speed))}
              </strong>
              {words.place.replace("{place}", String(news.position))}
              <span>{clockTime(news.time)}</span>
            </p>
          </div>

          <div className={styles.lights} data-on={news.lights}>
            {news.lights < 6 &&
              [1, 2, 3, 4, 5].map((light) => (
                <i key={light} data-lit={light <= news.lights} />
              ))}
          </div>

          {news.finished && (
            <div className={styles.result} role="status">
              <p>
                {words.result
                  .replace("{place}", String(news.position))
                  .replace("{time}", clockTime(news.best))}
              </p>
              <button
                type="button"
                onClick={() => {
                  race.drive();
                  toRoad();
                }}
              >
                {words.again}
              </button>
            </div>
          )}

          {finger && !news.finished && (
            <div className={styles.pedals}>
              <button type="button" aria-label={words.left} {...hold("left")}>
                ◀
              </button>
              <button type="button" aria-label={words.right} {...hold("right")}>
                ▶
              </button>
              <button type="button" {...hold("brake")}>
                {words.brake}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
