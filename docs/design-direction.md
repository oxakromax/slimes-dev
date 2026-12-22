> **Update, 2026-12-22.** The page is now "one day on one desk": see "The desk" in the README. From the direction below, the
> palette, the type and the tone still hold; the schematic, the ledger and the card layouts do not.

### 1. Concept: **Blueprint Monograph**

Treat `slimes.dev` like a Swiss engineering specification crossed with an architectural drawing: crisp daylight surfaces, hairline structural rules, and disciplined typography that signal senior judgment to CTOs within three seconds. Rather than decorative flourishes, a single routing motif borrowed from your NH monogram ties every section into one coherent system diagram. A grounded portrait near the Andes anchors that precision in a real, dependable technical partner.

---

### 2. Color Mode & Tokens

**Decision: Light-first, with a full dark mode** (honoring `prefers-color-scheme`, toggleable in the header, defaulting to Light). Most developer portfolios default to dark neon-on-black; a high-craft mist-and-navy light theme immediately reads as executive, architectural, and distinct—while dark mode puts your existing `#7FB2E5` to proper work for engineers browsing at night.

**Extended accents (2 max):**
- **Signal Emerald** (`#16794C` light / `#3DD68C` dark): *only* for availability status and live/active badges.
- **Rust Ochre** (`#B45309` light / `#E5A04A` dark): *sparingly* for key systems/security callouts or benchmark highlights.

| Token | Light Mode | Dark Mode | Role |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F7F9FC` | `#0D1520` | Page background (cool paper / deep navy-slate) |
| `--bg-surface` | `#FFFFFF` | `#131E2E` | Cards, panels, sticky header |
| `--bg-subtle` | `#E4EBF4` *(Mist)* | `#1A293D` | Code pills, impact strips, schematic canvas |
| `--border-hairline` | `#D1DCEB` | `#23364F` | 1px structural rules, card borders |
| `--border-strong` | `#9EB4D1` | `#355175` | Hover borders, active tabs |
| `--text-primary` | `#333333` *(Graphite)* | `#E4EBF4` *(Mist)* | Body copy |
| `--text-heading` | `#1F3A5F` *(Navy)* | `#F7F9FC` | Display & section headings |
| `--text-muted` | `#6B7280` *(Gray)* | `#94A7BE` | Metadata, secondary copy |
| `--brand-primary` | `#1F3A5F` *(Navy)* | `#7FB2E5` *(Light Blue)* | Primary buttons (light), headings/links (dark) |
| `--brand-link` | `#2F6FA3` *(Steel Blue)* | `#7FB2E5` *(Light Blue)* | Links, schematic strokes, focus rings |
| `--accent-status` | `#16794C` | `#3DD68C` | Availability dot, active indicators |
| `--accent-signal` | `#B45309` | `#E5A04A` | Rare micro-accents (security/metric highlights) |

---

### 3. Typography Scale

Use **Inter** (`font-feature-settings: "cv02", "cv03", "cv04", "cv11"`) and **JetBrains Mono** (`font-variant-numeric: tabular-nums`). Avoid heavy 800 weights; architectural authority comes from controlled 500–600 contrast.

- **Display (H1):** `clamp(2.25rem, 4vw, 3.375rem)` · weight `600` · line-height `1.08` · tracking `-0.03em`
- **Section Heading (H2):** `clamp(1.5rem, 2.2vw, 2rem)` · weight `600` · line-height `1.2` · tracking `-0.02em`
- **Card / Subheading (H3):** `1.125rem–1.25rem` · weight `600` · line-height `1.3` · tracking `-0.015em`
- **Lead / Subheadline:** `1.125rem–1.25rem` · weight `400` · line-height `1.55` · tracking `-0.005em`
- **Body:** `1rem` (`0.9375rem` in cards) · weight `400` · line-height `1.65` · tracking `0` · max measure `62ch`
- **Mono Labels / Eyebrows:** `0.75rem–0.8125rem` · JetBrains Mono `500` · uppercase, tracking `+0.08em` for section indices (`01 / SERVICES`); sentence-case, tracking `0` for stack tags and CLI snippets.

---

### 4. Layout, Signature Motif & Hero Composition

**Grid:** `max-w-6xl` (`1152px`), 12 columns (`gap-6`), generous section padding (`py-20`–`py-28`), separated by `1px` hairlines instead of drop shadows.

**Signature Motif — *The S-Curve Bus*:** Derived directly from your NH monogram's shared stem, S-curve crossbar, and vertex node. A `1.5px` architectural rail (`--brand-link`) runs down the left margin gutter on desktop, branching via smooth cubic-bezier S-curves into circular vertex nodes (`●`) at each numbered section header, inside the hero diagram, and along the experience timeline.

**Hero Composition (7 / 5 asymmetric split):**
- **Left (7 cols):** Mono availability pill (`● Available for consulting · Santiago, UTC-4`), brand tagline (`SOFTWARE ARCHITECTURE · ENGINEERING`), H1 headline, 2-sentence subheadline, primary CTA (`Schedule a call` / direct email) + secondary CTA (`Explore open-source ↓`), and a hairline-separated 3-item proof bar (`Freelancing since 2015` · `Enterprise → Rust/Linux` · `EN · ES · PT`).
- **Right (5 cols) — Signature Hero Visual:** A framed rounded-square schematic card (`rounded-2xl`, echoing the logo's frame) showing your three-tier practice connected by S-curve bus lines and vertex nodes: `01 Enterprise Web (Next.js · GraphQL · Postgres)` → `02 AI & Dev Tooling (MCP · Automation)` → `03 Systems & OS (Rust · Linux · Security)`, each annotated with live project handles (`mcp-lazy`, `countersign`, `root-lease`). Clean SVG—zero bloat, instant comprehension.

**Section Order:**
1. **Sticky Header:** NH monogram + `slimes.dev` (left); `Services · Projects · Principles · Experience` (center); `EN | ES | PT` switcher + theme toggle (right).
2. **Hero:** Above composition.
3. **01 / What I Do (Services):** 3 hairline-bordered columns (`01 Enterprise Platforms`, `02 AI & MCP Tooling`, `03 Automation & Systems`), each with scope, deliverables, and engagement model (advisory, fractional lead, build).
4. **02 / Selected Work (6–9 Projects):** Compact mono filter tabs (`All`, `Open Source`, `Systems`, `Enterprise & Ventures`). **2 featured 6-col cards** (`mcp-lazy`, `countersign`) over a **3-col grid** (`root-lease`, `mousecraft`, `swell-player`, SaaS ventures, UiPath monitoring thesis).
5. **03 / How I Work (Principles):** 2×2 hairline ledger of 4 sharp, opinionated engineering rules (2 sentences each).
6. **04 / Experience & Capabilities:** Left 7 cols = vertical timeline traced by the S-Curve Bus (~5 yrs senior/tech-lead, independent consulting since 2015, ventures, thesis). Right 5 cols = **your portrait** + a compact categorized stack table (not a logo wall).
7. **05 / Contact CTA + Footer:** Full-width Navy (`#1F3A5F` light / `#131E2E` dark) closing band with one-click copyable email, booking link, GitHub (`oxakromax`), LinkedIn (`slimes-dev`), and timezone overlap note (US East/LatAm/Brazil).

**Outdoor Mountain Photo — Use It, Strategically:** **Do not put it in the hero** (casual outdoor gear dilutes executive architectural precision on first load). Place it in **Section 04 (Experience)** beside your timeline, right before the Contact CTA, where human warmth increases conversion. Crop to `4:5` with `rounded-xl` matching the logo frame, apply a cool-neutral grade (`filter: saturate(0.86) contrast(1.04)`) so snow and sky sit effortlessly beside Mist `#E4EBF4` and Navy `#1F3A5F`, framed by a `1px` hairline and mono caption (`Nicolás Hidalgo · Santiago, CL · UTC-4`).

---

### 5. Project Card Design

Every card must prove *why the software deserves to exist*, not just name a stack.

- **Header row (mono):** Domain + language (`MCP · RUST`) left; artifact badge (`OSS CLI`, `FLUTTER · E2E`, `SAAS`, `THESIS`) right.
- **Title + Crisp Hook:** Project name in Inter `600` + one concrete sentence.
- **"Why It Matters" Strip:** A `--bg-subtle` inset block with a `2px` left `--brand-link` bar stating the real-world payoff in ≤20 words (e.g., `mcp-lazy`: *"Eliminates idle MCP memory & startup lag by spawning servers lazily on first tool call."*; `root-lease`: *"Temporary RAM-only sudo leases with GUI PIN approval—no permanent NOPASSWD on disk."*).
- **Tags:** Maximum 3–4 mono pills (`Rust`, `GTK4`, `TIDAL API`).
- **Footer row:** `GitHub ↗` / `Live ↗` / `Case study →`, plus a subtle mono install or spec cue on featured cards (`cargo install mcp-lazy`).

---

### 6. Motion

Calibrated instrument, CSS-first (no Framer Motion needed—pure CSS + a lightweight `IntersectionObserver`).

- **Hero entry:** Text fades up `8px` (`350ms`, `cubic-bezier(0.22, 1, 0.36, 1)`); S-curve SVG paths draw once via `stroke-dashoffset` (`700ms ease-out`).
- **Scroll reveal:** Single-pass `10px` fade-up (`400ms`, `cubic-bezier(0.22, 1, 0.36, 1)`, `threshold: 0.12`). Never replay on scroll-up.
- **Hover:** Border shifts to `--border-strong` and external arrow nudges `2px` northeast (`150ms ease-out`). No scale bounces.
- **Idle:** Only the green availability dot pulses (`2.4s ease-in-out infinite`).

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    transform: none !important;
  }
}
```

---

### 7. Copy Voice & Trilingual Hero Copy

**Voice:** First-person ("I"), calm, verifiable, zero hype. Prefer concrete verbs (*architect, ship, harden, integrate*) and measurable outcomes over adjectives (*passionate, modern, seamless*). Write naturally per locale—never literal translations.

- **EN (Default)**
  - *Headline:* Software architecture and production systems, built to last.
  - *Subheadline:* I'm Nicolás Hidalgo, an independent software architect in Santiago. I help teams design resilient web platforms, AI developer tooling, and low-level systems software.
- **ES (LatAm)**
  - *Headline:* Arquitectura de software y sistemas en producción hechos para durar.
  - *Subheadline:* Soy Nicolás Hidalgo, arquitecto de software independiente en Santiago. Ayudo a equipos a diseñar plataformas web sólidas, herramientas de IA para desarrolladores y software de sistemas.
- **PT-BR**
  - *Headline:* Arquitetura de software e sistemas em produção feitos para durar.
  - *Subheadline:* Sou Nicolás Hidalgo, arquiteto de software independente em Santiago. Ajudo times a projetar plataformas web resilientes, ferramentas de IA para desenvolvedores e software de sistemas.

---

### 8. Language Switcher UX & Clichés to Avoid

**Language Switcher:**
- Use clean URL routes (`/`, `/es`, `/pt`) with Next.js App Router + `hreflang` alternates for edge-cached SEO on Cloudflare Workers.
- Render a compact mono segmented control (`EN · ES · PT`) in the header—**never country flags** (flags misrepresent LatAm Spanish and Brazilian Portuguese).
- Keep `/` deterministically English (no jarring auto-redirects on shared links); persist manual switches via cookie and preserve the current anchor when toggling.

**Clichés to Avoid:**
- Fake terminal heroes (`$ whoami`, typewriter text) — signals junior hobbyist, not principal architect.
- Skill percentage bars or giant grayscale tech-logo walls — prove depth through shipped systems instead.
- Neon purple/cyan gradients, glowing glassmorphism blobs, or heavy WebGL globes that tank battery and Core Web Vitals.
- Friendly filler openers (*"Hi, I'm Nicolás 👋 I love building cool stuff"*).
- Bare project tiles with only a title and GitHub icon, forcing busy CTOs to click out to understand why a project matters.
