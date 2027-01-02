import { notFound } from "next/navigation";
import { GoalsTrack } from "@/components/goals-track";
import { SiteFrame } from "@/components/site-frame";
import type { SiteContent } from "@/content/types";
import { getGoals } from "@/lib/goals";
import styles from "./goals.module.css";

export function GoalsView({ content }: { content: SiteContent }) {
  const { lang, goalsPage: text } = content;
  const { goals, examples } = getGoals(lang);
  // The page only exists once there is a public goal.
  if (goals.length === 0) notFound();

  return (
    <SiteFrame content={content} path="/goals">
      <main className={styles.page}>
        <GoalsTrack goals={goals} text={text} lang={lang}>
          <h1>{text.heading}</h1>
          <p className={styles.intro}>{text.intro}</p>
        </GoalsTrack>
        {examples && <p className={styles.examples}>{text.examples}</p>}
        <p className={styles.credit}>
          {text.mapCredit.before}{" "}
          <a href={text.mapCredit.link.href}>{text.mapCredit.link.label}</a>
          {text.race.credits.map(({ before, link }) => (
            <span key={link.href}>
              , {before} <a href={link.href}>{link.label}</a>
            </span>
          ))}
          . {text.race.notice}
        </p>
      </main>
    </SiteFrame>
  );
}
