import type { Dictionary } from "@/content/types";

function Schematic({ t }: { t: Dictionary["hero"]["schematic"] }) {
  return (
    <figure
      className="fade-up relative overflow-hidden rounded-2xl border border-hairline bg-surface p-6 shadow-[0_1px_0_0_var(--border-hairline)] sm:p-7"
      style={{ "--delay": "180ms" } as React.CSSProperties}
      aria-label={t.label}
    >
      <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative">
        <div className="mb-6 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span>{t.label}</span>
          <span aria-hidden>NH · v2026</span>
        </div>

        <ol className="relative">
          {t.tiers.map((tier, i) => (
            <li key={tier.title} className="grid grid-cols-[52px_1fr] items-stretch">
              <svg viewBox="0 0 52 100" preserveAspectRatio="none" className="h-full w-[52px] overflow-visible" aria-hidden>
                {/* trunk */}
                <line
                  x1="10"
                  y1={i === 0 ? 50 : 0}
                  x2="10"
                  y2={i === t.tiers.length - 1 ? 50 : 100}
                  stroke="var(--brand-link)"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  className="draw-path"
                  style={{ "--len": 100, "--delay": `${250 + i * 160}ms` } as React.CSSProperties}
                />
              </svg>
              <div className="relative py-2.5">
                {/* S-curve branch from trunk into the tier, echoing the H crossbar of the logo */}
                <svg viewBox="0 0 44 24" className="absolute -left-[42px] top-1/2 h-6 w-11 -translate-y-1/2 overflow-visible" aria-hidden>
                  <path
                    d="M0 2 C 22 2, 18 22, 40 22"
                    fill="none"
                    stroke="var(--brand-link)"
                    strokeWidth="1.5"
                    className="draw-path"
                    style={{ "--len": 60, "--delay": `${420 + i * 160}ms` } as React.CSSProperties}
                  />
                  <circle cx="0" cy="2" r="3.5" fill="var(--text-heading)" />
                  <circle cx="40" cy="22" r="3.5" fill="var(--brand-link)" />
                </svg>
                <div className="rounded-xl border border-hairline bg-canvas/80 px-4 py-3.5 backdrop-blur-[1px]">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-link">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-medium text-heading">{tier.title}</span>
                  </div>
                  <div className="mt-1 pl-8 font-mono text-xs text-muted">{tier.stack}</div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <figcaption className="mt-6 border-t border-hairline pt-4 font-mono text-xs text-muted">{t.caption}</figcaption>
      </div>
    </figure>
  );
}

export function Hero({ t }: { t: Dictionary }) {
  const h = t.hero;
  return (
    <section className="relative" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-12 sm:pt-16 lg:grid-cols-12 lg:gap-10 lg:pb-28 lg:pt-24">
        <div className="lg:col-span-7">
          <p
            className="fade-up inline-flex items-center gap-2.5 rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-xs text-muted"
            style={{ "--delay": "0ms" } as React.CSSProperties}
          >
            <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-status text-status" aria-hidden />
            {h.status}
          </p>
          <p className="t-eyebrow fade-up mt-8" style={{ "--delay": "60ms" } as React.CSSProperties}>
            {h.tagline}
          </p>
          <h1 id="hero-title" className="t-display fade-up mt-4" style={{ "--delay": "100ms" } as React.CSSProperties}>
            {h.title}
          </h1>
          <p className="t-lead fade-up mt-6 max-w-[60ch]" style={{ "--delay": "160ms" } as React.CSSProperties}>
            {h.lead}
          </p>
          <div className="fade-up mt-9 flex flex-wrap items-center gap-3" style={{ "--delay": "220ms" } as React.CSSProperties}>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-on-brand transition-opacity hover:opacity-90"
            >
              {h.ctaPrimary}
              <span aria-hidden>→</span>
            </a>
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-md border border-hairline bg-surface px-5 py-2.5 text-sm font-medium text-heading transition-colors hover:border-strong"
            >
              {h.ctaSecondary}
              <span aria-hidden>↓</span>
            </a>
          </div>
          <ul
            className="fade-up mt-12 grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline sm:grid-cols-3"
            style={{ "--delay": "280ms" } as React.CSSProperties}
          >
            {h.proof.map((p) => (
              <li key={p} className="bg-canvas px-4 py-3 font-mono text-xs leading-5 text-muted">
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-5">
          <Schematic t={h.schematic} />
        </div>
      </div>
    </section>
  );
}
