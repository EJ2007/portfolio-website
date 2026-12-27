import Image from "next/image";
import Link from "next/link";
import { localPath } from "@/content";
import type { SiteContent } from "@/content/types";
import styles from "./project-list.module.css";

type Props = {
  content: SiteContent;
  /** On its own page the heading is an h1 and the tools show too. */
  ownPage?: boolean;
};

/** Every project. */
export function ProjectList({ content, ownPage = false }: Props) {
  const { lang, projectList, projects } = content;
  const Heading = ownPage ? "h1" : "h2";
  const Name = ownPage ? "h2" : "h3";

  return (
    <section id="projects" className={styles.section}>
      <Heading className={styles.heading}>{projectList.heading}</Heading>
      <ul className={styles.list}>
        {projects.map((project) => (
          <li key={project.slug} className={styles.project}>
            <Image
              className={styles.cover}
              src={project.cover}
              alt=""
              width={400}
              height={190}
            />
            <div>
              <Name className={styles.name}>
                <Link href={localPath(lang, `/projects/${project.slug}`)}>
                  {project.name}
                </Link>
              </Name>
              <p className={styles.summary}>{project.summary}</p>
              {project.result ? (
                <p className={styles.result}>{project.result}</p>
              ) : (
                <p className={styles.detail}>{project.date}</p>
              )}
              {ownPage && (
                <p className={styles.detail}>{project.builtWith.join(", ")}</p>
              )}
              <div className={styles.links}>
                {project.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    aria-label={`${link.label}, ${project.name}`}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
