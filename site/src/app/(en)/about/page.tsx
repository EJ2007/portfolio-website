import { en } from "@/content/en";
import { pageMetadata } from "@/lib/page-metadata";
import { AboutView } from "@/views/about";

export const metadata = pageMetadata("en", "/about", {
  title: en.aboutPage.heading,
  description: en.meta.about,
});

export default function Page() {
  return <AboutView content={en} />;
}
