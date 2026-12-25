// The cursor trail over the hero: trigrams on a grid in Korea, snow in Canada.
// It draws only while something is fading, so it costs nothing at rest.

export type TrailKind = "trigrams" | "snow";

type Point = { x: number; y: number };
type Flake = Point & {
  driftX: number;
  driftY: number;
  size: number;
  fade: number;
  sway: number;
  life: number;
};
type Cell = Point & { trigram: number; colour: number; life: number };

// 건, 곤, 감, 리. true is a whole bar, false is a broken one.
const TRIGRAMS = [
  [true, true, true],
  [false, false, false],
  [false, true, false],
  [true, false, true],
];
const TRIGRAM_COLOURS = ["#cd2e3a", "#4a90e8", "#ffffff"];
const CELL = 16;
/** A longer jump than this means the mouse left and came back. */
const MAX_JUMP = 300;
const FRAME = 1000 / 60;

/** Starts a trail on the canvas and returns a function that removes it. */
export function startTrail(canvas: HTMLCanvasElement, kind: TrailKind) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const ctx = context;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cells = new Map<string, Cell>();
  let flakes: Flake[] = [];
  let last: Point | null = null;
  let width = 0;
  let height = 0;
  let frame = 0;
  let previousTime = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    flakes = [];
    cells.clear();
    last = null;
    ctx.clearRect(0, 0, width, height);
  }

  function addSnow(from: Point, to: Point, distance: number) {
    const count = Math.min(4, 0.5 + distance / 16);
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      flakes.push({
        x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 12,
        y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 12,
        driftX: (Math.random() - 0.5) * 0.5,
        driftY: 0.3 + Math.random() * 0.7,
        size: 0.8 + Math.random() * 2,
        fade: 0.012 + Math.random() * 0.012,
        sway: Math.random() * 6,
        life: 1,
      });
    }
  }

  function addTrigrams(from: Point, to: Point, distance: number) {
    const steps = Math.max(1, Math.ceil(distance / 8));
    for (let i = 0; i <= steps; i++) {
      const column = Math.floor((from.x + ((to.x - from.x) * i) / steps) / CELL);
      const row = Math.floor((from.y + ((to.y - from.y) * i) / steps) / CELL);
      const key = `${column},${row}`;
      const existing = cells.get(key);
      if (existing) {
        existing.life = Math.max(existing.life, 0.9);
        continue;
      }
      cells.set(key, {
        x: column * CELL,
        y: row * CELL,
        // The same square always shows the same trigram and colour.
        trigram: (column * 7 + row * 13) % TRIGRAMS.length,
        colour: (column * 5 + row * 3) % TRIGRAM_COLOURS.length,
        life: 1,
      });
    }
  }

  function drawSnow(step: number) {
    ctx.fillStyle = "#ffffff";
    flakes = flakes.filter((flake) => {
      flake.life -= flake.fade * step;
      flake.sway += 0.04 * step;
      flake.x += (flake.driftX + Math.sin(flake.sway) * 0.35) * step;
      flake.y += flake.driftY * step;
      if (flake.life <= 0 || flake.y > height + 9) return false;
      ctx.globalAlpha = flake.life * 0.95;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });
  }

  function drawTrigrams(step: number) {
    const barWidth = CELL - 4;
    const half = barWidth / 2 - 1;
    for (const [key, cell] of cells) {
      cell.life -= 0.028 * step;
      if (cell.life <= 0) {
        cells.delete(key);
        continue;
      }
      ctx.globalAlpha = Math.min(1, cell.life * 1.5);
      ctx.fillStyle = TRIGRAM_COLOURS[cell.colour];
      TRIGRAMS[cell.trigram].forEach((whole, i) => {
        const x = cell.x + 2;
        const y = cell.y + 2.5 + i * 4.3;
        if (whole) {
          ctx.fillRect(x, y, barWidth, 2.8);
        } else {
          ctx.fillRect(x, y, half, 2.8);
          ctx.fillRect(x + half + 2, y, half, 2.8);
        }
      });
    }
  }

  function tick(time: number) {
    // Measured in 60ths of a second, so it fades at the same speed on every screen.
    const step = Math.min(3, (time - previousTime) / FRAME);
    previousTime = time;
    ctx.clearRect(0, 0, width, height);
    if (kind === "snow") drawSnow(step);
    else drawTrigrams(step);
    ctx.globalAlpha = 1;
    frame = flakes.length || cells.size ? requestAnimationFrame(tick) : 0;
  }

  function onMove(event: PointerEvent) {
    if (calm.matches || event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    if (point.y < 0 || point.y > height) {
      last = null;
      return;
    }
    if (last && Math.hypot(point.x - last.x, point.y - last.y) > MAX_JUMP) {
      last = null;
    }
    const from = last ?? point;
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    if (kind === "snow") addSnow(from, point, distance);
    else addTrigrams(from, point, distance);
    last = point;
    if (!frame) {
      previousTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  const onHide = () => {
    if (document.hidden) clear();
  };
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) clear();
  });

  resize();
  sizes.observe(canvas);
  visibility.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onHide);

  return () => {
    clear();
    sizes.disconnect();
    visibility.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onHide);
  };
}
