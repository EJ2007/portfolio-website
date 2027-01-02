import { en } from "@/content/en";
import { pageMetadata } from "@/lib/page-metadata";
import { GoalsView } from "@/views/goals";

export const metadata = pageMetadata("en", "/goals", {
  title: en.goalsPage.heading,
  description: en.meta.goals,
});

export default function Page() {
  return <GoalsView content={en} />;
}
