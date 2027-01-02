import type { ReactNode } from "react";
import type { SiteContent } from "@/content/types";
import { ContactStrip } from "./contact-strip";
import { LanguageLinks } from "./language-links";
import { SiteHeader } from "./site-header";
import styles from "./site-frame.module.css";

type Props = {
  content: SiteContent;
  /** This page's address without its language, such as "/projects/echo". */
  path: string;
  /** Lays the header over the hero scene. */
  overlay?: boolean;
  children: ReactNode;
};

/** The header and footer around every page. Phones get the languages at the bottom. */
export function SiteFrame({ content, path, overlay, children }: Props) {
  return (
    <>
      <SiteHeader content={content} path={path} overlay={overlay} />
      {children}
      <footer>
        {!overlay && <ContactStrip content={content} />}
        <div className={styles.languages}>
          <LanguageLinks
            lang={content.lang}
            path={path}
            label={content.nav.languages}
          />
        </div>
      </footer>
    </>
  );
}
