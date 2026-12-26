import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { en } from "@/content/en";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: en.notFound.heading };

export default function NotFound() {
  const { heading, text, links } = en.notFound;

  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <h1>{heading}</h1>
        <p>{text}</p>
        <div className={styles.links}>
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
