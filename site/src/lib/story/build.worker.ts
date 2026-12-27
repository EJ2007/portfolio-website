// Runs next to the page instead of inside it, so scrolling stays smooth while
// the valley and the shapes are worked out. builder.ts sends the requests.

import {
  buildLoose,
  buildShapes,
  type ShapeName,
  type ShapeOptions,
} from "./shapes";
import {
  buildValley,
  paintGrain,
  paintTrees,
  type Place,
} from "./valley-build";

const jobs = {
  art: () => ({ grain: paintGrain(), trees: paintTrees() }),
  valley: ({ place, small }: { place: Place; small: boolean }) =>
    buildValley(place, small),
  shapes: ({
    names,
    loose,
    ...options
  }: ShapeOptions & { names: ShapeName[]; loose: number }) => ({
    shapes: buildShapes(names, options),
    loose: buildLoose(loose, options.sky),
  }),
};

export type Jobs = typeof jobs;
export type Request = {
  [Name in keyof Jobs]: {
    id: number;
    name: Name;
    input: Parameters<Jobs[Name]>[0];
  };
}[keyof Jobs];

/** Large lists are handed over instead of copied. */
function buffers(value: unknown): ArrayBuffer[] {
  if (value instanceof ImageData) return [value.data.buffer as ArrayBuffer];
  if (ArrayBuffer.isView(value)) return [value.buffer as ArrayBuffer];
  return value && typeof value === "object"
    ? Object.values(value).flatMap(buffers)
    : [];
}

self.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  const run = jobs[data.name] as (input: unknown) => unknown;
  try {
    const result = run(data.input);
    self.postMessage({ id: data.id, result }, { transfer: buffers(result) });
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) });
  }
});
