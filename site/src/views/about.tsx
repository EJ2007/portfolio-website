import buttons from "@/components/buttons.module.css";
import { Journey } from "@/components/journey";
import { Shootout } from "@/components/shootout";
import { SiteFrame } from "@/components/site-frame";
import { TitledRow } from "@/components/titled-row";
import type { SiteContent } from "@/content/types";
import styles from "./about.module.css";

export function AboutView({ content }: { content: SiteContent }) {
  const { about, aboutPage: labels, journey } = content;

  return (
    <SiteFrame content={content} path="/about">
      <main className={styles.page}>
        <div className={styles.intro}>
          <h1>{labels.heading}</h1>
          <div>
            <p className={styles.bio}>{about.bio}</p>
            <p className={styles.building}>{about.building}</p>
            {about.resume && (
              <a
                className={`${buttons.pill} ${styles.resume}`}
                href={about.resume.href}
              >
                {about.resume.label}
              </a>
            )}
          </div>
        </div>

        <Journey text={journey} />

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
          <Shootout text={content.shootout} />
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
    </SiteFrame>
  );
}
