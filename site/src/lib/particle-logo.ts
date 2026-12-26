// Logo 8 made of thousands of points. They fly in, drift apart around the
// pointer, burst on a click or tap, and always find their way back.
//
// This file pulls in three.js, so load it with import() only when it is needed.

import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import {
  LOGO_BALL,
  LOGO_BOX,
  LOGO_LETTERS,
  TAEGEUK_RADIUS,
  TAEGEUK_RED,
  TAEGEUK_TILT,
} from "./logo-shapes";

/** How much of the panel the logo fills. The plain logo's CSS matches this. */
const FILL = { width: 0.72, height: 0.5 };

/** World units per logo unit. */
const SCALE = 2 / 35;
const VIEW_ANGLE = 40;
const VIEW_HEIGHT = 2 * Math.tan((VIEW_ANGLE / 2) * (Math.PI / 180));
/** The plain logo turns once every 9 seconds, so this does too. */
const SPIN_SPEED = (2 * Math.PI) / 9;

const SPRING = 26;
const DAMPING = 4.6;
const PUSH_RADIUS = 0.6;
const PUSH = 70;
const BURST_RADIUS = 1.7;
const BURST = 9;

const VERTEX = `
  attribute vec3 tint;
  uniform float pixels;
  uniform float distance;
  varying vec3 vTint;
  varying float vNear;
  void main() {
    vTint = tint;
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    vNear = clamp(1.25 - (-place.z - distance + 0.4) * 0.28, 0.35, 1.0);
    gl_Position = projectionMatrix * place;
    gl_PointSize = 0.026 * pixels / -place.z;
  }`;

// Round points that fade into the background as they get further away.
const FRAGMENT = `
  varying vec3 vTint;
  varying float vNear;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(vTint * vNear, vNear);
  }`;

type Sampler = () => { x: number; y: number; z: number; tint: number[] };

/** Draws the logo flat, then picks random spots inside it. */
function logoSampler(colours: Record<"ink" | "red" | "blue", string>): Sampler {
  const zoom = 7;
  const canvas = document.createElement("canvas");
  canvas.width = LOGO_BOX.width * zoom;
  canvas.height = LOGO_BOX.height * zoom;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  ctx.scale(zoom, zoom);
  ctx.translate(-LOGO_BOX.x, -LOGO_BOX.y);
  ctx.fillStyle = colours.ink;
  ctx.fill(new Path2D(LOGO_LETTERS));
  ctx.translate(LOGO_BALL.x, LOGO_BALL.y);
  ctx.scale(LOGO_BALL.scale, LOGO_BALL.scale);
  ctx.rotate((TAEGEUK_TILT * Math.PI) / 180);
  ctx.fillStyle = colours.blue;
  ctx.beginPath();
  ctx.arc(0, 0, TAEGEUK_RADIUS, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = colours.red;
  ctx.fill(new Path2D(TAEGEUK_RED));

  const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const filled: number[] = [];
  for (let i = 0; i < data.length / 4; i++) {
    if (data[i * 4 + 3] > 128) filled.push(i);
  }

  return () => {
    const spot = filled[Math.floor(Math.random() * filled.length)];
    const column = (spot % width) + Math.random();
    const row = Math.floor(spot / width) + Math.random();
    const x = (column / zoom - LOGO_BOX.width / 2) * SCALE;
    const y = (LOGO_BOX.height / 2 - row / zoom) * SCALE;
    // The taegeuk bulges out like a ball. The letters are a thin slab.
    const bulge = BALL.radius ** 2 - (x - BALL.x) ** 2 - (y - BALL.y) ** 2;
    return {
      x,
      y,
      z: (bulge > 0 ? Math.sqrt(bulge) * 0.8 : 0) + (Math.random() - 0.5) * 0.16,
      tint: [...data.slice(spot * 4, spot * 4 + 3)].map((value) => value / 255),
    };
  };
}

/** The taegeuk's place in the 3D scene. */
const BALL = {
  x: (LOGO_BALL.x - LOGO_BOX.x - LOGO_BOX.width / 2) * SCALE,
  y: (LOGO_BOX.height / 2 - (LOGO_BALL.y - LOGO_BOX.y)) * SCALE,
  radius: TAEGEUK_RADIUS * LOGO_BALL.scale * SCALE,
};

/**
 * Puts the particle logo inside `panel` and returns a function that removes it.
 * `onLost` runs if the browser takes the 3D canvas away. Throws if the browser
 * can't draw in 3D.
 */
export function startParticleLogo(panel: HTMLElement, onLost: () => void) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setClearColor(0x000000, 0);

  const count = window.matchMedia("(max-width: 699px)").matches ? 7000 : 14000;
  const style = getComputedStyle(panel);
  const sample = logoSampler({
    ink: style.getPropertyValue("--logo-ink"),
    red: style.getPropertyValue("--logo-red"),
    blue: style.getPropertyValue("--logo-blue"),
  });

  const position = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const home = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const spinning: { at: number; radius: number; angle: number }[] = [];
  const direction = new Vector3();

  for (let i = 0; i < count; i++) {
    const at = i * 3;
    const spot = sample();
    home.set([spot.x, spot.y, spot.z], at);
    tint.set(spot.tint, at);
    direction.randomDirection().multiplyScalar(3 + Math.random() * 2);
    direction.toArray(position, at);

    const dx = spot.x - BALL.x;
    const dy = spot.y - BALL.y;
    const radius = Math.hypot(dx, dy);
    if (radius < BALL.radius) {
      spinning.push({ at, radius, angle: Math.atan2(dy, dx) });
    }
  }

  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(position, 3);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("tint", new BufferAttribute(tint, 3));
  const material = new ShaderMaterial({
    uniforms: { pixels: { value: 1 }, distance: { value: 1 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    premultipliedAlpha: true,
    transparent: true,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const scene = new Scene().add(points);
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.1, 50);

  function resize() {
    const width = panel.clientWidth;
    const height = panel.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z =
      Math.max(
        (LOGO_BOX.width * SCALE) / FILL.width / camera.aspect,
        (LOGO_BOX.height * SCALE) / FILL.height,
      ) / VIEW_HEIGHT;
    camera.updateProjectionMatrix();
    material.uniforms.distance.value = camera.position.z;
    material.uniforms.pixels.value = canvas.height / VIEW_HEIGHT;
    if (!frame) renderer.render(scene, camera);
  }

  // The pointer is a line going into the scene. Points near it move away.
  const pointer = new Vector2();
  const raycaster = new Raycaster();
  const inverse = new Matrix4();
  const from = new Vector3();
  const along = new Vector3();
  let touching = false;
  let burst = false;

  function aim(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    touching = true;
  }
  function release(event: PointerEvent) {
    if (event.type !== "pointerup" || event.pointerType !== "mouse") {
      touching = false;
    }
  }
  function press(event: PointerEvent) {
    aim(event);
    burst = true;
  }

  let frame = 0;
  let previous = 0;
  let time = 0;

  function move(step: number) {
    points.rotation.y = Math.sin(time * 0.5) * 0.42;
    points.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    inverse.copy(points.matrixWorld).invert();
    from.copy(raycaster.ray.origin).applyMatrix4(inverse);
    along.copy(raycaster.ray.direction).transformDirection(inverse);

    // Counterclockwise, like the plain logo.
    for (const { at, radius, angle } of spinning) {
      home[at] = BALL.x + Math.cos(angle + time * SPIN_SPEED) * radius;
      home[at + 1] = BALL.y + Math.sin(angle + time * SPIN_SPEED) * radius;
    }

    const slow = Math.exp(-DAMPING * step);
    for (let at = 0; at < position.length; at += 3) {
      const x = position[at];
      const y = position[at + 1];
      const z = position[at + 2];
      let pullX = (home[at] - x) * SPRING;
      let pullY = (home[at + 1] - y) * SPRING;
      let pullZ = (home[at + 2] - z) * SPRING;

      if (touching || burst) {
        // The shortest way from the pointer's line to this point.
        const px = x - from.x;
        const py = y - from.y;
        const pz = z - from.z;
        const t = px * along.x + py * along.y + pz * along.z;
        const awayX = px - along.x * t;
        const awayY = py - along.y * t;
        const awayZ = pz - along.z * t;
        const gap = awayX * awayX + awayY * awayY + awayZ * awayZ;

        if (touching && gap < PUSH_RADIUS ** 2) {
          const force =
            ((1 - gap / PUSH_RADIUS ** 2) * PUSH) / (Math.sqrt(gap) + 0.06);
          // Sideways as well as outwards, so they swirl.
          pullX += (awayX - awayY * 0.6) * force;
          pullY += (awayY + awayX * 0.6) * force;
          pullZ += awayZ * force + (Math.random() - 0.5) * 26;
        }
        if (burst && gap < BURST_RADIUS ** 2) {
          const force = BURST / (0.4 + gap);
          velocity[at] += awayX * force;
          velocity[at + 1] += awayY * force;
          velocity[at + 2] += (Math.random() - 0.35) * force * 1.4;
        }
      }

      velocity[at] = (velocity[at] + pullX * step) * slow;
      velocity[at + 1] = (velocity[at + 1] + pullY * step) * slow;
      velocity[at + 2] = (velocity[at + 2] + pullZ * step) * slow;
      position[at] = x + velocity[at] * step;
      position[at + 1] = y + velocity[at + 1] * step;
      position[at + 2] = z + velocity[at + 2] * step;
    }
    burst = false;
    positions.needsUpdate = true;
  }

  function draw(now: number) {
    // A long gap (a slow phone, or a tab coming back) must not fling them.
    const step = Math.min(0.033, (now - previous) / 1000);
    previous = now;
    time += step;
    move(step);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }

  // It only runs while someone can see it.
  let onScreen = false;
  function runOrPause() {
    const run = onScreen && !document.hidden;
    if (run && !frame) {
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  const watchScreen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    runOrPause();
  });
  const watchSize = new ResizeObserver(resize);

  function stop() {
    cancelAnimationFrame(frame);
    watchScreen.disconnect();
    watchSize.disconnect();
    document.removeEventListener("visibilitychange", runOrPause);
    canvas.removeEventListener("webglcontextlost", lose);
    canvas.remove();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function lose() {
    stop();
    onLost();
  }

  canvas.addEventListener("pointermove", aim);
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointerleave", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("webglcontextlost", lose);
  document.addEventListener("visibilitychange", runOrPause);
  panel.append(canvas);
  resize();
  watchSize.observe(panel);
  watchScreen.observe(panel);

  return stop;
}
