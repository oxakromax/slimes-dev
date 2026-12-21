"use client";

import { useState } from "react";
import { links, projects } from "@/content/projects";
import type { Dictionary, ProjectBase, ProjectCategory } from "@/content/types";
import { CopyButton } from "./CopyButton";

type Filter = "all" | ProjectCategory;
const filters: Filter[] = ["all", "oss", "systems", "ventures"];

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-link underline-offset-4 hover:underline"
    >
      {children}
      <span className="arrow-ne" aria-hidden>
        ↗
      </span>
    </a>
  );
}

function ProjectCard({ p, t, featured }: { p: ProjectBase; t: Dictionary; featured: boolean }) {
  const copy = t.projects.copy[p.id];
  return (
    <article
      className={`group flex h-full min-w-0 flex-col rounded-2xl border border-hairline bg-surface transition-colors duration-150 hover:border-strong ${
        featured ? "p-7 sm:p-8" : "p-6"
      }`}
    >
      <div className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.06em]">
        <span className="text-muted">{copy.domain ?? p.domain}</span>
        <span className="rounded border border-hairline px-1.5 py-0.5 text-link">{copy.badge ?? p.badge}</span>
      </div>
      <h3 className={`mt-5 font-semibold tracking-tight text-heading ${featured ? "text-2xl" : "text-lg"}`}>{p.name}</h3>
      <p className={`mt-2 text-ink ${featured ? "text-[1.0625rem] leading-relaxed" : "text-[0.9375rem] leading-relaxed"}`}>{copy.hook}</p>

      <div className="mt-5 rounded-r-lg border-l-2 border-link bg-surface ring-1 ring-inset ring-hairline px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-link">{t.ui.whyItMatters}</p>
        <p className="mt-1 text-sm leading-relaxed text-heading">{copy.why}</p>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted">{copy.detail}</p>

      {featured && p.cue ? (
        <div className="mt-5 flex items-center gap-2 overflow-hidden rounded-lg border border-hairline bg-canvas pl-3">
          <span className="select-none font-mono text-xs text-link" aria-hidden>
            $
          </span>
          <code className="min-w-0 flex-1 truncate py-2 font-mono text-xs text-ink" title={p.cue}>
            {p.cue}
          </code>
          <CopyButton value={p.cue} ariaLabel={t.ui.copyCommand} label={t.ui.copy} doneLabel={t.ui.copied} className="border-l border-hairline" />
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
        <ul className="flex flex-wrap gap-1.5">
          {p.tags.map((tag) => (
            <li key={tag} className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[11px] text-muted">
              {tag}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4">
          {p.live ? <ExternalLink href={p.live}>{t.ui.live}</ExternalLink> : null}
          {p.repo ? <ExternalLink href={p.repo}>{t.ui.github}</ExternalLink> : null}
        </div>
      </div>
    </article>
  );
}

export function ProjectGrid({ t }: { t: Dictionary }) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = projects.filter((p) => filter === "all" || p.categories.includes(filter));
  const featured = filter === "all" ? visible.filter((p) => p.featured) : [];
  const rest = filter === "all" ? visible.filter((p) => !p.featured) : visible;
  const c = t.projects.contrib;

  return (
    <div className="reveal">
      <div role="group" aria-label={t.projects.title} className="mb-8 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
              filter === f ? "border-brand bg-brand text-on-brand" : "border-hairline bg-surface text-muted hover:border-strong hover:text-heading"
            }`}
          >
            {t.projects.filters[f]}
          </button>
        ))}
      </div>

      {featured.length ? (
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          {featured.map((p) => (
            <ProjectCard key={p.id} p={p} t={t} featured />
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((p) => (
          <ProjectCard key={p.id} p={p} t={t} featured={false} />
        ))}
      </div>

      <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted">
        {c.before}
        <a href={links.highTidePr} target="_blank" rel="noopener noreferrer" className="text-link underline underline-offset-4">
          {c.link}
        </a>
        {c.after}
      </p>
    </div>
  );
}
