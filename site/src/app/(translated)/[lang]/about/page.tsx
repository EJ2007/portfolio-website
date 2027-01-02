import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { readContent } from "@/lib/translated";
import { AboutView } from "@/views/about";

type Props = PageProps<"/[lang]/about">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, meta, aboutPage } = await readContent(params);
  return pageMetadata(lang, "/about", {
    title: aboutPage.heading,
    description: meta.about,
  });
}

export default async function Page({ params }: Props) {
  return <AboutView content={await readContent(params)} />;
}
