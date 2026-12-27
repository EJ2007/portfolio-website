import type { MetadataRoute } from "next";
import { en } from "@/content/en";
import { getGoals } from "@/lib/goals";
import { siteUrl } from "@/lib/site-url";

/** The list of pages for search engines, at /sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  const projects = en.projects.map(({ slug }) => `/projects/${slug}`);
  const goals = getGoals().goals.length > 0 ? ["/goals"] : [];
  return ["/", "/projects", ...projects, "/about", ...goals].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
