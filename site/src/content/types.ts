// The shape every language file must have. When fr.ts and ko.ts arrive,
// TypeScript will point out anything they are missing.

export type Link = { label: string; href: string };

/** One titled block on a project page: a paragraph, a list, or both. */
export type ProjectSection = {
  heading: string;
  text?: string;
  items?: string[];
};

export type Project = {
  /** Used in the page address, e.g. /projects/echo */
  slug: string;
  name: string;
  summary: string;
  date: string;
  /** An award or outcome worth showing first. */
  result?: string;
  sections: ProjectSection[];
  /** A limit visitors should know about. Always show it with the project. */
  caveat?: string;
  builtWith: string[];
  links: Link[];
};

export type SiteContent = {
  lang: string;
  meta: { title: string; description: string };
  home: { heading: string; intro: string; status: string };
  /** In display order. */
  projects: Project[];
  about: {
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
    education: { school: string; programme: string; when: string; note?: string }[];
    languages: { name: string; level: string }[];
    tools: string[];
  };
  journey: { country: string; city: string; when: string }[];
  contact: { links: Link[] };
};
