// What the page can ask the race for, and what the race reports back.
//
// This pulls in three.js, so load it with import() only when it is needed.

export type RaceCar = "mfe" | "f1";
export type RaceCamera = "chase" | "onboard" | "trackside" | "cinema";
export type RaceQuality = "ultra" | "high" | "medium" | "low";

/** Everything the page needs for its text and buttons. */
export type RaceNews = {
  /** False while it downloads and prepares. `loading` goes from 0 to 1. */
  ready: boolean;
  loading: number;
  /** "show" is the pack driving by itself. "race" is the visitor's race. */
  mode: "show" | "race";
  car: RaceCar;
  camera: RaceCamera;
  wet: boolean;
  assists: boolean;
  sound: boolean;
  /** How far the build-up is, from 0 (plain shapes) to 12 (everything). */
  level: number;
  quality: RaceQuality;
  /** 1 to 6. */
  position: number;
  /** In km/h. */
  speed: number;
  /** Only the MFE 26 has kilowatts, and only the F1-style car has a gear. */
  kilowatts: number | null;
  gear: number | null;
  lap: number;
  laps: number;
  /** The month on the road here, from 0 for January to 11. */
  month: number;
  /** Which of `goals.flags` comes next, or -1 after the last one. */
  next: number;
  /** Seconds in this lap, and the best lap. 0 means none yet. */
  time: number;
  best: number;
  /** 1 to 5 while the red lights come on, then 6 for go. */
  lights: number;
  finished: boolean;
};

export type RaceOptions = {
  /** The MFE 26 unless told otherwise. */
  car?: RaceCar;
  /** Picked from the graphics card when left out, and lowered if frames are slow. */
  quality?: RaceQuality;
  /** Three unless told otherwise. */
  laps?: number;
  /** Signs beside the road. A lap is a year. */
  goals?: {
    /** In order. `place` is from 0 to 1 around the lap. */
    flags: { place: number; title: string; when: string; done: boolean }[];
    /** Twelve short names. */
    months: string[];
  };
  /** Where the pictures are. "/race/" by default. */
  assets?: string;
  /** The build-up step to begin at. 12 by default. */
  level?: number;
  /** For automatic tests: nothing moves by itself. */
  test?: boolean;
};

export type Race = {
  canvas: HTMLCanvasElement;
  /** Starts a race against five others, or starts it again. */
  drive(): void;
  /** Leaves the race and shows the pack again. */
  watch(): void;
  /** Goes from plain shapes to the full picture in 12 steps. */
  buildUp(): void;
  setLevel(level: number): void;
  nextCamera(): void;
  setCar(car: RaceCar): void;
  setWet(wet: boolean): void;
  setAssists(on: boolean): void;
  /** Browsers only allow sound after a click or tap. */
  setSound(on: boolean): void;
  /** For buttons on a touch screen. */
  press(control: "left" | "right" | "gas" | "brake", down: boolean): void;
  /** Draws the small map on this canvas, 184 by 500. */
  drawMapOn(canvas: HTMLCanvasElement | null): void;
  /** Always call this when the panel goes away. */
  stop(): void;
};

/**
 * Puts the race inside `panel`, filling it. Works with useStage. `onLost` runs
 * if the browser takes the canvas away or a download fails. Throws if the
 * browser can't draw in 3D. Only one race can run at a time.
 */
export function startRace(
  panel: HTMLElement,
  onLost: () => void,
  onNews: (news: RaceNews) => void,
  options?: RaceOptions,
): Race;

/** How long the lap is, in metres. */
export const LAP_METRES: number;

/**
 * A place on the lap, from 0 to 1, in metres in the scene. `right` is how far to
 * the driver's right. For flags: `pointOnLap(placeOnLap(goal.date), -9)`.
 */
export function pointOnLap(
  t: number,
  right?: number,
): { x: number; z: number; ahead: { x: number; z: number } };
