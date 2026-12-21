import type { Dictionary } from "@/content/types";
import { Section } from "./Section";

export function Services({ t }: { t: Dictionary }) {
  const s = t.services;
  return (
    <Section id="services" index={s.index} label={t.nav.services} title={s.title} lead={s.lead}>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline md:grid-cols-3">
        {s.items.map((item, i) => (
          <article key={item.title} className="reveal flex flex-col bg-surface p-7" style={{ transitionDelay: `${i * 70}ms` }}>
            <span className="font-mono text-xs text-link">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="t-h3 mt-3">{item.title}</h3>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{item.summary}</p>
            <ul className="mt-6 space-y-2.5 text-[0.9375rem] text-ink">
              {item.items.map((li) => (
                <li key={li} className="flex gap-3">
                  <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-link" aria-hidden />
                  <span>{li}</span>
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-8 font-mono text-xs text-muted">{item.engagement}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}
