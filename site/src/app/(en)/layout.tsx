import { en } from "@/content/en";
import { SiteDocument, siteMetadata } from "@/app/document";

export const metadata = siteMetadata(en);

export default function Layout({ children }: LayoutProps<"/">) {
  return <SiteDocument lang="en">{children}</SiteDocument>;
}
