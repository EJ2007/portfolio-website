import Link from "next/link";
import { localPath } from "@/content";
import type { Project, SiteContent } from "@/content/types";
import { getGoals } from "@/lib/goals";
import { currentLap, placeOnLap, yearOf } from "@/lib/lap";
import buttons from "./buttons.module.css";
import { StoryControls } from "./story-controls";
import { StoryStage } from "./story-stage";
import styles from "./story.module.css";

/** Where this year's goals are on the lap. Without goals, or only later ones, it is the next lap with some. */
function getFlags(lang: SiteContent["lang"]): number[] {
  const { goals } = getGoals(lang);
  if (goals.length === 0) return [];
  const years = [...new Set(goals.map(({ date }) => yearOf(date)))];
  const year = currentLap(years, new Date().toISOString().slice(0, 10));
  return goals
    .filter(({ date }) => yearOf(date) === year)
    .map(({ date }) => placeOnLap(date))
    .sort((a, b) => a - b);
}

/**
 * Home, told as you scroll. Every section says which shape the triangles make
 * with data-shape, and which side its words are on with data-side.
 */
export function Story({ content }: { content: SiteContent }) {
  const { lang, home, projects, journey, goalsPage, contact, about, nav } =
    content;
  const { story } = home;
  const flags = getFlags(lang);
  const [email, ...profiles] = contact.links;

  return (
    <div className={styles.story}>
      <StoryStage flags={flags} />
      <main className={styles.main}>
        <section className={styles.opening} data-shape="valley">
          <div className={styles.hello}>
            <h1>{home.heading}</h1>
            <p className={styles.text}>{home.intro}</p>
            <p className={buttons.row}>
              <a className={buttons.pill} href={`#${projects[0].slug}`}>
                {story.seeProjects}
              </a>
            </p>
          </div>
          <div className={styles.foot}>
            <StoryControls text={content.scene} />
            {home.notice && <p className={styles.notice}>{home.notice}</p>}
          </div>
        </section>

        <section data-shape="place">
          <div className={styles.words}>
            <h2>{story.learn}</h2>
            <p className={styles.label}>{home.status}</p>
            <p className={buttons.row}>
              {about.resume && (
                <a className={buttons.pill} href={about.resume.href}>
                  {nav.resume}
                </a>
              )}
              <a className={buttons.plain} href="#contact">
                {contact.heading}
              </a>
            </p>
          </div>
        </section>

        {projects.map((project, i) => (
          <ProjectSection
            key={project.slug}
            project={project}
            right={i % 2 === 0}
            link={story.seeProject}
            lang={lang}
          />
        ))}

        <section data-shape="globe">
          <div className={styles.words}>
            <h2>{journey.heading}</h2>
            <p className={styles.text}>{story.journey.text}</p>
            <dl className={styles.stops}>
              {journey.stops.map(({ place, city, when }) => (
                <div key={place}>
                  <dt>{city}</dt>
                  <dd>{when}</dd>
                </div>
              ))}
            </dl>
            <p className={buttons.row}>
              <Link className={buttons.pill} href={localPath(lang, "/about")}>
                {story.journey.link}
              </Link>
            </p>
          </div>
        </section>

        <section data-shape="ball" data-side="right">
          <div className={styles.words}>
            <h2>{story.soccer.heading}</h2>
            <p className={styles.text}>{story.soccer.text}</p>
          </div>
        </section>

        {flags.length > 0 && (
          <section data-shape="circuit">
            <div className={styles.words}>
              <h2>{story.goals.heading}</h2>
              <p className={styles.label}>{story.goals.label}</p>
              <p className={styles.text}>{story.goals.text}</p>
              <p className={buttons.row}>
                <Link className={buttons.pill} href={localPath(lang, "/goals")}>
                  {story.goals.link}
                </Link>
              </p>
              <p className={styles.credit}>
                {goalsPage.mapCredit.before}{" "}
                <a href={goalsPage.mapCredit.link.href}>
                  {goalsPage.mapCredit.link.label}
                </a>
              </p>
            </div>
          </section>
        )}

        <section id="contact" data-shape="logo" data-side="right">
          <div className={styles.words}>
            <h2>{story.contact}</h2>
            <p className={styles.label}>{home.status}</p>
            <p className={buttons.row}>
              <a className={buttons.pill} href={email.href}>
                {email.label}
              </a>
              {profiles.map(({ href, label }) => (
                <a key={href} className={buttons.plain} href={href}>
                  {label}
                </a>
              ))}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

type ProjectProps = {
  project: Project;
  right: boolean;
  link: string;
  lang: SiteContent["lang"];
};

function ProjectSection({ project, right, link, lang }: ProjectProps) {
  const { slug, name, summary, date, result, links, pitch } = project;

  return (
    <section
      id={slug}
      data-shape={pitch?.shape ?? "place"}
      data-side={right ? "right" : undefined}
    >
      <div className={styles.words}>
        <h2>{pitch?.headline ?? name}</h2>
        <p className={styles.label}>{pitch?.label ?? result ?? date}</p>
        <p className={styles.text}>{pitch?.text ?? summary}</p>
        <p className={buttons.row}>
          <Link
            className={buttons.pill}
            href={localPath(lang, `/projects/${slug}`)}
            aria-label={`${link}: ${name}`}
          >
            {link}
          </Link>
          {links.map(({ href, label }) => (
            <a
              key={href}
              className={buttons.plain}
              href={href}
              aria-label={`${label}, ${name}`}
            >
              {label}
            </a>
          ))}
        </p>
      </div>
    </section>
  );
}
