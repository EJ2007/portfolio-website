import { languages, localPath } from "@/content";
import { skyAt } from "./sky";

// Runs in <head> before the first paint, so nothing flashes:
// 1. sets the sky colours for the visitor's hour
// 2. plays the gate when Home is opened or refreshed. Coming back to Home from
//    another page of the site never replays it, and neither does changing the
//    language, the back button or reduced motion.
// 3. lets any click or key press skip the gate, even before React has loaded
//
// CSS does the opening. If this script fails, the gate simply never shows.
export function entryScript(): string {
  const skies = Array.from({ length: 24 }, (_, hour) => {
    const { top, bottom } = skyAt(hour + 0.5);
    return [top, bottom];
  });

  const homes = languages.map(({ lang }) => localPath(lang, "/"));

  return `(function () {
  var root = document.documentElement;
  try {
    var asked = new URLSearchParams(location.search).get("hour");
    var hour = asked && isFinite(asked) ? Number(asked) : new Date().getHours();
    var sky = ${JSON.stringify(skies)}[Math.floor(((hour % 24) + 24) % 24)];
    root.style.setProperty("--sky-top", sky[0]);
    root.style.setProperty("--sky-bottom", sky[1]);
  } catch (e) {}
  try {
    var visit = performance.getEntriesByType("navigation")[0];
    var fromHere = document.referrer.indexOf(location.origin + "/") === 0;
    if (
      ${JSON.stringify(homes)}.indexOf(location.pathname) !== -1 &&
      (!fromHere || (visit && visit.type === "reload")) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !(visit && visit.type === "back_forward")
    ) {
      root.dataset.gate = "play";
    }
  } catch (e) {}
  function skip(event) {
    if (root.dataset.gate === "play" && !event.repeat) root.dataset.gate = "skip";
  }
  addEventListener("pointerdown", skip);
  addEventListener("keydown", skip);
})()`;
}
