import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/** Tells search engines they may read everything, at /robots.txt. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
