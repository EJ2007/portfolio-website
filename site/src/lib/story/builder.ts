// The page's side of build.worker.ts: asks for something to be built, and
// remembers what doesn't change, so coming back to Home is quick. Two
// things are built at a time: one worker has the valley, the other the shapes.

import { readHour, readRemembered } from "../browser-state";
import type { Jobs } from "./build.worker";
import type { ShapeName } from "./shapes";
import { isBright, skyName } from "./skies";
import type { Place } from "./valley-build";

type Waiting = { done: (result: never) => void; fail: (reason: Error) => void };
type Helper = { worker: Worker; waiting: Map<number, Waiting> };

let last = 0;
const helpers = new Map<"valley" | "shapes", Helper>();
const kept = new Map<string, Promise<unknown>>();

function hire(role: "valley" | "shapes"): Helper {
  const worker = new Worker(new URL("./build.worker.ts", import.meta.url), {
    type: "module",
  });
  const waiting = new Map<number, Waiting>();
  worker.addEventListener("message", ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) job?.fail(new Error(data.error));
    else job?.done(data.result as never);
  });
  worker.addEventListener("error", () => {
    helpers.delete(role);
    worker.terminate();
    for (const job of waiting.values())
      job.fail(new Error("The worker stopped"));
  });
  const helper = { worker, waiting };
  helpers.set(role, helper);
  return helper;
}

export function build<Name extends keyof Jobs>(
  name: Name,
  input: Parameters<Jobs[Name]>[0],
): Promise<ReturnType<Jobs[Name]>> {
  const role = name === "shapes" ? "shapes" : "valley";
  const { worker, waiting } = helpers.get(role) ?? hire(role);
  const id = ++last;
  return new Promise((done, fail) => {
    waiting.set(id, { done, fail });
    worker.postMessage({ id, name, input });
  });
}

function keep<Result>(
  key: string,
  make: () => Promise<Result>,
): Promise<Result> {
  const known = kept.get(key) as Promise<Result> | undefined;
  if (known) return known;
  const made = make();
  kept.set(key, made);
  made.catch(() => kept.delete(key));
  return made;
}

export const getArt = () => keep("art", () => build("art", undefined));

export const getValley = (place: Place, small: boolean) =>
  keep(`${place} ${small}`, () => build("valley", { place, small }));

export const isSmall = () => matchMedia("(max-width: 799px)").matches;

/** How many triangles make a shape, and how many float around loose. */
export const amounts = (small: boolean) =>
  small ? { count: 7600, loose: 80 } : { count: 13500, loose: 190 };

export const homeOf = (place: Place): ShapeName =>
  place === "kr" ? "korea" : "canada";

/** Only the shapes the opening needs: the gate, and the hanok or cabin. */
export function getOpening(place: Place, hour: number, small: boolean) {
  const sky = skyName(hour);
  const bright = isBright(hour);
  return keep(`opening ${place} ${sky} ${bright} ${small}`, () =>
    build("shapes", {
      names: ["closed", "opened", homeOf(place)],
      ...amounts(small),
      sky,
      bright,
      small,
      flags: [],
    }),
  );
}

/**
 * Starts building the opening while the rest of the page is still loading.
 * lib/story/field.ts asks for the same things later and finds them ready.
 */
export function startEarly() {
  const place = readRemembered("place", ["kr", "ca"]);
  const small = isSmall();
  // A failure here is dealt with when field.ts asks again.
  for (const part of [
    getArt(),
    getValley(place, small),
    getOpening(place, readHour(), small),
  ])
    part.catch(() => {});
}
