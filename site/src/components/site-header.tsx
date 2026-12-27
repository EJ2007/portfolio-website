import Link from "next/link";
import { en } from "@/content/en";
import { getMenu } from "@/lib/goals";
import { EjLogo } from "./ej-logo";
import styles from "./site-header.module.css";

type Props = {
  /** Lays the header over the hero scene. */
  overlay?: boolean;
  /** The menu link to mark as the current page, such as "/projects". */
  current?: string;
};

export function SiteHeader({ overlay = false, current }: Props) {
  const { nav } = en;

  return (
    <header
      className={overlay ? `${styles.header} ${styles.overlay}` : styles.header}
    >
      <Link href="/" className={styles.home} aria-label={nav.home}>
        <EjLogo />
      </Link>
      <nav aria-label={nav.label}>
        <ul className={styles.links}>
          {getMenu().map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={link.href === current ? "page" : undefined}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
