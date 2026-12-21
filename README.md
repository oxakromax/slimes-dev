# slimes.dev

Source of [slimes.dev](https://slimes.dev), the site of Nicolás Hidalgo, an independent software architect
in Santiago, Chile. It presents my public projects, services and background in English (`/`),
Spanish (`/es`) and Portuguese (`/pt`).

## Stack

- [vinext](https://github.com/cloudflare/vinext): the Next.js App Router API on Vite, deployed to Cloudflare Workers.
- React Server Components; every page is prerendered at build time and served from the Worker's static cache.
- Tailwind CSS v4, self-hosted Inter and JetBrains Mono, light and dark themes.

## Layout

```
app/(en)/            English at "/"
app/(intl)/[lang]/   Spanish and Portuguese
components/          sections and UI
components/site/     shared root layout, metadata and page
content/             copy per locale (en.ts, es.ts, pt.ts) and project data
public/              images, icons, OG image, robots.txt, sitemap.xml
docs/                design direction
```

To change the copy, edit `content/*.ts`; the three locales share the `Dictionary` type, so a missing
string fails the type check.

## Develop

```bash
npm install
npm run dev        # local dev server
npx tsc --noEmit   # type check
npm run build      # prerender and build the Worker
npm run start      # preview the built Worker locally
npm run deploy     # deploy to Cloudflare (needs access to the account in cloudflare.config.ts)
```

## License

Code: MIT. Text, photos and the NH logo are mine and not covered by the license.
