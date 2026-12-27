import { en } from "@/content/en";
import { pageMetadata } from "@/lib/page-metadata";
import { ProjectsView } from "@/views/projects";

export const metadata = pageMetadata("en", "/projects", {
  title: en.projectList.heading,
});

export default function Page() {
  return <ProjectsView content={en} />;
}
