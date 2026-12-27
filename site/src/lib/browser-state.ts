"use client";

// Values that only the browser knows. Each hook gives a safe default while the
// page is built on the server, then the real value once it runs in the browser.
import { useCallback, useSyncExternalStore } from "react";

const FIVE_MINUTES = 5 * 60 * 1000;

/** `?hour=21` in the address overrides the clock, for testing. */
export function readHour(): number {
  const asked = new URLSearchParams(window.location.search).get("hour");
  if (asked && Number.isFinite(Number(asked))) {
    return ((Number(asked) % 24) + 24) % 24;
  }
  const now = new Date();
  // Whole five-minute steps, so the scene isn't redrawn more often than that.
  return now.getHours() + Math.floor(now.getMinutes() / 5) / 12;
}

function watchClock(onChange: () => void) {
  const timer = window.setInterval(onChange, FIVE_MINUTES);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** The visitor's local hour, or null before the browser takes over. */
export function useHour(): number | null {
  return useSyncExternalStore<number | null>(watchClock, readHour, () => null);
}

/** `?date=2027-05-20` in the address overrides the calendar, for testing. */
function readToday(): string {
  const asked = new URLSearchParams(window.location.search).get("date");
  if (asked && !Number.isNaN(Date.parse(asked)) && asked.length === 10) {
    return asked;
  }
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The visitor's date as "2027-05-20", or null before the browser takes over. */
export function useToday(): string | null {
  return useSyncExternalStore<string | null>(watchClock, readToday, () => null);
}

export function useMediaQuery(query: string): boolean {
  const watch = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    watch,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// A choice still works for this page view when the browser blocks storage.
const choices = new Map<string, string>();
const watchers = new Set<() => void>();

function watchChoices(onChange: () => void) {
  watchers.add(onChange);
  return () => {
    watchers.delete(onChange);
  };
}

function readChoice(key: string): string | null {
  const chosen = choices.get(key);
  if (chosen !== undefined) return chosen;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The remembered choice right now. The first option is the default. */
export function readRemembered<T extends string>(
  key: string,
  options: readonly [T, ...T[]],
): T {
  return options.find((option) => option === readChoice(key)) ?? options[0];
}

/** A choice the site remembers on this device. The first option is the default. */
export function useRemembered<T extends string>(
  key: string,
  options: readonly [T, ...T[]],
): [T, (value: T) => void] {
  const value = useSyncExternalStore<T>(
    watchChoices,
    () => readRemembered(key, options),
    () => options[0],
  );
  const choose = (next: T) => {
    choices.set(key, next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // Storage is blocked, so the choice lasts until the page closes.
    }
    watchers.forEach((notify) => notify());
  };
  return [value, choose];
}
