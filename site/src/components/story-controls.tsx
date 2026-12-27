"use client";

import type { SiteContent } from "@/content/types";
import { useRemembered } from "@/lib/browser-state";
import styles from "./story.module.css";

/** Plays the gate again. lib/story/field.ts notices the change. */
function replayGate() {
  window.scrollTo({ top: 0, behavior: "instant" });
  document.documentElement.dataset.gate = "play";
}

/** Korea or Canada, and the gate once more. */
export function StoryControls({ text }: { text: SiteContent["scene"] }) {
  const [place, setPlace] = useRemembered("place", ["kr", "ca"]);

  return (
    <div className={styles.controls}>
      <div className={styles.places} role="group" aria-label={text.label}>
        <button
          type="button"
          aria-pressed={place === "kr"}
          onClick={() => setPlace("kr")}
        >
          {text.korea}
        </button>
        <button
          type="button"
          aria-pressed={place === "ca"}
          onClick={() => setPlace("ca")}
        >
          {text.canada}
        </button>
      </div>
      <button type="button" className={styles.replay} onClick={replayGate}>
        {text.replayGate}
      </button>
    </div>
  );
}
