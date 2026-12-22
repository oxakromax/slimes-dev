import { Chapters } from "@/desk/chapters";
import { fetchEarly } from "@/desk/files";
import type { DeskScene, Mode } from "@/desk/scene";
import type { Theme } from "@/desk/stage";
import type { Locale } from "@/lib/i18n";
import { another, preload, put } from "./language";

const root = document.documentElement;
const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
const all = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

// ---- header ----------------------------------------------------------------------------------------------------------
// Everything found with `find()` belongs to one language: `bind()` looks it all up again when another one takes its place.
const find = () => ({
  themeButton: one<HTMLButtonElement>("[data-theme-toggle]")!, menu: one<HTMLButtonElement>("[data-menu]")!, nav: one("#nav")!,
  links: all(".rail a"), hint: one("[data-hint]")!, rooms: all<HTMLButtonElement>("[data-room]"),
  memory: one("[data-memory]")!, caption: one("[data-caption]")!, modes: all<HTMLButtonElement>("[data-mode]"), things: all<HTMLDetailsElement>(".bench details"),
});
let ui = find();
const currentTheme = (): Theme => (root.dataset.theme === "dark" ? "dark" : "light");
const nameTheme = () => { const { toLight, toDark } = ui.themeButton.dataset; ui.themeButton.ariaLabel = ui.themeButton.title = (currentTheme() === "dark" ? toLight : toDark)!; };
function changeTheme() {
  root.dataset.theme = currentTheme() === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  nameTheme();
  scene?.theme(currentTheme());
}

const openMenu = (open: boolean) => { const { menu, nav } = ui; nav.classList.toggle("open", open); menu.ariaExpanded = String(open); menu.ariaLabel = (open ? menu.dataset.close : menu.dataset.open)!; };
addEventListener("keydown", (e) => { if (e.key === "Escape" && ui.nav.classList.contains("open")) { openMenu(false); ui.menu.focus(); } });

// ---- sheets ----------------------------------------------------------------------------------------------------------
async function copy(b: HTMLButtonElement) {
  const text = b.querySelector("span")!, label = (b.dataset.label ??= text.textContent!);
  try { await navigator.clipboard.writeText(b.dataset.copy!); } catch { return; }
  text.textContent = b.dataset.done!;
  setTimeout(() => (text.textContent = label), 1800);
}

const chapters = new Chapters(all("[data-act]")), desk = one("#desk")!;
let act = "";
/** The nearest chapter shows its sheet. This does not wait for the 3D scene. */
function mark(again = false) {
  const now = chapters.ids[Math.round(chapters.at())];
  if (now === act && !again) return;
  act = now;
  if ("sheets" in root.dataset) root.dataset.sheets = act;
  for (const e of chapters.els) e.classList.toggle("on", e.dataset.act === act);
  const group = act === "grid" ? "p" : act === "me" ? "e" : act[0];
  for (const a of ui.links) { if (a.dataset.group === group) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }
  // Another language opens at the same section.
  const anchor = ui.links.find((a) => a.dataset.group === group)?.getAttribute("href");
  for (const a of all<HTMLAnchorElement>("[data-lang]")) a.hash = group === "h" || !anchor ? "" : anchor;
}
/** A section grows by what is open in it, so the room around its sheet, and the sheet itself, stay where they are. */
function place() {
  for (const e of chapters.els) {
    let grown = 0;
    for (const d of e.querySelectorAll("details[open]")) grown += d.lastElementChild!.getBoundingClientRect().bottom - d.firstElementChild!.getBoundingClientRect().bottom;
    e.style.setProperty("--grown", `${Math.round(grown)}px`);
  }
  chapters.measure(desk.clientHeight || innerHeight);
}
/** Opens or closes an entry and keeps its title where it is on the screen, also when the entry above it closes. */
function unfold(d: HTMLDetailsElement, open = !d.open) {
  const title = d.querySelector("summary")!, top = () => title.getBoundingClientRect().top, before = top(), staged = "desk" in root.dataset;
  const own = chapters.els.indexOf(d.closest<HTMLElement>("[data-act]")!), away = () => chapters.at() - own, inside = staged && away() === 0;
  d.open = open;
  if (staged) { chapters.hold(); place(); }
  scrollBy({ top: top() - before, behavior: "instant" });
  if (!staged) return;
  if (Math.abs(away()) > 0.75) scrollTo({ top: chapters.scrollFor(own + 0.75 * Math.sign(away())), behavior: "instant" }); // leaves room for the chapter next to it
  if (inside || Math.abs(away()) > 0.45) chapters.hold(own);
}
function measure() {
  if (!("desk" in root.dataset)) return;
  place();
  // A link lands with the chapter in the middle of the screen, unless that hides the first lines of a tall sheet under the header.
  for (const e of chapters.els) {
    const sheet = e.querySelector<HTMLElement>(".sheet");
    if (e.id && sheet) e.style.scrollMarginTop = `${Math.round(Math.max((innerHeight - e.offsetHeight) / 2, 76 - sheet.offsetTop))}px`;
  }
  scene?.layout(); mark();
}
const onScroll = () => mark();

// ---- loading screen --------------------------------------------------------------------------------------------------
const loader = one("[data-loader]")!, percent = one("[data-percent]")!, bar = loader.querySelector<HTMLElement>("[role=progressbar]")!;
const steps = { code: 0, bytes: 0, built: 0 };
/** The share of the wait that is over: mostly what has been downloaded, then the work that is left. */
function progress(step: Partial<typeof steps>) {
  Object.assign(steps, step);
  const p = Math.round(8 * steps.code + 77 * Math.min(1, steps.bytes / Number(loader.dataset.bytes)) + 10 * steps.built);
  loader.style.setProperty("--done", String(p / 100)); percent.textContent = `${p}%`; bar.ariaValueNow = String(p);
}
/** The desk is there, or the visitor would rather not wait. The scene goes on loading behind the page. */
const enter = () => { delete root.dataset.loading; removeEventListener("keydown", byKey); };
/** Someone on a keyboard is already moving through the page: never leave the focus under a cover. */
const byKey = (e: KeyboardEvent) => { if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) enter(); };

// ---- the desk --------------------------------------------------------------------------------------------------------
let scene: DeskScene | undefined, turn = 0, crashes = 0;
const still = matchMedia("(prefers-reduced-motion: reduce)");
let calm = still.matches;

/** Without the scene the page goes back to a plain one, with every word in it, at the chapter that was being read. */
function giveUp(e: unknown) {
  console.warn("The 3D desk could not start.", e);
  const link = scene ? null : document.getElementById(location.hash.slice(1)); // the page may still be on its way to it
  turn++; scene?.dispose(); scene = undefined;
  enter(); delete root.dataset.desk; delete root.dataset.sheets;
  for (const c of chapters.els) { c.style.scrollMarginTop = ""; c.style.removeProperty("--grown"); }
  const place = link ?? (act && act !== chapters.ids[0] ? chapters.els[chapters.ids.indexOf(act)] : null);
  place?.scrollIntoView({ block: "start", behavior: "instant" });
}
/** The browser may know WebGL 2 and still have no way to draw with it. */
function canDraw() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

let off: number[] = [], alive = true;
function showRooms(now: number[], way: boolean) {
  const { hint, rooms } = ui, { own = (hint.dataset.own = hint.textContent!) } = hint.dataset; off = now; alive = way;
  rooms.forEach((b, i) => (b.ariaPressed = String(!off.includes(i))));
  const names = new Intl.ListFormat(root.lang, { type: "conjunction" }).format(off.map((i) => rooms[i].textContent!));
  hint.textContent = off.length ? (alive ? hint.dataset.other! : hint.dataset.none!).replace("{rooms}", names) : own;
}
function showMemory(mode: Mode, mb: number) {
  const { memory, caption, modes } = ui, { own = (caption.dataset.own = caption.textContent!) } = caption.dataset;
  const text = mode === "tool" ? `≈ ${mb} MB` : mb > 1000 ? memory.dataset.eager! : `${mb} MB`;
  if (memory.textContent !== text) memory.textContent = text;
  const under = mode === "tool" ? `${own}. ${caption.dataset.estimate}` : own;
  if (caption.textContent !== under) caption.textContent = under;
  for (const b of modes) b.ariaPressed = String(b.dataset.mode === mode);
}

async function start(opening: boolean) {
  const mine = ++turn, canvas = document.createElement("canvas"), old = scene;
  desk.append(canvas);
  try {
    const { mountScene } = await import("@/desk/scene");
    progress({ code: 1 });
    const next = await mountScene({
      canvas, theme: currentTheme(), locale: desk.dataset.locale as Locale, chapters, calm, opening, full: /[?&]3d=full/.test(location.search),
      onBuilt: () => progress({ built: 1 }), onRooms: showRooms, onMemory: showMemory, onCalm: () => { calm = true; },
      onHover: (i) => ui.things.forEach((d, k) => d.classList.toggle("hot", k === i)),
      onPick: (i) => { unfold(ui.things[i], true); ui.things[i].scrollIntoView({ block: "nearest" }); }, // it may be off the screen
    });
    if (mine !== turn) { next.dispose(); canvas.remove(); return; } // the page gave up meanwhile
    scene = next;
    showRooms([], true);
    next.calm(calm); next.theme(currentTheme()); next.say(desk.dataset.locale as Locale); // all of it may have changed while loading
    canvas.addEventListener("webglcontextlost", () => { if (scene !== next) return; if (++crashes > 2) giveUp(new Error("WebGL context lost")); else void start(false); });
    requestAnimationFrame(() => { canvas.classList.add("ready"); enter(); });
    // After a crash there is an older picture under this one. It goes once this one covers it.
    const under = all("#desk canvas"); under.length = under.indexOf(canvas);
    setTimeout(() => { old?.dispose(); for (const c of under) c.remove(); }, 800);
  } catch (e) { canvas.remove(); if (mine === turn) giveUp(e); }
}

// ---- language --------------------------------------------------------------------------------------------------------
const size = new ResizeObserver(measure);
/** Listeners of the parts that change with the language. */
function bind() {
  ui = find(); nameTheme();
  const { themeButton, menu, nav, modes, rooms, things } = ui, click = (e: HTMLElement, f: () => void) => e.addEventListener("click", f);
  click(themeButton, changeTheme); click(menu, () => openMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => (e.target as Element).closest("a") && openMenu(false));
  for (const b of all<HTMLButtonElement>("[data-copy]")) click(b, () => void copy(b));
  for (const b of all<HTMLButtonElement>("[data-more]")) click(b, () => { b.ariaExpanded = "true"; });
  for (const b of modes) click(b, () => scene?.mode(b.dataset.mode as Mode));
  rooms.forEach((b, i) => click(b, () => scene?.toggleRoom(i)));
  for (const d of all<HTMLDetailsElement>("[data-act] details")) d.querySelector("summary")!.addEventListener("click", (e) => { e.preventDefault(); unfold(d); });
  things.forEach((d, i) => {
    d.addEventListener("pointerenter", () => scene?.hover(i));
    d.addEventListener("pointerleave", () => scene?.hover(-1));
    d.addEventListener("toggle", () => { if ("kept" in d.dataset) delete d.dataset.kept; else if (d.open) scene?.hover(i); });
  });
  for (const a of all<HTMLAnchorElement>("[data-lang]")) {
    for (const e of ["pointerenter", "focus", "touchstart"]) a.addEventListener(e, () => { if (a.pathname !== shownPath) preload(a.pathname); }, { passive: true });
    a.addEventListener("click", (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab is a new page
      e.preventDefault(); if (a.pathname !== shownPath) void speak(a.pathname, a.pathname + location.search + a.hash);
    });
  }
  size.disconnect(); if ("desk" in root.dataset) size.observe(one("main")!);
}
let shownPath = location.pathname, asked = 0;
/** The same page in another language: new words around the same desk, at the same place. `url` = a new entry in the history. */
async function speak(path: string, url?: string) {
  const mine = ++asked, page = await another(path);
  if (mine !== asked) return;
  if (!page) { location.assign(url ?? path); return; }
  const plain = !("desk" in root.dataset); if (plain) chapters.measure(innerHeight);
  const at = chapters.at(), into = Number.isInteger(at) ? scrollY - chapters.scrollFor(at) : 0, end = document.documentElement.scrollHeight - scrollY, last = chapters.ids.length - 1;
  put(page, plain ? "" : act); shownPath = path; if (url) history.pushState(null, "", url);
  chapters.els = all("[data-act]"); bind();
  if (plain) chapters.measure(innerHeight); else { measure(); mark(true); showRooms(off, alive); }
  if (at > 0) scrollTo({ top: at < last ? chapters.scrollFor(at) + into : document.documentElement.scrollHeight - end, behavior: "instant" });
  scene?.say(desk.dataset.locale as Locale);
}
addEventListener("popstate", () => { if (location.pathname !== shownPath) void speak(location.pathname); });
bind();

if ("desk" in root.dataset && !canDraw()) giveUp("No WebGL 2 context.");
if ("desk" in root.dataset) {
  root.dataset.sheets = "";
  measure();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", measure);
  still.addEventListener("change", () => { calm = still.matches; scene?.calm(calm); });
  one("[data-enter]")!.addEventListener("click", enter);
  addEventListener("keydown", byKey);
  for (const e of ["wheel", "touchmove"]) loader.addEventListener(e, (e) => e.preventDefault(), { passive: false });
  setTimeout(enter, 15_000); // desk.css does the same, in case this script never runs
  let bytes = 0;
  fetchEarly((n) => progress({ bytes: (bytes += n) }));
  void start(true);
}
