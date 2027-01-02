import type { SiteContent } from "./types";

// All visible English text. It comes from the "Ready" parts of CONTENT.md.
// Check the "Keep honest", "Don't claim" and "Don't publish" lists there
// before changing a fact. Anything still under "Needed" stays out of this file.

export const en: SiteContent = {
  lang: "en",

  meta: {
    title: "Eunjun Ko",
    description:
      "I'm Eunjun Ko, a first-year Software Engineering co-op student at McGill.",
    about:
      "Growing up in Korea, China and Canada, plus my experience, education and soccer.",
    projects:
      "ECHØ, Internship AutoApply and Gym Tracker: what I built, how it works and what was hard.",
    goals:
      "My goals for the year on a lap of Montréal's Circuit Gilles Villeneuve, which you can also drive.",
    shareImageAlt:
      "A Korean hanok in a mountain valley at dusk, with the words: Hi, I'm EJ.",
  },

  // Only link to a page or section once it is ready. The Goals link shows by
  // itself once there are public goals.
  nav: {
    label: "Main",
    home: "Home",
    languages: "Other languages",
    resume: "Résumé",
    links: [
      { label: "Projects", href: "/projects" },
      { label: "About", href: "/about" },
      { label: "Goals", href: "/goals" },
      { label: "Contact", href: "/#contact" },
    ],
  },

  home: {
    heading: "Hi, I'm EJ.",
    intro:
      "I'm Eunjun Ko, a first-year Software Engineering co-op student at McGill.",
    status: "Looking for a Summer 2027 internship.",
    notice:
      "This site is still being built, so some information may be missing or incorrect.",
    story: {
      seeProjects: "See projects",
      seeProject: "See the project",
      learn: "I learn best when I'm building something I'll actually use",
      journey: {
        text: "Moving between three high schools meant starting over many times, and it taught me to find my footing quickly.",
        link: "More about me",
      },
      soccer: {
        heading: "Good defence wins games",
        text: "I've played centre-back in competitive soccer since I was young, and it taught me to lead from the back.",
      },
      goals: {
        heading: "One lap is one year",
        label: "On Montréal's Circuit Gilles Villeneuve",
        text: "Every flag is one of my goals, placed on the lap by its date.",
        link: "See my goals",
      },
      contact: "Let's build something",
    },
  },

  scene: {
    label: "Scene",
    korea: "Korea",
    canada: "Canada",
    replayGate: "Replay gate",
  },

  projectList: { heading: "Projects" },

  projectPage: {
    back: "All projects",
    caveat: "Keep in mind",
    builtWith: "Built with",
    next: "Next project",
  },

  projects: [
    {
      slug: "echo",
      name: "ECHØ",
      summary:
        "Your laptop can hear your hands. ECHØ turns an ordinary laptop into a sonar that reads hand gestures, with no camera and no extra hardware.",
      cover: "/projects/echo.svg",
      date: "November 2026",
      result:
        "Winner of the Human First track at McGill CodeJam 16, November 2026. Built in 36 hours by a team of four.",
      pitch: {
        headline: "Your laptop can hear your hands",
        label: "ECHØ, winner of the Human First track at McGill CodeJam 16",
        text: "ECHØ turns an ordinary laptop into a sonar that reads hand gestures, with no camera and no extra hardware. Built in 36 hours by a team of four.",
        shape: "hand",
      },
      media: [
        {
          type: "video",
          src: "/projects/echo/hero.mp4",
          still: "/projects/echo/hero.webp",
          alt: "The ECHØ website, with a flower drawn in white dots beside the words: Your laptop can hear your hands.",
          caption: "The ECHØ website.",
          width: 900,
          height: 538,
        },
        {
          type: "video",
          src: "/projects/echo/care.mp4",
          still: "/projects/echo/care.webp",
          alt: "A 3D scene of a patient in bed signalling a caregiver's phone with a hand gesture.",
          caption: "Care: calling for help without reaching a button.",
          width: 900,
          height: 540,
        },
        {
          type: "video",
          src: "/projects/echo/lock.mp4",
          still: "/projects/echo/lock.webp",
          alt: "A 3D scene of a hand gesture in front of a laptop that shows a blocked site.",
          caption: "Lock: a blocked site looks like it's down.",
          width: 900,
          height: 452,
        },
        {
          type: "video",
          src: "/projects/echo/habit.mp4",
          still: "/projects/echo/habit.webp",
          alt: "A 3D scene of a person scratching their arm beside a laptop, with the message: Hands down for a moment.",
          caption: "Habit: a gentle reminder to stop scratching.",
          width: 900,
          height: 454,
        },
      ],
      sections: [
        {
          heading: "How it works",
          text: "The speaker plays a 20 kHz tone that most adults can't hear. A moving hand shifts the pitch of the echo, and a small neural network in the browser reads that shift as a gesture, about 12 times a second. No audio is stored.",
        },
        {
          heading: "Three apps",
          items: [
            "Care: a patient who can't reach a call button signals a caregiver with a hand gesture.",
            "Lock: a Chrome extension that makes blocked sites look like they're down until a parent enters a secret set of gestures.",
            "Habit: notices scratching, ignores typing and gives a gentle reminder.",
          ],
        },
        {
          heading: "What I did",
          text: "I built and trained the feature that detects scratching. I also worked on the website, including its 3D scenes, and helped the team agree on which apps to build, what to demo and how to finish testing on time.",
        },
        {
          heading: "What was hard",
          text: "Background noise made the model less accurate. We fixed it by tuning the confidence thresholds and recalibrating to the room.",
        },
        {
          heading: "Numbers",
          items: [
            "48 of 50 gestures recognised in live tests (96%), on our calibrated demo laptop",
            "14 of 15 scratches caught in a live test",
            "202 recordings from 5 people",
            "About 32,000 parameters, 128 KB",
          ],
        },
        {
          heading: "Team",
          text: "Ian Wilson, Yahya Hallani, Michael Lulic and Eunjun Ko",
        },
        {
          heading: "How we worked",
          text: "Four people directed five AI coding agents through one shared GitHub board.",
        },
      ],
      caveat:
        "This is a proof of concept, not a medical device. The model is much weaker on people it has never seen.",
      builtWith: [
        "Python",
        "PyTorch",
        "React",
        "TypeScript",
        "Vite",
        "ONNX Runtime Web",
      ],
      links: [
        { label: "Live site", href: "https://echo-codejam16.vercel.app" },
        { label: "Code", href: "https://github.com/I-ala-Wilson/codejam16" },
      ],
    },
    {
      slug: "internship-autoapply",
      name: "Internship AutoApply",
      summary:
        "A free Chrome extension that fills out job applications in one click, from a profile stored only in your browser.",
      cover: "/projects/internship-autoapply.svg",
      date: "December 2026",
      pitch: {
        headline: "Applications filled in one click",
        label: "Internship AutoApply, December 2026",
        text: "A free Chrome extension that fills out job applications from a profile stored only in your browser.",
        shape: "form",
      },
      media: [
        {
          type: "video",
          src: "/projects/internship-autoapply/fill.mp4",
          still: "/projects/internship-autoapply/fill.webp",
          alt: "The extension's panel on a practice job application. One click on Fill this page fills the form, then the panel says: Filled 23 of 27 fields, 4 need you, 2 to check.",
          caption:
            "Filling a practice form for a made-up applicant, at real speed.",
          width: 1280,
          height: 800,
        },
      ],
      sections: [
        {
          heading: "Why I built it",
          text: "While applying to internships, I got tired of retyping the same details.",
        },
        {
          heading: "How it works",
          text: 'It scans the page, works out what each field is asking, matches it to a saved profile and reports what still needs attention, such as "Filled 18 of 22 fields".',
        },
        {
          heading: "Main choice",
          text: "I used rules instead of AI calls because the task didn't need AI. That keeps it free, predictable and private.",
        },
        {
          heading: "You stay in control",
          text: "It marks anything it isn't sure about for you to check, never overwrites an answer and never presses Submit.",
        },
        {
          heading: "What was hard",
          text: "Workday forms have slow searchable dropdowns and fields that undo values set by code. The extension imitates real typing, waits for lists to load and checks that each value stuck.",
        },
        {
          heading: "A bug I remember",
          text: "It once entered 09/2009 instead of 09/2026. I traced it to detecting the month and year together, and fixed it by handling each one separately.",
        },
        {
          heading: "Proudest moment",
          text: "The first time it filled out an entire page on its own.",
        },
        {
          heading: "Testing",
          text: "60+ end-to-end tests on local practice forms, in English and French.",
        },
        {
          heading: "How I built it",
          text: "With Claude Code as my coding assistant, including custom review and debugging agents.",
        },
      ],
      builtWith: [
        "TypeScript",
        "Chrome Extensions (Manifest V3)",
        "Vite",
        "Playwright",
      ],
      links: [
        {
          label: "Code and install guide",
          href: "https://github.com/EJ2007/internship-autoapply",
        },
      ],
    },
    {
      slug: "gym-tracker",
      name: "Gym Tracker",
      summary:
        "A workout tracker for building routines, logging sets and seeing the week add up.",
      cover: "/projects/gym-tracker.svg",
      date: "Started September 2026, still in progress. My first personal project.",
      pitch: {
        headline: "See the week add up",
        label: "Gym Tracker, my first personal project",
        text: "A workout tracker for building routines, logging sets and seeing the week add up. Started September 2026, still in progress.",
        shape: "dumbbell",
      },
      media: [
        {
          type: "image",
          src: "/projects/gym-tracker/dashboard.png",
          alt: "The dashboard for one week: 3 workouts, 1,480 kg of volume and 90 minutes, with a list of recent workouts.",
          caption: "The new web version's dashboard, with sample workouts.",
          width: 2000,
          height: 1267,
        },
        {
          type: "image",
          src: "/projects/gym-tracker/workout.png",
          alt: "A Pull Day workout with 3 of 6 sets checked. Each set has its own reps and weight.",
          caption: "Ticking off sets in the web version.",
          width: 2000,
          height: 1267,
        },
      ],
      sections: [
        {
          heading: "Why I built it",
          text: "The workout apps I'd been using weren't convenient, and I wanted one built around how I actually train.",
        },
        {
          heading: "How it works",
          text: "Create a routine, start a workout from it, tick off each set and see the week's workouts, volume and time.",
        },
        {
          heading: "Where it is now",
          text: "The local Streamlit version records real workouts. I'm rebuilding it as a full-stack web app with FastAPI and Next.js. So far the web version can create routines and start a workout from one, but it doesn't save finished workouts yet.",
        },
        {
          heading: "What was hard",
          text: "Joining workouts with their many sets could count a workout's duration more than once. I totalled workouts and sets separately, then checked the results against values worked out by hand.",
        },
        {
          heading: "Under the hood",
          text: "Five-table SQLite database, protection against saving a workout twice, and weekly totals that handle time zones and daylight saving.",
        },
        {
          heading: "Testing",
          text: "30+ pytest tests, including weight conversions and weekly reports.",
        },
      ],
      builtWith: [
        "Python",
        "FastAPI",
        "SQL",
        "SQLite",
        "Next.js",
        "React",
        "pytest",
      ],
      links: [{ label: "Code", href: "https://github.com/EJ2007/gym-tracker" }],
    },
  ],

  aboutPage: {
    heading: "About",
    experience: "Experience",
    education: "Education",
    soccer: "Soccer",
    languages: "Languages",
    tools: "Tools",
  },

  about: {
    resume: { label: "Résumé (PDF)", href: "/Eunjun-Ko-resume.pdf" },
    bio: "I grew up in Korea and have lived in three countries. Moving between three high schools meant starting over many times, and it taught me to find my footing quickly. I got into software because I was good at Python, and I've stayed because of AI. I want to work wherever technology is moving fastest, building tools that make people's lives easier.",
    building:
      "Since I was young, I've loved building things, from Lego sets and puzzles I'd sit with for hours to software today.",
    soccer:
      "I've played centre-back in competitive soccer since I was young, and it taught me to lead from the back. Good offence scores goals, but good defence wins games. I support Tottenham.",
    saying: {
      label: "A saying I grew up with",
      text: "Kind words come back as kind words.",
    },
    experience: [
      {
        when: "Sep 2026 to now",
        role: "Software & Controls",
        organisation: "McGill Formula Electric",
        what: "Rebuilding the torque vectoring controller in MATLAB/Simulink and testing it in IPG CarMaker. Reviewing C++ firmware for an STM32-based CAN node. Analysing car data in MoTeC.",
      },
      {
        when: "May to Jun 2026",
        role: "Korean QA Tester",
        organisation: "Altagram",
        what: "Tested unreleased games for gameplay bugs and Korean translation errors, with 10+ testers in other languages.",
      },
      {
        when: "Jan to Jun 2026",
        role: "Math and Science Tutor",
        organisation: "Tutorax",
        what: "Taught CEGEP and high school students one-on-one online.",
      },
    ],
    education: [
      {
        school: "McGill University",
        programme: "Bachelor of Engineering, Software Engineering (Co-op)",
        when: "Aug 2026 to Dec 2029",
      },
      {
        school: "Marianopolis College",
        programme: "Honours Pure and Applied Science",
        when: "Aug 2024 to May 2026",
        note: "Dean's List",
      },
    ],
    languages: [
      { name: "Korean", level: "native" },
      { name: "English", level: "native" },
      { name: "French", level: "professional working" },
      { name: "Mandarin", level: "beginner" },
    ],
    tools: [
      "Python",
      "SQL",
      "C++",
      "C",
      "FastAPI",
      "Pandas",
      "SQLite",
      "pytest",
      "Playwright",
      "Git",
      "MATLAB",
      "Simulink",
      "MoTeC",
    ],
  },

  // To fill a stop in, add a story and photos to it:
  //   story: "Two or three sentences.",
  //   photos: [{ src: "/journey/korea-1.jpg", alt: "…", width: 1200, height: 1600 }],
  // Until then its placeholder shows on this computer, but never on the live site.
  journey: {
    heading: "Three countries, one map",
    stops: [
      {
        place: "korea",
        country: "Korea",
        city: "Seongnam",
        when: "Birth to grade 4",
        placeholder: {
          story: "Story in Korea",
          photos: ["Photo 1 in Korea", "Photo 2 in Korea"],
        },
      },
      {
        place: "china",
        country: "China",
        city: "Chongqing",
        when: "Grades 4 to 6",
        placeholder: {
          story: "Story in China",
          photos: ["Photo 1 in China", "Photo 2 in China"],
        },
      },
      {
        place: "canada",
        country: "Canada",
        city: "Montréal",
        when: "Secondary school, CEGEP (Marianopolis) and university (McGill)",
        placeholder: {
          story: "Story in Canada",
          photos: ["Photo 1 in Canada", "Photo 2 in Canada"],
        },
      },
    ],
  },

  // The goals themselves are in site/my-goals.json. See lib/my-goals.ts.
  goalsPage: {
    heading: "Goals",
    intro:
      "One lap of Montréal's Circuit Gilles Villeneuve is one year. The car is at today's date, and every flag is a goal.",
    lap: "The {year} lap",
    oneDayToStart: "1 day to lights out",
    daysToStart: "{count} days to lights out",
    progress: "{done} of {total} goals done",
    film: {
      watch: "Watch a lap",
      label: "One lap of the circuit, filmed in the race sim",
      pause: "Pause",
      play: "Play",
      failed:
        "The video couldn't play on this device. The map and the list still work.",
    },
    nextGoal: "Next: {goal}",
    noMoreGoals: "On to the finish line",
    years: "Year",
    done: "Done",
    private: "Private, only on this computer",
    examples:
      "These are example goals. This page stays off the live site until you replace them.",
    race: {
      drive: "Drive it",
      exit: "Back to the map",
      loading: "Getting the track ready: {percent}%",
      failed:
        "The race couldn't start on this device. The map and the list still work.",
      again: "Race again",
      camera: "Camera",
      cameras: {
        chase: "Behind",
        onboard: "Driver's seat",
        trackside: "Trackside",
        cinema: "TV",
      },
      car: "Car",
      cars: { mfe: "MFE 26", f1: "F1-style" },
      assists: {
        on: "Assists: on",
        off: "Assists: off",
        about:
          "Assists brake for corners and help you steer. Turn them off to do it all yourself.",
      },
      rain: "Rain",
      sound: "Sound",
      full: "Full screen",
      keys: "Arrow keys or WASD to drive, Space to brake, C to change camera, Esc to leave.",
      touch: "The car speeds up by itself. Steer and brake with the buttons.",
      left: "Left",
      right: "Right",
      brake: "Brake",
      place: "P{place} of 6",
      speed: "{speed} km/h",
      go: "Go!",
      result: "You finished P{place} of 6 in {time}.",
      credits: [
        {
          before: "The race: circuit data from the",
          link: {
            label: "TUM racetrack database",
            href: "https://github.com/TUMFTM/racetrack-database",
          },
        },
        {
          before: "trees made with",
          link: {
            label: "EZ-Tree",
            href: "https://github.com/dgreenheck/ez-tree",
          },
        },
      ],
      notice: "Not affiliated with Formula 1.",
    },
    mapCredit: {
      before: "Map data ©",
      link: {
        label: "OpenStreetMap contributors",
        href: "https://www.openstreetmap.org/copyright",
      },
    },
  },

  // The hidden game under Soccer on the About page.
  shootout: {
    open: "Take a penalty",
    aim: "Pick a spot. You have {count} shots.",
    goal: "Goal!",
    saved: "Saved!",
    score: "{goals} of {shots} scored",
    result: "Full time: {goals} of {shots} scored.",
    again: "Play again",
    spots: [
      "Top left",
      "Top middle",
      "Top right",
      "Bottom left",
      "Bottom middle",
      "Bottom right",
    ],
  },

  contact: {
    heading: "Contact",
    links: [
      {
        label: "eunjun.ko@mail.mcgill.ca",
        href: "mailto:eunjun.ko@mail.mcgill.ca",
      },
      { label: "GitHub", href: "https://github.com/EJ2007" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/eunjunko" },
    ],
  },

  notFound: {
    heading: "Page not found",
    text: "This page doesn't exist, or it has moved.",
    links: [
      { label: "Go to Home", href: "/" },
      { label: "See projects", href: "/projects" },
    ],
  },
};
