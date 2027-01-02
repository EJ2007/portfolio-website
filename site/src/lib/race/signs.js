// The goals and months beside the road. A lap is a year, so each sign stands at
// its date.
import * as THREE from "three";
import { LEN, BL, BR, WL, WR, get, place } from "./track.js";
import { FONT, std } from "./gfx.js";

const NAVY = "#0b1c46";
const RED = "#cf2e3c";
const BLUE = "#0a4fa8";

/** Breaks a title into at most two lines that fit `width`. */
function lines(pen, text, width) {
  const words = text.split(" ");
  const out = [""];
  for (const word of words) {
    const longer = `${out[out.length - 1]} ${word}`.trim();
    if (out.length < 2 && out[0] && pen.measureText(longer).width > width)
      out.push(word);
    else out[out.length - 1] = longer;
  }
  return out;
}

function picture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const goalPicture = ({ title, when, done }, number) =>
  picture(1024, 384, (pen) => {
    pen.fillStyle = NAVY;
    pen.fillRect(0, 0, 1024, 384);
    // The same flag as on the map and in the list.
    pen.fillStyle = done ? BLUE : RED;
    pen.beginPath();
    for (const [x, y] of [
      [0, 0],
      [270, 0],
      [215, 192],
      [270, 384],
      [0, 384],
    ])
      pen.lineTo(x, y);
    pen.fill();
    pen.fillStyle = "#ffffff";
    pen.textBaseline = "middle";
    pen.textAlign = "center";
    pen.font = `600 230px ${FONT.name}`;
    pen.fillText(String(number), 112, 204);
    pen.textAlign = "left";
    pen.font = `600 92px ${FONT.name}`;
    const rows = lines(pen, title, 690);
    rows.forEach((row, i) =>
      pen.fillText(row, 300, rows.length > 1 ? 86 + i * 104 : 140, 690),
    );
    pen.fillStyle = "#bcd3f7";
    pen.font = `500 72px ${FONT.name}`;
    pen.fillText(when, 300, rows.length > 1 ? 312 : 258, 690);
  });

const monthPicture = (name) =>
  picture(512, 192, (pen) => {
    pen.fillStyle = "#f4f6fb";
    pen.fillRect(0, 0, 512, 192);
    pen.fillStyle = NAVY;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `600 124px ${FONT.name}`;
    pen.fillText(name, 256, 102, 470);
  });

/** `goals` is described in race.d.ts. */
export function buildSigns(scene, goals) {
  const group = new THREE.Group();
  const metal = std({ color: "#5c636b", roughness: 0.5 }, { key: "signpost" });
  const back = std({ color: "#39404c", roughness: 0.7 }, { key: "signpost" });

  /** A board that faces the cars as they come. `side` is 1 for the right. */
  function board(at, side, width, height, bottom, map) {
    const wall = side > 0 ? get(WR, at) + get(BR, at) : get(WL, at) + get(BL, at);
    const spot = place(at, side * (wall + 0.9 + width / 2));
    const sign = new THREE.Group();
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      std({ map, roughness: 0.6, envMapIntensity: 0.4 }, { key: "sign" }),
    );
    face.position.set(0, bottom + height / 2, 0.07);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.1),
      back,
    );
    box.position.set(0, bottom + height / 2, 0);
    sign.add(face, box);
    for (const x of [-width * 0.36, width * 0.36]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, bottom + height, 8),
        metal,
      );
      post.position.set(x, (bottom + height) / 2, -0.12);
      sign.add(post);
    }
    sign.position.set(spot.x, 0, spot.z);
    // Turned a little towards the road, so it can be read for longer.
    sign.rotation.y = Math.atan2(-spot.tx, -spot.tz) + side * 0.22;
    sign.traverse((part) => {
      part.castShadow = part.receiveShadow = true;
    });
    group.add(sign);
  }

  let last = -Infinity;
  goals.flags.forEach((flag, i) => {
    // Goals in the same month stand one after another.
    const at = Math.max(flag.place * LEN, last + 45);
    last = at;
    board(at, -1, 6.4, 2.4, 4.1, goalPicture(flag, i + 1));
  });
  goals.months.forEach((name, i) =>
    board((i / 12) * LEN + 6, 1, 3.6, 1.35, 4.1, monthPicture(name)),
  );
  scene.add(group);
}
