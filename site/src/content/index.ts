import { en } from "./en";
import { fr } from "./fr";
import { ko } from "./ko";
import type { Language, SiteContent } from "./types";

// Every language the site comes in, each with its own name for itself.
// English has no prefix, so its addresses never change: /about, /fr/about.
export const languages: { lang: Language; name: string }[] = [
  { lang: "en", name: "English" },
  { lang: "fr", name: "Français" },
  { lang: "ko", name: "한국어" },
];

const contents: Record<Language, SiteContent> = { en, fr, ko };

export function getContent(lang: Language): SiteContent {
  return contents[lang];
}

/** "/about" becomes "/fr/about". Text files always use the plain address. */
export function localPath(lang: Language, path: string): string {
  if (lang === "en") return path;
  // Home is "/fr", and its contact section is "/fr#contact".
  const isHome = path === "/" || path.startsWith("/#");
  return `/${lang}${isHome ? path.slice(1) : path}`;
}
