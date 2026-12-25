import Image from "next/image";
import { en } from "@/content/en";
import styles from "./project-list.module.css";

export function ProjectList() {
  return (
    <section id="projects" className={styles.section}>
      <h2>{en.projectList.heading}</h2>
      <ul className={styles.list}>
        {en.projects.map((project) => (
          <li key={project.slug} className={styles.project}>
            <Image
              className={styles.cover}
              src={project.cover}
              alt=""
              width={400}
              height={190}
            />
            <div>
              <h3>{project.name}</h3>
              <p className={styles.summary}>{project.summary}</p>
              <p className={styles.detail}>{project.result ?? project.date}</p>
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
