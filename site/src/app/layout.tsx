import type { Metadata } from "next";
import { Hahmlet, IBM_Plex_Sans_KR } from "next/font/google";
import { en } from "@/content/en";
import "./globals.css";

// "latin" is only what gets preloaded. Korean letters are still included, and
// the browser fetches them when a page uses them.
const hahmlet = Hahmlet({
  weight: "800",
  subsets: ["latin"],
  variable: "--font-hahmlet",
});

const plexKr = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-plex-kr",
});

export const metadata: Metadata = {
  title: en.meta.title,
  description: en.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={en.lang} className={`${hahmlet.variable} ${plexKr.variable}`}>
      <body>{children}</body>
    </html>
  );
}
