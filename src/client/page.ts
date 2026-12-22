import { Chapters } from "@/desk/chapters";
import { fetchEarly } from "@/desk/files";
import type { DeskScene, Mode } from "@/desk/scene";
import type { Theme } from "@/desk/stage";
import type { Locale } from "@/lib/i18n";

const root = document.documentElement;
const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
const all = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

// ---- header ----------------------------------------------------------------------------------------------------------
const themeButton = one<HTMLButtonElement>("[data-theme-toggle]")!;
const currentTheme = (): Theme => (root.dataset.theme === "dark" ? "dark" : "light");
const nameTheme = () => { const { toLight, toDark } = themeButton.dataset; themeButton.ariaLabel = themeButton.title = (currentTheme() === "dark" ? toLight : toDark)!; };
nameTheme();
themeButton.addEventListener("click", () => {
  root.dataset.theme = currentTheme() === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  nameTheme();
  if (scene || loading) void start(false);
});

const menu = one<HTMLButtonElement>("[data-menu]")!, nav = one("#nav")!;
const openMenu = (open: boolean) => { nav.classList.toggle("open", open); menu.ariaExpanded = String(open); menu.ariaLabel = (open ? menu.dataset.close : menu.dataset.open)!; };
menu.addEventListener("click", () => openMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => (e.target as Element).closest("a") && openMenu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { openMenu(false); menu.focus(); } });

// ---- sheets ----------------------------------------------------------------------------------------------------------
for (const b of all<HTMLButtonElement>("[data-copy]"))
  b.addEventListener("click", async () => {
    const text = b.querySelector("span")!, label = (b.dataset.label ??= text.textContent!);
    try { await navigator.clipboard.writeText(b.dataset.copy!); } catch { return; }
    text.textContent = b.dataset.done!;
    setTimeout(() => (text.textContent = label), 1800);
  });
for (const b of all<HTMLButtonElement>("[data-more]")) b.addEventListener("click", () => { b.ariaExpanded = "true"; });

const chapters = new Chapters(all("[data-act]")), links = all(".rail a"), desk = one("#desk")!;
let act = "";
/** The nearest chapter shows its sheet. This does not wait for the 3D scene. */
function mark() {
  const now = chapters.ids[Math.round(chapters.at())];
  if (now === act) return;
  act = now;
  if ("sheets" in root.dataset) root.dataset.sheets = act;
  for (const e of chapters.els) e.classList.toggle("on", e.dataset.act === act);
  const group = act === "grid" ? "p" : act === "me" ? "e" : act[0];
  for (const a of links) { if (a.dataset.group === group) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }
  // Another language opens at the same section.
  const anchor = links.find((a) => a.dataset.group === group)?.getAttribute("href");
  for (const a of all<HTMLAnchorElement>("[data-lang]")) a.hash = group === "h" || !anchor ? "" : anchor;
}
function measure() {
  if (!("desk" in root.dataset)) return;
  // A link lands with the chapter in the middle of the screen, unless that hides the first lines of a tall sheet under the header.
  for (const e of chapters.els) {
    const sheet = e.querySelector<HTMLElement>(".sheet");
    if (e.id && sheet) e.style.scrollMarginTop = `${Math.round(Math.max((innerHeight - e.offsetHeight) / 2, 76 - sheet.offsetTop))}px`;
  }
  chapters.measure(desk.clientHeight || innerHeight); scene?.layout(); mark();
}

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
let scene: DeskScene | undefined, loading = false, turn = 0, crashes = 0;
const still = matchMedia("(prefers-reduced-motion: reduce)"), pause = one<HTMLButtonElement>("[data-pause]")!, pauseLabel = pause.textContent!;
let calm = still.matches;
const setCalm = (on: boolean) => { calm = on; pause.textContent = on ? pause.dataset.resume! : pauseLabel; one("[data-replay]")!.hidden = on; };

/** Without the scene the page goes back to a plain one, with every word in it, at the chapter that was being read. */
function giveUp(e: unknown) {
  console.warn("The 3D desk could not start.", e);
  const link = scene ? null : document.getElementById(location.hash.slice(1)); // the page may still be on its way to it
  turn++; scene?.dispose(); scene = undefined; loading = false;
  enter(); delete root.dataset.desk; delete root.dataset.sheets;
  for (const c of chapters.els) c.style.scrollMarginTop = "";
  const place = link ?? (act && act !== chapters.ids[0] ? chapters.els[chapters.ids.indexOf(act)] : null);
  place?.scrollIntoView({ block: "start", behavior: "instant" });
}
/** The browser may know WebGL 2 and still have no way to draw with it. */
function canDraw() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

const hint = one("[data-hint]")!, invitation = hint.textContent!, rooms = all<HTMLButtonElement>("[data-room]");
function showRooms(off: number[], alive: boolean) {
  rooms.forEach((b, i) => (b.ariaPressed = String(!off.includes(i))));
  const names = new Intl.ListFormat(root.lang, { type: "conjunction" }).format(off.map((i) => rooms[i].textContent!));
  hint.textContent = off.length ? (alive ? hint.dataset.other! : hint.dataset.none!).replace("{rooms}", names) : invitation;
}
const memory = one("[data-memory]")!, caption = one("[data-caption]")!, captionText = caption.textContent!, modes = all<HTMLButtonElement>("[data-mode]");
function showMemory(mode: Mode, mb: number) {
  const text = mode === "tool" ? `≈ ${mb} MB` : mb > 1000 ? memory.dataset.eager! : `${mb} MB`;
  if (memory.textContent !== text) memory.textContent = text;
  const under = mode === "tool" ? `${captionText}. ${caption.dataset.estimate}` : captionText;
  if (caption.textContent !== under) caption.textContent = under;
  for (const b of modes) b.ariaPressed = String(b.dataset.mode === mode);
}
const things = all<HTMLDetailsElement>(".bench details");

async function start(opening: boolean) {
  const mine = ++turn, canvas = document.createElement("canvas"), old = scene;
  loading = true;
  desk.append(canvas);
  try {
    const { mountScene } = await import("@/desk/scene");
    progress({ code: 1 });
    const next = await mountScene({
      canvas, theme: currentTheme(), locale: desk.dataset.locale as Locale, chapters, calm, opening, full: /[?&]3d=full/.test(location.search),
      onBuilt: () => progress({ built: 1 }), onRooms: showRooms, onMemory: showMemory, onCalm: () => setCalm(true),
      onHover: (i) => things.forEach((d, k) => d.classList.toggle("hot", k === i)),
      onPick: (i) => { things[i].open = true; },
    });
    if (mine !== turn) { next.dispose(); canvas.remove(); return; } // the theme changed again meanwhile
    scene = next; loading = false;
    showRooms([], true);
    next.calm(calm); // it may have changed while loading
    canvas.addEventListener("webglcontextlost", () => { if (scene !== next) return; if (++crashes > 2) giveUp(new Error("WebGL context lost")); else void start(false); });
    requestAnimationFrame(() => { canvas.classList.add("ready"); enter(); });
    // The pictures under this one go once it covers them. A newer one may already be on its way: that one stays.
    const under = all("#desk canvas"); under.length = under.indexOf(canvas);
    setTimeout(() => { old?.dispose(); for (const c of under) c.remove(); }, 800);
  } catch (e) { canvas.remove(); if (mine === turn) giveUp(e); }
}

if ("desk" in root.dataset && !canDraw()) giveUp("No WebGL 2 context.");
if ("desk" in root.dataset) {
  root.dataset.sheets = "";
  measure();
  setCalm(calm);
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(one("main")!);
  still.addEventListener("change", () => { setCalm(still.matches); scene?.calm(calm); });
  pause.addEventListener("click", () => { setCalm(!calm); scene?.calm(calm); });
  one("[data-replay]")!.addEventListener("click", () => scene?.replay());
  for (const b of modes) b.addEventListener("click", () => scene?.mode(b.dataset.mode as Mode));
  rooms.forEach((b, i) => b.addEventListener("click", () => scene?.toggleRoom(i)));
  things.forEach((d, i) => {
    d.addEventListener("pointerenter", () => scene?.hover(i));
    d.addEventListener("pointerleave", () => scene?.hover(-1));
    d.addEventListener("toggle", () => d.open && scene?.hover(i));
  });
  one("[data-enter]")!.addEventListener("click", enter);
  addEventListener("keydown", byKey);
  for (const e of ["wheel", "touchmove"]) loader.addEventListener(e, (e) => e.preventDefault(), { passive: false });
  setTimeout(enter, 15_000); // desk.css does the same, in case this script never runs
  let bytes = 0;
  fetchEarly((n) => progress({ bytes: (bytes += n) }));
  void start(true);
}
