import type { Link, ProjectMedia } from "./types";

// Helpers for fr.ts and ko.ts. A project's files, sizes and links are the same
// in every language, so translations only replace the words around them.

export function translateMedia(
  media: ProjectMedia[] | undefined,
  words: { alt: string; caption: string }[],
): ProjectMedia[] | undefined {
  if (media?.length !== words.length) {
    throw new Error("A translation needs words for each picture and video.");
  }
  return media.map((item, i) => ({ ...item, ...words[i] }));
}

export function translateLinks(links: Link[], labels: string[]): Link[] {
  if (links.length !== labels.length) {
    throw new Error("A translation needs a label for each link.");
  }
  return links.map((link, i) => ({ ...link, label: labels[i] }));
}
