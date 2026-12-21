"use client";

import { useState } from "react";

export function CopyButton({
  value,
  label,
  ariaLabel,
  doneLabel,
  className = "",
  variant = "subtle",
}: {
  value: string;
  label: string;
  ariaLabel?: string;
  doneLabel: string;
  className?: string;
  variant?: "subtle" | "band";
}) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }

  const tone =
    variant === "band" ? "text-band-accent hover:text-band-ink" : "text-muted hover:text-heading";

  return (
    <button type="button" onClick={copy} aria-label={done ? doneLabel : ariaLabel} className={`shrink-0 px-3 py-2 font-mono text-xs transition-colors ${tone} ${className}`}>
      <span aria-live="polite">{done ? doneLabel : label}</span>
    </button>
  );
}
