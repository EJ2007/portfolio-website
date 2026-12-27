import type { Metadata } from "next";
import { en } from "@/content/en";
import { projectMetadata } from "@/lib/page-metadata";
import { readContent } from "@/lib/translated";
import { ProjectView } from "@/views/project";

type Props = PageProps<"/[lang]/projects/[slug]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return en.projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata(await readContent(params), (await params).slug);
}

export default async function Page({ params }: Props) {
  const content = await readContent(params);
  return <ProjectView content={content} slug={(await params).slug} />;
}
