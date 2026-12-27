import { en } from "@/content/en";
import shared from "@/content/goals.json";
import type { Goal } from "@/content/types";
import { readMyGoals } from "./my-goals";

export type ShownGoal = Goal & { private?: boolean };

/**
 * The goals to show. The live site only knows the public ones. On Eunjun's own
 * computer, `npm run dev` shows the whole list, with the private ones marked.
 */
export function getGoals(): { goals: ShownGoal[]; examples: boolean } {
  const mine =
    process.env.NODE_ENV === "development" ? readMyGoals() : null;
  const goals: ShownGoal[] = mine
    ? mine.goals.map(({ public: open, ...goal }) => ({ ...goal, private: !open }))
    : (shared as Goal[]);

  return {
    goals: goals.toSorted((a, b) => a.date.localeCompare(b.date)),
    examples: mine?.examples ?? false,
  };
}

/** The menu links, without Goals while there are none to show. */
export function getMenu() {
  const ready = getGoals().goals.length > 0;
  return en.nav.links.filter(({ href }) => ready || href !== "/goals");
}
