# Filming the circuit

These made the files in `site/public/goals/`. Use them again only if the sim changes. They need a Mac and Chrome.

Work in a copy of `site/`, so nothing here ends up on the live site.

1. Copy `page.txt` to `src/app/(en)/zz-shots/page.tsx` in the copy.
2. For more detail than the sim can show live, change these in the copy:
   - `src/lib/race/gfx.js`, level `ultra`: `people: 260`, `lod0: 85`, `lod1: 320`, `grass: 190`
   - `src/lib/race/flora.js`: `cap = [400, 1500]`, `need` with `+ 24`, the grass loop from `-b`, and `budget = 999`
3. Run `npm run build` and `npx next start -p 3100` in the copy.
4. Run `python3 receive.py <folder>`. It saves what the page sends, and only listens on this computer.

**Film:** open `http://localhost:3100/zz-shots#lap,0,9000`. It takes about 30 minutes and has to stay in front, or run in headless Chrome. The second number is the frame to start saving from, so a stopped film can carry on from a camera cut. `lap-info.json` lists the camera cuts. They are at frames 421, 722, 1083, 1384, 1805 and 2106, and the same again every 2106 frames.

Then `swiftc -O encode.swift -o encode`, and:

- `./encode <folder>/lap lap-1080.mp4 hevc 1920 1080 0.5 1`
- `./encode <folder>/lap lap-720.mp4 h264 1280 720 0.5 2`

`lap.json` is how far around the lap the car is at each second. It goes in `src/lib/goals-film.ts`.

**Pictures:** open `http://localhost:3100/zz-shots`, wait until `news.ready` is true, and run in the console:

```js
race.test().jump(4300);
const look = { fog: 0.00005, passes: 12, shadows: true };
await aerial({ ...look, name: "goals-wide", width: 3840, height: 1920, out: 2880, from: [940, 690, 330], at: [-330, 0, -430], angle: 44 });
await aerial({ ...look, name: "goals-tall", width: 1800, height: 3200, out: 1260, from: [60, 980, 860], at: [-215, 0, -400], angle: 68, clear: 0.22, soft: 0.08 });
```

Each also saves a `.json` with where the lap is in the picture. Half of those points go in `src/lib/goals-map.ts`.
