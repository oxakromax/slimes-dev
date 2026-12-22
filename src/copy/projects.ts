import type { ProjectBase } from "./types";

const GH = "https://github.com/oxakromax";

export const projects: ProjectBase[] = [
  {
    id: "mcp-lazy",
    name: "mcp-lazy",
    domain: "MCP · Rust",
    badge: "OSS CLI · v0.7",
    tags: ["Rust", "MCP", "Claude Code", "Codex"],
    repo: `${GH}/mcp-lazy`,
    cue: "curl -fsSL https://raw.githubusercontent.com/oxakromax/mcp-lazy/main/install.sh | sh",
  },
  {
    id: "countersign",
    name: "Countersign",
    domain: "Security · Go · Flutter",
    badge: "E2E · Beta",
    tags: ["Go", "Flutter", "Kotlin", "Workers"],
    repo: `${GH}/countersign`,
    live: "https://countersign.slimes.dev",
  },
  {
    id: "prospecta",
    name: "Prospecta",
    domain: "SaaS · Rust · Flutter",
    badge: "Live · Tepuyen",
    tags: ["Rust", "axum", "PostgreSQL", "Flutter"],
    live: "https://prospecta.tepuyen.com",
  },
  {
    id: "swell",
    name: "Swell",
    domain: "Desktop · Rust",
    badge: "v1.3 · 5 packages",
    tags: ["Rust", "GTK 4", "GStreamer"],
    repo: `${GH}/swell-player`,
  },
  {
    id: "root-lease",
    name: "root-lease",
    domain: "Security · Linux",
    badge: "OSS",
    tags: ["Python", "systemd", "GTK4"],
    repo: `${GH}/root-lease`,
  },
  {
    id: "eventus",
    name: "Eventus",
    domain: "Platform · Go · Flutter",
    badge: "In development",
    tags: ["Go", "Flutter", "PostGIS"],
    live: "https://eventus.cl",
  },
  {
    id: "mousecraft",
    name: "mousecraft",
    domain: "Input · Rust",
    badge: "Early · v0.1",
    tags: ["Rust", "GPUI", "Linux", "Windows"],
    repo: `${GH}/mousecraft`,
  },
  {
    id: "uipath-monitor",
    name: "UiPath Monitor",
    domain: "RPA · Go · Flutter",
    badge: "Thesis · 2023",
    tags: ["Go", "Echo", "PostgreSQL", "Flutter"],
    repo: `${GH}/Backend_UipathMonitor`,
  },
];

export const links = {
  email: "nicolas.hidalgo@outlook.cl",
  github: GH,
  githubHandle: "oxakromax",
  linkedin: "https://www.linkedin.com/in/slimes-dev",
  linkedinHandle: "slimes-dev",
  highTidePr: "https://github.com/Nokse22/high-tide/pull/333",
  tepuyen: "https://tepuyen.com",
  trevaska: "https://trevaska.com",
};
