// Runs the moving picture behind Home: the 3D valley at the top, then
// triangles that take a new shape for each section as the page scrolls.
//
// components/story.tsx puts it on the page. Each section names its shape with
// data-shape, and the first section is the valley.

import { readHour } from "../browser-state";
import {
  amounts,
  build,
  getArt,
  getOpening,
  getValley,
  homeOf,
  isSmall,
} from "./builder";
import { TRIANGLES } from "./field-shaders";
import { compile, upload } from "./gl";
import { clamp, smooth } from "./maths";
import { STRIDE, type Shape, type ShapeName } from "./shapes";
import { isBright, isLight, skyName, type SkyName } from "./skies";
import { guideSwipes } from "./swipe";
import { camera, createValley, ZOOM, type View } from "./valley";
import type { Place } from "./valley-build";
import { COMMON, PROGRAMS } from "./valley-shaders";

/** Seconds: shut, opening, then passing through. Under two in total. */
const GATE = { wait: 0.35, open: 0.75, pass: 0.8 };
const GATE_TIME = GATE.wait + GATE.open + GATE.pass;
const BURST_TIME = 1.6;

type Drawn = Omit<Shape, "triangles"> & { buffer: WebGLBuffer };
type Matrix = {
  values: Float32Array;
  /** Triangles shrink with their shape. */ grow: number;
};
type Move = {
  mixed: number;
  burst: number;
  rush: number;
  fade: number;
  wide01: number;
};

const { sin, cos, exp, min, max, round, floor } = Math;

const shapeAt = (section: HTMLElement, place: Place): ShapeName => {
  const name = section.dataset.shape;
  return name === "place" || name === "valley" || !name
    ? homeOf(place)
    : (name as ShapeName);
};

/**
 * Starts drawing in `panel`. `data-place` and `data-flags` on it say which
 * valley to show and where the goals are. `onLost` runs if the browser can't
 * draw it after all.
 */
export function startStory(panel: HTMLElement, onLost: () => void) {
  const root = document.documentElement;
  const story = panel.parentElement!;
  const sections = [...story.querySelectorAll<HTMLElement>("[data-shape]")];
  const words = sections[0].firstElementChild!;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
    // Without a real graphics card this would crawl, so show the drawing.
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) throw new Error("No WebGL 2");
  const gl = context;
  const calmly = matchMedia("(prefers-reduced-motion: reduce)");
  const small = isSmall();
  const { count, loose: looseCount } = amounts(small);
  const flags = JSON.parse(panel.dataset.flags ?? "[]") as number[];
  panel.append(canvas);

  let stopped = false;
  let place = panel.dataset.place as Place;
  let nextPlace: Place | null = null;
  let hour = readHour();
  let sky: SkyName = skyName(hour);
  /** The valley's triangles have to be worked out again. */
  let stale = true;
  const shapes: Partial<Record<ShapeName, Drawn>> = {};
  let loose: { triangles: WebGLBuffer; seeds: WebGLBuffer } | undefined;
  let tiles: WebGLBuffer | undefined;

  // ---- Size and scrolling ----
  let width = 1;
  let height = 1;
  let halfWidth = 1;
  let halfHeight = 1;
  let ratio = min(devicePixelRatio || 1, 2);
  let limit = small ? 8e5 : 1.7e6;
  let stops: number[] = [];

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const wide = round(width * ratio);
    const high = round(height * ratio);
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide;
      canvas.height = high;
      stale = true;
    }
    halfHeight = 6 / ZOOM;
    halfWidth = (halfHeight * width) / height;
    stops = sections.map((section) => {
      const box = section.getBoundingClientRect();
      return box.top + scrollY + box.height / 2 - height / 2;
    });
    stops[0] = 0;
  }
  const watchSize = new ResizeObserver(measure);
  watchSize.observe(story);
  watchSize.observe(panel);

  /**
   * How far through the story the page is: 2.5 is halfway between sections 2 and
   * 3. Leaving the valley follows the scroll exactly. After that, each shape
   * rests while its section is read.
   */
  function whereAt() {
    let i = 0;
    while (i < stops.length - 2 && scrollY > stops[i + 1]) i++;
    const f = clamp((scrollY - stops[i]) / (stops[i + 1] - stops[i]));
    return i + (i ? clamp((f - 0.22) / 0.56) : clamp(f / 0.94));
  }

  // ---- Pointer ----
  const mouse = {
    x: 0,
    y: 0,
    toX: 0,
    toY: 0,
    lookX: 0,
    lookY: 0,
    on: 0,
    toOn: 0,
  };
  const pop = { x: 0, y: 0, start: -9 };
  const spot = (event: MouseEvent) => [
    (event.clientX / width) * 2 - 1,
    1 - (event.clientY / height) * 2,
  ];
  function aim(event: PointerEvent) {
    if (event.pointerType === "mouse") {
      [mouse.toX, mouse.toY] = spot(event);
      mouse.toOn = 1;
    }
  }
  function leave() {
    mouse.toOn = 0;
  }
  /** The logo at the end bursts on a click or tap. */
  function burst(event: MouseEvent) {
    if (
      calmly.matches ||
      (event.target as Element).closest("a, button") ||
      sections[round(shown)].dataset.shape !== "logo"
    )
      return;
    [pop.x, pop.y] = spot(event);
    pop.start = clock;
  }

  // ---- Where a shape goes ----
  function matrix(shape: Drawn, section: HTMLElement): Matrix {
    const phone = width < 800;
    const side =
      shape.middle || phone ? 0 : section.dataset.side === "right" ? -1 : 1;
    const { reach } = shape;
    const room = phone
      ? [halfWidth * 0.9, halfHeight * 0.37]
      : [halfWidth * 0.4, halfHeight * 0.72];
    const size = shape.middle
      ? shape.size * min(halfWidth * 0.62, halfHeight * 0.74)
      : min(
          shape.size *
            (phone
              ? min(halfWidth * 0.7, halfHeight * 0.4)
              : min(halfWidth * 0.385, halfHeight * 0.74)),
          room[0] / reach.width,
          room[1] / reach.height,
        );
    const x = side * halfWidth * 0.5 - (shape.middle ? 0 : reach.x * size);
    const y = shape.middle
      ? (shape.y ?? 0) * halfHeight
      : halfHeight * (phone ? 0.4 : -0.05) - reach.y * size;
    const sway = calmly.matches
      ? 0
      : (shape.sway ?? 0) * sin(clock * 0.35) + (shape.spin ?? 0) * clock;
    const yaw = shape.turn + sway + mouse.lookX * 0.22;
    const tip = shape.tip - mouse.lookY * 0.1;
    const roll = shape.roll ?? 0;
    const [cy, sy, cx, sx, cz, sz] = [
      cos(yaw),
      sin(yaw),
      cos(tip),
      sin(tip),
      cos(roll),
      sin(roll),
    ];
    const turned = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].flatMap(([i, j, k]) => {
      const a = i * cz - j * sz;
      const b = i * sz + j * cz;
      const c = a * cy + k * sy;
      const d = -a * sy + k * cy;
      return [c * size, (b * cx - d * sx) * size, (b * sx + d * cx) * size, 0];
    });
    return {
      values: new Float32Array([...turned, x, y, 0, 1]),
      grow: shape.middle ? 1 : clamp(size / (halfHeight * 0.64), 0.5, 1.1),
    };
  }

  // ---- Shapes for the current sky ----
  let request = 0;
  /** The sky and light that the current shapes were made for. */
  let madeFor = "";
  const look = () => `${sky} ${isBright(hour)}`;

  /** Keeps what a worker made, unless something newer was asked for. */
  async function keepShapes(work: ReturnType<typeof getOpening>) {
    const turn = ++request;
    const wanted = look();
    const made = await work;
    if (stopped || turn !== request) return;
    for (const [name, { triangles, ...rest }] of Object.entries(made.shapes)) {
      const old = shapes[name as ShapeName];
      if (old) gl.deleteBuffer(old.buffer);
      shapes[name as ShapeName] = { ...rest, buffer: upload(gl, triangles) };
    }
    if (made.loose.triangles.length > 0) {
      if (loose) {
        gl.deleteBuffer(loose.triangles);
        gl.deleteBuffer(loose.seeds);
      }
      loose = {
        triangles: upload(gl, made.loose.triangles),
        seeds: upload(gl, made.loose.seeds),
      };
    }
    madeFor = wanted;
    lastKey = "";
  }

  /** Makes every shape of the page that isn't there yet for this sky. */
  function loadShapes() {
    const used = sections
      .slice(1)
      .filter((section) => section.dataset.shape !== "place")
      .map((section) => shapeAt(section, place));
    const all = [
      ...new Set<ShapeName>(["closed", "opened", "korea", "canada", ...used]),
    ];
    const fresh = madeFor === look();
    return keepShapes(
      build("shapes", {
        names: fresh ? all.filter((name) => !shapes[name]) : all,
        loose: fresh ? 0 : looseCount,
        sky,
        bright: isBright(hour),
        count,
        small,
        flags,
      }),
    );
  }

  // ---- Every frame ----
  let clock = 0;
  let frame = 0;
  let before = 0;
  let shown = 0;
  let dip = 1;
  let gateStart: number | null = null;
  let slow = 0;
  let frames = 0;
  let lastKey = "";

  async function begin() {
    const valleyShaders = Object.fromEntries(
      Object.entries(PROGRAMS).map(([name, pair]) => [
        name,
        pair.map((source) => COMMON + source),
      ]),
    ) as unknown as typeof PROGRAMS;
    const [programs, art, parts] = await Promise.all([
      compile(gl, { ...valleyShaders, triangles: TRIANGLES }),
      getArt(),
      getValley(place, small),
      keepShapes(getOpening(place, hour, small)),
    ]);
    if (stopped) return;
    const valley = createValley(gl, programs, art);
    const { program, uniform, attribute } = programs.triangles;
    const vao = gl.createVertexArray();
    const seeds = upload(
      gl,
      new Float32Array(count * 4).map(() => Math.random()),
    );
    valley.add(place, parts);
    measure();
    shown = whereAt();

    // CSS shows the words after a moment. Once it has, it is too late for the
    // gate, because they would have to hide again.
    if (getComputedStyle(words).visibility === "visible")
      delete root.dataset.gate;
    panel.dataset.ready = "true";

    function attach(side: "a" | "b", buffer: WebGLBuffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, size, from] of [
        ["Pos", 4, 0],
        ["Norm", 4, 16],
        ["Tint", 3, 32],
      ] as const) {
        const at = attribute(side + name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, from);
      }
    }
    /** Draws triangles somewhere between two shapes. */
    function paint(
      a: WebGLBuffer,
      b: WebGLBuffer,
      from: Matrix,
      to: Matrix,
      move: Partial<Move>,
      seedList = seeds,
      total = count,
    ) {
      gl.uniformMatrix4fv(uniform("A"), false, from.values);
      gl.uniformMatrix4fv(uniform("B"), false, to.values);
      const numbers = {
        mixed: 0,
        burst: 0,
        rush: 0,
        fade: 1,
        wide01: 0,
        ...move,
        growA: from.grow,
        growB: to.grow,
      };
      for (const [key, value] of Object.entries(numbers))
        gl.uniform1f(uniform(key), value);
      attach("a", a);
      attach("b", b);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedList);
      const at = attribute("seed");
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, total);
    }

    /** Draws fewer pixels if this device can't keep up. */
    function keepUp(gap: number) {
      if (clock < GATE_TIME + 1 || frames >= 70) return;
      slow += gap;
      if (++frames < 70 || slow / 70 <= 0.023) return;
      if (limit > 6e5) {
        limit *= 0.5;
        frames = 0;
        slow = 0;
      }
      if (ratio > 1.25) {
        ratio = 1.25;
        measure();
      }
    }

    /** Fades out, changes place, and fades back in. */
    function changePlace(step: number, calm: boolean) {
      if (!nextPlace) {
        dip = calm ? 1 : min(1, dip + step * 2.6);
        return;
      }
      dip = calm ? 0 : max(0, dip - step * 4.5);
      if (dip === 0 && valley.has(nextPlace)) {
        place = nextPlace;
        nextPlace = null;
        stale = true;
      }
    }

    /** How far through the gate we are in seconds, or null when it isn't playing. */
    function gateTime(where: number, calm: boolean): number | null {
      if (root.dataset.gate === "play" && !calm) {
        if (where > 0.05) {
          delete root.dataset.gate;
          return null;
        }
        gateStart = clock;
        root.dataset.gate = "open";
      }
      if (gateStart === null) {
        if (root.dataset.gate) delete root.dataset.gate;
        return null;
      }
      const time = clock - gateStart;
      if (root.dataset.gate === "open" && time < GATE_TIME && where < 0.1)
        return time;
      gateStart = null;
      delete root.dataset.gate;
      return null;
    }

    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      now /= 1000;
      const gap = now - before;
      const step = clamp(gap, 0.001, 0.05);
      const calm = calmly.matches;
      before = now;
      clock = calm ? 6 : clock + step;
      if (!loose) return;
      keepUp(gap);

      const want = whereAt();
      shown = calm
        ? round(want)
        : shown +
          (want - shown) * (1 - exp(-step * (want < 1 && shown < 1 ? 9 : 7)));
      changePlace(step, calm);
      const gate = gateTime(want, calm);
      // With reduced motion, only draw again when something has changed.
      if (calm) {
        const key = [
          shown,
          place,
          dip,
          hour,
          canvas.width,
          canvas.height,
          stale,
        ].join();
        if (key === lastKey) return;
        lastKey = key;
      }

      const follow = (
        key: "x" | "y" | "lookX" | "lookY" | "on",
        to: number,
        by: number,
      ) => {
        mouse[key] += (to - mouse[key]) * by;
      };
      follow("on", mouse.toOn, 0.08);
      follow("lookX", calm ? 0 : mouse.toX * mouse.on, 0.05);
      follow("lookY", calm ? 0 : mouse.toY * mouse.on, 0.05);
      follow("x", mouse.toX, 0.25);
      follow("y", mouse.toY, 0.25);

      const f = clamp(shown);
      const atValley = shown < 1;
      const pushAt = (k: number) =>
        smooth(-0.12, 0.92, k) - smooth(-0.12, 0.92, 0);
      const push = pushAt(f);
      const melt = smooth(0.38, 0.7, f);
      const view: View = {
        place,
        hour,
        time: clock,
        still: calm,
        push,
        lookX: mouse.lookX,
        lookY: mouse.lookY,
        width: canvas.width,
        height: canvas.height,
      };
      const opening =
        gate === null ? 1 : smooth(0, 1, (gate - GATE.wait) / GATE.open);
      const passing =
        gate === null ? 0 : clamp((gate - GATE.wait - GATE.open) / GATE.pass);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      if (atValley && stale) {
        stale = false;
        if (tiles) gl.deleteBuffer(tiles);
        // Taken at the moment the picture starts to break up.
        tiles = upload(
          gl,
          valley.toTriangles(
            { ...view, push: pushAt(0.37), lookX: 0, lookY: 0 },
            count,
            small ? 11 : 13,
            height,
          ),
        );
      }
      if (atValley && melt < 1) {
        const box = words.getBoundingClientRect();
        valley.draw(view, {
          limit,
          melt,
          dip,
          open:
            gate === null
              ? 2
              : opening * 0.22 + smooth(0, 0.8, passing) * 0.56 - 0.001,
          shadeAt: 1 - (box.top + box.height / 2) / height,
          wideShade: width < 800 ? 0.8 : 1.05,
        });
      }

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const settings = {
        time: clock,
        high: canvas.height,
        zoom: ZOOM,
        line: 0.95 * ratio,
        glow: 0.25,
        paper: isLight(sky) ? 1 : 0,
        still: calm ? 0 : 1,
      };
      for (const [key, value] of Object.entries(settings))
        gl.uniform1f(uniform(key), value);
      gl.uniform2f(uniform("wide"), width, height);
      gl.uniform3f(uniform("mouse"), mouse.x, mouse.y, calm ? 0 : mouse.on);
      const since = (clock - pop.start) / BURST_TIME;
      gl.uniform3f(
        uniform("pop"),
        pop.x,
        pop.y,
        since > 0 && since < 1 ? sin(Math.PI * since ** 0.45) * 1.1 : 0,
      );

      // The loose ones are behind everything, and slide up slowly on the way down.
      const arrived = atValley ? smooth(0.36, 0.62, f) * dip : 1;
      if (arrived > 0) {
        const slide = {
          values: new Float32Array([
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0.12 * sin(clock * 0.1),
            sin(shown * 1.3) * 0.5 + 0.1 * sin(clock * 0.13),
            0,
            1,
          ]),
          grow: 1,
        };
        paint(
          loose.triangles,
          loose.triangles,
          slide,
          slide,
          { fade: arrived },
          loose.seeds,
          looseCount,
        );
      }

      const { closed, opened } = shapes;
      if (gate !== null && closed && opened) {
        const doors = matrix(opened, sections[0]);
        const closer = 1 + passing * passing * 3.2;
        for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) doors.values[i] *= closer;
        paint(
          closed.buffer,
          opened.buffer,
          matrix(closed, sections[0]),
          doors,
          {
            mixed: opening,
            fade: smooth(0, 0.25, gate) * (1 - smooth(0.2, 0.95, passing)),
          },
        );
      } else if (atValley) {
        const shape = shapes[shapeAt(sections[1], place)];
        if (arrived > 0 && tiles && shape) {
          const from = {
            values: camera(push, width / height, mouse.lookX, mouse.lookY).view,
            grow: 1,
          };
          from.values[14] += 6;
          paint(tiles, shape.buffer, from, matrix(shape, sections[1]), {
            mixed: smooth(0.6, 1, f),
            burst: 0.5,
            rush: 0.5,
            wide01: 1,
            fade: smooth(0.38, 0.6, f) * dip,
          });
        }
      } else {
        const i = min(floor(shown), sections.length - 2);
        const first = shapes[shapeAt(sections[i], place)];
        const second = shapes[shapeAt(sections[i + 1], place)];
        // Someone who scrolls very fast can get here before a shape is made.
        const a = first ?? second;
        const b = second ?? first;
        if (a && b)
          paint(
            a.buffer,
            b.buffer,
            matrix(a, sections[i]),
            matrix(b, sections[i + 1]),
            {
              mixed: shown - i,
              burst: 0.34,
              rush: 0.25,
              fade: i === 1 ? dip : 1,
            },
          );
      }
      gl.bindVertexArray(null);
      story.style.setProperty(
        "--glow",
        width < 800
          ? "50%"
          : sections[round(shown)].dataset.side === "right"
            ? "26%"
            : "74%",
      );
    }

    function runOrPause() {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        before = performance.now() / 1000;
        frame = requestAnimationFrame(draw);
      }
    }
    pause = runOrPause;
    document.addEventListener("visibilitychange", runOrPause);
    addPlace = async (wanted) => {
      const more = await getValley(wanted, small);
      if (!stopped && !valley.has(wanted)) valley.add(wanted, more);
    };
    if (panel.dataset.place !== place) setPlace(panel.dataset.place as Place);
    runOrPause();
    // The opening is on screen, so there is time for the other shapes.
    loadShapes().catch(fail);
  }
  let pause: (() => void) | undefined;
  let addPlace: ((wanted: Place) => Promise<void>) | undefined;

  function setPlace(wanted: Place) {
    nextPlace = wanted === place ? null : wanted;
    if (nextPlace) addPlace?.(nextPlace).catch(fail);
  }
  function setHour(wanted: number) {
    if (wanted === hour) return;
    const wasBright = isBright(hour);
    hour = wanted;
    stale = true;
    if (skyName(hour) === sky && isBright(hour) === wasBright) return;
    sky = skyName(hour);
    loadShapes().catch(fail);
  }

  const letGo = guideSwipes(sections, () => stops);
  function stop() {
    stopped = true;
    letGo();
    cancelAnimationFrame(frame);
    watchSize.disconnect();
    if (pause) document.removeEventListener("visibilitychange", pause);
    removeEventListener("pointermove", aim);
    root.removeEventListener("pointerleave", leave);
    removeEventListener("click", burst);
    canvas.removeEventListener("webglcontextlost", fail);
    canvas.remove();
    delete panel.dataset.ready;
    delete root.dataset.gate;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  function fail(reason?: unknown) {
    if (stopped) return;
    if (reason instanceof Error) console.error(reason);
    stop();
    onLost();
  }

  addEventListener("pointermove", aim);
  root.addEventListener("pointerleave", leave);
  addEventListener("click", burst);
  canvas.addEventListener("webglcontextlost", fail);
  begin().catch(fail);

  return { stop, setPlace, setHour };
}
