// Draws the opening: a valley in Korea or Canada under the visitor's own sky.
// It draws into a picture first, so the last step can soften the edges and
// dissolve it. It can also turn that picture into triangles.

import { skyAt } from "../sky";
import { upload, type Program } from "./gl";
import { clamp, smooth, toRgb, type Vec3 } from "./maths";
import { STRIDE } from "./shapes";
import {
  GRAIN_SIZE,
  type Mesh,
  type Place,
  type ValleyParts,
} from "./valley-build";
import type { PROGRAMS } from "./valley-shaders";

type Name = keyof typeof PROGRAMS;
/** Something ready to draw. `each` is the corners of one copy, if it has copies. */
type Thing = {
  name: Name;
  vao: WebGLVertexArrayObject;
  how: number;
  count: number;
  faces?: boolean;
  each?: number;
};
type Things = Record<
  "house" | "land" | "trees" | "grass" | "mist" | "specks",
  Thing
>;

export type View = {
  place: Place;
  hour: number;
  time: number;
  still: boolean;
  /** From 0, the whole valley, to 1, in front of the house. */ push: number;
  lookX: number;
  lookY: number;
  /** The canvas, in real pixels. */ width: number;
  height: number;
};

export type Finish = {
  /** Fewer pixels than this, to stay fast. */ limit: number;
  melt: number;
  open: number;
  dip: number;
  /** Where the words are, from 0 at the bottom to 1. */ shadeAt: number;
  wideShade: number;
};

const { sin, cos, sqrt, floor, hypot, min, max, random } = Math;

/** How much the camera zooms in: a 35 degree view. */
export const ZOOM = 1 / Math.tan((17.5 * Math.PI) / 180);

function light(hour: number, aspect: number) {
  const { top, bottom, land, dark } = skyAt(hour);
  // The sun rises and sets behind the ridges and is above the frame in between,
  // so it never sits behind the words. The moon stays on the right.
  const day = hour > 5.6 && hour < 19.4;
  const k = (hour - 12.5) / 6.9;
  const narrow = min(1, aspect / 1.6);
  const [x, y, z]: Vec3 = day
    ? [k * 0.3 * narrow, 0.66 - 0.69 * Math.abs(k) ** 1.5, -1]
    : [0.27 * narrow, 0.165, -1];
  const far = hypot(x, y, z);
  const warm = smooth(0.45, 0.95, Math.abs(k));
  const strength = 1.15 - 0.55 * dark;
  const beam: Vec3 = day
    ? [
        strength,
        (0.97 - 0.35 * warm) * strength,
        (0.9 - 0.52 * warm) * strength,
      ]
    : [0.3, 0.4, 0.64];
  return {
    top: toRgb(top),
    low: toRgb(bottom),
    land: toRgb(land),
    dark,
    sun: [x / far, y / far, z / far],
    light: beam,
    day: day ? 1 : 0,
  };
}

export function camera(push: number, aspect: number, lookX = 0, lookY = 0) {
  const tall = aspect < 1;
  const far = tall ? 15.5 : aspect < 1.35 ? 11 : 9.6;
  const high = tall ? 2 : 1.45;
  const turn = 1 - push * 0.6;
  const x = lookX * 0.4 * turn;
  const y = high + (0.28 - high) * push + lookY * 0.16 * turn;
  const z = far + (4.3 - far) * push;
  const pitch = -0.055 * (1 - push) - (tall ? 0.012 : 0);
  const yaw = lookX * 0.028;
  const cp = cos(pitch);
  const sp = sin(pitch);
  const cy = cos(yaw);
  const sy = sin(yaw);
  // The camera's right, up and back directions.
  const axes: Vec3[] = [
    [cy, 0, sy],
    [-sy * sp, cp, cy * sp],
    [-sy * cp, -sp, cy * cp],
  ];
  const [r, u, b] = axes;
  const shift = axes.map((axis) => -(axis[0] * x + axis[1] * y + axis[2] * z));
  return {
    eye: [x, y, z],
    axes,
    view: new Float32Array([
      r[0],
      u[0],
      b[0],
      0,
      r[1],
      u[1],
      b[1],
      0,
      r[2],
      u[2],
      b[2],
      0,
      shift[0],
      shift[1],
      shift[2],
      1,
    ]),
    lens: [ZOOM / aspect, ZOOM],
  };
}

export function createValley(
  gl: WebGL2RenderingContext,
  programs: Record<Name, Program>,
  art: { grain: Uint8Array<ArrayBuffer>; trees: ImageData },
) {
  const blank = gl.createVertexArray();
  const places = new Map<Place, Things>();

  function texture(
    width: number,
    height: number,
    pixels: ArrayBufferView | null,
  ) {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    return made;
  }
  const grain = texture(GRAIN_SIZE, GRAIN_SIZE, art.grain);
  const leaves = texture(art.trees.width, art.trees.height, art.trees.data);

  /** Tells the graphics card which numbers go to which shader input. */
  function thing(
    name: Name,
    data: Float32Array<ArrayBuffer> | Mesh,
    layout: [string, number][],
    how: number,
    each?: number,
  ): Thing {
    const vao = gl.createVertexArray();
    const stride = layout.reduce((sum, [, size]) => sum + size, 0);
    const mesh = "faces" in data ? data : undefined;
    const points = mesh ? mesh.points : (data as Float32Array<ArrayBuffer>);
    gl.bindVertexArray(vao);
    upload(gl, points);
    let from = 0;
    for (const [input, size] of layout) {
      const at = programs[name].attribute(input);
      if (at >= 0) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, from * 4);
        if (each) gl.vertexAttribDivisor(at, 1);
      }
      from += size;
    }
    if (mesh) upload(gl, mesh.faces, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return {
      name,
      vao,
      how,
      each,
      faces: !!mesh,
      count: mesh ? mesh.faces.length : points.length / stride,
    };
  }

  function add(place: Place, parts: ValleyParts) {
    const plant: [string, number][] = [
      ["pos", 3],
      ["tall", 1],
      ["kind", 1],
      ["shade", 1],
    ];
    places.set(place, {
      house: thing(
        "house",
        parts.house,
        [
          ["pos", 3],
          ["norm", 3],
          ["skin", 3],
        ],
        gl.TRIANGLES,
      ),
      land: thing(
        "land",
        parts.land,
        [
          ["pos", 3],
          ["norm", 3],
        ],
        gl.TRIANGLES,
      ),
      trees: thing("tree", parts.trees, plant, gl.TRIANGLE_STRIP, 4),
      grass: thing("blade", parts.grass, plant, gl.TRIANGLE_STRIP, 5),
      mist: thing(
        "mist",
        parts.mist,
        [
          ["pos", 3],
          ["box", 3],
        ],
        gl.TRIANGLE_STRIP,
        4,
      ),
      specks: thing("speck", parts.specks, [["dot4", 4]], gl.POINTS),
    });
  }

  type Target = {
    width: number;
    height: number;
    drawn: WebGLFramebuffer;
    smooth: WebGLFramebuffer;
    picture: WebGLTexture;
    buffers: WebGLRenderbuffer[];
  };
  let target: Target | undefined;

  /** The picture to draw into, with smooth edges. */
  function getTarget(width: number, height: number): Target {
    if (target?.width === width && target.height === height) return target;
    if (target) {
      gl.deleteFramebuffer(target.drawn);
      gl.deleteFramebuffer(target.smooth);
      gl.deleteTexture(target.picture);
      for (const buffer of target.buffers) gl.deleteRenderbuffer(buffer);
    }
    const samples = min(4, gl.getParameter(gl.MAX_SAMPLES));
    const drawn = gl.createFramebuffer();
    const smoothed = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn);
    const buffers = [
      [gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ].map(([format, slot]) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        samples,
        format,
        width,
        height,
      );
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
      return buffer;
    });
    const picture = texture(width, height, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smoothed);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      picture,
      0,
    );
    target = { width, height, drawn, smooth: smoothed, picture, buffers };
    return target;
  }

  /** Draws the valley. With `distances`, how far away things are instead. */
  function drawWorld(
    view: View,
    eye: ReturnType<typeof camera>,
    height: number,
    distances: boolean,
  ) {
    const sky = light(view.hour, view.width / view.height);
    const things = places.get(view.place);
    if (!things) return sky;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, leaves);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grain);

    function prepare(name: Name) {
      const { program, uniform } = programs[name];
      gl.useProgram(program);
      gl.uniformMatrix4fv(uniform("V"), false, eye.view);
      gl.uniform2fv(uniform("lens"), eye.lens);
      gl.uniform3fv(uniform("eye"), eye.eye);
      const colours = {
        sun: sky.sun,
        light: sky.light,
        skyTop: sky.top,
        skyLow: sky.low,
        landCol: sky.land,
      };
      for (const [key, value] of Object.entries(colours))
        gl.uniform3fv(uniform(key), value);
      const numbers = {
        dark: sky.dark,
        day: sky.day,
        time: view.time + 40,
        snow: view.place === "ca" ? 1 : 0,
        pack: distances ? 1 : 0,
        sway: view.still ? 0 : 1,
        px: height * 0.5,
      };
      for (const [key, value] of Object.entries(numbers))
        gl.uniform1f(uniform(key), value);
      gl.uniform1i(uniform("grain"), 0);
      gl.uniform1i(uniform("leaves"), 1);
    }
    function draw({ name, vao, how, count, faces, each }: Thing) {
      prepare(name);
      gl.bindVertexArray(vao);
      if (faces) gl.drawElements(how, count, gl.UNSIGNED_INT, 0);
      else if (each) gl.drawArraysInstanced(how, 0, each, count);
      else gl.drawArrays(how, 0, count);
    }

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    // Nearest first, so hidden parts are skipped.
    draw(things.house);
    draw(things.grass);
    draw(things.land);
    if (!distances) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    draw(things.trees);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    prepare("sky");
    gl.bindVertexArray(blank);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (!distances) {
      gl.depthMask(false);
      draw(things.mist);
      draw(things.specks);
      gl.depthMask(true);
    }
    gl.disable(gl.DEPTH_TEST);
    return sky;
  }

  function draw(view: View, { limit, ...finish }: Finish) {
    const k = min(1, sqrt(limit / (view.width * view.height)));
    const width = floor(view.width * k);
    const height = floor(view.height * k);
    const { drawn, smooth: smoothed, picture } = getTarget(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn);
    gl.viewport(0, 0, width, height);
    const sky = drawWorld(
      view,
      camera(view.push, view.width / view.height, view.lookX, view.lookY),
      height,
      false,
    );
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawn);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, smoothed);
    gl.blitFramebuffer(
      0,
      0,
      width,
      height,
      0,
      0,
      width,
      height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, view.width, view.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grain);
    const { program, uniform } = programs.show;
    gl.useProgram(program);
    gl.uniform1i(uniform("grain"), 0);
    gl.uniform1i(uniform("picture"), 1);
    gl.uniform2f(uniform("size"), width, height);
    gl.uniform1f(uniform("dark"), sky.dark);
    for (const [key, value] of Object.entries(finish))
      gl.uniform1f(uniform(key), value);
    gl.bindVertexArray(blank);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  /**
   * Turns the picture into `count` triangles that sit exactly where the things in
   * it are, so it can break apart in 3D. `dot` is their size and `tall` the
   * height of the window, both in CSS pixels.
   */
  function toTriangles(view: View, count: number, dot: number, tall: number) {
    const aspect = view.width / view.height;
    const width = aspect > 1 ? 480 : 270;
    const height = Math.round(width / aspect);
    const eye = camera(view.push, aspect);
    const frame = gl.createFramebuffer();
    const picture = gl.createTexture();
    const depth = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(
      gl.RENDERBUFFER,
      gl.DEPTH_COMPONENT24,
      width,
      height,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      picture,
      0,
    );
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.RENDERBUFFER,
      depth,
    );
    gl.viewport(0, 0, width, height);
    const [colours, distances] = [false, true].map((far) => {
      drawWorld(view, eye, height, far);
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(picture);
    gl.deleteRenderbuffer(depth);
    gl.viewport(0, 0, view.width, view.height);

    const columns = Math.ceil(sqrt(count * aspect));
    const rows = Math.ceil(count / columns);
    const size = ((dot / tall) * 2) / (0.064 * ZOOM);
    const shaky = () => 0.5 + (random() - 0.5) * 0.9;
    const spots = Array.from({ length: count }, (_, i) => ({
      u: clamp(((i % columns) + shaky()) / columns, 0, 0.999),
      v: clamp((floor(i / columns) + shaky()) / rows, 0, 0.999),
    }));
    // From left to right, like the shapes, so each one has a short way to go.
    spots.sort((a, b) => a.u - b.u);
    const triangles = new Float32Array(count * STRIDE);
    for (const [i, { u, v }] of spots.entries()) {
      const at = (floor(v * height) * width + floor(u * width)) * 4;
      const far = ((distances[at] + distances[at + 1] / 255) / 255) * 300;
      const x = (u * 2 - 1) / eye.lens[0];
      const y = (v * 2 - 1) / eye.lens[1];
      const k = far / hypot(x, y, 1);
      const [r, up, b] = eye.axes;
      const place = (j: number) =>
        (r[j] * x + up[j] * y - b[j]) * k + eye.eye[j];
      const colour = [
        colours[at] / 255,
        colours[at + 1] / 255,
        colours[at + 2] / 255,
      ];
      const brightest = max(...colour);
      const shine = (0.28 + brightest * 0.8) / max(brightest, 0.02);
      triangles.set(
        [
          place(0),
          place(1),
          place(2),
          size * k,
          0,
          0,
          0,
          1,
          ...colour.map((c) => min(0.94, c * shine)),
        ],
        i * STRIDE,
      );
    }
    return triangles;
  }

  return { add, has: (place: Place) => places.has(place), draw, toTriangles };
}
