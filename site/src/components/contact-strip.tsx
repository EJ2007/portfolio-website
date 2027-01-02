import Link from "next/link";
import { localPath } from "@/content";
import type { SiteContent } from "@/content/types";
import buttons from "./buttons.module.css";
import styles from "./contact-strip.module.css";
import { EjLogo } from "./ej-logo";

/** The end of every page but Home, which has its own contact section. */
export function ContactStrip({ content }: { content: SiteContent }) {
  const { lang, nav, home, contact } = content;
  const [email, ...profiles] = contact.links;

  return (
    <section className={styles.strip}>
      <Link
        href={localPath(lang, "/")}
        className={styles.logo}
        aria-label={nav.home}
      >
        <EjLogo />
      </Link>
      <div>
        <h2>{home.story.contact}</h2>
        <p className={styles.status}>{home.status}</p>
      </div>
      <p className={`${buttons.row} ${styles.links}`}>
        <a className={buttons.pill} href={email.href}>
          {email.label}
        </a>
        {profiles.map(({ href, label }) => (
          <a key={href} className={buttons.plain} href={href}>
            {label}
          </a>
        ))}
      </p>
    </section>
  );
}
