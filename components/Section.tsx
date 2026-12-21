/**
 * Section shell with the "S-curve bus" motif: a node on the left rail branches
 * into the section index, echoing the S crossbar and vertex node of the NH logo.
 */
export function Section({
  id,
  index,
  label,
  title,
  lead,
  children,
  className = "",
}: {
  id: string;
  index: string;
  label: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`relative border-t border-hairline ${className}`}>
      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:py-24 lg:py-28">
        <header className="reveal relative mb-12 max-w-3xl lg:mb-14">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 48 20" className="h-5 w-12 shrink-0 overflow-visible" aria-hidden>
              <circle cx="4" cy="4" r="3.5" fill="var(--text-heading)" />
              <path d="M4 4 C 24 4, 20 16, 40 16" fill="none" stroke="var(--brand-link)" strokeWidth="1.5" />
              <circle cx="42" cy="16" r="3.5" fill="var(--brand-link)" />
            </svg>
            <p className="t-eyebrow">
              {index} / {label}
            </p>
          </div>
          <h2 id={`${id}-title`} className="t-h2 mt-5">
            {title}
          </h2>
          {lead ? <p className="t-lead mt-4 max-w-[62ch]">{lead}</p> : null}
        </header>
        {children}
      </div>
    </section>
  );
}
