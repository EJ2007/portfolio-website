import type { Metadata } from "next";
import { ProjectList } from "@/components/project-list";
import { SiteHeader } from "@/components/site-header";
import { en } from "@/content/en";

export const metadata: Metadata = { title: en.projectList.heading };

export default function ProjectsPage() {
  return (
    <>
      <SiteHeader current="/projects" />
      <main>
        <ProjectList ownPage />
      </main>
    </>
  );
}
