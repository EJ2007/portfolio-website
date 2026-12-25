import { en } from "@/content/en";
import styles from "./contact.module.css";

export function Contact() {
  return (
    <section id="contact" className={styles.contact}>
      <h2>{en.contact.heading}</h2>
      <p>{en.home.status}</p>
      <div className={styles.links}>
        {en.contact.links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </div>
    </section>
  );
}
