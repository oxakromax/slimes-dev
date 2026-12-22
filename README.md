# slimes.dev

Source of [slimes.dev](https://slimes.dev), the site of Nicolás Hidalgo, an independent software architect
in Santiago, Chile. It presents my public projects, services and background in English (`/`),
Spanish (`/es`) and Portuguese (`/pt`).

The page is one day on one desk: a circuit laid out like the floor plan of a house, drawn, built, switched off
and handed over while you scroll.

## Stack

- [Astro](https://astro.build): four static HTML files, served by a Cloudflare Worker that has no code of its own.
- [Three.js](https://threejs.org) for the desk, loaded once the page itself is ready.
- Tailwind CSS v4 for the header and utilities, plain CSS for the desk, self-hosted Inter and JetBrains Mono,
  light and dark themes.

## Layout

```
src/pages/        "/", "/es", "/pt" and the 404
src/layouts/      metadata, theme and the order of the page
src/components/   sections; Chapter.astro is one sheet of text next to one picture
src/lib/          languages, structured data
src/copy/         copy per locale (en.ts, es.ts, pt.ts) and project data
src/client/       the script of the page: menu, theme, language, chapters, and the wiring of the desk
src/desk/         the 3D scene
src/styles/       design tokens and layout
public/           images, icons, OG image, robots.txt
scripts/models/   source of the 3D models
docs/             design direction
```

To change the copy, edit `src/copy/*.ts`; the three locales share the `Dictionary` type, so a missing
string fails the type check. Text drawn on the objects of the desk is in `src/desk/words.ts`.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run check    # type check
npm run build    # write dist/
npm run start    # serve dist/
npm run deploy   # check, build and deploy (needs access to the account in cloudflare.config.ts)
```

`www.slimes.dev` only redirects to `slimes.dev`. That is a DNS record and a redirect rule ("www to apex") of the Cloudflare
zone, not part of this deployment.

## The desk

- Every section with `data-act` is a chapter. `scene.ts` holds the camera, the light and the state of the desk for each
  one, and moves between them with the scroll.
- The text never depends on the scene. Without JavaScript or WebGL 2, or with data saving on, the same sheets make a plain
  page. If the scene fails, the page goes back to that.
- With reduced motion, or on a machine that cannot keep up, each chapter is one still picture.
- `?3d=off` shows the plain page; `?3d=full` never lowers the quality, for tests with software rendering.
- `public/img/desk/` holds renders of the first chapter: a blurred one while the scene loads and a sharp one for the plain
  page. Render them again after changing that view.

- Light and dark are the same scene. `night.ts` holds one number, 0 by day and 1 by night: shaders read it as `uNight`, and
  `dusk()` moves the plain colours. Anything that depends on the theme has to follow that number, so nothing is rebuilt.
- Changing the language does not load the page again. `src/client/language.ts` fetches the other page and swaps the parts
  marked with `data-swap`; `say()` paints the words on the objects again, one drawing per frame.

**Models.** Blender scripts, one folder per object: `build.py` writes `raw.glb` and the baked textures, and
`node scripts/models/lib/pack.mjs <name>` (after `npm install` in `lib/`) compresses them into the `.glb` that goes to
`src/desk/models/`. Screens, stamps and labels are drawn on a canvas in the browser, in the
language of the page. On the city map, only the proper names of streets and districts stay in Spanish.

A loading screen covers the page until the desk has been drawn. `src/desk/files.ts` asks for every model as soon as the page script runs, and the percentage counts the bytes that really arrive. After 3 seconds there is a button to enter without waiting, any key does the same, and after 15 seconds the screen leaves by itself.

## Search engines

`src/lib/seo.ts` builds the structured data, `src/pages/sitemap.xml.ts` the sitemap and `src/pages/llms.txt.ts` the page as plain
Markdown, all from `src/copy/`. The dates come from the last commit that touched the copy, so commit before you build.

## License

Code: MIT. Text, photos and the NH logo are mine and not covered by the license.
Texture scans (wood, concrete, metal): CC0, from [ambientCG](https://ambientcg.com).
