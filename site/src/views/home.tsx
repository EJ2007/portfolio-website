import { SiteFrame } from "@/components/site-frame";
import { Story } from "@/components/story";
import skies from "@/components/skies.module.css";
import type { SiteContent } from "@/content/types";
import styles from "./home.module.css";

/** Home follows the visitor's clock. Every other page keeps one look. */
export function HomeView({ content }: { content: SiteContent }) {
  return (
    <div className={`${skies.skies} ${styles.home}`}>
      <SiteFrame content={content} path="/" overlay>
        <Story content={content} />
      </SiteFrame>
    </div>
  );
}
