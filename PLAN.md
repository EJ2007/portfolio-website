# Build plan

Finish one phase, let Eunjun try it, then start the next. The site goes online after phase 3, then grows.

## Phase 0: Set up

1. From the `Portfolio` folder, run `git init`.
2. Create the app:
   ```
   npx create-next-app@latest site --ts --app --src-dir --no-tailwind --eslint --use-npm --import-alias "@/*" --disable-git
   ```
3. Remove the starter page, styles and images.
4. Put `logo/favicon.svg` at `site/src/app/icon.svg` and delete the starter `favicon.ico`.
5. Add the colours and type from `DESIGN.md` as CSS custom properties. Load both fonts with `next/font`.
6. Create `site/src/content/en.ts` from `CONTENT.md`.

**Done when:** an empty page runs with the right fonts, colours and tab icon in light and dark mode, and lint, types and build pass.

Two things to know:
- The starter config can turn on `cacheComponents`. Every page here is static, so it isn't needed. With it on, Next.js hides old pages instead of removing them, which can catch out canvas and timer code.
- `create-next-app` adds its own `AGENTS.md`, and sometimes a `CLAUDE.md`, inside `site/`. Keep them. They cover Next.js itself.

## Phase 1: Home

Start from `prototypes/home.html` and `prototypes/shared.js`.

1. Scene: port the Korea and Canada drawings to a function that takes a place and an hour and returns the SVG.
2. Sky: read the visitor's clock after the page loads, and update every five minutes. Support `?hour=21` in the address for testing.
3. Korea and Canada switch, remembered in the browser.
4. Gate: plays when Home is opened or refreshed, with a click or key press to skip, and a replay button. Drive the opening with CSS animation so that a script error can't leave it closed.
5. Cursor trails: 건곤감리 in Korea, snow in Canada, with an on/off button.
6. Header with logo 8, the projects list, and the contact section.

**Done when:**
- the gate opens when Home is opened or refreshed, and stays away when someone comes back to Home from another page
- 6 am, noon, 7 pm and 10 pm all look right, with readable text, in both scenes
- with reduced motion on, there is no gate animation and no trail
- it works at 360px, 768px and 1440px wide

Watch for: the server doesn't know the visitor's time, so draw the sky in the browser and avoid a hydration mismatch. If two scenes share a page, their SVG gradient ids must differ.

## Phase 2: Projects

1. A list page and one page per project, built from `en.ts`.
2. Each project page: the problem, how it works, what Eunjun did, a demo or screenshots, and links. Starter images are in `media/`. Convert the GIFs to video or WebP so pages stay fast, and show a still image when reduced motion is on.

**Done when:** adding a project means adding one entry to `en.ts` and its images, with no new component.

## Phase 3: About, then go online

1. About page with a short bio, experience, soccer and the résumé link. The globe comes in phase 4.
2. Interactive particle logo (logo 8) in the contact section, from `prototypes/particles.html`. Show the plain SVG until it loads.
3. Page titles, descriptions, a share image, a "not found" page and a sitemap.
4. Create a GitHub repository and push. Ask Eunjun whether it should be public or private.
5. In Vercel, import the repository and set **Root Directory** to `site`.

**Done when:** the live address works on a real phone, and Lighthouse scores 90 or more for performance and accessibility on Home.

## Phase 4: Globe journey, inside About

Start from `prototypes/journey.html` and `prototypes/land.js`.

1. The globe stays in place while the story scrolls beside it: space, Korea, China, Canada.
2. On phones, the globe sits above the text.
3. With reduced motion, it jumps between stops.

The cities are in `CONTENT.md`: Seongnam, Chongqing and Montréal.

**Needs first:** Eunjun's story and photos for each stop.

## Phase 5: Goals track in 3D

The circuit is the real Circuit Gilles Villeneuve in Montréal. See `DESIGN.md`.

1. A small 3D circuit with 12 months, a car at today's date and a flag for each goal.
2. Goals live in one list, each with a title, a date, done or not, and public or not. Goals that aren't public must be left out of the build, not just hidden on the page.
3. Visitors can look but not edit. A plain text list sits below the track.

`prototypes/dropped/brick-car.html` has a 3D car that could be simplified for this.

## Phase 6: Languages and extras

1. French at `/fr` and Korean at `/ko`, with links between them. The text is in `fr.ts` and `ko.ts`.
2. A recording of AutoApply and new Gym Tracker screenshots on their project pages.
3. A hidden penalty shootout under Soccer on About.

**Done when:** Eunjun has read the French and Korean text and is happy with it.

How the pages are arranged: `src/views/` has one file per page. The files in `src/app/(en)` and `src/app/(translated)/[lang]` only pick the language and show a view.

## Phase 7: Redesign

Eunjun chose the direction on December 27, 2026. The decisions are in `DESIGN.md`. This replaced the wooden gate, flat scenes, cursor trails and red contact section from phases 1 and 3.

1. Compare a clear and a dense look for the triangles. Clear won.
2. The new Home: valley, triangles and four skies.
3. Make it work on slow phones, with reduced motion, and without 3D or JavaScript.
4. Give Projects, About, Goals and "not found" the same look, in navy.
5. Remove old code, update these documents and remake the sharing card.

**Done when:** it feels smooth on a real phone, Lighthouse scores 90 or more for performance and accessibility on Home, and Eunjun has said to put it online.

How Home is built: `site/src/components/story.tsx` has the sections as ordinary HTML. `site/src/lib/story/field.ts` draws one canvas behind them and reads each section's `data-shape`. The shapes are in `shapes.ts` and the valley in `valley*.ts`.

## Phase 8: Race on the goals track

Eunjun built the race sim himself and handed it over on December 29, 2026. The decisions are in `DESIGN.md`.

1. Open it from the map with "Drive it", with goal signs and month boards beside the road.
2. Text in all three languages, credits, and buttons for phones.
3. Load it in small steps so the page doesn't freeze, and lower the quality quickly on slower computers.
4. Make the map match the sim, and add a filmed lap, a small map and a switch for the driving assists.

**Done when:** it feels smooth on Eunjun's Mac and on a real phone, the MFE team is happy to have MFE 26 on a public site, and Eunjun has said to put it online.

How it is built: `site/src/components/goals-map.tsx` is the map and `goals-film.tsx` the filmed lap. `site/scripts/film/` has the tools that made their files. The old night map (`track.ts`, `circuit.ts`, `island.ts` and `race-car.ts` in `site/src/lib/`) isn't used any more, and can go once Eunjun is happy with the new one. `site/src/components/goals-race.tsx` has the buttons and text. The sim is in `site/src/lib/race/`, and `race.d.ts` lists everything the page can ask it for. After updating three.js, check that its shadows still show, because `gfx.js` replaces part of three.js's light code.

## Later

- Use 건곤감리 for something new. The old cursor trail is in `prototypes/cursor.html` and `prototypes/shared.js`.
- The four skies on the other pages, if Eunjun wants them there too.
- Lab tab, with the wind tunnel Eunjun builds. `prototypes/later/wind-tunnel.html` is a reference for how it could look.
