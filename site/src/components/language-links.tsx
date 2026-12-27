import { languages, localPath } from "@/content";
import type { Language } from "@/content/types";
import styles from "./language-links.module.css";

type Props = {
  lang: Language;
  /** The page to open in the other language, such as "/about". */
  path: string;
  label: string;
};

/** The same page in the other languages. */
export function LanguageLinks({ lang, path, label }: Props) {
  return (
    <nav aria-label={label}>
      <ul className={styles.links}>
        {languages
          .filter((other) => other.lang !== lang)
          .map((other) => (
            <li key={other.lang}>
              {/* A plain link, because <html lang> has to change with it. */}
              <a
                href={localPath(other.lang, path)}
                lang={other.lang}
                hrefLang={other.lang}
              >
                {other.name}
              </a>
            </li>
          ))}
      </ul>
    </nav>
  );
}
