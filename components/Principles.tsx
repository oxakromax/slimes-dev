import type { Dictionary } from "@/content/types";
import { Section } from "./Section";

export function Principles({ t }: { t: Dictionary }) {
  const s = t.principles;
  return (
    <Section id="principles" index={s.index} label={t.nav.principles} title={s.title} lead={s.lead}>
      <dl className="grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-2">
        {s.items.map((item, i) => (
          <div key={item.title} className="reveal bg-canvas p-7 sm:p-8" style={{ transitionDelay: `${i * 60}ms` }}>
            <dt className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-link">P{i + 1}</span>
              <span className="t-h3">{item.title}</span>
            </dt>
            <dd className="mt-3 pl-8 text-[0.9375rem] leading-relaxed text-muted">{item.body}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
