// With a mouse or trackpad, one swipe on Home goes to the next section.
//
// A trackpad keeps sending scroll events for a second or two after the fingers
// lift, getting weaker and weaker. That coasting is what used to carry people
// past several sections, so it is ignored here. Keys, links, the scroll bar and
// touch all scroll as usual.

import { clamp } from "./maths";

/** A pause this long, in milliseconds, means the last swipe is over. */
const PAUSE = 160;
/** A swipe has passed its strongest point by now. */
const PEAK = 300;
/** In this time, coasting drops to under half its strength. */
const FADE = 350;

/**
 * Tells a new swipe from the coasting of the last one. Give it every scroll
 * event. It answers 1 or -1 when the page should move on, and otherwise 0.
 */
export function createSwipeReader() {
  let way = 0;
  let moved = 0;
  let started: number | null = null;
  /** The weakest the coasting has been since the page last moved on. */
  let low = Infinity;
  let last = -Infinity;
  let sizes: number[] = [];
  let past: { at: number; level: number }[] = [];

  return (delta: number, now: number, busyUntil: number): 1 | -1 | 0 => {
    const size = Math.abs(delta);
    const to = delta > 0 ? 1 : -1;
    if (now - last > PAUSE || (to !== way && size > 3)) {
      way = to;
      moved = 0;
      started = null;
      sizes = [];
      past = [];
    }
    last = now;
    if (to !== way) return 0;

    // The middle one of five, because a busy browser sometimes joins two
    // events into one that looks twice as strong.
    sizes = [...sizes.slice(-4), size];
    const level = sizes.toSorted((a, b) => a - b)[sizes.length >> 1];
    past = [
      ...past.filter(({ at }) => now - at < FADE + 60),
      { at: now, level },
    ];

    if (started === null) {
      // Enough to be sure it is a swipe and not a finger resting on the pad.
      moved += size;
      if (moved <= 8) return 0;
    } else {
      if (now - started < PEAK) return 0;
      const again = level > low * 1.7 + 8;
      low = Math.min(low, level);
      // Coasting only gets weaker. Someone who keeps scrolling doesn't.
      const then = past[0];
      const steady =
        now > busyUntil &&
        level > 3 &&
        now - then.at >= FADE &&
        level > then.level * 0.78;
      if (!again && !steady) return 0;
    }
    started = now;
    low = Infinity;
    return to;
  };
}

/** Starts guiding the scroll wheel. `stops` gives each section's place. */
export function guideSwipes(sections: HTMLElement[], stops: () => number[]) {
  const suits = matchMedia(
    "(min-width: 800px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  const read = createSwipeReader();
  let frame = 0;
  let target: number | null = null;
  let busyUntil = 0;

  function cancel() {
    cancelAnimationFrame(frame);
    target = null;
    busyUntil = 0;
  }

  function glide(to: number) {
    cancelAnimationFrame(frame);
    const from = scrollY;
    const start = performance.now();
    const length = clamp(
      500 + (Math.abs(to - from) / innerHeight) * 400,
      700,
      1500,
    );
    target = to;
    busyUntil = start + length;
    const step = (now: number) => {
      const t = clamp((now - start) / length);
      // Sets off at once, so the page answers the finger, and lands softly.
      scrollTo({ top: from + (to - from) * ease(t), behavior: "instant" });
      if (t < 1) frame = requestAnimationFrame(step);
      else target = null;
    };
    frame = requestAnimationFrame(step);
  }

  function onWheel(event: WheelEvent) {
    const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    // Pinching to zoom also arrives as a wheel event, with ctrlKey set.
    if (event.ctrlKey || event.shiftKey || sideways || !event.deltaY) return;
    // In a very short window a section doesn't fit, so it has to scroll.
    const fits = sections.every((part) => part.offsetHeight < innerHeight + 4);
    if (!suits.matches || !fits) return;

    event.preventDefault();
    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const way = read(event.deltaY * unit, performance.now(), busyUntil);
    if (!way) return;
    const end = document.documentElement.scrollHeight - innerHeight;
    const places = stops().map((stop) => clamp(stop, 0, end));
    const at = target ?? scrollY;
    const next =
      way > 0
        ? places.find((place) => place > at + 4)
        : places.findLast((place) => place < at - 4);
    if (next !== undefined) glide(next);
  }

  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("keydown", cancel);
  addEventListener("pointerdown", cancel);
  return () => {
    cancel();
    removeEventListener("wheel", onWheel);
    removeEventListener("keydown", cancel);
    removeEventListener("pointerdown", cancel);
  };
}

/** Quick to start, gentle to stop. */
const ease = (t: number) => 1 - (1 - t) ** 2.6;
