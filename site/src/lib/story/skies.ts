// The four skies of Home. Each one has its own background in skies.module.css
// and its own triangle colours here.

export type SkyName = "night" | "sunrise" | "day" | "sunset";

/** When each sky starts, in hours. Before the first one it is still night. */
export const SKY_STARTS: [number, SkyName][] = [
  [5, "sunrise"],
  [8, "day"],
  [17, "sunset"],
  [20.5, "night"],
];

export const skyName = (hour: number): SkyName =>
  SKY_STARTS.findLast(([start]) => hour >= start)?.[1] ?? "night";

/** By day nobody has the lights on, so the paper windows are plain. */
export const isBright = (hour: number) => hour > 7 && hour < 18;

/** On a light sky the triangles are dark, like ink on paper. */
export const isLight = (sky: SkyName) => sky === "day" || sky === "sunrise";

export type Colour =
  "white" | "sky" | "blue" | "deep" | "red" | "lamp" | "wood" | "green";

/** The same colour names in every sky. On a light one, "white" is dark ink. */
export const PALETTES: Record<SkyName, Record<Colour, string>> = {
  night: {
    white: "#ffffff",
    sky: "#8fb8ee",
    blue: "#4a90e8",
    deep: "#2563c4",
    red: "#e8404c",
    lamp: "#ffe2a8",
    wood: "#b0493c",
    green: "#3a9a8b",
  },
  sunrise: {
    white: "#1d2b5e",
    sky: "#3f6fd0",
    blue: "#1e4aa8",
    deep: "#3a3f86",
    red: "#cf2f45",
    lamp: "#d9662a",
    wood: "#8a3a3a",
    green: "#1f6f63",
  },
  day: {
    white: "#0b1b3d",
    sky: "#3d86dc",
    blue: "#0047a0",
    deep: "#1c4c96",
    red: "#cd2e3a",
    lamp: "#d98a12",
    wood: "#8a3a2c",
    green: "#1f6f63",
  },
  sunset: {
    white: "#fff1e6",
    sky: "#ffc6a8",
    blue: "#a9b8ff",
    deep: "#9a7fe0",
    red: "#ff6f6a",
    lamp: "#ffd27a",
    wood: "#ff9a7a",
    green: "#7fd0bd",
  },
};
