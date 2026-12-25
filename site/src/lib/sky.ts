// Sky colours for key hours. Hours in between are blended.

type SkyKey = {
  hour: number;
  top: string;
  bottom: string;
  land: string;
  /** 0 is full daylight, 1 is full night. */
  dark: number;
};

export type Sky = Omit<SkyKey, "hour">;

const KEYS: SkyKey[] = [
  { hour: 0, top: "#081433", bottom: "#1d3a75", land: "#0a1734", dark: 1 },
  { hour: 4.5, top: "#0c1c45", bottom: "#33508f", land: "#0d1d40", dark: 1 },
  { hour: 6.2, top: "#27407f", bottom: "#f0a79a", land: "#2a3563", dark: 0.55 },
  { hour: 8.5, top: "#2a68b0", bottom: "#b4daf3", land: "#3d6a8f", dark: 0 },
  { hour: 13, top: "#1f62b3", bottom: "#a5d4f4", land: "#3f7396", dark: 0 },
  { hour: 17, top: "#2a5ca5", bottom: "#f3cda6", land: "#46648a", dark: 0.05 },
  { hour: 19, top: "#2b2f70", bottom: "#e8776f", land: "#2a2c5c", dark: 0.6 },
  { hour: 21, top: "#0d1d48", bottom: "#3b4c8f", land: "#0e1d42", dark: 1 },
  { hour: 24, top: "#081433", bottom: "#1d3a75", land: "#0a1734", dark: 1 },
];

/** Blends two #rrggbb colours. An amount of 0 gives `from`, 1 gives `to`. */
export function mix(from: string, to: string, amount: number): string {
  const channel = (start: number) => {
    const a = parseInt(from.slice(start, start + 2), 16);
    const b = parseInt(to.slice(start, start + 2), 16);
    return Math.round(a * (1 - amount) + b * amount)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** The sky at an hour from 0 up to 24, such as 18.5 for half past six. */
export function skyAt(hour: number): Sky {
  const next = Math.max(
    1,
    KEYS.findIndex((key) => key.hour >= hour),
  );
  const a = KEYS[next - 1];
  const b = KEYS[next];
  const amount = (hour - a.hour) / (b.hour - a.hour);
  return {
    top: mix(a.top, b.top, amount),
    bottom: mix(a.bottom, b.bottom, amount),
    land: mix(a.land, b.land, amount),
    dark: a.dark * (1 - amount) + b.dark * amount,
  };
}
