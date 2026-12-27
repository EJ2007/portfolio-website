import type { Metadata } from "next";
import { Hahmlet, IBM_Plex_Sans_KR } from "next/font/google";
import type { ReactNode } from "react";
import type { Language, SiteContent } from "@/content/types";
import { entryScript } from "@/lib/entry-script";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Korean fonts come in about 90 small pieces each. Preloading would fetch every
// piece on every page (1.7 MB), so it is off. The browser then downloads only
// the pieces with letters the page uses.
const hahmlet = Hahmlet({
  weight: ["400", "800"],
  preload: false,
  variable: "--font-hahmlet",
});

const plexKr = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600"],
  preload: false,
  variable: "--font-plex-kr",
});

/** What every page of one language shares. Pages add their own title. */
export function siteMetadata({ lang, meta }: SiteContent): Metadata {
  return {
    title: { default: meta.title, template: `%s | ${meta.title}` },
    description: meta.description,
    metadataBase: siteUrl,
    // The card people see when a link to the site is shared. Each page's own
    // title and description are filled in automatically.
    openGraph: {
      type: "website",
      siteName: meta.title,
      locale: lang,
      images: {
        url: "/share.jpg",
        width: 1200,
        height: 630,
        alt: meta.shareImageAlt,
      },
    },
    twitter: { card: "summary_large_image" },
  };
}

/** The <html> around every page, in the page's language. */
export function SiteDocument({
  lang,
  children,
}: {
  lang: Language;
  children: ReactNode;
}) {
  return (
    // The script below changes <html> before React loads, which is expected.
    <html
      lang={lang}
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
