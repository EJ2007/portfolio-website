// A year of goals on Circuit Gilles Villeneuve, at night. One lap is one year,
// a flag marks each goal, and a car sits at today's date. Visitors can turn the
// island around, or ride a whole lap behind the car.
//
// This file pulls in three.js, so load it with import() only when it is needed.

import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";
import {
  directions,
  edgePoint,
  HALF_ROAD,
  kerbs,
  LAP_LENGTH,
  lapPace,
  middle,
  monthLines,
  PIECES,
  startLine,
  surface,
  wholeLap,
} from "./circuit";
import {
  buildIsland,
  buildLamps,
  colour,
  glowPicture,
  matte,
  SKY,
} from "./island";
import { buildCar, buildStartLights, CAR_LENGTH } from "./race-car";
import { clear, createStage } from "./stage";

export type Lap = {
  year: number;
  /** How far around the lap the car is, from 0 to 1. */
  car: number;
  flags: { place: number; done: boolean }[];
  /** Twelve short month names. */
  months: string[];
};

/** What the car is passing on a ride: the month, and the goals at the next flag. */
export type Ride = { month: number; goals: number[] };

/** Where the camera looks from: which side, and how steeply, in radians. */
const VIEWS = {
  wide: { around: 1.06, down: 0.6 },
  tall: { around: 0.1, down: 0.92 },
};
const VIEW_ANGLE = 26;
const RIDE_ANGLE = 64;

const SETTLE_SECONDS = 2.4;
const DRIVE_SECONDS = 2.8;
const RIDE = {
  /** The camera flies down to the start, then the lights go out. */
  arrive: 2,
  lightsOut: 3,
  lap: 34,
  /** A look at the finish line, then the camera flies back up. */
  finish: 0.7,
  leave: 2,
  carScale: 0.36,
  flagScale: 0.5,
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const blend = (from: number, to: number, part: number) =>
  from + (to - from) * part;

// ---- Flags and month names ----

const POLE = 0.95;
const CLOTH = { wide: 0.6, high: 0.4 };

/** The size of a month name's picture, and of the text in it. */
const LABEL_PICTURE = { wide: 192, high: 128, text: 110 };
/** Where in its month a name can go, and on which side of the road. */
const LABEL_SPOTS = [-1, 1].flatMap((side) =>
  [0.5, 0.35, 0.65, 0.2, 0.8].map((part) => ({ part, side })),
);

/** A canvas picture with one short piece of text in the middle. */
function textPicture(
  text: string,
  font: string,
  colours: { ink: string; fill?: string; outline?: string },
): CanvasTexture {
  const { ink, fill, outline } = colours;
  const canvas = document.createElement("canvas");
  canvas.width = LABEL_PICTURE.wide;
  canvas.height = LABEL_PICTURE.high;
  const pen = canvas.getContext("2d");
  if (pen) {
    if (fill) {
      pen.fillStyle = fill;
      pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    pen.font = `600 ${fill ? 84 : 78}px ${font}`;
    pen.textAlign = "center";
    // The flag's notch is on the right, so its number sits a bit to the left.
    const x = fill ? 78 : 96;
    if (outline) {
      pen.strokeStyle = outline;
      pen.lineWidth = 22;
      pen.lineJoin = "round";
      pen.strokeText(text, x, 93, LABEL_PICTURE.wide - 24);
    }
    pen.fillStyle = ink;
    pen.fillText(text, x, 93, LABEL_PICTURE.wide - 24);
  }
  return new CanvasTexture(canvas);
}

/** The cloth of a flag, one unit wide and high, with a notch cut out. */
function clothShape() {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1, 0);
  shape.lineTo(0.78, 0.5);
  shape.lineTo(1, 1);
  shape.lineTo(0, 1);
  return new ShapeGeometry(shape);
}

// ---- Boxes on the panel, in pixels, for finding room ----

type Spot = { x: number; y: number };
type Box = { left: number; right: number; top: number; bottom: number };

const boxAround = (x: number, y: number, wide: number, high: number): Box => ({
  left: x - wide / 2,
  right: x + wide / 2,
  top: y - high / 2,
  bottom: y + high / 2,
});

const isInside = (box: Box, x: number, y: number) =>
  x > box.left && x < box.right && y > box.top && y < box.bottom;

/** How many pixels two boxes share. */
function overlap(a: Box, b: Box): number {
  const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return wide > 0 && high > 0 ? wide * high : 0;
}

/**
 * Puts the circuit inside `panel`. See createStage for `onLost`. `onRide` hears
 * what a ride is passing, and null when it is over.
 */
export function startTrack(
  panel: HTMLElement,
  onLost: () => void,
  onRide: (ride: Ride | null) => void,
) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const css = (name: string) =>
    getComputedStyle(panel).getPropertyValue(name).trim();
  const pixels = (name: string) => Number.parseFloat(css(name)) || 0;
  const RED = css("--red-on-dark");
  const BLUE = css("--blue");

  const scene = new Scene();
  const fog = new Fog(colour(SKY.low), 1, 100);
  scene.fog = fog;
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 1, 260);
  scene.add(new HemisphereLight("#ffffff", "#5b6f9f", Math.PI * 0.72));
  const moon = new DirectionalLight("#dfe9ff", Math.PI * 0.45);
  moon.position.set(-4, 7, 6);
  scene.add(moon);

  const glow = glowPicture();
  const lines = matte("#ffffff");
  const kerb = kerbs();
  const line = (right: number) =>
    wholeLap(
      { right: right - 0.006, up: 0.005 },
      { right: right + 0.006, up: 0.005 },
    );
  // The part of the lap that is already behind the car, and its glow.
  const driven = [
    new Mesh(
      wholeLap({ right: -0.02, up: 0.007 }, { right: 0.02, up: 0.007 }),
      new MeshBasicMaterial({ color: colour("#ff4452"), side: DoubleSide }),
    ),
    new Mesh(
      wholeLap({ right: -0.075, up: 0.006 }, { right: 0.075, up: 0.006 }),
      new MeshBasicMaterial({
        color: colour("#ff2b3c"),
        side: DoubleSide,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  ];
  const wall = (right: number, up: number, from = 0, to = 1) =>
    surface([{ from, to, a: { right, up: -0.02 }, b: { right, up } }]);
  const walls = matte("#7f95c2");
  const lamps = buildLamps(glow);
  scene.add(
    buildIsland(glow),
    lamps,
    new Mesh(
      wholeLap({ right: -HALF_ROAD - 0.03 }, { right: HALF_ROAD + 0.03 }),
      matte("#111a33"),
    ),
    new Mesh(wall(-HALF_ROAD - 0.032, 0.022), walls),
    new Mesh(wall(HALF_ROAD + 0.032, 0.022), walls),
    // The Wall of Champions, on the way out of the last chicane.
    new Mesh(wall(-HALF_ROAD - 0.03, 0.045, 0.953, 0.963), lines),
    new Mesh(line(-HALF_ROAD + 0.008), lines),
    new Mesh(line(HALF_ROAD - 0.008), lines),
    new Mesh(kerb.red, matte(RED)),
    new Mesh(kerb.white, lines),
    new Mesh(monthLines(), lines),
    new Mesh(startLine(), lines),
    ...driven,
  );

  const start = buildStartLights();
  const car = buildCar(RED, BLUE);
  // A pool of light around the car, so it is easy to find.
  const spot = new Mesh(
    new PlaneGeometry(2.6, 2.6),
    new MeshBasicMaterial({
      map: glow,
      color: colour("#8fb8ee"),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    }),
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.03;
  car.add(spot);
  /** Flags and month names, made again for every lap. */
  const marks = new Group();
  scene.add(start.frame, car, marks);

  /** Puts something on the road at `t`, facing the way the road goes. */
  function stand(item: Group, t: number) {
    const { ahead, right } = directions(t);
    item.setRotationFromMatrix(
      new Matrix4().makeBasis(ahead, new Vector3(0, 1, 0), right),
    );
    item.position.copy(middle(t));
  }
  stand(start.frame, 0.0004);

  let lap: Lap | null = null;
  let flags: Group[] = [];
  let labels: Sprite[] = [];
  let carFrom = 0;
  let carNow = 0;
  /** Seconds since the picture appeared, the car set off, the flags rose. */
  let settling = 0;
  let driving = 0;
  let rising = 0;
  /** How far the visitor has turned the island. */
  let turned = 0;
  let dragging: number | null = null;
  const size = { width: 1, height: 1 };

  /** The view of the whole lap. */
  const above = {
    camera: new PerspectiveCamera(VIEW_ANGLE, 1, 1, 260),
    target: new Vector3(),
    distance: 45,
    fitted: false,
    carScale: 1,
    flagScale: 1,
  };

  let ride: { time: number; leftAt: number | null; from: number } | null = null;
  let told = "";
  /** Worked out on the first ride. */
  let pace: ReturnType<typeof lapPace> | null = null;
  const chase = { position: new Vector3(), target: new Vector3() };

  /** Before its year starts, the car waits behind the line. */
  const grid = (scale: number) =>
    -(0.03 + (CAR_LENGTH / 2) * scale) / LAP_LENGTH;
  const carGoal = () => (lap && lap.car > 0 ? lap.car : grid(above.carScale));

  // ---- The view of the whole lap ----

  const roadPoints = Array.from({ length: 218 }, (_, i) => i / 218).flatMap(
    (t) => [
      middle(t),
      edgePoint(t, { right: HALF_ROAD }),
      edgePoint(t, { right: -HALF_ROAD }),
    ],
  );

  /** Enough of them to find the edges of the circuit. */
  const roadEdges = roadPoints.filter((_, i) => i % 9 === 1 || i % 9 === 2);

  /** Where a point in the scene lands on the panel, in pixels. */
  function onPanel(point: Vector3): Spot {
    const { x, y } = point.clone().project(above.camera);
    return { x: ((x + 1) / 2) * size.width, y: ((1 - y) / 2) * size.height };
  }

  /** The boxes that the car and the flags cover on the panel. */
  function boxesAt(perPixel: number): Box[] {
    const { x, y } = onPanel(middle(carNow));
    const long = (CAR_LENGTH * above.carScale) / perPixel;
    const boxes = [boxAround(x, y, long, long * 0.7)];
    for (const flag of flags) {
      const top = flag.position.clone();
      top.y += flag.userData.tall * above.flagScale;
      const tip = onPanel(top);
      const foot = onPanel(flag.position);
      const wide = (CLOTH.wide * above.flagScale) / perPixel;
      const high = (CLOTH.high * above.flagScale) / perPixel;
      boxes.push(
        {
          left: tip.x,
          right: tip.x + wide,
          top: tip.y,
          bottom: tip.y + high,
        },
        { left: tip.x - 2, right: tip.x + 2, top: tip.y, bottom: foot.y },
      );
    }
    return boxes;
  }

  /**
   * Puts each month name beside its own month, wherever it covers the least of
   * the road, the flags, the car and the other names.
   */
  function placeLabels(perPixel: number, text: Spot) {
    const road = roadPoints.map(onPanel);
    const away = HALF_ROAD + 0.05 + (text.x / 2) * perPixel;
    const boxes = boxesAt(perPixel);
    labels.forEach((label, month) => {
      let best = { score: Infinity, spot: 0, at: new Vector3(), box: boxes[0] };
      LABEL_SPOTS.forEach(({ part, side }, spot) => {
        const at = edgePoint((month + part) / 12, { right: side * away });
        const { x, y } = onPanel(at);
        const box = boxAround(x, y, text.x, text.y);
        let score = Math.abs(part - 0.5) * 6 + (side > 0 ? 1.5 : 0);
        // Names shouldn't jump around while someone turns the island.
        if (spot === label.userData.spot) score -= 3;
        for (const other of boxes) score += overlap(box, other) / 6;
        for (const point of road) {
          if (isInside(box, point.x, point.y)) score += 1;
        }
        if (score < best.score) best = { score, spot, at, box };
      });
      label.position.copy(best.at);
      label.userData.spot = best.spot;
      label.scale.set(
        (LABEL_PICTURE.wide * text.y * perPixel) / LABEL_PICTURE.text,
        (LABEL_PICTURE.high * text.y * perPixel) / LABEL_PICTURE.text,
        1,
      );
      boxes.push(best.box);
    });
  }

  /** Finds the view where the whole lap just fits the panel. */
  function frameLap() {
    const small = size.width < 500;
    const view = size.width > size.height ? VIEWS.wide : VIEWS.tall;
    const arriving = calm.matches
      ? 0
      : 1 - ease(clamp(settling / SETTLE_SECONDS));
    const around = view.around + turned - arriving * 0.6;
    const { down } = view;
    const toCamera = new Vector3(
      Math.sin(around) * Math.cos(down),
      Math.sin(down),
      Math.cos(around) * Math.cos(down),
    );
    const right = new Vector3(Math.cos(around), 0, -Math.sin(around));
    const up = new Vector3().crossVectors(toCamera, right);
    const half = Math.tan((VIEW_ANGLE * Math.PI) / 360);
    const text = small ? { x: 31, y: 20 } : { x: 37, y: 23 };
    // The space that is left between the text and the buttons. At first the
    // circuit runs past the text, but it can't once someone turns the island.
    const isTurned = ease(clamp(Math.abs(turned) / 0.5));
    const free = {
      left: 12,
      right: size.width - 12,
      top: blend(
        pixels("--space-above"),
        pixels("--space-above-turned"),
        isTurned,
      ),
      bottom: size.height - pixels("--space-below"),
    };
    let perPixel = 0.01;

    // Each round measures the picture, then moves the camera to fit it better.
    // While it settles, each frame starts from the one before, so two will do.
    const rounds = arriving && above.fitted ? 2 : 6;
    for (let round = 1; round <= rounds; round++) {
      above.camera.position
        .copy(above.target)
        .addScaledVector(toCamera, above.distance);
      above.camera.lookAt(above.target);
      above.camera.updateMatrixWorld();
      /** How big one pixel is on the circuit. */
      perPixel = (2 * half * above.distance) / size.height;
      above.carScale = Math.max(1, ((small ? 38 : 58) * perPixel) / CAR_LENGTH);
      above.flagScale = Math.max(
        1,
        ((small ? 34 : 42) * perPixel) / CLOTH.wide,
      );
      if (round === rounds) break;

      const boxes = boxesAt(perPixel);
      for (const point of roadEdges) {
        const { x, y } = onPanel(point);
        // Room for a month name beside the road.
        boxes.push(boxAround(x, y, text.x * 2, text.y * 2));
      }
      const left = Math.min(...boxes.map((box) => box.left));
      const rightmost = Math.max(...boxes.map((box) => box.right));
      const top = Math.min(...boxes.map((box) => box.top));
      const bottom = Math.max(...boxes.map((box) => box.bottom));
      const grow = Math.max(
        (rightmost - left) / (free.right - free.left),
        (bottom - top) / (free.bottom - free.top),
      );
      above.target
        .addScaledVector(
          right,
          ((left + rightmost - free.left - free.right) / 2) * perPixel,
        )
        .addScaledVector(
          up,
          ((free.top + free.bottom - top - bottom) / 2) * perPixel,
        );
      above.distance *= grow;
    }
    above.fitted = true;
    if (arriving) {
      // Starts further away, and comes closer.
      above.camera.position
        .copy(above.target)
        .addScaledVector(toCamera, above.distance * (1 + arriving * 0.5));
      above.camera.updateMatrixWorld();
    } else {
      placeLabels(perPixel, text);
    }
  }

  function resize(width: number, height: number) {
    size.width = width;
    size.height = height;
    camera.aspect = above.camera.aspect = width / height;
    above.camera.updateProjectionMatrix();
    frameLap();
    pose(0);
  }

  // ---- Every frame ----

  /** Places the car and the camera. 0 is the whole lap, 1 is behind the car. */
  function pose(close: number) {
    stand(car, carNow);
    const carScale = blend(above.carScale, RIDE.carScale, close);
    car.scale.setScalar(carScale);
    spot.material.opacity = blend(0.8, 0.3, close);
    start.frame.scale.setScalar(blend(1.5, 1, close));
    // Seen from above, the lamps are bigger and the red line glows.
    const lamp = size.width < 500 ? 11 : 17;
    lamps.material.size = blend(
      (2 * lamp * above.distance) / size.height,
      0.17,
      close,
    );
    driven[1].material.opacity = blend(0.4, 0, close);
    for (const { geometry } of driven) {
      geometry.setDrawRange(0, Math.floor(clamp(carNow) * PIECES) * 6);
    }

    camera.position.lerpVectors(above.camera.position, chase.position, close);
    camera.lookAt(new Vector3().lerpVectors(above.target, chase.target, close));
    camera.fov = blend(VIEW_ANGLE, RIDE_ANGLE, close);
    camera.near = Math.max(0.03, camera.position.y * 0.3);
    camera.updateProjectionMatrix();
    fog.near = blend(above.distance * 1.15, 9, close);
    fog.far = blend(above.distance * 3, 95, close);

    // Flags face the camera, with the top of the cloth at the top of the pole.
    const looking = camera.getWorldDirection(new Vector3());
    const down = Math.asin(-looking.y);
    const flagScale = blend(above.flagScale, RIDE.flagScale, close);
    flags.forEach((flag, i) => {
      const { cloth, tall } = flag.userData;
      const up = clamp((rising - 0.6 - i * 0.14) / 0.5);
      flag.scale.setScalar(flagScale);
      flag.scale.y *= Math.max(0.001, 1 - (1 - up) ** 3);
      flag.rotation.y = Math.atan2(-looking.x, -looking.z);
      cloth.rotation.x = -down;
      cloth.position.y = tall - CLOTH.high / Math.cos(down);
    });
    const settled = calm.matches || settling >= SETTLE_SECONDS;
    for (const label of labels) label.visible = settled && close === 0;
  }

  /** Moves the camera behind the car, following the road. */
  function follow(step: number) {
    const behind = middle(carNow - 0.5 / LAP_LENGTH);
    behind.y += 0.17;
    // Mostly at the car, so a tight corner doesn't leave it out of the picture.
    const ahead = middle(carNow + 0.6 / LAP_LENGTH).lerp(middle(carNow), 0.55);
    ahead.y += 0.06;
    const keepUp = step === 0 ? 1 : 1 - Math.exp(-step * 9);
    chase.position.lerp(behind, keepUp);
    chase.target.lerp(ahead, keepUp);
  }

  function tell(news: Ride | null) {
    const text = JSON.stringify(news);
    if (text === told) return;
    told = text;
    onRide(news);
  }

  /** Moves a ride along. Returns how close the camera is to the car. */
  function rideAlong(step: number): number {
    if (!ride || !lap) return 0;
    ride.time += step;
    const { time } = ride;
    const driven = clamp((time - RIDE.lightsOut) / RIDE.lap);
    if (ride.leftAt === null) {
      start.setLit(time < RIDE.lightsOut);
      pace ??= lapPace();
      carNow = time < RIDE.lightsOut ? grid(RIDE.carScale) : pace(driven);
      const next = lap.flags.find(({ place }) => place >= carNow);
      tell({
        month: Math.min(11, Math.floor(clamp(carNow) * 12)),
        goals: lap.flags.flatMap(({ place }, i) =>
          place === next?.place ? [i] : [],
        ),
      });
      follow(step);
      if (time > RIDE.lightsOut + RIDE.lap + RIDE.finish) leaveRide();
      return ease(clamp(time / RIDE.arrive));
    }
    const left = clamp((time - ride.leftAt) / RIDE.leave);
    if (left < 1) return ride.from * (1 - ease(left));

    // Back above the island, the car drives up to today again.
    ride = null;
    tell(null);
    start.setLit(lap.car === 0);
    carFrom = carNow = Math.min(0, carGoal());
    driving = 0;
    return 0;
  }

  function update(step: number): boolean {
    const wasSettling = settling < SETTLE_SECONDS && !calm.matches;
    settling += step;
    rising = calm.matches ? 60 : rising + step;
    if (wasSettling) frameLap();

    let close = 0;
    if (ride) {
      close = rideAlong(step);
    } else {
      driving = calm.matches ? DRIVE_SECONDS : driving + step;
      carNow = blend(carFrom, carGoal(), ease(clamp(driving / DRIVE_SECONDS)));
    }
    pose(close);
    return (
      ride !== null ||
      wasSettling ||
      driving < DRIVE_SECONDS ||
      rising < 1.2 + flags.length * 0.14 ||
      dragging !== null
    );
  }

  // ---- What the page can ask for ----

  function addMarks({ flags: places, months }: Lap) {
    const font = getComputedStyle(panel).fontFamily;
    clear(marks);
    marks.clear();

    labels = months.map((month) => {
      // The outline keeps a name readable where it crosses something bright.
      const map = textPicture(month, font, {
        ink: "#dbe6fa",
        outline: css("--deep"),
      });
      const label = new Sprite(
        new SpriteMaterial({ map, depthTest: false, fog: false }),
      );
      label.renderOrder = 1;
      return label;
    });

    const pole = matte("#dbe6fa");
    pole.transparent = true;
    let tall = POLE;
    flags = places.map(({ place, done }, i) => {
      const flag = new Group();
      // Goals close to the one before get a taller pole, so both can be seen.
      const close = i > 0 && place - places[i - 1].place < 0.02;
      tall = close ? tall + CLOTH.high * 1.5 : POLE;
      const stick = new Mesh(new CylinderGeometry(0.02, 0.02, tall, 10), pole);
      stick.position.y = tall / 2;
      const map = textPicture(String(i + 1), font, {
        ink: "#ffffff",
        fill: css(done ? "--blue" : "--red"),
      });
      const cloth = new Mesh(
        clothShape(),
        // Transparent things are drawn last, so flags cover month names.
        new MeshBasicMaterial({
          map,
          side: DoubleSide,
          transparent: true,
          fog: false,
        }),
      );
      cloth.scale.set(CLOTH.wide, CLOTH.high, 1);
      cloth.renderOrder = stick.renderOrder = 2;
      flag.add(stick, cloth);
      // Beside the road, so the car can get past.
      flag.position.copy(edgePoint(place, { right: -HALF_ROAD - 0.05 }));
      flag.userData = { cloth, tall };
      return flag;
    });
    marks.add(...labels, ...flags);
  }

  /** Shows a lap. Call it again when the date changes. */
  function show(next: Lap) {
    const newLap = lap?.year !== next.year;
    lap = next;
    ride = null;
    tell(null);
    addMarks(next);
    frameLap();
    start.setLit(next.car === 0);
    if (newLap) {
      carNow = Math.min(0, carGoal());
      rising = 0;
    }
    carFrom = carNow;
    driving = 0;
    wake();
  }

  /** Rides one lap behind the car, from the start line. */
  function startRide() {
    if (ride || !lap) return;
    ride = { time: 0, leftAt: null, from: 1 };
    carNow = grid(RIDE.carScale);
    follow(0);
    wake();
  }

  function leaveRide() {
    if (!ride || ride.leftAt !== null) return;
    ride.from = ease(clamp(ride.time / RIDE.arrive));
    ride.leftAt = ride.time;
  }

  const { canvas, wake, stop } = createStage(
    panel,
    { scene, camera, antialias: true, resize, update },
    onLost,
  );

  // Dragging sideways walks around the island.
  canvas.addEventListener("pointerdown", (event) => {
    if (ride) return;
    dragging = event.clientX;
    canvas.setPointerCapture(event.pointerId);
    wake();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (dragging === null) return;
    turned -= (event.clientX - dragging) * 0.005;
    dragging = event.clientX;
    frameLap();
  });
  const letGo = () => {
    dragging = null;
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);

  return { show, startRide, leaveRide, stop };
}
