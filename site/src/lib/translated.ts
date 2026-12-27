import { notFound } from "next/navigation";
import { getContent } from "@/content";
import type { Language, SiteContent } from "@/content/types";

/** The languages with a prefix in their address. English has its own pages. */
export const translated: Language[] = ["fr", "ko"];

/** The text for the language in the address, such as "fr" in /fr/about. */
export async function readContent(
  params: Promise<{ lang: string }>,
): Promise<SiteContent> {
  const { lang } = await params;
  const known = translated.find((item) => item === lang);
  return known ? getContent(known) : notFound();
}
