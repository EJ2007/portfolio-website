import type { ReactNode } from "react";
import type { SiteContent } from "@/content/types";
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

/** The header above every page. Phones get the languages at the bottom. */
export function SiteFrame({ content, path, overlay, children }: Props) {
  return (
    <>
      <SiteHeader content={content} path={path} overlay={overlay} />
      {children}
      <footer className={styles.footer}>
        <LanguageLinks
          lang={content.lang}
          path={path}
          label={content.nav.languages}
        />
      </footer>
    </>
  );
}
