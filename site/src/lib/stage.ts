// The shared half of every 3D piece: a canvas that fits its panel, runs only
// while someone can see it, and cleans up after itself.
//
// This file pulls in three.js, so load it with import() only when it is needed.

import {
  InstancedMesh,
  Line,
  LinearSRGBColorSpace,
  Material,
  Mesh,
  Points,
  Sprite,
  Texture,
  WebGLRenderer,
  type Camera,
  type Object3D,
  type Scene,
} from "three";

type View = {
  scene: Scene;
  camera: Camera;
  antialias: boolean;
  /** Runs when the panel changes size. `pixelHeight` counts real screen pixels. */
  resize: (width: number, height: number, pixelHeight: number) => void;
  /** Moves things along by `step` seconds. Return false once nothing moves. */
  update: (step: number) => boolean;
};

function freeMaterial(material: Material) {
  if ("map" in material && material.map instanceof Texture) {
    material.map.dispose();
  }
  material.dispose();
}

/** Frees the memory of everything inside `parent`. */
export function clear(parent: Object3D) {
  parent.traverse((item) => {
    const drawn =
      item instanceof Mesh || item instanceof Points || item instanceof Line;
    if (drawn) item.geometry.dispose();
    if (drawn || item instanceof Sprite) {
      [item.material].flat().forEach(freeMaterial);
    }
    if (item instanceof InstancedMesh) item.dispose();
  });
}

/**
 * Puts a 3D canvas inside `panel`. `onLost` runs if the browser takes the
 * canvas away. Throws if the browser can't draw in 3D.
 */
export function createStage(
  panel: HTMLElement,
  view: View,
  onLost: () => void,
) {
  const { scene, camera } = view;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: view.antialias,
  });
  // Shows colours exactly as they are written in the code.
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  // Checking for mistakes is slow, and only useful while writing the code.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV === "development";

  let frame = 0;
  let previous = 0;
  let onScreen = false;
  let resting = false;
  /** False until the graphics card has prepared everything in the scene. */
  let ready = false;
  let stopped = false;

  function draw(now: number) {
    // A long gap (a slow phone, or a tab coming back) must not cause a jump.
    const step = Math.min(0.033, Math.max(0, (now - previous) / 1000));
    previous = now;
    resting = !view.update(step);
    renderer.render(scene, camera);
    frame = resting ? 0 : requestAnimationFrame(draw);
  }

  function runOrPause() {
    const run = ready && onScreen && !document.hidden && !resting;
    if (run && !frame) {
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  /** Call this when something should move again after `update` returned false. */
  function wake() {
    resting = false;
    runOrPause();
  }

  const watchScreen = new IntersectionObserver((entries) => {
    // Several can arrive together. The last one is the newest.
    onScreen = entries[entries.length - 1].isIntersecting;
    runOrPause();
  });
  const watchSize = new ResizeObserver(() => {
    const width = panel.clientWidth;
    const height = panel.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    view.resize(width, height, canvas.height);
    // Changing the size clears the canvas, so draw again right away.
    if (ready) renderer.render(scene, camera);
    wake();
  });

  function stop() {
    stopped = true;
    cancelAnimationFrame(frame);
    watchScreen.disconnect();
    watchSize.disconnect();
    document.removeEventListener("visibilitychange", runOrPause);
    canvas.removeEventListener("webglcontextlost", lose);
    canvas.remove();
    clear(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function lose() {
    stop();
    onLost();
  }

  canvas.addEventListener("webglcontextlost", lose);
  document.addEventListener("visibilitychange", runOrPause);
  panel.append(canvas);
  watchSize.observe(panel);
  watchScreen.observe(panel);
  // In the background, so the page doesn't freeze while it happens.
  renderer.compileAsync(scene, camera).then(() => {
    if (stopped) return;
    ready = true;
    runOrPause();
  });

  return { canvas, wake, stop };
}
