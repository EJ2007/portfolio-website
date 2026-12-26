import type { Metadata } from "next";
import { Journey } from "@/components/journey";
import { SiteHeader } from "@/components/site-header";
import { TitledRow } from "@/components/titled-row";
import { en } from "@/content/en";
import styles from "./page.module.css";

export const metadata: Metadata = { title: en.aboutPage.heading };

export default function AboutPage() {
  const { about, aboutPage: labels } = en;

  return (
    <>
      <SiteHeader current="/about" />
      <main className={styles.page}>
        <div className={styles.intro}>
          <h1>{labels.heading}</h1>
          <div>
            <p className={styles.bio}>{about.bio}</p>
            <p className={styles.building}>{about.building}</p>
            {about.resume && (
              <a className={styles.resume} href={about.resume.href}>
                {about.resume.label}
              </a>
            )}
          </div>
        </div>

        <Journey />

        <TitledRow heading={labels.experience}>
          <ol className={styles.entries}>
            {about.experience.map((job) => (
              <li key={job.organisation}>
                <h3>{job.organisation}</h3>
                <p className={styles.detail}>
                  {job.role}, {job.when}
                </p>
                <p>{job.what}</p>
              </li>
            ))}
          </ol>
        </TitledRow>

        <TitledRow heading={labels.education}>
          <ol className={styles.entries}>
            {about.education.map((place) => (
              <li key={place.school}>
                <h3>{place.school}</h3>
                <p className={styles.detail}>{place.when}</p>
                <p>
                  {place.programme}
                  {place.note && `. ${place.note}.`}
                </p>
              </li>
            ))}
          </ol>
        </TitledRow>

        <TitledRow heading={labels.soccer}>
          <p>{about.soccer}</p>
        </TitledRow>

        <TitledRow heading={labels.languages}>
          <p>
            {about.languages
              .map(({ name, level }) => `${name} (${level})`)
              .join(", ")}
          </p>
        </TitledRow>

        <TitledRow heading={labels.tools}>
          <p>{about.tools.join(", ")}</p>
        </TitledRow>

        <figure className={styles.saying}>
          <figcaption>{about.saying.label}</figcaption>
          <blockquote>{about.saying.text}</blockquote>
        </figure>
      </main>
    </>
  );
}
