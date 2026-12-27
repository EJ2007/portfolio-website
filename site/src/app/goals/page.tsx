import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GoalsTrack } from "@/components/goals-track";
import { SiteHeader } from "@/components/site-header";
import { en } from "@/content/en";
import { getGoals } from "@/lib/goals";
import styles from "./page.module.css";

const text = en.goalsPage;

export const metadata: Metadata = { title: text.heading };

export default function GoalsPage() {
  const { goals, examples } = getGoals();
  // The page only exists once there is a public goal.
  if (goals.length === 0) notFound();

  return (
    <>
      <SiteHeader current="/goals" />
      <main className={styles.page}>
        <GoalsTrack goals={goals}>
          <h1>{text.heading}</h1>
          <p className={styles.intro}>{text.intro}</p>
        </GoalsTrack>
        {examples && <p className={styles.examples}>{text.examples}</p>}
        <p className={styles.credit}>
          {text.mapCredit.before}{" "}
          <a href={text.mapCredit.link.href}>{text.mapCredit.link.label}</a>
        </p>
      </main>
    </>
  );
}
