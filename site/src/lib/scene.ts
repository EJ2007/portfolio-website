// Draws the hero scene as SVG text. The same input always gives the same
// picture, because the "random" stars and trees come from fixed seeds.
import { mix, skyAt, type Sky } from "./sky";

export type Place = "kr" | "ca";

type SceneOptions = {
  place: Place;
  /** 0 up to 24, on the visitor's clock. */
  hour: number;
  /** Tall screens keep the sun and moon low, clear of the text. */
  tall: boolean;
  /** Keeps gradient ids unique when two scenes share a page. */
  id: string;
};

const WIDTH = 1600;
const HEIGHT = 900;
const SUNRISE = 6;
const SUNSET = 18.5;
const LAMPLIGHT = "#ffe2a8";
const SHADOW = "#071230";

/** Rounds coordinates to keep the SVG small. */
const r1 = (value: number) => Math.round(value * 10) / 10;

const repeat = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => draw(index)).join("");

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

export function drawScene({ place, hour, tall, id }: SceneOptions): string {
  const sky = skyAt(hour);
  const random = seededRandom(9);
  const snowcap = mix("#ffffff", sky.bottom, 0.1 + sky.dark * 0.4);

  return (
    `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>` +
    `<linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${sky.top}"/><stop offset=".82" stop-color="${sky.bottom}"/></linearGradient>` +
    `<linearGradient id="${id}-snowcap" gradientUnits="userSpaceOnUse" x2="0" y1="250" y2="500"><stop stop-color="${snowcap}"/><stop offset="1" stop-color="${snowcap}" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="${id}-halo"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${id}-sky)"/>` +
    stars(sky.dark, random) +
    sunOrMoon(place, hour, tall, id) +
    (place === "kr" ? korea(sky, id) : canada(sky, id, random)) +
    "</svg>"
  );
}

function stars(dark: number, random: () => number) {
  const all = repeat(170, () => {
    const y = random() * 560;
    const x = random() * WIDTH;
    const size = 0.6 + random() * random() * 2.2;
    const opacity = 0.35 + random() * 0.65;
    return `<circle cx="${x.toFixed()}" cy="${y.toFixed()}" r="${size.toFixed(1)}" opacity="${opacity.toFixed(2)}"/>`;
  });
  return `<g fill="#fff" opacity="${Math.max(0, dark * 1.2 - 0.2).toFixed(2)}">${all}</g>`;
}

function sunOrMoon(place: Place, hour: number, tall: boolean, id: string) {
  const isDay = hour > SUNRISE && hour < SUNSET;
  const dayLength = SUNSET - SUNRISE;
  const progress = isDay
    ? (hour - SUNRISE) / dayLength
    : ((hour + 24 - SUNSET) % 24) / (24 - dayLength);
  const arc = Math.sin(progress * Math.PI);
  // The path stops short of the right edge, so nothing bright passes behind the
  // menu. Tall screens show only the middle of the picture, so there the path is
  // short and low, through the gap between the hills in each scene.
  const gap = place === "kr" ? 660 : 840;
  const x = r1(tall ? gap + progress * 90 : 930 + progress * 310);
  const y = r1(tall ? 510 - arc * 45 : 470 - arc * 330);

  const disc =
    `<circle cx="${x}" cy="${y}" r="190" fill="url(#${id}-halo)"/>` +
    `<circle cx="${x}" cy="${y}" r="58" fill="${isDay ? "#fffbe9" : "#eef4ff"}"/>`;
  if (isDay) return disc;
  return (
    disc +
    `<g fill="#b9cbea" opacity=".55"><circle cx="${x - 18}" cy="${y - 12}" r="12"/><circle cx="${x + 20}" cy="${y + 14}" r="8"/><circle cx="${x + 6}" cy="${y - 30}" r="6"/></g>`
  );
}

/** A line of rounded hills, filled down to the bottom of the picture. */
function hills(seed: number, y: number, height: number, count: number) {
  const random = seededRandom(seed);
  const points = Array.from({ length: count + 1 }, (_, i) => ({
    x: (i * WIDTH) / count,
    y: y - height * (i % 2 ? 0.45 + random() * 0.55 : random() * 0.4),
  }));
  let path = `M0 ${HEIGHT}L0 ${r1(points[0].y)}`;
  for (let i = 1; i <= count; i++) {
    const a = points[i - 1];
    const b = points[i];
    const middle = r1((a.x + b.x) / 2);
    path += `C${middle} ${r1(a.y)} ${middle} ${r1(b.y)} ${r1(b.x)} ${r1(b.y)}`;
  }
  return `${path}L${WIDTH} ${HEIGHT}Z`;
}

function korea(sky: Sky, id: string) {
  const haze = (amount: number) => mix(sky.bottom, sky.land, amount);
  const far = [
    [150, 626, 200],
    [420, 642, 220],
    [690, 630, 190],
    [960, 632, 220],
    [1240, 624, 210],
    [1490, 638, 210],
  ];
  const near = [
    [60, 722, 330],
    [560, 736, 380],
    [1060, 726, 360],
    [1520, 730, 400],
  ];
  const houses = (row: number[][], name: string, land: string) =>
    row
      .map(([x, y, width], i) =>
        hanok({ x, y, width, land, dark: sky.dark, clipId: `${id}-${name}${i}` }),
      )
      .join("");

  return (
    `<path d="${hills(3, 560, 220, 9)}" fill="${haze(0.35)}"/>` +
    `<path d="${hills(8, 610, 150, 11)}" fill="${haze(0.6)}"/>` +
    `<path d="${hills(21, 650, 90, 13)}" fill="${haze(0.82)}"/>` +
    houses(far, "far", haze(0.8)) +
    `<path d="M0 730Q800 700 1600 735V900H0Z" fill="${sky.land}"/>` +
    houses(near, "near", sky.land)
  );
}

type Hanok = {
  /** Centre of the house. */
  x: number;
  /** Height of the eaves. */
  y: number;
  width: number;
  land: string;
  dark: number;
  clipId: string;
};

function hanok({ x, y, width: w, land, dark, clipId }: Hanok) {
  const roofHeight = w * 0.3;
  const tip = w * 0.5;
  const wall = w * 0.74;
  const wallHeight = w * 0.27;
  const left = x - wall / 2;

  const tile = mix("#4a5870", land, 0.25 + dark * 0.4);
  const plaster = mix("#f5f3ec", land, 0.12 + dark * 0.55);
  const wood = mix("#6b3a2c", land, 0.15 + dark * 0.4);
  const stone = mix("#9aa3b0", land, 0.25 + dark * 0.5);
  const paper = dark > 0.4 ? LAMPLIGHT : mix("#f4efe4", land, 0.12);

  const eaveY = r1(y - roofHeight * 0.22);
  const eaves =
    `M${r1(x - tip)} ${eaveY}Q${r1(x - w * 0.3)} ${r1(y + roofHeight * 0.06)} ${x} ${r1(y + roofHeight * 0.08)}` +
    `Q${r1(x + w * 0.3)} ${r1(y + roofHeight * 0.06)} ${r1(x + tip)} ${eaveY}`;
  const roof =
    `${eaves}Q${r1(x + w * 0.4)} ${r1(y - roofHeight * 0.4)} ${r1(x + w * 0.31)} ${r1(y - roofHeight * 1.02)}` +
    `Q${x} ${r1(y - roofHeight * 0.84)} ${r1(x - w * 0.31)} ${r1(y - roofHeight * 1.02)}` +
    `Q${r1(x - w * 0.4)} ${r1(y - roofHeight * 0.4)} ${r1(x - tip)} ${eaveY}Z`;
  const ridge = `M${r1(x - w * 0.325)} ${r1(y - roofHeight * 1.06)}Q${x} ${r1(y - roofHeight * 0.86)} ${r1(x + w * 0.325)} ${r1(y - roofHeight * 1.06)}`;

  // Three paper windows in the middle of five bays.
  const bay = wall / 5;
  const windows = [1, 2, 3]
    .map((i) => {
      const wx = left + bay * (i + 0.14);
      const wy = y + wallHeight * 0.24;
      const ww = bay * 0.72;
      const wh = wallHeight * 0.6;
      const bars = [1, 2, 3]
        .map(
          (k) =>
            `M${r1(wx + (ww * k) / 4)} ${r1(wy)}v${r1(wh)}M${r1(wx)} ${r1(wy + (wh * k) / 4)}h${r1(ww)}`,
        )
        .join("");
      return (
        `<rect x="${r1(wx)}" y="${r1(wy)}" width="${r1(ww)}" height="${r1(wh)}" fill="${paper}"/>` +
        `<path d="${bars}" stroke="${wood}" stroke-width="${r1(w * 0.005)}"/>`
      );
    })
    .join("");
  const posts = repeat(
    6,
    (i) =>
      `<rect x="${r1(left + bay * i - w * 0.009)}" y="${r1(y - roofHeight * 0.1)}" width="${r1(w * 0.018)}" height="${r1(wallHeight + roofHeight * 0.1)}" fill="${wood}"/>`,
  );
  const tiles = repeat(25, (i) => {
    const t = (i - 12) / 12;
    return `M${r1(x + t * w * 0.31)} ${r1(y - roofHeight)}Q${r1(x + t * w * 0.38)} ${r1(y - roofHeight * 0.4)} ${r1(x + t * w * 0.52)} ${r1(y + roofHeight * 0.1)}`;
  });

  return (
    `<rect x="${r1(left)}" y="${r1(y - roofHeight * 0.2)}" width="${r1(wall)}" height="${r1(wallHeight + roofHeight * 0.2)}" fill="${plaster}"/>` +
    windows +
    posts +
    `<rect x="${r1(x - wall * 0.55)}" y="${r1(y + wallHeight)}" width="${r1(wall * 1.1)}" height="${r1(w * 0.035)}" fill="${stone}"/>` +
    `<path d="M${r1(left)} ${y - 2}h${r1(wall)}v${r1(roofHeight * 0.2)}h${r1(-wall)}z" fill="${SHADOW}" opacity=".28"/>` +
    `<clipPath id="${clipId}"><path d="${roof}"/></clipPath><path d="${roof}" fill="${tile}"/>` +
    `<path clip-path="url(#${clipId})" d="${tiles}" fill="none" stroke="${mix(tile, SHADOW, 0.35)}" stroke-width="${r1(w * 0.008)}"/>` +
    `<path d="${ridge}" fill="none" stroke="${mix(tile, SHADOW, 0.4)}" stroke-width="${r1(w * 0.028)}" stroke-linecap="round"/>` +
    `<path d="${eaves}" fill="none" stroke="${mix(tile, "#ffffff", 0.22 * (1 - dark * 0.6))}" stroke-width="${r1(w * 0.014)}"/>`
  );
}

function canada(sky: Sky, id: string, random: () => number) {
  const haze = (amount: number) => mix(sky.bottom, sky.land, amount);
  const snow = mix("#ffffff", sky.land, 0.1 + sky.dark * 0.5);
  const farPine = mix("#1f5a55", sky.land, 0.35 + sky.dark * 0.4);
  const nearPine = mix("#1a4a4c", sky.land, 0.2 + sky.dark * 0.4);
  const near = [
    [70, 880, 330],
    [250, 890, 230],
    [860, 890, 250],
    [1370, 880, 300],
    [1530, 895, 380],
  ];

  return (
    `<path d="${hills(5, 560, 300, 7)}" fill="${haze(0.4)}"/>` +
    `<path d="${hills(5, 548, 290, 7)}" fill="url(#${id}-snowcap)"/>` +
    `<path d="${hills(14, 690, 120, 12)}" fill="${haze(0.7)}"/>` +
    repeat(26, (i) =>
      pine(
        i * 64 + random() * 30,
        735 + random() * 20,
        120 + random() * 90,
        farPine,
        mix(snow, sky.land, 0.25),
      ),
    ) +
    `<path d="M0 740Q400 690 820 735T1600 720V900H0Z" fill="${snow}"/>` +
    cabin(1130, 690, 250, sky) +
    near.map(([x, y, height]) => pine(x, y, height, nearPine, snow)).join("") +
    `<path d="M0 868Q500 830 1000 868T1600 850V900H0Z" fill="${mix(snow, sky.bottom, 0.2)}"/>`
  );
}

function pine(x: number, y: number, h: number, green: string, snow: string) {
  return repeat(4, (i) => {
    const w = h * (0.17 + i * 0.07);
    const top = y - h + i * h * 0.2;
    const bottom = top + h * 0.36;
    const rightSide = `M${r1(x)} ${r1(top)}Q${r1(x + w * 0.4)} ${r1(bottom - h * 0.1)} ${r1(x + w)} ${r1(bottom)}`;
    return (
      `<path d="${rightSide}Q${r1(x)} ${r1(bottom + h * 0.05)} ${r1(x - w)} ${r1(bottom)}Q${r1(x - w * 0.4)} ${r1(bottom - h * 0.1)} ${r1(x)} ${r1(top)}Z" fill="${green}"/>` +
      `<path d="${rightSide}Q${r1(x + w * 0.35)} ${r1(bottom - h * 0.04)} ${r1(x)} ${r1(top + h * 0.1)}Z" fill="${snow}"/>`
    );
  });
}

function cabin(x: number, y: number, w: number, sky: Sky) {
  const snow = mix("#ffffff", sky.land, 0.08 + sky.dark * 0.4);
  const wood = mix("#8a3b2e", sky.land, 0.15 + sky.dark * 0.4);
  const glass = sky.dark > 0.4 ? LAMPLIGHT : "#dcecf7";
  const left = x - w * 0.36;
  const width = w * 0.72;
  const logs = [0.08, 0.16, 0.24, 0.32]
    .map((k) => `M${left} ${y + w * k}h${width}`)
    .join("");
  const pane = (px: number) =>
    `<rect x="${px}" y="${y + w * 0.08}" width="${w * 0.17}" height="${w * 0.15}" fill="${glass}"/>`;

  return (
    `<path d="M${left} ${y + w * 0.36}V${y}L${x} ${y - w * 0.34}L${x + w * 0.36} ${y}V${y + w * 0.36}Z" fill="${wood}"/>` +
    `<path d="${logs}" stroke="${SHADOW}" stroke-opacity=".25" stroke-width="2"/>` +
    pane(x - w * 0.25) +
    pane(x + w * 0.08) +
    `<path d="M${x - w * 0.48} ${y + w * 0.1}L${x} ${y - w * 0.4}L${x + w * 0.48} ${y + w * 0.1}L${x + w * 0.42} ${y + w * 0.13}L${x} ${y - w * 0.28}L${x - w * 0.42} ${y + w * 0.13}Z" fill="${snow}"/>`
  );
}
