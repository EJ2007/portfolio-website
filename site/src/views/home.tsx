import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { ProjectList } from "@/components/project-list";
import { SiteFrame } from "@/components/site-frame";
import type { SiteContent } from "@/content/types";
import styles from "./home.module.css";

export function HomeView({ content }: { content: SiteContent }) {
  const { heading, intro, status, notice } = content.home;

  return (
    <SiteFrame content={content} path="/" overlay>
      <main>
        <Hero text={content.scene}>
          <h1 className={styles.heading}>{heading}</h1>
          <p className={styles.intro}>{intro}</p>
          <p className={styles.status}>{status}</p>
          {notice && <p className={styles.notice}>{notice}</p>}
        </Hero>
        <ProjectList content={content} />
        <Contact content={content} />
      </main>
    </SiteFrame>
  );
}
