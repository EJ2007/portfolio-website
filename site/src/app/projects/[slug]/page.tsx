import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DemoVideo } from "@/components/demo-video";
import { SiteHeader } from "@/components/site-header";
import { en } from "@/content/en";
import type { ProjectMedia } from "@/content/types";
import styles from "./page.module.css";

// One page is built for each project in the content file. Any other address
// under /projects is "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return en.projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = en.projects.find((item) => item.slug === slug);
  return { title: project?.name, description: project?.summary };
}

export default async function ProjectPage({
  params,
}: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const index = en.projects.findIndex((item) => item.slug === slug);
  if (index === -1) notFound();

  const project = en.projects[index];
  const next = en.projects[(index + 1) % en.projects.length];
  const labels = en.projectPage;

  return (
    <>
      <SiteHeader current="/projects" />
      <main className={styles.page}>
        <Link href="/projects" className={styles.back}>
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
            <div className={styles.links}>
              {project.links.map((link) => (
                <a key={link.href} href={link.href}>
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
          <Row key={section.heading} heading={section.heading}>
            {section.text && <p>{section.text}</p>}
            {section.items && (
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </Row>
        ))}
        {project.caveat && (
          <Row heading={labels.caveat}>
            <p>{project.caveat}</p>
          </Row>
        )}
        <Row heading={labels.builtWith}>
          <p>{project.builtWith.join(", ")}</p>
        </Row>

        {next !== project && (
          <Link href={`/projects/${next.slug}`} className={styles.next}>
            <span>{labels.next}</span>
            <strong>
              {next.name} <span aria-hidden="true">→</span>
            </strong>
          </Link>
        )}
      </main>
    </>
  );
}

function Row({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className={styles.row}>
      <h2>{heading}</h2>
      <div>{children}</div>
    </section>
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
