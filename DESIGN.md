# Portfolio design decisions

Last updated December 28, 2026. Open `prototypes/index.html` in a browser to see everything. `PLAN.md` has the build order and `CONTENT.md` has the text.

## Decided

| Topic | Decision |
|---|---|
| Home | One long story. A triangle gate opens onto a 3D valley, which breaks into triangles as you scroll. They take a new shape for each section: the hanok or cabin, a hand (ECHØ), a form (AutoApply), a dumbbell (Gym Tracker), a globe, a soccer ball, the circuit and the EJ logo |
| Other pages | Projects, About and Goals keep their own pages, in navy only for now |
| Scenes | Korea (a hanok) and Canada (a log cabin in snow), with a switch |
| Four skies | Home follows the visitor's clock. Sunrise from 5:00, day from 8:00, sunset from 17:00, night from 20:30. No slider |
| Triangles | The clear look: outlined triangles with space between them, not a dense cloud |
| Globe journey | Keep. Stops: space, Seongnam, Chongqing, Montréal |
| EJ logo in triangles | The last shape on Home, in the contact section. It bursts on a click or tap |
| Cursor trails | Dropped from the site. Eunjun wants to use 건곤감리 for something else, so the idea stays in `prototypes/cursor.html` and `prototypes/shared.js` |
| Goals track | Circuit Gilles Villeneuve from above, in the look of Eunjun's race sim, with a car and flags. Eunjun edits a list in the code and picks which goals are public. Visitors can't edit goals, but they can watch a filmed lap or drive the circuit in the sim |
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
| Logo colours | Navy or black, red, blue on light. White, red, blue on dark. Logo 8 is all black or all white with a coloured taegeuk |
| Taegeuk spin | Counterclockwise |

## Colours

| Name | Hex | Use |
|---|---|---|
| Night navy | `#0b1b3d` | Main background, and text on a light sky |
| Deep navy | `#071230` | Edges of the background, space, control bars |
| Glow | `#12285a` | The soft light in the navy background |
| White | `#ffffff` | Text and logo on dark |
| Taegeuk red | `#cd2e3a` | Main buttons and flags. On dark in the logo: `#e8404c` |
| Taegeuk blue | `#0047a0` | Labels and focus rings on a light sky. On dark in the logo: `#4a90e8` |
| Sky blue | `#8fb8ee` | Labels, results and focus rings on dark, map dots |
| Quiet text | `#afbedb` | Dates and details on dark |
| Dancheong green | `#1f6f63` | The pitch in the penalty shootout |

The base colours are in `site/src/app/globals.css`. Home's four skies change them in `site/src/components/skies.module.css`, and the triangle colours for each sky are in `site/src/lib/story/skies.ts`. At night and sunset the triangles glow. By day and at sunrise they look like ink on paper. The hanok and dumbbell have extra dark triangles and a little less white, so their thin parts show.

## Type

- Headings: Hahmlet 400, large, with tight letter spacing (has Korean letters)
- Body: IBM Plex Sans KR 400, 500, 600
- Both are free on Google Fonts. Body is 17px, or 18px on Home.

## Buttons and lines

- One red pill for the main action. Everything else is plain underlined text. Both are in `site/src/components/buttons.module.css`. At sunset the pill is white.
- Few lines and boxes. Space separates things instead. Pictures have 16px corners.

## Logo

- Files are in `logo/`, in on-light and on-dark versions. `favicon.svg` uses logo 3 and changes with the device's dark mode.
- The E is ☰ (건), the trigram for heaven.
- Avoid logo 8 below about 32px wide, because the taegeuk becomes a dot.

## Behaviour

- **Gate:** made of triangles with the taegeuk on its doors, and under 2 seconds. It plays when the top of Home is opened or refreshed, but not when someone comes back from another page, uses the back button, or opens a link to a section. A click or key press skips it, with no hint on screen. A button replays it. The words never depend on it: they appear by themselves after 1.2 seconds, and if the 3D isn't ready by then the gate is skipped. Its speed is `GATE` in `site/src/lib/story/field.ts`.
- **Sky:** the valley's colours blend through the day and update every five minutes. The background below it is one of the four skies. To preview an hour, add `?hour=21` to the address.
- **Text over the picture:** a soft shade behind the words keeps them readable over the triangles, at about 4.5 to 1 or better. The sun stays behind the ridges or above the frame, and the moon keeps to the right.
- **Scrolling:** one swipe goes to the next section of Home, with a finger, trackpad or mouse. The page sets off at once and never pulls anyone back. Keys, links and the scroll bar work as usual. With reduced motion, no 3D, or a window too short for a section, the page scrolls normally. Two other ideas were tried and dropped: holding sections still felt frozen, and slowing the words couldn't be felt.
- **Loading:** everything starts as soon as the page's code arrives. Two background workers build the valley and the shapes at the same time, away from the page. Only the gate and the hanok or cabin are made first, and the other shapes follow while the valley is on screen.
- **Slow devices:** phones get fewer triangles, and any device that can't keep up draws fewer pixels.
- **Languages:** each has one text file, `en.ts`, `fr.ts` or `ko.ts`. English is the original, so change a fact there first. The header links to the same page in the other two languages. On phones those links are at the bottom of the page, because the menu fills the header. Changing language doesn't replay the gate. French follows Québec usage and Korean uses the formal 합니다 style. The résumé, sharing card and "not found" page are in English only.
- **Notice:** under the Korea and Canada buttons on Home, one line says the site is still being built. Remove `notice` from `en.ts`, `fr.ts` and `ko.ts`, and the note in `README.md` when it is finished.
- **Project pages:** one layout for every project, filled from `en.ts`: name, summary, result, links, pictures, then short titled sections. A win or result is sky blue, a plain date is quiet. On Home, each project can have a `pitch` with its own headline and shape. Without one, its name, summary and the hanok or cabin show. Demo clips are silent videos that play only while on screen and can be paused.
- **Header:** on Home it stays in view, white over the valley and in the colours of the sky below it. Wide screens also get a résumé button. The menu starts with Home, which opens the same page as the logo. On narrow phones the French menu sits below the logo, because its words are longer.
- **Contact:** the last section of Home, with the email, GitHub and LinkedIn. Every other page ends with a strip that has the logo, the same words and the same links.
- **Globe:** it stays in view while the story scrolls past, and flies to each country in about 2.4 seconds. A pin marks each city. It spins slowly in space, rests at each stop, and can be dragged. On phones and tall screens it sits above the text. A dark shade keeps the text readable over the map. Without 3D, only the text shows. Each stop has room for a story and one or two photos under the city. Empty spots show as dashed boxes with `npm run dev` and never on the live site.
- **Goals track:** a picture of Circuit Gilles Villeneuve from above, made with Eunjun's race sim at its highest quality. The island is in low afternoon sun, and everything around it fades into the page's navy. There is a wide picture, and a tall one for phones and tall windows. It replaced the night map in 3D on January 2, 2027, because Eunjun wanted the map to match the sim. Visitors can't turn the island any more.
  - The circuit, islands, lakes and buildings use real outlines from OpenStreetMap, so its credit has to stay on the page. Trees, crowds and the city are made up.
  - One lap is one year, each month is a twelfth of it, and January 1 is the start line. A round photo of MFE 26 points at today's date, with a red line from the start to it. Before the year starts it waits at the line.
  - Red flags are to do and blue flags are done, with the same numbers as the list below the track. A month without a day puts the flag mid-month. Flags that would overlap share a pole. Month names move away from flags. A flag opens to show its goal and date when the mouse is over it, on a tap, or with the keyboard, and flags on one pole open together.
  - Flags, names and the car are ordinary page elements on top, so goals can change without a new picture, and the map works without 3D or JavaScript. Buttons switch years when there is more than one. To preview a date, add `?date=2027-06-10` to the address.
- **Small map:** a white outline of the circuit in the top right corner of both the race and the film. The race shows all six cars, and the film shows MFE 26.
- **Goals film:** "Watch a lap" plays one lap filmed in the sim, with TV cameras and no sound. It was drawn frame by frame with more grass, trees and crowd than the sim can show live. The month and the next goal are text on top, never in the film. It can be paused, and it goes back to the map at the end. It only downloads when someone presses the button. Phones and older browsers get a smaller file.
- **Goals race:** "Drive it" on the map opens Eunjun's own race sim in the same place. The map stays because it shows the whole year at once, and the sim's 6 MB is only downloaded when someone wants to drive.
  - One lap against five cars, in low afternoon sun or rain. Each goal is a numbered sign on the left of the road at its date, and each month has a board on the right.
  - Visitors can change the camera (behind, driver's seat, trackside, TV) and the car (MFE 26 or F1-style), and turn on rain, sound and full screen. Changing the car restarts the race. "Assists" starts on: it brakes for corners and helps steer. It can be switched off at any time, and then the visitor does all of it. Arrow keys or WASD drive, and Escape goes back to the map. On phones the car speeds up by itself, with buttons to steer and brake.
  - The race starts with five red lights that come on one by one and then go out. Eunjun likes these, so keep them.
  - It picks a quality level from the graphics card and lowers it when frames are slow. An Apple M2 starts at medium.
  - With reduced motion there is no "Drive it" or "Watch a lap" button. Without 3D, "Drive it" says that the race can't start here.
  - The credits for the circuit data and trees, and "Not affiliated with Formula 1", have to stay on the page. MFE 26 was modelled by eye from photos, without sponsor logos or the university crest.
- **Goals list:** edit `site/my-goals.json`. It stays on Eunjun's computer and is never on GitHub. Only goals with `"public": true` are copied into the site, by `npm run dev` or `npm run build`. The page and its menu link appear once there is a public goal and `"examples": true` is removed. With `npm run dev`, the whole list shows and private goals are labelled. `"titles"` holds the French and Korean names. A goal without them shows its English title.
- **Penalty shootout:** a small hidden game. A soccer ball under the Soccer text on About opens it. There are five shots at six spots, and the keeper guesses left, middle or right. With reduced motion the ball and keeper change place at once.
- **Sharing card:** links to the site show `site/public/share.jpg`, a picture of the Korean valley at 19:42 with the Home text. Remake it when the valley or that text changes.
- **Reduced motion:** there is no gate, nothing drifts, and shapes change without flying. Demo clips show a still, the globe jumps instead of flying, and the car is already in place.
- **Without 3D:** Home shows the flat drawing of the hanok village or cabin from `site/src/lib/scene.ts`. **Without JavaScript:** all the text shows on navy.
- **Phones:** everything works from 360px wide.

## Which prototype to follow

| Part of the site | File |
|---|---|
| Home: gate, valley, triangles, four skies | `prototypes/constellation.html` and its three scripts |
| The flat drawing, used without 3D | `prototypes/home.html` |
| 건곤감리 trail, for later | `prototypes/cursor.html`, `prototypes/shared.js` |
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
- [McGill Physics Hackathon](https://www.hackathon.physics.mcgill.ca/): the grid trail that inspired the 건곤감리 idea
- [McHacks](https://mchacks.ca/): objects in the scene work as links
