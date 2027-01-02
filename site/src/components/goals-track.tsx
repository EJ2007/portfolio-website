"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Language, SiteContent } from "@/content/types";
import { useMediaQuery, useToday } from "@/lib/browser-state";
import type { ShownGoal } from "@/lib/goals";
import {
  carOnLap,
  currentLap,
  dateLabel,
  daysUntil,
  monthNames,
  placeOnLap,
  yearOf,
} from "@/lib/lap";
import { GoalsFilm } from "./goals-film";
import { GoalsMap } from "./goals-map";
import { GoalsRace } from "./goals-race";
import styles from "./goals-track.module.css";

type GoalsText = SiteContent["goalsPage"];

function statusOf(
  text: GoalsText,
  year: number,
  goals: ShownGoal[],
  today: string,
): string {
  const days = daysUntil(today, year);
  if (days === 1) return text.oneDayToStart;
  if (days > 1) return text.daysToStart.replace("{count}", String(days));
  return text.progress
    .replace("{done}", String(goals.filter((goal) => goal.done).length))
    .replace("{total}", String(goals.length));
}

/** The map, or what is open over it. */
type Show = "map" | "film" | "loading" | "race";

type Props = {
  goals: ShownGoal[];
  text: GoalsText;
  lang: Language;
  /** The heading and introduction, shown over the circuit. */
  children: ReactNode;
};

/**
 * A race circuit that shows one year of goals, with the same goals as a list
 * below it. Visitors can watch a lap or drive one. Without JavaScript there is
 * the map, and the list has every year.
 */
export function GoalsTrack({ goals, text, lang, children }: Props) {
  const today = useToday();
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [picked, setPicked] = useState<number | null>(null);
  const [show, setShow] = useState<Show>("map");
  const [problem, setProblem] = useState<"film" | "race" | null>(null);
  const circuit = useRef<HTMLElement>(null);
  const filmButton = useRef<HTMLButtonElement>(null);
  const driveButton = useRef<HTMLButtonElement>(null);
  const left = useRef<"film" | "race" | null>(null);

  const shortMonths = useMemo(() => monthNames(lang, "short"), [lang]);

  const laps = useMemo(() => {
    const years = [...new Set(goals.map((goal) => yearOf(goal.date)))];
    return years.map((year) => ({
      year,
      goals: goals.filter((goal) => yearOf(goal.date) === year),
    }));
  }, [goals]);
  const years = laps.map((lap) => lap.year);
  const year = picked ?? (today ? currentLap(years, today) : years[0]);
  const current = laps.find((lap) => lap.year === year);

  function open(what: "film" | "loading") {
    setProblem(null);
    setShow(what);
    circuit.current?.scrollIntoView({ block: "center" });
  }
  // The buttons are hidden while something is open, so focus goes back to the
  // one that was pressed.
  function close(what: "film" | "race", failed: boolean) {
    left.current = what;
    setProblem(failed ? what : null);
    setShow("map");
  }
  // GoalsRace watches these two, so they have to stay the same.
  const showRace = useCallback(() => setShow("race"), []);
  const closeRace = useCallback((failed: boolean) => close("race", failed), []);
  useEffect(() => {
    if (show !== "map" || !left.current) return;
    const button = left.current === "film" ? filmButton : driveButton;
    left.current = null;
    button.current?.focus({ preventScroll: true });
  }, [show]);

  const flags = (current?.goals ?? []).map(({ date, done, title }) => ({
    place: placeOnLap(date),
    done,
    title,
    when: dateLabel(date, lang),
  }));

  return (
    <>
      <section ref={circuit} className={styles.circuit} data-show={show}>
        <GoalsMap
          flags={flags}
          doneLabel={text.done}
          months={shortMonths}
          car={today && current ? carOnLap(today, current.year) : null}
        />
        <div className={styles.intro}>{children}</div>
        <div className={styles.bar}>
          <div className={styles.buttons}>
            {today && !calm && current && (
              <>
                <button
                  ref={driveButton}
                  type="button"
                  className={styles.drive}
                  onClick={() => open("loading")}
                >
                  {text.race.drive}
                </button>
                <button
                  ref={filmButton}
                  type="button"
                  onClick={() => open("film")}
                >
                  {text.film.watch}
                </button>
              </>
            )}
            {years.length > 1 && (
              <div
                className={styles.years}
                role="group"
                aria-label={text.years}
              >
                {years.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={item === year}
                    onClick={() => setPicked(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
          {problem && (
            <p className={styles.problem} role="status">
              {text[problem].failed}
            </p>
          )}
        </div>
        {show === "film" && current && (
          <GoalsFilm
            goals={current.goals}
            text={text}
            lang={lang}
            onClose={(failed) => close("film", failed)}
          />
        )}
        {(show === "loading" || show === "race") && current && (
          <GoalsRace
            goals={current.goals}
            text={text}
            lang={lang}
            onReady={showRace}
            onClose={closeRace}
          />
        )}
      </section>

      {laps.map((lap) => (
        <section
          key={lap.year}
          className={styles.lap}
          data-shown={lap.year === year}
        >
          <h2>{text.lap.replace("{year}", String(lap.year))}</h2>
          <p className={styles.status}>
            {today && statusOf(text, lap.year, lap.goals, today)}
          </p>
          <ol>
            {lap.goals.map((goal) => (
              <li key={goal.date + goal.title} data-done={goal.done}>
                <h3>{goal.title}</h3>
                <p>
                  <time dateTime={goal.date}>{dateLabel(goal.date, lang)}</time>
                  {goal.done && <strong>{text.done}</strong>}
                  {goal.private && (
                    <span className={styles.private}>{text.private}</span>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
