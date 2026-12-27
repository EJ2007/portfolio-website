// Everything around the circuit at night: the river, Île Notre-Dame and Île
// Sainte-Hélène, the grandstands, the Casino, the Biosphère and downtown.
// The outlines are real. Building heights and crowds are made up.

import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearSRGBColorSpace,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  WireframeGeometry,
} from "three";
import map from "./circuit.json";
import {
  edgePoint,
  LAND_HEIGHT,
  surface,
  toPoints,
  type Patch,
  type Point,
} from "./circuit";

export const SKY = { top: "#050d26", low: "#1b3268" };
const WATER = "#0a1c46";
const LAKE = "#0c2453";
const LAND = "#17376a";
const SHORE = "#4a78bd";
const TREES = ["#1d5a68", "#174a5e", "#246b70"];
const CONCRETE = "#53699a";
const WARM = "#ffd58a";
const WINDOWS = "#d99a45";

export const colour = (value: string) =>
  new Color().setStyle(value, LinearSRGBColorSpace);
export const matte = (value: string) =>
  new MeshLambertMaterial({ color: colour(value), side: DoubleSide });
const flat = (value: string) =>
  new MeshBasicMaterial({ color: colour(value), side: DoubleSide });

/** The same "random" numbers on every visit. */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A soft round light, for lamps and glows. */
export function glowPicture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d");
  if (pen) {
    const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, "rgb(255 255 255 / 1)");
    fade.addColorStop(0.25, "rgb(255 255 255 / 0.55)");
    fade.addColorStop(1, "rgb(255 255 255 / 0)");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

/** A plain round dot, for people in a crowd. */
function dotPicture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#ffffff";
    pen.arc(16, 16, 15, 0, Math.PI * 2);
    pen.fill();
  }
  return new CanvasTexture(canvas);
}

function outline(points: Point[]): Shape {
  const shape = new Shape();
  points.forEach(([x, z], i) =>
    i ? shape.lineTo(x, -z) : shape.moveTo(x, -z),
  );
  return shape;
}

/** Raises an outline into a block that stands on the ground. */
function block(points: Point[], from: number, high: number, look: string) {
  const geometry = new ExtrudeGeometry(outline(points), {
    depth: high,
    bevelEnabled: false,
  });
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, matte(look));
  mesh.position.y = from;
  return mesh;
}

function pointsFrom(position: number[], material: PointsMaterial) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  return new Points(geometry, material);
}

function river() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext("2d");
  const random = randomFrom(7);
  if (pen) {
    pen.fillStyle = WATER;
    pen.fillRect(0, 0, 512, 512);
    pen.lineCap = "round";
    for (let i = 0; i < 120; i++) {
      const [x, y] = [random() * 512, random() * 512];
      pen.strokeStyle = `rgb(120 165 230 / ${0.03 + random() * 0.06})`;
      pen.lineWidth = 1 + random() * 1.5;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + 6 + random() * 26, y);
      pen.stroke();
    }
  }
  const ripples = new CanvasTexture(canvas);
  ripples.wrapS = ripples.wrapT = RepeatWrapping;
  ripples.repeat.set(44, 44);
  ripples.anisotropy = 8;
  const water = new Mesh(
    new PlaneGeometry(220, 220),
    new MeshBasicMaterial({ map: ripples }),
  );
  water.rotation.x = -Math.PI / 2;
  return water;
}

function islands() {
  const group = new Group();
  const shoreline = new LineBasicMaterial({ color: colour(SHORE) });
  const shore = (points: Point[], height: number) => {
    const line = pointsFrom(
      points.flatMap(([x, z]) => [x, height, z]),
      new PointsMaterial(),
    );
    line.material.dispose();
    return new LineLoop(line.geometry, shoreline);
  };
  for (const land of map.lands.map(toPoints)) {
    group.add(block(land, 0, LAND_HEIGHT, LAND), shore(land, LAND_HEIGHT));
  }
  for (const lake of map.waters.map(toPoints)) {
    const geometry = new ShapeGeometry(outline(lake));
    geometry.rotateX(-Math.PI / 2);
    const water = new Mesh(geometry, flat(LAKE));
    water.position.y = LAND_HEIGHT + 0.006;
    group.add(water, shore(lake, LAND_HEIGHT + 0.01));
  }
  return group;
}

function trees() {
  const random = randomFrom(3);
  const group = new Group();
  const places = toPoints(map.trees);
  TREES.forEach((look, kind) => {
    const mine = places.filter((_, i) => i % TREES.length === kind);
    const cone = new ConeGeometry(0.075, 0.24, 6);
    cone.translate(0, 0.12, 0);
    const forest = new InstancedMesh(cone, matte(look), mine.length);
    mine.forEach(([x, z], i) => {
      const size = 0.7 + random() * 0.8;
      const place = new Matrix4().makeScale(size, size, size);
      forest.setMatrixAt(i, place.setPosition(x, LAND_HEIGHT, z));
    });
    group.add(forest);
  });
  return group;
}

/** Grandstands: where on the lap, and how far to the driver's right. */
const STANDS = [
  { from: 0.965, to: 1.035, side: 1 }, // The start, opposite the pits
  { from: 0.104, to: 0.14, side: -1 }, // Virage Senna
  { from: 0.635, to: 0.662, side: -1 }, // The way into the hairpin
  { from: 0.672, to: 0.7, side: -1 }, // The way out of it
  { from: 0.925, to: 0.943, side: 1 }, // The last chicane
];
const ROWS = 5;

function grandstands() {
  const steps: Patch[] = [];
  const crowd: number[] = [];
  const shirts: number[] = [];
  const random = randomFrom(11);
  const looks = ["#ffffff", "#ff5964", "#8fb8ee", "#ffd58a", "#4a90e8"].map(
    (look) => colour(look),
  );
  for (const { from, to, side } of STANDS) {
    for (let row = 0; row < ROWS; row++) {
      const near = side * (0.2 + row * 0.035);
      const far = near + side * 0.035;
      const up = 0.02 + row * 0.024;
      const [a, b] = side > 0 ? [near, far] : [far, near];
      steps.push(
        { from, to, a: { right: a, up }, b: { right: b, up } },
        {
          from,
          to,
          a: { right: near, up: up - 0.024 },
          b: { right: near, up },
        },
      );
      const seats = Math.round((to - from) * 3000);
      for (let seat = 0; seat < seats; seat++) {
        if (random() < 0.2) continue;
        const t = from + ((to - from) * (seat + random() * 0.6)) / seats;
        const right = near + side * 0.018;
        crowd.push(...edgePoint(t, { right, up: up + 0.012 }));
        shirts.push(...looks[Math.floor(random() * looks.length)]);
      }
    }
    const back = side * (0.2 + ROWS * 0.035);
    const up = 0.02 + ROWS * 0.024;
    steps.push({
      from,
      to,
      a: { right: back, up: -0.02 },
      b: { right: back, up },
    });
  }
  const people = pointsFrom(
    crowd,
    new PointsMaterial({
      size: 0.02,
      vertexColors: true,
      map: dotPicture(),
      alphaTest: 0.5,
    }),
  );
  people.geometry.setAttribute("color", new Float32BufferAttribute(shirts, 3));
  return [new Mesh(surface(steps), matte(CONCRETE)), people];
}

/** Lamps along both sides of the road. */
export function buildLamps(glow: CanvasTexture) {
  const count = 96;
  const lamps = Array.from({ length: count }, (_, i) => [
    ...edgePoint(i / count, { right: i % 2 ? 0.19 : -0.19, up: 0.13 }),
  ]).flat();
  return pointsFrom(
    lamps,
    new PointsMaterial({
      color: colour(WARM),
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    }),
  );
}

/** Dark floors with lit windows between them. */
function litBuilding(points: Point[], floors: number) {
  const group = new Group();
  for (let i = 0; i < floors; i++) {
    const windows = block(points, LAND_HEIGHT + i * 0.06, 0.03, WINDOWS);
    windows.material.emissive = colour("#7a4f16");
    group.add(
      windows,
      block(points, LAND_HEIGHT + 0.03 + i * 0.06, 0.03, "#8fa5d2"),
    );
  }
  return group;
}

/** Buckminster Fuller's dome, on the island next door. */
function biosphere(glow: CanvasTexture) {
  const [[x, z]] = toPoints(map.biosphere);
  const radius = 0.55;
  const group = new Group();
  const frame = new LineSegments(
    new WireframeGeometry(new IcosahedronGeometry(radius, 5)),
    new LineBasicMaterial({
      color: colour("#a9caf5"),
      transparent: true,
      opacity: 0.55,
    }),
  );
  const inside = new Mesh(
    new SphereGeometry(radius * 0.97, 32, 24),
    new MeshBasicMaterial({
      color: colour("#2c5fae"),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const halo = pointsFrom(
    [0, 0, 0],
    new PointsMaterial({
      color: colour("#3f7fd6"),
      map: glow,
      size: 3,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  group.add(inside, frame, halo);
  group.position.set(x, LAND_HEIGHT + radius * 0.6, z);
  return group;
}

/** Downtown Montréal and Mount Royal, across the river to the west. */
function downtown(glow: CanvasTexture) {
  const random = randomFrom(5);
  const group = new Group();
  const bank = new Mesh(new BoxGeometry(60, 0.1, 110), matte("#122a58"));
  bank.position.set(-49, 0.05, 0);

  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#142a57";
    pen.fillRect(0, 0, 64, 128);
    for (let x = 4; x < 60; x += 10) {
      for (let y = 4; y < 122; y += 10) {
        if (random() < 0.45) continue;
        pen.fillStyle = random() < 0.75 ? WARM : "#a9caf5";
        pen.globalAlpha = 0.35 + random() * 0.65;
        pen.fillRect(x, y, 6, 6);
      }
    }
  }
  const count = 130;
  const towers = new InstancedMesh(
    new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new MeshBasicMaterial({ map: new CanvasTexture(canvas), fog: false }),
    count,
  );
  for (let i = 0; i < count; i++) {
    const x = -20 - random() * 18;
    const z = -12 + random() * 30;
    // Tallest around Place Ville Marie.
    const centre = Math.exp(-(((x + 33) / 8) ** 2) - ((z - 4.5) / 6) ** 2);
    const high = 0.6 + random() * 1.1 + centre * (1.6 + random() * 3.4);
    const wide = 0.4 + random() * 0.55;
    towers.setMatrixAt(
      i,
      new Matrix4().makeScale(wide, high, wide).setPosition(x, 0.1, z),
    );
  }

  const hill = new Mesh(new SphereGeometry(1, 40, 16), matte("#11284f"));
  hill.scale.set(10, 5.2, 15);
  hill.position.set(-50, 0, -2);
  // The cross on the mountain is lit at night.
  const cross = pointsFrom(
    [-48, 5.6, -5],
    new PointsMaterial({
      map: glow,
      size: 1.3,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  group.add(bank, towers, hill, cross);
  return group;
}

const SKY_VERTEX = `
  varying float vHeight;
  void main() {
    vHeight = normalize(position).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const SKY_FRAGMENT = `
  uniform vec3 top;
  uniform vec3 low;
  varying float vHeight;
  void main() {
    gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.32, vHeight)), 1.0);
  }`;

function sky() {
  const dome = new Mesh(
    new SphereGeometry(100, 32, 16),
    new ShaderMaterial({
      uniforms: {
        top: { value: colour(SKY.top) },
        low: { value: colour(SKY.low) },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
    }),
  );
  const random = randomFrom(19);
  const position: number[] = [];
  for (let i = 0; i < 500; i++) {
    const star = new Vector3(random() - 0.5, random() * 0.45, random() - 0.5);
    position.push(...star.normalize().multiplyScalar(95));
  }
  const stars = pointsFrom(
    position,
    new PointsMaterial({
      color: colour("#cfe0ff"),
      size: 1.6,
      sizeAttenuation: false,
      fog: false,
    }),
  );
  return [dome, stars];
}

export function buildIsland(glow: CanvasTexture) {
  const group = new Group();
  const [main, pavilion] = map.casino.map(toPoints);
  group.add(
    ...sky(),
    river(),
    islands(),
    trees(),
    ...grandstands(),
    litBuilding(main, 6),
    litBuilding(pavilion, 4),
    litBuilding(toPoints(map.paddock), 2),
    biosphere(glow),
    downtown(glow),
  );
  return group;
}
