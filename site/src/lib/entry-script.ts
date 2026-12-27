import { languages, localPath } from "@/content";
import { skyAt } from "./sky";
import { SKY_STARTS } from "./story/skies";

// Runs in <head> before the first paint, so nothing flashes:
// 1. sets the sky and its colours for the visitor's hour
// 2. plays the gate when the top of Home is opened or refreshed. Coming back to Home from
//    another page of the site never replays it, and neither does changing the
//    language, the back button or reduced motion.
// 3. lets any click or key press skip the gate, even before React has loaded
//
// lib/story/field.ts draws the gate and changes "play" to "open" when it
// starts. If that never happens, CSS shows the words anyway after a moment.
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
    var now = new Date();
    var hour = asked && isFinite(asked) ? ((Number(asked) % 24) + 24) % 24 : now.getHours() + now.getMinutes() / 60;
    root.dataset.sky = "night";
    ${JSON.stringify(SKY_STARTS)}.forEach(function (sky) {
      if (hour >= sky[0]) root.dataset.sky = sky[1];
    });
    var sky = ${JSON.stringify(skies)}[Math.floor(hour)];
    root.style.setProperty("--sky-top", sky[0]);
    root.style.setProperty("--sky-bottom", sky[1]);
  } catch (e) {}
  try {
    var visit = performance.getEntriesByType("navigation")[0];
    var fromHere = document.referrer.indexOf(location.origin + "/") === 0;
    if (
      ${JSON.stringify(homes)}.indexOf(location.pathname) !== -1 &&
      !location.hash &&
      (!fromHere || (visit && visit.type === "reload")) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !(visit && visit.type === "back_forward")
    ) {
      root.dataset.gate = "play";
    }
  } catch (e) {}
  function skip(event) {
    if (root.dataset.gate && !event.repeat) root.dataset.gate = "skip";
  }
  addEventListener("pointerdown", skip);
  addEventListener("keydown", skip);
})()`;
}
