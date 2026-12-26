import type { Metadata } from "next";
import { Hahmlet, IBM_Plex_Sans_KR } from "next/font/google";
import { en } from "@/content/en";
import { entryScript } from "@/lib/entry-script";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Korean fonts come in about 90 small pieces each. Preloading would fetch every
// piece on every page (1.7 MB), so it is off. The browser then downloads only
// the pieces with letters the page uses.
const hahmlet = Hahmlet({
  weight: "800",
  preload: false,
  variable: "--font-hahmlet",
});

const plexKr = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600"],
  preload: false,
  variable: "--font-plex-kr",
});

export const metadata: Metadata = {
  title: { default: en.meta.title, template: `%s | ${en.meta.title}` },
  description: en.meta.description,
  metadataBase: siteUrl,
  // The card people see when a link to the site is shared. Each page's own
  // title and description are filled in automatically.
  openGraph: {
    type: "website",
    siteName: en.meta.title,
    images: {
      url: "/share.jpg",
      width: 1200,
      height: 630,
      alt: en.meta.shareImageAlt,
    },
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below changes <html> before React loads, which is expected.
    <html
      lang={en.lang}
      className={`${hahmlet.variable} ${plexKr.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: entryScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
