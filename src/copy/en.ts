import type { Dictionary } from "./types";

export const en: Dictionary = {
  meta: {
    title: "Nicolás Hidalgo — Software Architect & Senior Full-Stack Engineer",
    description:
      "Independent software architect in Santiago, Chile. I design and build enterprise web platforms, MCP and AI developer tooling, and secure systems software.",
  },
  nav: {
    services: "What I do",
    projects: "Projects",
    principles: "How I work",
    experience: "Experience",
    contact: "Contact",
  },
  ui: {
    skip: "Skip to content",
    language: "Language",
    themeLight: "Switch to light theme",
    themeDark: "Switch to dark theme",
    menu: "Open menu",
    close: "Close menu",
    github: "GitHub",
    live: "Live",
    whyItMatters: "Why it matters",
    copy: "Copy",
    copied: "Copied",
    nav: "Main",
    copyEmail: "Copy email address",
    copyCommand: "Copy install command",
    details: "Technical details",
    includes: "What it includes",
  },
  hero: {
    status: "Available for consulting · Santiago, Chile (CLT)",
    tagline: "Software architecture · Engineering",
    title: "Software architecture and systems that hold up in production.",
    lead: "I'm Nicolás Hidalgo, an independent software architect. I help teams design reliable web platforms, give AI agents safe access to real systems, and ship the low-level tooling that holds it all together.",
    ctaPrimary: "Start a conversation",
    ctaSecondary: "See the work",
    proof: ["Building software since 2015", "Tech lead since 2021", "Co-founder of 2 software companies"],
  },
  desk: {
    loading: "Setting up the desk",
    enter: "Enter without waiting",
    start: "The plan",
    rail: "Chapters",
    rooms: {
      label: "Services on the plan",
      hint: "Click a room to switch that service off.",
      other: "Without {rooms}: requests take another route.",
      none: "Without {rooms}: no route is left.",
    },
    replay: "Replay",
    pause: "Pause motion",
    resume: "Resume motion",
    memory: {
      caption: "of memory with 12 MCP servers configured",
      estimate: "An estimate, from the average per server.",
      eager: "Without mcp-lazy",
      lazy: "With mcp-lazy",
      tool: "Use a tool",
    },
    bench: "The rest of the desk",
    notes: {
      s1: "The whole building: every room is a service and every door is a boundary.",
      s2: "Closer, at the door: this request stops at AUTH before it reaches the API.",
      s3: "Down to the last pin: I also do the part nobody sees.",
      p1: "Twelve servers in their tray. Only the one that wakes the others stays on.",
      p2: "The phone on the desk gets the request. Without your fingerprint, nothing opens.",
      r1: "API 1 is switched off. Requests take another route.",
      r2: "There is a single way in, and it was there from the first drawing.",
      r3: "Memory, measured: the alternative in white, mine in orange. Each pair has its own scale.",
      r4: "The model gets put away. The plan stays with you.",
      e1: "The first plan had a single room.",
      e5: "More than ten years later, the same plan with all its rooms.",
    },
  },
  services: {
    index: "01",
    lead: "Three kinds of work, often in the same engagement. I can advise, lead a team part-time, or build it myself.",
    items: [
      {
        title: "Platform architecture",
        summary: "Web platforms that survive their second year: clear boundaries, typed contracts and infrastructure with no surprises.",
        items: [
          "Architecture reviews and decision records",
          "Next.js / React + GraphQL + PostgreSQL foundations",
          "Auth (Entra ID, SSO), caching and job queues",
          "Legacy modernisation without a big-bang rewrite",
        ],
        engagement: "Advisory · fractional tech lead · build",
      },
      {
        title: "AI & MCP tooling",
        summary: "Let LLM agents work with your real systems, with structure, limits and a human in the loop.",
        items: [
          "MCP servers for internal tools and operations",
          "Agent workflows for engineering teams",
          "Human approvals and secret handling for agents",
          "Token- and cost-efficient context design",
        ],
        engagement: "Prototype · production rollout · team training",
      },
      {
        title: "Automation & systems",
        summary: "The unglamorous work that saves hours every day, from ERP integration to native tooling.",
        items: [
          "RPA with UiPath and Power Automate",
          "ERP integration: SAP, Infor M3",
          "Monitoring, real-time sync and data pipelines",
          "Native and Linux tooling in Rust",
        ],
        engagement: "Discovery · delivery · long-term support",
      },
    ],
  },
  projects: {
    index: "02",
    lead: "Public projects and products I designed and built. Each one exists because a real problem needed solving.",
    copy: {
      countersign: {
        hook: "Approve an agent's request for a secret on your phone, with your fingerprint.",
        why: "AI agents get tokens and yes/no approvals without secrets ever passing through chat, logs or config files.",
        detail:
          "PC and phone pair once with a QR and a 6-digit code, no accounts. Answers are signed by a fingerprint-gated Android Keystore key; the Cloudflare relay only ever stores ciphertext. Documented protocol, threat model and shared test vectors across Go, TypeScript and Dart.",
      },
      "mcp-lazy": {
        hook: "Starts MCP servers only when a tool is actually called.",
        why: "With 12 real servers, an idle AI coding session drops from about 1.1 GB to about 41 MB of memory.",
        detail:
          "Answers tool listings from a cache, spawns a server on its first real call and stops it after 30 idle minutes. Imports configs from Claude Code, Gemini CLI, opencode, Cursor, VS Code and Windsurf. Signed binaries for six targets.",
      },
      prospecta: {
        hook: "AI-assisted B2B email prospecting where a person approves every message.",
        why: "Sales teams scale outreach without handing their reputation to an autonomous bot.",
        detail: "Live SaaS by Tepuyen, the software lab I co-founded. Rust API (axum, sqlx, PostgreSQL) and a Flutter client.",
      },
      swell: {
        hook: "A fast, native TIDAL client with bit-perfect Hi-Res playback.",
        why: "Plays untouched 24-bit/192 kHz FLAC using 61 MB of memory, against 131 MB for the reference Linux client.",
        detail:
          "Rust, GTK 4 and GStreamer, adaptive from phone-sized to wide windows; the local cache shows 1,295 favourites 0.42 s after launch. Packages for Flatpak, deb, rpm, macOS and Windows; AUR coming. Unofficial, not affiliated with TIDAL.",
      },
      "root-lease": {
        hook: "Temporary sudo that lives only in RAM and expires on its own.",
        why: "Gives agents and scripts root for a bounded window, with no permanent passwordless rules on disk.",
        detail:
          "Approve with a PIN (scrypt hash, lockout after 3 failures) or from your phone via Countersign, where root checks the phone's signature itself. Expiry by systemd timer; gone on reboot.",
      },
      eventus: {
        hook: "A map-first platform to discover events across Chile.",
        why: "Shows what's happening nearby on a map instead of across scattered social feeds.",
        detail: "I founded it and lead the architecture: Flutter app, Go backend, PostgreSQL with PostGIS for geospatial queries. In development; the landing page is live.",
      },
      mousecraft: {
        hook: "Per-application mouse button remapping for Linux and Windows.",
        why: "Map any button to smooth scrolling, shortcuts, macros or layers, with a different profile per app.",
        detail: "A small Rust background service does the remapping and a separate GPUI app edits profiles. Early release, tested on KDE Plasma 6.",
      },
      "uipath-monitor": {
        hook: "Monitoring for UiPath robots. My engineering thesis.",
        why: "Gives RPA operations one place to see robot health and failures across processes.",
        detail: "Three services: a Go REST API (Echo, GORM, PostgreSQL), a poller for UiPath's Orchestrator API and a Flutter front end.",
      },
    },
    contrib: {
      before: "I also contribute upstream, for example ",
      link: "a merged fix to High Tide",
      after: " that moves Discord RPC calls off the GTK main thread.",
    },
  },
  principles: {
    index: "03",
    lead: "Four rules I hold myself to, on client work and on my own projects.",
    items: [
      {
        title: "Stable core, selective bets",
        body: "Proven technology for the parts that must not fail. Novelty only where it buys a real advantage, and with a way back.",
      },
      {
        title: "Security is a design input",
        body: "Threat model before features. Secrets never travel through chat, logs or config files, which is why Countersign exists.",
      },
      {
        title: "Measure, then claim",
        body: "Performance claims come with numbers and a method. If I can't measure it, I say so instead of guessing.",
      },
      {
        title: "Leave the team stronger",
        body: "Standards, reviews and documentation, so the system and the team keep running well after I leave.",
      },
    ],
    results: [
      { value: "1.1 GB → 41 MB", text: "of memory for an idle AI session with 12 MCP servers", source: "mcp-lazy" },
      { value: "131 MB → 61 MB", text: "of memory against the reference Linux client, playing 24-bit/192 kHz FLAC", source: "Swell" },
      { value: "0.42 s", text: "from opening the app to showing 1,295 favourites from the local cache", source: "Swell" },
    ],
  },
  experience: {
    index: "04",
    lead: "Around five years in senior and tech-lead roles, plus independent work since 2015.",
    timeline: [
      {
        period: "Dec 2026 — now",
        role: "Co-founder, technical lead",
        org: "Trevaska",
        href: "https://trevaska.com",
        body: "Automation, custom software, AI and architecture consultancy for mid-size companies in Chile.",
      },
      {
        period: "Nov 2026 — now",
        role: "Co-founder",
        org: "Tepuyen",
        href: "https://tepuyen.com",
        body: "Cloud software lab. We build and run Prospecta, a human-approved AI prospecting SaaS.",
      },
      {
        period: "2024 — 2026",
        role: "Senior Solution Developer · Automation Developer",
        org: "Sisua Digital",
        body: "Built the internal Next.js 16 / React 19 / GraphQL framework used as the baseline for enterprise projects, and MCP servers giving agents access to RPA orchestration, ticketing and project management. Led the automation team across SAP and Infor M3 integrations. Now an external consultant.",
      },
      {
        period: "2021 — 2023",
        role: "Master Developer · Consultant",
        org: "MIRAGroup",
        body: "Tech lead on enterprise RPA projects: architecture, standards, UiPath Cloud infrastructure and mentoring.",
      },
      {
        period: "2015 — now",
        role: "Independent engineer & consultant",
        org: "Self-employed",
        body: "Business software for companies, startups and individuals: ERP integration, dashboards, real-time sync, inventory systems and legacy modernisation.",
      },
    ],
    photoAlt: "Portrait of Nicolás Hidalgo outdoors in the snowy Andes",
    photoCaption: "Nicolás Hidalgo · Santiago, CL",
    stackTitle: "Stack I use in production",
    stack: [
      { group: "Front end", items: "React 19, Next.js, TypeScript, Tailwind, Flutter" },
      { group: "Back end", items: "Go, Rust, Node.js, Python, C# / .NET, Kotlin" },
      { group: "Data & APIs", items: "PostgreSQL, Redis, GraphQL (Pothos, Apollo), Prisma, SQL Server" },
      { group: "Cloud & infra", items: "Cloudflare Workers, Azure, AWS, GCP, Linux, systemd" },
      { group: "AI & automation", items: "MCP, Anthropic API, Gemini, UiPath, SAP, Infor M3" },
    ],
    education: "Computer & Telecommunications Engineering (Ingeniería Civil, a five-year degree in Chile) · Universidad Finis Terrae. Coursework 2018–2022, thesis defended in 2023.",
  },
  contact: {
    index: "05",
    title: "The next sheet is blank.",
    lead: "Have a system to design, rescue or scale? Tell me about the system, the team and the constraint. I'll give you an honest read on whether I'm the right fit.",
    emailLabel: "Email",
    overlap: "Based in Santiago, Chile. Working hours overlap with US East, Brazil and most of Latin America.",
    links: { github: "Open-source work", linkedin: "Career history" },
  },
  footer: {
    rights: "Nicolás Hidalgo Soto",
    built: "Built with Astro and Three.js on Cloudflare Workers.",
  },
};
