import type { Metadata } from "next";
import { en } from "@/content/en";
import { projectMetadata } from "@/lib/page-metadata";
import { ProjectView } from "@/views/project";

type Props = PageProps<"/projects/[slug]">;

// One page is built for each project in the content file. Any other address
// under /projects is "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return en.projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata(en, (await params).slug);
}

export default async function Page({ params }: Props) {
  return <ProjectView content={en} slug={(await params).slug} />;
}
