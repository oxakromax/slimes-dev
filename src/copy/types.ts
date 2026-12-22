/** Locale-independent project facts. */
export interface ProjectBase {
  id: string;
  name: string;
  domain: string; // mono header, e.g. "MCP · RUST"
  badge: string; // artifact badge, e.g. "OSS CLI"
  tags: string[];
  repo?: string;
  live?: string;
  cue?: string; // install / spec cue for featured cards
}

/** Locale-specific project copy. */
export interface ProjectCopy {
  hook: string;
  why: string;
  detail: string;
  domain?: string; // localized override of ProjectBase.domain
  badge?: string; // localized override of ProjectBase.badge
}

export interface Service {
  title: string;
  summary: string;
  items: string[];
  engagement: string;
}

export interface Principle {
  title: string;
  body: string;
}

export interface TimelineEntry {
  period: string;
  role: string;
  org: string;
  href?: string;
  body: string;
}

/** Chapters of the page that say something about the picture next to them. */
export type NotedAct = "s1" | "s2" | "s3" | "p1" | "p2" | "r1" | "r2" | "r3" | "r4" | "e1" | "e5";

export interface Desk {
  /** The screen that covers the page until the 3D desk is drawn, and the way past it. */
  loading: string;
  enter: string;
  /** First stop of the chapter rail. */
  start: string;
  rail: string;
  rooms: { label: string; hint: string; /** Placeholder: {rooms}. */ other: string; /** Placeholder: {rooms}. */ none: string };
  replay: string;
  pause: string;
  resume: string;
  /** Caption of the memory figure, and its three states. */
  memory: { caption: string; estimate: string; eager: string; lazy: string; tool: string };
  bench: string;
  notes: Record<NotedAct, string>;
}

export interface Dictionary {
  meta: { title: string; description: string };
  nav: { services: string; projects: string; principles: string; experience: string; contact: string };
  ui: {
    skip: string;
    language: string;
    themeLight: string;
    themeDark: string;
    menu: string;
    close: string;
    github: string;
    live: string;
    whyItMatters: string;
    copy: string;
    copied: string;
    nav: string;
    copyEmail: string;
    copyCommand: string;
    /** Opens the technical detail of a project, and what a service includes on small screens. */
    details: string;
    includes: string;
  };
  hero: {
    status: string;
    tagline: string;
    title: string;
    lead: string;
    ctaPrimary: string;
    ctaSecondary: string;
    proof: string[];
  };
  /** The page tells one day on one desk; this is what belongs to the desk itself. */
  desk: Desk;
  services: { index: string; lead: string; items: Service[] };
  projects: {
    index: string;
    lead: string;
    copy: Record<string, ProjectCopy>;
    contrib: { before: string; link: string; after: string };
  };
  principles: { index: string; lead: string; items: Principle[]; results: { value: string; text: string; source: string }[] };
  experience: {
    index: string;
    lead: string;
    timeline: TimelineEntry[];
    photoAlt: string;
    photoCaption: string;
    stackTitle: string;
    stack: { group: string; items: string }[];
    education: string;
  };
  contact: {
    index: string;
    title: string;
    lead: string;
    emailLabel: string;
    overlap: string;
    links: { github: string; linkedin: string };
  };
  footer: { rights: string; built: string };
}
