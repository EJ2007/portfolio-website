import type { MetadataRoute } from "next";
import { en } from "@/content/en";
import { siteUrl } from "@/lib/site-url";

/** The list of pages for search engines, at /sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  const projects = en.projects.map(({ slug }) => `/projects/${slug}`);
  return ["/", "/projects", ...projects, "/about"].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
