import Link from "next/link";
import { localPath } from "@/content";
import type { SiteContent } from "@/content/types";
import { getMenu } from "@/lib/goals";
import { EjLogo } from "./ej-logo";
import { LanguageLinks } from "./language-links";
import styles from "./site-header.module.css";

type Props = {
  content: SiteContent;
  /** This page's address without its language, such as "/projects/echo". */
  path: string;
  /** Keeps the header on top of the story on Home. */
  overlay?: boolean;
};

export function SiteHeader({ content, path, overlay = false }: Props) {
  const { lang, nav, about } = content;

  return (
    <header
      className={overlay ? `${styles.header} ${styles.overlay}` : styles.header}
    >
      <Link
        href={localPath(lang, "/")}
        className={styles.home}
        aria-label={nav.home}
      >
        <EjLogo />
      </Link>
      <div className={styles.menus}>
        <nav aria-label={nav.label}>
          <ul className={styles.links}>
            {getMenu(content).map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={localPath(lang, href)}
                  aria-current={
                    path === href || path.startsWith(`${href}/`)
                      ? "page"
                      : undefined
                  }
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.languages}>
          <LanguageLinks lang={lang} path={path} label={nav.languages} />
        </div>
        {about.resume && (
          <a className={styles.resume} href={about.resume.href}>
            {nav.resume}
          </a>
        )}
      </div>
    </header>
  );
}
