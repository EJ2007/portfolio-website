import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { ProjectList } from "@/components/project-list";
import { SiteHeader } from "@/components/site-header";
import { en } from "@/content/en";
import styles from "./page.module.css";

export default function Home() {
  const { heading, intro, status, notice } = en.home;

  return (
    <>
      <SiteHeader overlay />
      <main>
        <Hero>
          <h1 className={styles.heading}>{heading}</h1>
          <p className={styles.intro}>{intro}</p>
          <p className={styles.status}>{status}</p>
          {notice && <p className={styles.notice}>{notice}</p>}
        </Hero>
        <ProjectList />
        <Contact />
      </main>
    </>
  );
}
