import type { Metadata } from "next";
import { languages, localPath } from "@/content";
import type { Language, SiteContent } from "@/content/types";

/** Where a page lives in every language, for search engines. */
export function languageAddresses(path: string): Record<string, string> {
  return Object.fromEntries(
    languages.map(({ lang }) => [lang, localPath(lang, path)]),
  );
}

/** A page's title and description, with links to its other languages. */
export function pageMetadata(
  lang: Language,
  path: string,
  own: Pick<Metadata, "title" | "description"> = {},
): Metadata {
  return {
    ...own,
    alternates: {
      canonical: localPath(lang, path),
      languages: { ...languageAddresses(path), "x-default": path },
    },
  };
}

export function projectMetadata(
  { lang, projects }: SiteContent,
  slug: string,
): Metadata {
  const project = projects.find((item) => item.slug === slug);
  return pageMetadata(lang, `/projects/${slug}`, {
    title: project?.name,
    description: project?.summary,
  });
}
