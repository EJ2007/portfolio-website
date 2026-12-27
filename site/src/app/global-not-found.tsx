import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { en } from "@/content/en";
import { SiteDocument, siteMetadata } from "@/app/document";
import styles from "./global-not-found.module.css";

// Shown for any address that doesn't exist. It stands outside the language
// folders, so it is in English with links to the other languages.
export const metadata = { ...siteMetadata(en), title: en.notFound.heading };

export default function NotFound() {
  const { heading, text, links } = en.notFound;

  return (
    <SiteDocument lang="en">
      <SiteFrame content={en} path="/">
        <main className={styles.page}>
          <h1>{heading}</h1>
          <p>{text}</p>
          <div className={styles.links}>
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        </main>
      </SiteFrame>
    </SiteDocument>
  );
}
