// Copies the public goals from my-goals.json into the site. It runs by itself
// before `npm run dev` and `npm run build`.

import { writeFileSync } from "node:fs";
import { readMyGoals } from "../src/lib/my-goals.ts";

const mine = readMyGoals();

if (!mine) {
  console.log(
    "Goals: no my-goals.json here, so the site keeps its public goals.",
  );
} else {
  const shared = mine.examples ? [] : mine.goals.filter((goal) => goal.public);
  const lines = shared.map(({ title, titles, date, done }) => ({
    title,
    titles,
    date,
    done,
  }));
  writeFileSync(
    "src/content/goals.json",
    `${JSON.stringify(lines, null, 2)}\n`,
  );
  console.log(
    mine.examples
      ? "Goals: still examples, so none are public."
      : `Goals: ${shared.length} public, ${mine.goals.length - shared.length} private.`,
  );
}
