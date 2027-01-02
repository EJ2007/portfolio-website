# Eunjun's portfolio

A personal portfolio site for Eunjun Ko (EJ), a first-year Software Engineering co-op student at McGill. Visitors walk in through a hanok gate, see a Korean or Canadian scene under their own local sky, then find the projects.

## Read first

- `DESIGN.md`: every design decision, with colours, type, logo and behaviour. These are settled. Ask Eunjun before changing one.
- `PLAN.md`: build phases and what "done" means for each. Work on one phase at a time.
- `CONTENT.md`: the text for the site, and what Eunjun still has to supply.
- `prototypes/`: working versions of each design. Open `prototypes/index.html` in a browser. Match how they look and move, but rewrite the code properly instead of pasting it in.
- `logo/`: final SVG files.
- `media/`: project images to start from.

## Stack

- Next.js (App Router) with TypeScript, hosted on Vercel
- The app lives in `site/`. Run every npm command from there.
- Plain CSS with custom properties. No Tailwind or component library.
- Home draws with WebGL directly, in `site/src/lib/story/`
- three.js only for the globe, loaded when it scrolls into view, and the race on Goals, loaded when someone presses "Drive it"

Next.js changes often. Before writing Next.js code, read the matching guide in `site/node_modules/next/dist/docs/`.

## Commands

Run in `site/`:

- `npm run dev`: local site at http://localhost:3000
- `npm run lint` and `npx tsc --noEmit`: run after each change
- `npm run build`: must pass before a phase is finished

## Rules

- **Text:** keep all visible text in `site/src/content/en.ts`, never inside components. French and Korean versions come later as `fr.ts` and `ko.ts`.
- **Facts:** never invent facts about Eunjun, his role in a project, results or quotes. Follow the "Keep honest", "Don't claim" and "Don't publish" lists in `CONTENT.md`. If something in `CONTENT.md` is blank, leave that part off the page and tell Eunjun.
- **Pronouns:** he/him, as on his LinkedIn. Site text is in the first person.
- **Reading comes first:** the page must be readable without JavaScript, and the gate must never trap anyone behind it.
- **Motion:** follow `prefers-reduced-motion` everywhere. Pause canvas and 3D work when it is off screen or the tab is hidden.
- **Phones:** nothing scrolls sideways at 360px. Tap targets are at least 44px.
- **Accessibility:** visible keyboard focus, real buttons and links, alt text, and text contrast of at least 4.5 to 1.
- **Private details:** do not put an email, phone number or address on the site or in the repository until Eunjun says so.

## How to work with Eunjun

- Show each piece in the browser as soon as it runs, and ask for feedback before polishing.
- Explain choices briefly in plain words. This is also a chance for Eunjun to learn Next.js.
- Ask before adding a dependency, pushing to GitHub or deploying.
- When a design decision changes, update `DESIGN.md` in the same change.
