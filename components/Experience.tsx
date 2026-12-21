import type { Dictionary } from "@/content/types";
import { Section } from "./Section";

export function Experience({ t }: { t: Dictionary }) {
  const s = t.experience;
  return (
    <Section id="experience" index={s.index} label={t.nav.experience} title={s.title} lead={s.lead}>
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        {/* Timeline traced by the bus rail */}
        <ol className="relative lg:col-span-7">
          {s.timeline.map((e, i) => (
            <li key={`${e.org}-${e.period}`} className="reveal relative pb-10 pl-9" style={{ transitionDelay: `${i * 50}ms` }}>
              <span className="absolute -bottom-[0.4rem] left-[5px] top-[0.9rem] w-px bg-link/60" aria-hidden />
              <span
                className={`absolute left-0 top-[0.35rem] h-[11px] w-[11px] rounded-full border-2 ${
                  i === 0 ? "border-link bg-link" : "border-link bg-canvas"
                }`}
                aria-hidden
              />
              <p className="font-mono text-xs text-muted">{e.period}</p>
              <h3 className="mt-1.5 text-[1.0625rem] font-semibold tracking-tight text-heading">
                {e.role}
                <span className="font-normal text-muted"> · </span>
                {e.href ? (
                  <a href={e.href} target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">
                    {e.org}
                  </a>
                ) : (
                  <span>{e.org}</span>
                )}
              </h3>
              <p className="mt-2 max-w-[62ch] text-[0.9375rem] leading-relaxed text-muted">{e.body}</p>
            </li>
          ))}
          <li className="reveal relative pl-9">
            <span className="absolute left-0 top-[0.3rem] h-[11px] w-[11px] rotate-45 border-2 border-link bg-canvas" aria-hidden />
            <p className="text-sm leading-relaxed text-muted">{s.education}</p>
          </li>
        </ol>

        <aside className="lg:col-span-5">
          <figure className="reveal">
            <div className="overflow-hidden rounded-2xl border border-hairline bg-subtle">
              <img
                src="/img/nicolas-640.webp"
                srcSet="/img/nicolas-640.webp 640w, /img/nicolas.webp 960w"
                sizes="(min-width: 1024px) 420px, 90vw"
                width={640}
                height={800}
                loading="lazy"
                decoding="async"
                alt={s.photoAlt}
                className="aspect-[4/5] w-full object-cover [filter:saturate(0.88)_contrast(1.04)]"
              />
            </div>
            <figcaption className="mt-3 flex items-center justify-between font-mono text-xs text-muted">
              <span>{s.photoCaption}</span>
              <span aria-hidden>CLT</span>
            </figcaption>
          </figure>

          <div className="reveal mt-10">
            <h3 className="t-eyebrow">{s.stackTitle}</h3>
            <dl className="mt-4 divide-y divide-hairline border-y border-hairline">
              {s.stack.map((row) => (
                <div key={row.group} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3 text-sm">
                  <dt className="font-mono text-xs leading-5 text-muted">{row.group}</dt>
                  <dd className="leading-5 text-ink">{row.items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </Section>
  );
}
