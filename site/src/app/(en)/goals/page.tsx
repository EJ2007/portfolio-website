import { en } from "@/content/en";
import { pageMetadata } from "@/lib/page-metadata";
import { GoalsView } from "@/views/goals";

export const metadata = pageMetadata("en", "/goals", {
  title: en.goalsPage.heading,
});

export default function Page() {
  return <GoalsView content={en} />;
}
