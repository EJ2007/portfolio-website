import shared from "@/content/goals.json";
import type { Goal, Language, SiteContent } from "@/content/types";
import { readMyGoals } from "./my-goals";

/** A goal with its title already in the page's language. */
export type ShownGoal = Pick<Goal, "title" | "date" | "done"> & {
  private?: boolean;
};

/**
 * The goals to show. The live site only knows the public ones. On Eunjun's own
 * computer, `npm run dev` shows the whole list, with the private ones marked.
 */
export function getGoals(lang: Language): {
  goals: ShownGoal[];
  examples: boolean;
} {
  const mine = process.env.NODE_ENV === "development" ? readMyGoals() : null;
  const all: (Goal & { public?: boolean })[] = mine?.goals ?? shared;
  const goals = all.map(({ title, titles, date, done, public: open }) => ({
    title: titles?.[lang] ?? title,
    date,
    done,
    private: open === false,
  }));

  return {
    goals: goals.toSorted((a, b) => a.date.localeCompare(b.date)),
    examples: mine?.examples ?? false,
  };
}

/** The menu links, without Goals while there are none to show. */
export function getMenu({ lang, nav }: SiteContent) {
  const ready = getGoals(lang).goals.length > 0;
  const links = nav.links.filter(({ href }) => ready || href !== "/goals");
  return [{ label: nav.home, href: "/" }, ...links];
}
