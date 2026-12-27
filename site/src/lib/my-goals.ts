// Eunjun's full list of goals, in site/my-goals.json. The GitHub repository is
// public, so that file is never committed. `npm run goals` copies the public
// goals to src/content/goals.json, which is all the live site ever sees.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Goal } from "../content/types.ts";

export type MyGoal = Goal & { public: boolean };
type MyGoals = {
  /** True while the list is only examples. Nothing is published then. */
  examples: boolean;
  goals: MyGoal[];
};

const DATE = /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/;

/** The full list, or null where the file doesn't exist, such as on Vercel. */
export function readMyGoals(): MyGoals | null {
  const file = join(process.cwd(), "my-goals.json");
  if (!existsSync(file)) return null;
  const { examples = false, goals } = JSON.parse(readFileSync(file, "utf8"));

  for (const goal of goals) {
    if (!goal.title || !DATE.test(goal.date)) {
      throw new Error(
        `In my-goals.json, "${goal.title}" needs a title and a date like 2027-05-20 or 2027-05.`,
      );
    }
  }
  return {
    examples,
    goals: goals.map((goal: Partial<MyGoal>) => ({
      title: goal.title,
      titles: goal.titles,
      date: goal.date,
      done: goal.done === true,
      // Private unless it clearly says otherwise.
      public: goal.public === true,
    })),
  };
}
