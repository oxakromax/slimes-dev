import { links } from "@/content/projects";
import type { Dictionary } from "@/content/types";
import { CopyButton } from "./CopyButton";

export function Contact({ t }: { t: Dictionary }) {
  const c = t.contact;
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden bg-band text-band-ink">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
        aria-hidden
      />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-20 sm:py-24 lg:grid-cols-12 lg:py-28">
        <div className="reveal lg:col-span-7">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-band-accent">
            {c.index} / {t.nav.contact}
          </p>
          <h2 id="contact-title" className="mt-5 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-white [text-wrap:balance]">
            {c.title}
          </h2>
          <p className="mt-5 max-w-[56ch] text-[1.0625rem] leading-relaxed text-band-muted">{c.lead}</p>
          <p className="mt-8 max-w-[56ch] font-mono text-xs leading-relaxed text-band-muted">{c.overlap}</p>
        </div>

        <div className="reveal flex flex-col justify-center gap-4 lg:col-span-5">
          <div className="rounded-xl border border-white/15 bg-white/[0.04]">
            <p className="px-5 pt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-band-muted">{c.emailLabel}</p>
            <div className="flex items-center justify-between gap-2 pb-2 pl-5 pr-2">
              <a href={`mailto:${links.email}`} className="min-w-0 truncate py-2 text-lg font-medium text-white underline-offset-4 hover:underline">
                {links.email}
              </a>
              <CopyButton value={links.email} ariaLabel={t.ui.copyEmail} label={t.ui.copy} doneLabel={t.ui.copied} variant="band" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <a
              href={links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-white/15 bg-white/[0.04] px-5 py-4 transition-colors hover:border-white/35"
            >
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-band-muted">GitHub</span>
              <span className="mt-1 flex items-center justify-between text-white">
                {links.githubHandle}
                <span className="arrow-ne text-band-accent" aria-hidden>
                  ↗
                </span>
              </span>
              <span className="mt-1 block text-xs text-band-muted">{c.links.github}</span>
            </a>
            <a
              href={links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-white/15 bg-white/[0.04] px-5 py-4 transition-colors hover:border-white/35"
            >
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-band-muted">LinkedIn</span>
              <span className="mt-1 flex items-center justify-between text-white">
                {links.linkedinHandle}
                <span className="arrow-ne text-band-accent" aria-hidden>
                  ↗
                </span>
              </span>
              <span className="mt-1 block text-xs text-band-muted">{c.links.linkedin}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ t }: { t: Dictionary }) {
  return (
    <footer className="border-t border-white/10 bg-band text-band-muted">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <img src="/img/logo-negativo.svg" alt="" width={28} height={28} className="h-7 w-7 rounded-md" />
          <span className="font-mono">
            © {t.footer.rights}
          </span>
        </div>
        <p className="font-mono">{t.footer.built}</p>
      </div>
    </footer>
  );
}
