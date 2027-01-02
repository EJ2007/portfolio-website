import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { readContent } from "@/lib/translated";
import { GoalsView } from "@/views/goals";

type Props = PageProps<"/[lang]/goals">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, meta, goalsPage } = await readContent(params);
  return pageMetadata(lang, "/goals", {
    title: goalsPage.heading,
    description: meta.goals,
  });
}

export default async function Page({ params }: Props) {
  return <GoalsView content={await readContent(params)} />;
}
