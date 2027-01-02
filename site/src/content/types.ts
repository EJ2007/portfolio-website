// The shape every language file must have. TypeScript points out anything one
// of them is missing.

export type Language = "en" | "fr" | "ko";

export type Link = { label: string; href: string };

/** One titled block on a project page: a paragraph, a list, or both. */
export type ProjectSection = {
  heading: string;
  text?: string;
  items?: string[];
};

/** A screenshot or a short silent video, from site/public. */
export type ProjectMedia = {
  src: string;
  /** Describes what the picture shows, for people who can't see it. */
  alt: string;
  caption?: string;
  width: number;
  height: number;
} & (
  | { type: "image" }
  /** The still picture shows until the video plays, or always with reduced motion. */
  | { type: "video"; still: string }
);

export type Project = {
  /** Used in the page address, e.g. /projects/echo */
  slug: string;
  name: string;
  summary: string;
  /** The picture in the project list, from site/public. */
  cover: string;
  date: string;
  /** An award or outcome worth showing first. */
  result?: string;
  media?: ProjectMedia[];
  sections: ProjectSection[];
  /** A limit visitors should know about. Always show it on the project page. */
  caveat?: string;
  builtWith: string[];
  links: Link[];
  /** Its section on Home. Without one, the name and summary show instead. */
  pitch?: {
    headline: string;
    /** One line under the headline, such as an award. */
    label: string;
    text: string;
    /** What the triangles turn into. See lib/story/shapes.ts. */
    shape: "hand" | "form" | "dumbbell";
  };
};

/** The countries the globe knows how to fly to. See lib/globe.ts. */
export type JourneyPlace = "korea" | "china" | "canada";

export type JourneyStop = {
  place: JourneyPlace;
  country: string;
  city: string;
  when: string;
  story?: string;
  /** One photo fills the column. Two sit side by side, cropped to portrait. */
  photos?: { src: string; alt: string; width: number; height: number }[];
  /** Marks the empty spots while the site runs on your own computer. */
  placeholder: { story: string; photos: string[] };
};

/** A goal anyone can see. See lib/my-goals.ts for where they come from. */
export type Goal = {
  title: string;
  /** The title in other languages. Any that is missing shows `title`. */
  titles?: Partial<Record<Language, string>>;
  /** "2027-01-16", or just "2027-05" when only the month is known. */
  date: string;
  done: boolean;
};

export type SiteContent = {
  lang: Language;
  meta: {
    title: string;
    /** For search results and shared links. Home uses this one. */
    description: string;
    about: string;
    projects: string;
    goals: string;
    shareImageAlt: string;
  };
  nav: {
    label: string;
    home: string;
    languages: string;
    resume: string;
    links: Link[];
  };
  home: {
    heading: string;
    intro: string;
    status: string;
    /** Remove this once the site is finished. */
    notice?: string;
    /** The sections below the opening. The projects' own are in `projects`. */
    story: {
      seeProjects: string;
      seeProject: string;
      learn: string;
      journey: { text: string; link: string };
      soccer: { heading: string; text: string };
      goals: { heading: string; label: string; text: string; link: string };
      contact: string;
    };
  };
  scene: {
    label: string;
    korea: string;
    canada: string;
    replayGate: string;
  };
  projectList: { heading: string };
  projectPage: {
    back: string;
    caveat: string;
    builtWith: string;
    next: string;
  };
  /** In display order. */
  projects: Project[];
  aboutPage: {
    heading: string;
    experience: string;
    education: string;
    soccer: string;
    languages: string;
    tools: string;
  };
  about: {
    /** Leave this out until there is a file to link to. */
    resume?: Link;
    bio: string;
    building: string;
    soccer: string;
    saying: { label: string; text: string };
    experience: {
      when: string;
      role: string;
      organisation: string;
      what: string;
    }[];
    education: {
      school: string;
      programme: string;
      when: string;
      note?: string;
    }[];
    languages: { name: string; level: string }[];
    tools: string[];
  };
  journey: { heading: string; stops: JourneyStop[] };
  goalsPage: {
    heading: string;
    intro: string;
    /** {year}, {count}, {done} and {total} are filled in by the page. */
    lap: string;
    oneDayToStart: string;
    daysToStart: string;
    progress: string;
    /** The lap filmed in the race sim. */
    film: Record<"watch" | "label" | "pause" | "play" | "failed", string>;
    /** {goal} is filled in by the page. */
    nextGoal: string;
    noMoreGoals: string;
    years: string;
    done: string;
    /** These two only show on Eunjun's own computer. */
    private: string;
    examples: string;
    /** The race that opens from the map. */
    race: {
      drive: string;
      exit: string;
      /** {percent}, {place}, {speed} and {time} are filled in by the page. */
      loading: string;
      failed: string;
      again: string;
      camera: string;
      cameras: Record<"chase" | "onboard" | "trackside" | "cinema", string>;
      car: string;
      cars: Record<"mfe" | "f1", string>;
      assists: Record<"on" | "off" | "about", string>;
      rain: string;
      sound: string;
      full: string;
      keys: string;
      touch: string;
      left: string;
      right: string;
      brake: string;
      place: string;
      speed: string;
      go: string;
      result: string;
      credits: { before: string; link: Link }[];
      notice: string;
    };
    mapCredit: { before: string; link: Link };
  };
  shootout: {
    open: string;
    /** {count}, {goals} and {shots} are filled in by the game. */
    aim: string;
    goal: string;
    saved: string;
    score: string;
    result: string;
    again: string;
    /** Top row then bottom row, left to right. */
    spots: string[];
  };
  contact: { heading: string; links: Link[] };
  notFound: { heading: string; text: string; links: Link[] };
};
