// The shared half of every 3D piece: a canvas that fits its panel, runs only
// while someone can see it, and cleans up after itself.
//
// This file pulls in three.js, so load it with import() only when it is needed.

import {
  LinearSRGBColorSpace,
  Material,
  Mesh,
  Points,
  WebGLRenderer,
  type Camera,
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

/**
 * Puts a 3D canvas inside `panel`. `onLost` runs if the browser takes the
 * canvas away. Throws if the browser can't draw in 3D.
 */
export function createStage(panel: HTMLElement, view: View, onLost: () => void) {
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

  let frame = 0;
  let previous = 0;
  let onScreen = false;
  let resting = false;

  function draw(now: number) {
    // A long gap (a slow phone, or a tab coming back) must not cause a jump.
    const step = Math.min(0.033, Math.max(0, (now - previous) / 1000));
    previous = now;
    resting = !view.update(step);
    renderer.render(scene, camera);
    frame = resting ? 0 : requestAnimationFrame(draw);
  }

  function runOrPause() {
    const run = onScreen && !document.hidden && !resting;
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

  const watchScreen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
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
    renderer.render(scene, camera);
    wake();
  });

  function stop() {
    cancelAnimationFrame(frame);
    watchScreen.disconnect();
    watchSize.disconnect();
    document.removeEventListener("visibilitychange", runOrPause);
    canvas.removeEventListener("webglcontextlost", lose);
    canvas.remove();
    scene.traverse((item) => {
      if (!(item instanceof Mesh || item instanceof Points)) return;
      item.geometry.dispose();
      if (item.material instanceof Material) item.material.dispose();
    });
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

  return { canvas, wake, stop };
}
