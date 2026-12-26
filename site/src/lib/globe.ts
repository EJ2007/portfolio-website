// A dotted globe that flies between the places in the journey story.
//
// This file pulls in three.js, so load it with import() only when it is needed.

import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import type { JourneyPlace } from "@/content/types";
// Dots on land as longitude, latitude pairs, from Natural Earth (public domain).
import land from "./land.json";
import { createStage } from "./stage";

export type GlobePlace = "space" | JourneyPlace;

type LonLat = [lon: number, lat: number];

/** Where the camera is: what it looks down on, and how far from the centre. */
type Camera = { lon: number; lat: number; distance: number };

const VIEWS: Record<GlobePlace, Camera> = {
  space: { lon: 178, lat: 56, distance: 3.5 },
  korea: { lon: 127.8, lat: 36.2, distance: 1.42 },
  china: { lon: 106, lat: 32, distance: 2.05 },
  canada: { lon: -84, lat: 52, distance: 2.15 },
};
const ARRIVAL: Camera = { lon: 150, lat: 25, distance: 4.6 };

/** The city at each stop, and a pin colour that stands out from the dots. */
const CITIES: Record<JourneyPlace, { at: LonLat; pin: string }> = {
  korea: { at: [127.13, 37.42], pin: "#ffffff" },
  china: { at: [106.55, 29.56], pin: "#cd2e3a" },
  canada: { at: [-73.57, 45.5], pin: "#cd2e3a" },
};

const COUNTRIES: JourneyPlace[] = ["korea", "china", "canada"];
/** Dot colours: seen from space, and when the story is at that country. */
const DOTS = {
  korea: { space: "#ff5964", here: "#ff5964", size: 0.0019 },
  china: { space: "#a9caf5", here: "#ffb0a6", size: 0.0085 },
  canada: { space: "#a9caf5", here: "#ffffff", size: 0.0085 },
};
const LAND = { colour: "#4d76b8", quiet: "#1d3f7c", size: 0.0115 };
const NEIGHBOUR = { colour: "#5f8fd6", quiet: "#234c92" };
const ROUTE = "#ff5964";

const VIEW_ANGLE = 38;
const FLIGHT_SECONDS = 2.4;
/** Degrees a second, while the globe is seen from space. */
const IDLE_SPIN = 2.5;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const colour = (hex: string) =>
  new Color().setStyle(hex, LinearSRGBColorSpace);
const ease = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
/** The same direction, between -180 and 180 degrees. */
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** A point above a place on the globe. The surface is at height 1. */
function above([lon, lat]: LonLat, height = 1): Vector3 {
  const around = radians(lon);
  const up = radians(lat);
  return new Vector3(
    height * Math.cos(up) * Math.sin(around),
    height * Math.sin(up),
    height * Math.cos(up) * Math.cos(around),
  );
}

const SURFACE_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-place.xyz);
    gl_Position = projectionMatrix * place;
  }`;

// Dark sea that brightens towards the edge.
const SEA = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float edge = 1.0 - max(dot(vNormal, vView), 0.0);
    vec3 shade = mix(vec3(0.035, 0.11, 0.27), vec3(0.16, 0.36, 0.72), pow(edge, 2.6));
    gl_FragColor = vec4(shade, 1.0);
  }`;

// A soft halo around the globe.
const GLOW = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float glow = clamp(-dot(vNormal, vView), 0.0, 1.0);
    gl_FragColor = vec4(0.32, 0.58, 1.0, 1.0) * pow(glow * 1.75, 3.2) * 0.62;
  }`;

// Dots have a size on the globe, so they grow as the camera flies in.
const DOT_VERTEX = `
  uniform float size;
  uniform float pixels;
  void main() {
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * place;
    gl_PointSize = max(1.6, size * pixels / -place.z);
  }`;

const DOT = `
  uniform vec3 tint;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(tint, 1.0);
  }`;

function dots(pairs: number[], hex: string, size: number) {
  const position = new Float32Array((pairs.length / 2) * 3);
  for (let i = 0; i < pairs.length; i += 2) {
    above([pairs[i], pairs[i + 1]], 1.001).toArray(position, (i / 2) * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  const material = new ShaderMaterial({
    uniforms: {
      tint: { value: colour(hex) },
      size: { value: size },
      pixels: { value: 1 },
    },
    vertexShader: DOT_VERTEX,
    fragmentShader: DOT,
  });
  return new Points(geometry, material);
}

function stars() {
  const position = new Float32Array(1800 * 3);
  const star = new Vector3();
  for (let at = 0; at < position.length; at += 3) {
    star.randomDirection().multiplyScalar(14 + Math.random() * 10);
    star.toArray(position, at);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  const material = new PointsMaterial({
    color: colour("#cfe0ff"),
    size: 1.6,
    sizeAttenuation: false,
  });
  return new Points(geometry, material);
}

const ROUTE_PIECES = 160;
const ROUTE_SIDES = 8;

/** A line that rises over the globe from one city to the next. */
function route(from: LonLat, to: LonLat) {
  const start = above(from);
  const end = above(to);
  const angle = start.angleTo(end);
  const path = Array.from({ length: 121 }, (_, i) => {
    const t = i / 120;
    return start
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle))
      .addScaledVector(end, Math.sin(t * angle))
      .divideScalar(Math.sin(angle))
      .multiplyScalar(1.004 + Math.sin(t * Math.PI) * angle * 0.13);
  });
  const geometry = new TubeGeometry(
    new CatmullRomCurve3(path),
    ROUTE_PIECES,
    0.0032,
    ROUTE_SIDES,
  );
  return new Mesh(geometry, new MeshBasicMaterial({ color: colour(ROUTE) }));
}

/** Puts the globe inside `panel`. See createStage for `onLost`. */
export function startGlobe(panel: HTMLElement, onLost: () => void) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const scene = new Scene();
  scene.background = colour(
    getComputedStyle(panel).getPropertyValue("--deep").trim(),
  );
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.01, 50);

  const sea = new ShaderMaterial({
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SEA,
  });
  const glow = new ShaderMaterial({
    vertexShader: SURFACE_VERTEX,
    fragmentShader: GLOW,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const landDots = dots(land.land, LAND.colour, LAND.size);
  const countryDots = {
    korea: dots(land.korea, DOTS.korea.space, DOTS.korea.size),
    china: dots(land.china, DOTS.china.space, DOTS.china.size),
    canada: dots(land.canada, DOTS.canada.space, DOTS.canada.size),
  };
  // Each route is drawn on the way to its last city.
  const routes = [
    { line: route(CITIES.korea.at, CITIES.china.at), drawn: 0 },
    { line: route(CITIES.china.at, CITIES.canada.at), drawn: 0 },
  ];
  const pin = new Mesh(new SphereGeometry(1, 20, 20), new MeshBasicMaterial());
  pin.visible = false;
  scene.add(
    stars(),
    new Mesh(new SphereGeometry(1.16, 64, 64), glow),
    new Mesh(new SphereGeometry(0.996, 96, 96), sea),
    landDots,
    ...Object.values(countryDots),
    ...routes.map(({ line }) => line),
    pin,
  );

  const now: Camera = { ...ARRIVAL };
  let from: Camera = { ...ARRIVAL };
  let to: Camera = { ...VIEWS.space };
  /** How far the camera backs away in the middle of a flight. */
  let hop = 0;
  /** 0 at take-off, 1 on arrival. */
  let flight = 1;
  let place: GlobePlace = "space";
  let dragging: { x: number; y: number } | null = null;
  let pixels = 1;

  function resize(width: number, height: number, pixelHeight: number) {
    const shift = Number.parseFloat(
      getComputedStyle(panel).getPropertyValue("--globe-shift"),
    );
    camera.aspect = width / height;
    // The whole globe has to fit across a tall panel too.
    const half = Math.tan(radians(VIEW_ANGLE / 2)) * Math.max(1, height / width);
    camera.fov = (2 * Math.atan(half) * 180) / Math.PI;
    camera.setViewOffset(width, height, -width * (shift || 0), 0, width, height);
    pixels = pixelHeight / (2 * half);
    aim();
  }

  /** Points the camera, and sizes what depends on how close it is. */
  function aim() {
    camera.position.copy(above([now.lon, now.lat], now.distance));
    camera.lookAt(0, 0, 0);
    // Smaller dots up close, so the land doesn't turn into blobs. Korea's are
    // already tiny.
    const close = Math.min(1, 0.3 + (now.distance - 1.3) * 0.95);
    landDots.material.uniforms.pixels.value = pixels * close;
    for (const country of COUNTRIES) {
      countryDots[country].material.uniforms.pixels.value =
        country === "korea" ? pixels : pixels * close;
    }
    pin.scale.setScalar(0.0078 * (now.distance - 1));
  }

  /** Grows or shrinks the routes. Returns true while one is still moving. */
  function drawRoutes(step: number): boolean {
    let moving = false;
    routes.forEach((item, i) => {
      const stop = i + 1;
      const at = place === "space" ? COUNTRIES.length : COUNTRIES.indexOf(place);
      const goal = at < stop ? 0 : at === stop ? ease(flight) : 1;
      const change = goal - item.drawn;
      item.drawn = calm.matches
        ? goal
        : item.drawn + change * Math.min(1, step * 5);
      if (Math.abs(goal - item.drawn) < 0.002) item.drawn = goal;
      else moving = true;
      item.line.geometry.setDrawRange(
        0,
        Math.floor(item.drawn * ROUTE_PIECES) * ROUTE_SIDES * 6,
      );
    });
    return moving;
  }

  function update(step: number): boolean {
    let moving = dragging !== null;
    if (flight < 1) {
      flight = Math.min(1, flight + step / FLIGHT_SECONDS);
      const t = ease(flight);
      now.lon = from.lon + (to.lon - from.lon) * t;
      now.lat = from.lat + (to.lat - from.lat) * t;
      now.distance =
        from.distance ** (1 - t) * to.distance ** t + Math.sin(t * Math.PI) * hop;
      moving = true;
    } else if (place === "space" && !dragging && !calm.matches) {
      now.lon += step * IDLE_SPIN;
      moving = true;
    }
    aim();
    return drawRoutes(step) || moving;
  }

  /** Flies to a place, or jumps there with reduced motion. */
  function goTo(next: GlobePlace) {
    const view = VIEWS[next];
    const turn = wrap(view.lon - now.lon);
    from = { ...now };
    to = { ...view, lon: now.lon + turn };
    hop =
      place === "space" || next === "space"
        ? 0
        : Math.min(1.7, Math.abs(turn) / 75);
    place = next;
    flight = 0;
    if (calm.matches) {
      flight = 1;
      Object.assign(now, to);
    }

    // Up close in Korea, everything else steps back.
    const shade = next === "korea" ? "quiet" : "colour";
    landDots.material.uniforms.tint.value = colour(LAND[shade]);
    for (const country of COUNTRIES) {
      countryDots[country].material.uniforms.tint.value = colour(
        next === "space"
          ? DOTS[country].space
          : next === country
            ? DOTS[country].here
            : NEIGHBOUR[shade],
      );
    }
    pin.visible = next !== "space";
    if (next !== "space") {
      pin.position.copy(above(CITIES[next].at, 1.004));
      pin.material.color = colour(CITIES[next].pin);
    }
    wake();
  }

  const { canvas, wake, stop } = createStage(
    panel,
    { scene, camera, antialias: true, resize, update },
    onLost,
  );

  // Dragging spins the globe. The next stop in the story takes over again.
  canvas.addEventListener("pointerdown", (event) => {
    dragging = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    flight = 1;
    wake();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const speed = 0.22 * (now.distance - 0.85);
    now.lon -= (event.clientX - dragging.x) * speed;
    now.lat += (event.clientY - dragging.y) * speed;
    now.lat = Math.max(-80, Math.min(80, now.lat));
    dragging = { x: event.clientX, y: event.clientY };
  });
  const letGo = () => {
    dragging = null;
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);

  return { goTo, stop };
}
