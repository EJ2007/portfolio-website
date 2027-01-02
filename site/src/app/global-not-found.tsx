import Link from "next/link";
import buttons from "@/components/buttons.module.css";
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
      {/* No path, so the menu doesn't mark Home as the current page. */}
      <SiteFrame content={en} path="">
        <main className={styles.page}>
          <h1>{heading}</h1>
          <p>{text}</p>
          <div className={buttons.row}>
            {links.map((link, i) => (
              <Link
                key={link.href}
                className={i === 0 ? buttons.pill : buttons.plain}
                href={link.href}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </main>
      </SiteFrame>
    </SiteDocument>
  );
}
