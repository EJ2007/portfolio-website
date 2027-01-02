import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { readContent } from "@/lib/translated";
import { ProjectsView } from "@/views/projects";

type Props = PageProps<"/[lang]/projects">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, meta, projectList } = await readContent(params);
  return pageMetadata(lang, "/projects", {
    title: projectList.heading,
    description: meta.projects,
  });
}

export default async function Page({ params }: Props) {
  return <ProjectsView content={await readContent(params)} />;
}
