/** NH monogram (brand "B2 · Conexión en S"), themed through CSS variables. */
export function Logo({ className = "h-8 w-8", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <rect x="3" y="3" width="94" height="94" rx="18" fill="none" stroke="var(--text-heading)" strokeWidth="5" />
      <g fill="var(--text-heading)">
        <rect x="22" y="26" width="8" height="48" />
        <rect x="46" y="26" width="8" height="48" />
        <rect x="70" y="26" width="8" height="48" />
        <polygon points="22,26 30,26 54,74 46,74" />
        <circle cx="26" cy="26" r="5.5" />
      </g>
      <path d="M54 39 C 67 39, 57 61, 70 61" fill="none" stroke="var(--brand-link)" strokeWidth="6" />
      <circle cx="50" cy="74" r="5.5" fill="var(--brand-link)" />
    </svg>
  );
}
