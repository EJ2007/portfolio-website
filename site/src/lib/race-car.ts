// A simple open-wheel racing car, and the start lights it waits for.

import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  SphereGeometry,
} from "three";
import { HALF_ROAD } from "./circuit";
import { colour, matte } from "./island";

/** How long the car is before it is scaled. It points along x. */
export const CAR_LENGTH = 0.58;

const box = (long: number, high: number, wide: number) =>
  new BoxGeometry(long, high, wide);

export function buildCar(red: string, blue: string) {
  const car = new Group();
  const white = matte("#ffffff");
  const black = matte("#0a0d16");
  const redPaint = matte(red);
  const bluePaint = matte(blue);
  const add = (part: Mesh, x: number, y: number, z = 0) => {
    part.position.set(x, y, z);
    car.add(part);
  };

  // The body seen from the side: rear, engine cover, cockpit, nose.
  const side = new Shape();
  side.moveTo(-0.23, 0.04);
  side.lineTo(0.27, 0.04);
  side.lineTo(0.27, 0.06);
  side.lineTo(0.07, 0.115);
  side.lineTo(-0.02, 0.105);
  side.lineTo(-0.06, 0.165);
  side.lineTo(-0.23, 0.09);
  const body = new ExtrudeGeometry(side, { depth: 0.09, bevelEnabled: false });
  add(new Mesh(body, white), 0, 0, -0.045);
  add(new Mesh(new SphereGeometry(0.032, 16, 12), redPaint), 0.01, 0.135);
  add(new Mesh(box(0.05, 0.012, 0.27), redPaint), 0.28, 0.04);
  add(new Mesh(box(0.07, 0.014, 0.22), redPaint), -0.24, 0.17);
  // The rear light.
  const light = new MeshBasicMaterial({ color: colour("#ff3b46") });
  add(new Mesh(box(0.012, 0.022, 0.03), light), -0.236, 0.07);
  for (const half of [-1, 1]) {
    add(new Mesh(box(0.18, 0.06, 0.06), bluePaint), -0.05, 0.07, half * 0.075);
    add(new Mesh(box(0.08, 0.1, 0.008), bluePaint), -0.24, 0.13, half * 0.11);
    for (const [x, wide] of [
      [0.17, 0.05],
      [-0.16, 0.065],
    ]) {
      const wheel = new CylinderGeometry(0.055, 0.055, wide, 20);
      wheel.rotateX(Math.PI / 2);
      add(new Mesh(wheel, black), x, 0.055, half * 0.125);
    }
  }
  return car;
}

/** A frame over the start line with five red lights. Points along x. */
export function buildStartLights() {
  const frame = new Group();
  const metal = matte("#8ea3cc");
  const high = 0.27;
  const wide = HALF_ROAD + 0.05;
  for (const half of [-1, 1]) {
    const post = new Mesh(box(0.02, high, 0.02), metal);
    post.position.set(0, high / 2, half * wide);
    frame.add(post);
  }
  const beam = new Mesh(box(0.03, 0.06, wide * 2 + 0.02), metal);
  beam.position.y = high;
  frame.add(beam);

  const lamp = new MeshBasicMaterial();
  for (let i = -2; i <= 2; i++) {
    const light = new Mesh(new SphereGeometry(0.017, 14, 10), lamp);
    light.position.set(-0.02, high, i * 0.05);
    frame.add(light);
  }
  const setLit = (lit: boolean) => {
    lamp.color = colour(lit ? "#ff2b38" : "#2a1520");
  };
  setLit(true);
  return { frame, setLit };
}
