import type { SiteContent } from "@/content/types";
import styles from "./contact.module.css";
import { ParticleLogo } from "./particle-logo";

export function Contact({ content }: { content: SiteContent }) {
  const { contact, home } = content;

  return (
    <section id="contact" className={styles.contact}>
      <div className={styles.text}>
        <h2>{contact.heading}</h2>
        <p>{home.status}</p>
        <div className={styles.links}>
          {contact.links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
      <ParticleLogo />
    </section>
  );
}
