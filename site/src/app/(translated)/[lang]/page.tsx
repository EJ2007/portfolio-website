import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { readContent } from "@/lib/translated";
import { HomeView } from "@/views/home";

type Props = PageProps<"/[lang]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await readContent(params);
  return pageMetadata(lang, "/");
}

export default async function Page({ params }: Props) {
  return <HomeView content={await readContent(params)} />;
}
