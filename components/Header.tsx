"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/content/types";
import { type Locale, locales, localePath } from "@/lib/i18n";
import { Logo } from "./Logo";

const sections = ["services", "projects", "principles", "experience"] as const;

export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setTheme(next);
  }

  function switchLocale(e: React.MouseEvent<HTMLAnchorElement>, target: Locale) {
    // Keep the reader at the same section when changing language.
    if (window.location.hash) {
      e.preventDefault();
      window.location.assign(localePath(target, window.location.hash));
    }
  }

  const langSwitch = (
    <div role="group" aria-label={t.ui.language} className="flex items-center rounded-md border border-hairline bg-surface p-0.5 font-mono text-xs">
      {locales.map((l) => (
        <a
          key={l}
          href={localePath(l)}
          hrefLang={l === "pt" ? "pt-BR" : l}
          lang={l === "pt" ? "pt-BR" : l}
          onClick={(e) => switchLocale(e, l)}
          aria-current={l === locale ? "true" : undefined}
          className={`rounded px-2 py-1 uppercase tracking-wider transition-colors ${
            l === locale ? "bg-brand text-on-brand" : "text-muted hover:text-heading"
          }`}
        >
          {l}
        </a>
      ))}
    </div>
  );

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? t.ui.themeLight : t.ui.themeDark}
      title={theme === "dark" ? t.ui.themeLight : t.ui.themeDark}
      className="grid h-8 w-8 place-items-center rounded-md border border-hairline bg-surface text-muted transition-colors hover:border-strong hover:text-heading"
    >
      {/* Both icons rendered; CSS picks one so SSR markup never mismatches */}
      <svg viewBox="0 0 24 24" className="h-4 w-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 24 24" className="hidden h-4 w-4 dark:block" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
      </svg>
    </button>
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        scrolled || open ? "border-hairline bg-canvas/90 backdrop-blur-md" : "border-transparent bg-canvas/0"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <a href={localePath(locale)} className="flex items-center gap-2.5" aria-label="slimes.dev — Nicolás Hidalgo">
          <Logo className="h-7 w-7" />
          <span className="font-mono text-sm font-medium tracking-tight text-heading">slimes.dev</span>
        </a>

        <nav aria-label={t.ui.nav} className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm text-muted">
            {sections.map((s) => (
              <li key={s}>
                <a href={`#${s}`} className="transition-colors hover:text-heading">
                  {t.nav[s]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {langSwitch}
          {themeButton}
          <a
            href="#contact"
            className="ml-1 rounded-md bg-brand px-3.5 py-1.5 text-sm font-medium text-on-brand transition-opacity hover:opacity-90"
          >
            {t.nav.contact}
          </a>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {themeButton}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.ui.close : t.ui.menu}
            className="grid h-8 w-8 place-items-center rounded-md border border-hairline bg-surface text-heading"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-hairline bg-canvas px-6 pb-6 pt-4 md:hidden">
          <ul className="flex flex-col gap-1 text-base">
            {[...sections, "contact" as const].map((s) => (
              <li key={s}>
                <a href={`#${s}`} onClick={() => setOpen(false)} className="block rounded-md py-2 text-heading">
                  {t.nav[s]}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4">{langSwitch}</div>
        </div>
      ) : null}
    </header>
  );
}
