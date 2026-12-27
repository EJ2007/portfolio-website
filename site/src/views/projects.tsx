import { ProjectList } from "@/components/project-list";
import { SiteFrame } from "@/components/site-frame";
import type { SiteContent } from "@/content/types";

export function ProjectsView({ content }: { content: SiteContent }) {
  return (
    <SiteFrame content={content} path="/projects">
      <main>
        <ProjectList content={content} ownPage />
      </main>
    </SiteFrame>
  );
}
