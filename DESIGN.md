# Portfolio design decisions

Last updated December 27, 2026. Open `prototypes/index.html` in a browser to see everything. `PLAN.md` has the build order and `CONTENT.md` has the text.

## Decided

| Topic | Decision |
|---|---|
| Home | Hanok gate opens on load, then the hero scene, then projects |
| Scenes | Korea (hanok village) and Canada (snow, pines, cabin), with a switch |
| Sky | Follows the visitor's clock. No slider |
| Globe journey | Keep. Stops: space, Seongnam, Chongqing, Montréal |
| Particle logo | Keep, EJ logo only. No flag, tiger or soccer ball for now. It is in the contact section |
| Cursor trails | Snow in Canada, 건곤감리 in Korea. Small, and easy to turn off |
| Goals track | Circuit Gilles Villeneuve in 3D with a car and flags. Eunjun edits a list in the code and picks which goals are public. Visitors can only look |
| Wind tunnel | Later, in the Lab, after Eunjun builds a version as a real project |
| Globe placement | Inside About, right after the bio, moving as you scroll through the story |
| Logo use | 8 in the header, 3 as the browser tab icon |
| First scene | Korea, with a switch that the site remembers |
| Languages | English at the plain addresses, French under `/fr` and Korean under `/ko`. Visitors choose. Nobody is moved to another language automatically |
| Build and hosting | Next.js on Vercel |
| Portrait photo | Not on Home. A casual one can go in About later. (Claude's suggestion, not yet confirmed by Eunjun.) |
| Brick race car | Dropped. The code is in `prototypes/dropped/` in case the car is useful on the goals track |
| Brush ink and twin ribbon trails | Dropped |
| Favourite logos | 1, 3, 4 and 8, with 8 liked most |
| Logo colours | Black, red, blue on light. White, red, blue on dark. Logo 8 is all black or all white with a coloured taegeuk |
| Taegeuk spin | Counterclockwise |

## Colours

| Name | Hex | Use |
|---|---|---|
| Night navy | `#0b1b3d` | Main dark background |
| Deep navy | `#071230` | Space, control bars |
| White | `#ffffff` | Light background, ink on dark |
| Ink black | `#111111` | Logo on light |
| Taegeuk red | `#cd2e3a` | Accent. On dark in the logo: `#e8404c` |
| Taegeuk blue | `#0047a0` | Support, and focus rings on light. On dark in the logo: `#4a90e8` |
| Sky blue | `#8fb8ee` | Focus rings on dark, map dots |
| Gate wood | `#7a332c` | Doors only |
| Dancheong green | `#1f6f63` | Eaves only |

Body text on light is `#0b1b3d`, with `#4a5876` for quieter text. On dark it is `#eef3fc` and `#afbedb`. Thin divider lines are `#cfd8e8` on light and `#2b3f6c` on dark.

## Type

- Headings: Hahmlet 800 (has Korean letters)
- Body: IBM Plex Sans KR 400, 500, 600
- Both are free on Google Fonts. Body is 16px or larger.

## Logo

- Files are in `logo/`, in on-light and on-dark versions. `favicon.svg` uses logo 3 and changes with the device's dark mode.
- The E is ☰ (건), the trigram for heaven.
- Avoid logo 8 below about 32px wide, because the taegeuk becomes a dot.

## Behaviour

- **Gate:** under 2 seconds. It plays when Home is opened or refreshed, but not when someone comes back to Home from another page or with the back button. A click or key press skips it, with no hint on screen. A button replays it. The speed is set by `--gate-wait` and `--gate-open` in `globals.css`.
- **Sky:** colours are set for key hours in `home.html` (`KEY`) and blended between them. It updates every five minutes. To preview an hour on the site, add `?hour=21` to the address. In the prototype, run `previewHour(21)` in the browser console.
- **Hero text:** a soft navy shade behind the text and header keeps white text at 4.5 to 1 or better at every hour. The sun and moon keep clear of the text and the menu.
- **Languages:** each has one text file, `en.ts`, `fr.ts` or `ko.ts`. English is the original, so change a fact there first. The header links to the same page in the other two languages. On phones those links are at the bottom of the page, because the menu fills the header. Changing language doesn't replay the gate. French follows Québec usage and Korean uses the formal 합니다 style. The résumé, sharing card and "not found" page are in English only.
- **Notice:** under the Home text, one line says the site is still being built. Remove `notice` from `en.ts`, `fr.ts` and `ko.ts`, and the note in `README.md` when it is finished.
- **Trails:** about 60% of the first size and faster to fade. They run only over the hero, stop when the mouse stops, never run on touch, and have an on/off button that the site remembers. The button is hidden where trails can't run.
- **Project pages:** one layout for every project, filled from `en.ts`: name, summary, result, links, pictures, then short titled sections. A win or result is bold, a plain date is quiet. Demo clips are silent videos that play only while on screen and can be paused.
- **Contact section:** two halves, like the taegeuk: text on red, and logo 8 on navy, because the red half of the taegeuk would vanish on red. The halves stack on phones.
- **Particle logo:** points fly in, move away from the pointer and burst on a click or tap. It loads just before it scrolls into view and pauses off screen. The plain logo shows until then, and stays with reduced motion or when the browser can't draw in 3D.
- **Globe:** it stays in view while the story scrolls past, and flies to each country in about 2.4 seconds. A pin marks each city. It spins slowly in space, rests at each stop, and can be dragged. On phones and tall screens it sits above the text. A dark shade keeps the text readable over the map. Without 3D, only the text shows. Each stop has room for a story and one or two photos under the city. Empty spots show as dashed boxes with `npm run dev` and never on the live site.
- **Goals track:** Circuit Gilles Villeneuve in Montréal at night, always dark like the globe. The circuit, islands, lakes, Casino, paddock and Biosphère use real outlines from OpenStreetMap, so its credit has to stay on the page. The road is about twice its real width, and building heights, trees, crowds and the skyline are made up.
  - One lap is one year, each month is a twelfth of it, and January 1 is the start line. The car drives to today's date, leaving a red line. Before the year starts it waits at the line under five red lights.
  - Red flags are to do and blue flags are done, with the same numbers as the list below the track. A month without a day puts the flag mid-month.
  - "Ride a lap" follows the car around the whole circuit in about 35 seconds, slower in corners, and names each month and the next goal. Dragging turns the island. Buttons switch years when there is more than one.
  - With reduced motion the car is already in place and there is no ride. Without 3D, only the text and the list show. To preview a date, add `?date=2027-06-10` to the address.
- **Goals list:** edit `site/my-goals.json`. It stays on Eunjun's computer and is never on GitHub. Only goals with `"public": true` are copied into the site, by `npm run dev` or `npm run build`. The page and its menu link appear once there is a public goal and `"examples": true` is removed. With `npm run dev`, the whole list shows and private goals are labelled. `"titles"` holds the French and Korean names. A goal without them shows its English title.
- **Penalty shootout:** a small hidden game. A soccer ball under the Soccer text on About opens it. There are five shots at six spots, and the keeper guesses left, middle or right. With reduced motion the ball and keeper change place at once.
- **Sharing card:** links to the site show `site/public/share.jpg`, a picture of the Korea scene at dusk with the Home text. Remake it when the hero or that text changes.
- **Reduced motion:** the gate opens at once, trails are off, demo clips show a still, the globe jumps instead of flying, and the car is already in place.
- **Dark and light:** scenes keep their own colours. Reading sections follow the device setting.
- **Phones:** everything works from 360px wide.

## Which prototype to follow

| Part of the site | File |
|---|---|
| Gate, scenes, sky, header | `prototypes/home.html` |
| Trails, flag shapes, logo 8 | `prototypes/shared.js` |
| Trails on their own | `prototypes/cursor.html` |
| Particle logo | `prototypes/particles.html` |
| Globe | `prototypes/journey.html`, `prototypes/land.js` |
| Goals circuit | None now. `prototypes/goals.html` was the first idea, replaced by the real Montréal circuit |

## Tabs

Only show a tab once its page is ready.

1. Home
2. Projects: ECHØ, Internship AutoApply and Gym Tracker, in that order
3. About: the globe journey, bio, experience, soccer, résumé
4. Goals: the 3D track
5. Lab: opens later, with Eunjun's own wind tunnel
6. Contact: a section on Home

## Inspiration

- [Thai Tran](https://thaimtl.github.io/): one personal scene carries the site
- [Yahya Hallani](https://yahya-hallani.dev/achievements/): results first, large type
- [Ian Wilson](https://ianwilson.dev/): one drawing that builds itself
- [McGill Physics Hackathon](https://www.hackathon.physics.mcgill.ca/): the grid trail that inspired the 건곤감리 trail
- [McHacks](https://mchacks.ca/): objects in the scene work as links
