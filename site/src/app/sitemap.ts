import type { MetadataRoute } from "next";
import { languages, localPath } from "@/content";
import { en } from "@/content/en";
import { getGoals } from "@/lib/goals";
import { languageAddresses } from "@/lib/page-metadata";
import { siteUrl } from "@/lib/site-url";

const full = (path: string) => new URL(path, siteUrl).href;

/** Every page in every language for search engines, at /sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  const projects = en.projects.map(({ slug }) => `/projects/${slug}`);
  const goals = getGoals("en").goals.length > 0 ? ["/goals"] : [];
  const paths = ["/", "/projects", ...projects, "/about", ...goals];

  return paths.flatMap((path) => {
    const addresses = Object.entries(languageAddresses(path)).map(
      ([lang, address]) => [lang, full(address)],
    );
    return languages.map(({ lang }) => ({
      url: full(localPath(lang, path)),
      alternates: { languages: Object.fromEntries(addresses) },
    }));
  });
}
