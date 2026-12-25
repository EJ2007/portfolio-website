import { en } from "@/content/en";
import { EjLogo } from "./ej-logo";
import styles from "./site-header.module.css";

export function SiteHeader() {
  const { nav } = en;

  return (
    <header className={styles.header}>
      <a href="#top" className={styles.home} aria-label={nav.home}>
        <EjLogo />
      </a>
      <nav aria-label={nav.label}>
        <ul className={styles.links}>
          {nav.links.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
