// The page's side of build.worker.ts: asks for something to be built, and
// remembers what doesn't change, so coming back to Home is quick.

import type { Jobs } from "./build.worker";
import type { Place } from "./valley-build";

type Waiting = { done: (result: never) => void; fail: (reason: Error) => void };

let worker: Worker | undefined;
let last = 0;
const waiting = new Map<number, Waiting>();
const kept = new Map<string, Promise<unknown>>();

function start() {
  const made = new Worker(new URL("./build.worker.ts", import.meta.url), {
    type: "module",
  });
  made.addEventListener("message", ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) job?.fail(new Error(data.error));
    else job?.done(data.result as never);
  });
  made.addEventListener("error", () => {
    for (const job of waiting.values())
      job.fail(new Error("The worker stopped"));
    waiting.clear();
    kept.clear();
    made.terminate();
    worker = undefined;
  });
  return made;
}

export function build<Name extends keyof Jobs>(
  name: Name,
  input: Parameters<Jobs[Name]>[0],
): Promise<ReturnType<Jobs[Name]>> {
  worker ??= start();
  const id = ++last;
  return new Promise((done, fail) => {
    waiting.set(id, { done, fail });
    worker?.postMessage({ id, name, input });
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
