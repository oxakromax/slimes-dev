export type ProjectCategory = "oss" | "systems" | "ventures";

/** Locale-independent project facts. */
export interface ProjectBase {
  id: string;
  name: string;
  domain: string; // mono header, e.g. "MCP · RUST"
  badge: string; // artifact badge, e.g. "OSS CLI"
  categories: ProjectCategory[];
  tags: string[];
  featured?: boolean;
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
  };
  hero: {
    status: string;
    tagline: string;
    title: string;
    lead: string;
    ctaPrimary: string;
    ctaSecondary: string;
    proof: string[];
    schematic: { label: string; tiers: { title: string; stack: string }[]; caption: string };
  };
  services: { index: string; title: string; lead: string; items: Service[] };
  projects: {
    index: string;
    title: string;
    lead: string;
    filters: { all: string; oss: string; systems: string; ventures: string };
    copy: Record<string, ProjectCopy>;
    contrib: { before: string; link: string; after: string };
  };
  principles: { index: string; title: string; lead: string; items: Principle[] };
  experience: {
    index: string;
    title: string;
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
