/** Changing the language without loading the page again: the other page is fetched and its words take the place of these. */

const pages = new Map<string, Promise<Document | null>>();
const code = (d: Document) => d.querySelector<HTMLScriptElement>("script[type=module][src]")?.getAttribute("src");

async function fetchPage(path: string) {
  try {
    const r = await fetch(path);
    if (!r.ok) return null;
    const page = new DOMParser().parseFromString(await r.text(), "text/html");
    // After a new version of the site, the markup may no longer fit this script.
    return page.querySelector("[data-swap]") && code(page) === code(document) ? page : null;
  } catch { return null; }
}
export function preload(path: string) {
  let page = pages.get(path);
  if (!page) { pages.set(path, (page = fetchPage(path))); void page.then((p) => { if (!p) pages.delete(path); }); }
  return page;
}
/** The page at `path`, ready to be used up, or null: then the browser has to go there by itself. */
export const another = async (path: string) => { const p = await preload(path); return p && (p.cloneNode(true) as Document); };

const HEAD = 'title, meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], link[rel="alternate"]';
const FOCUSABLE = "a, button, summary";

/** `act`: the chapter on screen, if the page is showing one at a time. */
export function put(page: Document, act: string) {
  const all = <T extends Element>(d: ParentNode, s: string) => [...d.querySelectorAll<T>(s)];
  const focus = all(document, FOCUSABLE).indexOf(document.activeElement!);

  // What was open stays open.
  const open = all<HTMLDetailsElement>(document, "details").map((d) => d.open);
  all<HTMLDetailsElement>(page, "details").forEach((d, i) => { if (open[i]) { d.open = true; d.dataset.kept = ""; } });
  const more = all(document, "[data-more]").map((b) => b.getAttribute("aria-expanded")!);
  all(page, "[data-more]").forEach((b, i) => b.setAttribute("aria-expanded", more[i]));
  // The sheet on screen is there from the start, instead of sliding in again.
  if (act) page.querySelector(`[data-act="${act}"]`)?.classList.add("on");

  const { documentElement: root, head } = document;
  root.lang = page.documentElement.lang;
  for (const e of all(head, HEAD)) e.remove();
  head.append(...all(page.head, HEAD));
  document.getElementById("desk")!.dataset.locale = page.getElementById("desk")!.dataset.locale;
  const next = all(page, "[data-swap]");
  all(document, "[data-swap]").forEach((e, i) => e.replaceWith(next[i]));
  if (focus >= 0) all<HTMLElement>(document, FOCUSABLE)[focus]?.focus({ preventScroll: true });
}
