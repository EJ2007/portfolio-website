import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import buttons from "@/components/buttons.module.css";
import { DemoVideo } from "@/components/demo-video";
import { SiteFrame } from "@/components/site-frame";
import { TitledRow } from "@/components/titled-row";
import { localPath } from "@/content";
import type { ProjectMedia, SiteContent } from "@/content/types";
import styles from "./project.module.css";

type Props = { content: SiteContent; slug: string };

export function ProjectView({ content, slug }: Props) {
  const { lang, projects, projectPage: labels } = content;
  const index = projects.findIndex((item) => item.slug === slug);
  if (index === -1) notFound();

  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <SiteFrame content={content} path={`/projects/${slug}`}>
      <main className={styles.page}>
        <Link href={localPath(lang, "/projects")} className={styles.back}>
          <span aria-hidden="true">←</span> {labels.back}
        </Link>

        <div className={styles.intro}>
          <div>
            <h1>{project.name}</h1>
            <p className={styles.summary}>{project.summary}</p>
            {project.result ? (
              <p className={styles.result}>{project.result}</p>
            ) : (
              <p className={styles.date}>{project.date}</p>
            )}
            <div className={buttons.row}>
              {project.links.map((link, i) => (
                <a
                  key={link.href}
                  className={i === 0 ? buttons.pill : buttons.plain}
                  href={link.href}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
          <Image
            className={styles.cover}
            src={project.cover}
            alt=""
            width={400}
            height={190}
            preload
          />
        </div>

        {project.media && (
          <div className={styles.gallery}>
            {project.media.map((item) => (
              <Figure key={item.src} item={item} />
            ))}
          </div>
        )}

        {project.sections.map((section) => (
          <TitledRow key={section.heading} heading={section.heading}>
            {section.text && <p>{section.text}</p>}
            {section.items && (
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </TitledRow>
        ))}
        {project.caveat && (
          <TitledRow heading={labels.caveat}>
            <p>{project.caveat}</p>
          </TitledRow>
        )}
        <TitledRow heading={labels.builtWith}>
          <p>{project.builtWith.join(", ")}</p>
        </TitledRow>

        {next !== project && (
          <Link
            href={localPath(lang, `/projects/${next.slug}`)}
            className={styles.next}
          >
            <span>{labels.next}</span>
            <strong>
              {next.name} <span aria-hidden="true">→</span>
            </strong>
          </Link>
        )}
      </main>
    </SiteFrame>
  );
}

function Figure({ item }: { item: ProjectMedia }) {
  const { src, alt, caption, width, height } = item;

  return (
    <figure className={styles.figure}>
      {item.type === "video" ? (
        <DemoVideo
          src={src}
          still={item.still}
          label={alt}
          width={width}
          height={height}
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(max-width: 1200px) 92vw, 1100px"
        />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
