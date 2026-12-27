import type { Metadata } from "next";
import { readContent, translated } from "@/lib/translated";
import { SiteDocument, siteMetadata } from "@/app/document";

// Every page is built once per language. Any other address is "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return translated.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  return siteMetadata(await readContent(params));
}

export default async function Layout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await readContent(params);
  return <SiteDocument lang={lang}>{children}</SiteDocument>;
}
