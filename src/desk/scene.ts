import { Plane, Raycaster, Vector2, Vector3, type Texture } from "three";
import type { Locale } from "@/lib/i18n";
import { LOWER } from "./bench";
import type { Chapters } from "./chapters";
import { makeParts } from "./models/parts";
import { night } from "./night";
import { Board } from "./plan/board";
import { MAIN, ROOMS } from "./plan/data";
import { Stage, damp, loadScans, smooth, type Theme } from "./stage";
import { PLACES, REVS, Table, V } from "./table";
import { WORDS } from "./words";

export type Mode = "eager" | "lazy" | "tool";
export interface SceneOptions {
  canvas: HTMLCanvasElement;
  theme: Theme;
  locale: Locale;
  chapters: Chapters;
  /** No motion of its own: one still picture per chapter. */
  calm: boolean;
  /** Begin with the hand that solders the drawing. */
  opening: boolean;
  /** Never lower the resolution nor give up on motion, however slow the machine. For tests. */
  full: boolean;
  /** Rooms that are switched off, and whether requests still find a way. */
  onRooms(off: number[], alive: boolean): void;
  onMemory(mode: Mode, mb: number): void;
  /** Object of the bench under the pointer (-1 = none), and object that was clicked. */
  onHover(i: number): void;
  onPick(i: number): void;
  /** Every model has arrived; what is left is the work of the graphics card. */
  onBuilt(): void;
  /** The machine cannot keep up, so the scene went calm by itself. */
  onCalm(): void;
}
export interface DeskScene {
  mode(m: Mode): void;
  toggleRoom(i: number): void;
  hover(i: number): void;
  calm(on: boolean): void;
  /** Day turns into night, or back. The scene stays the same. */
  theme(t: Theme): void;
  /** Paints the words of the objects again, one drawing per frame. */
  say(l: Locale): void;
  /** The page changed size or height. */
  layout(): void;
  dispose(): void;
}

// ---- chapters -------------------------------------------------------------------------------------------------------
/** x, y, z: what the camera looks at. s: where the picture sits, as a share of the width (+ = right of the text). v: the same for the height. */
interface Cam { x: number; y: number; z: number; az: number; el: number; d: number; s: number; v: number }
interface Act {
  cam: Cam;
  /** On a phone: distance, height of the picture, and how far to the right it looks. */
  far?: number; low?: number; dx?: number;
  /** 0 = morning, 1 = afternoon, 2 = night. */
  day: number;
  build?: number; down?: number[]; routes?: number[]; bars?: boolean; revs?: number; iron?: "chip" | "blank";
}
const cam = (x: number, z: number, az: number, el: number, d: number, s = 0.2, y = 0): Cam => ({ x, y, z, az, el, d, s, v: 0.03 });
const { tray, phone, revs, blank, bench } = PLACES;
const ACTS: Record<string, Act> = {
  hero: { cam: cam(0.6, 0, -20, 46, 69), day: 0 },
  s1: { cam: cam(-0.4, 0.2, -38, 38, 44, 0.2), day: 0.1 },
  s2: { cam: cam(-4.9, -1.6, 24, 40, 25, -0.2), day: 0.2, routes: [2] },
  s3: { cam: cam(-1.2, 2.7, -14, 38, 14.5, 0.19, 0.2), day: 0.3, iron: "chip" },
  p1: { cam: cam(tray.x, tray.z + 1.4, -18, 47, 43, 0.19), day: 0.55 },
  p2: { cam: cam(phone.x, phone.z - 0.4, 8, 56, 29, -0.18), day: 0.7 },
  grid: { cam: cam(bench.x, bench.z - 1.6, -8, 52, 86, 0.19), far: 134, low: -0.13, day: 0.8 },
  r1: { cam: cam(-0.2, 0, 26, 47, 50, -0.2), day: 0.9, down: [2] },
  r2: { cam: cam(-6, 0.4, -52, 33, 28, 0.2), day: 1, routes: [2] },
  r3: { cam: cam(-0.4, 0.4, 14, 34, 46, -0.19, 1.6), day: 1.1, build: 0, bars: true, far: 82, low: -0.24 },
  r4: { cam: cam(0, 0, 0, 86, 60, 0.2), day: 1.15, build: 0 },
  ...Object.fromEntries(REVS.map((_, i) => [`e${i + 1}`, { cam: cam(revs.x - 4.2 + i * 2.6, revs.z - 2.6 + i * 1.1, -10, 57, 50 + i * 1.6, 0.2), day: 1.2 + i * 0.04, revs: i + 1, far: 80 + i * 2, dx: -2.2 }])),
  me: { cam: cam(revs.x + 12.2, revs.z - 6.2, 7, 58, 34, -0.2), day: 1.5, revs: 5, far: 84, low: -0.31 },
  c: { cam: cam(blank.x, blank.z - 0.6, -8, 50, 54, 0.2), day: 2, revs: 5, iron: "blank" },
};
const KEYS = ["x", "y", "z", "az", "el", "d", "s", "v"] as const;
const lerp = (a: Cam, b: Cam, t: number) => Object.fromEntries(KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * t])) as unknown as Cam;
/** From one chapter to the next. It answers to the first pixel of scroll, and rises on the way when the next stop is far. */
function travel(a: Cam, b: Cam, f: number) {
  const c = lerp(a, b, 0.3 * f + 0.7 * smooth(f)), far = Math.max(0, Math.hypot(a.x - b.x, a.z - b.z) - 14), hop = smooth(f < 0.5 ? f * 2 : 2 - f * 2);
  c.d += far * 0.7 * hop;
  return c;
}
/** Seconds that the change of theme takes. */
const NIGHTFALL = 0.9;
const quint = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10); };

// ---- the opening: a hand that solders the drawing ----------------------------------------------------------------------
const LEN = [0];
for (let i = 1; i < MAIN.length; i++) LEN.push(LEN[i - 1] + Math.hypot(MAIN[i][0] - MAIN[i - 1][0], MAIN[i][1] - MAIN[i - 1][1]));
function along(l: number) {
  let i = 1; while (i < LEN.length - 1 && LEN[i] < l) i++;
  const t = Math.min(1, Math.max(0, (l - LEN[i - 1]) / Math.max(1e-6, LEN[i] - LEN[i - 1]))), [a, b] = [MAIN[i - 1], MAIN[i]];
  return V(a[0] + (b[0] - a[0]) * t, 0.11, a[1] + (b[1] - a[1]) * t);
}
/** [leaves at, arrives at, joint]: it dwells on every joint and hurries between them. */
const LEGS: [number, number, number][] = [[0.75, 1.6, LEN[1]], [1.85, 2.85, LEN[8]], [3.0, 3.65, LEN[12]], [3.8, 4.4, LEN[16]]];
const DONE = 4.6, END = 7.6;
function handAt(t: number) {
  let l = 0, a = 0, work = false;
  for (const [s, e, to] of LEGS) { if (t > s) { l = a + (to - a) * quint((t - s) / (e - s)); if (t > e && t < e + 0.3) work = true; } a = to; }
  return { p: along(l), work: work || (t > 0.4 && t < 0.8) };
}
const WORK = V(0.5, 0.74, -0.52).normalize(), SIDE = V(0.72, 0.6, 0.2).normalize();

export async function mountScene(o: SceneOptions): Promise<DeskScene> {
  const { canvas, chapters } = o, { ids } = chapters;
  await Promise.all(['700 20px "JetBrains Mono Variable"', '650 20px "Inter Variable"'].map((f) => document.fonts.load(f)));
  const stage = new Stage(canvas), { camera, renderer, scene } = stage;
  let table: Table, board: Board, dusk: (k: number) => void;
  try {
    const words = WORDS[o.locale], [scans, parts, things] = await Promise.all([loadScans(), makeParts(), Table.load(words)]);
    o.onBuilt();
    board = new Board(parts.groups);
    table = new Table(scene, stage, scans, words, things);
    dusk = (k) => { night.value = k; parts.dusk(k); board.dusk(k); table.dusk(k); };
  } catch (e) { stage.dispose(); throw e; }
  scene.add(table.root, board.root);

  // ---- framing ---------------------------------------------------------------------------------------------------------
  let w = 1, h = 1, wide = true, ratio = 1, poses: Cam[] = [], fresh = 3; // the first frames always draw their shadows
  const hero = { ...ACTS.hero.cam };
  function layout() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth !== w || clientHeight !== h) { w = clientWidth || 1; h = clientHeight || 1; stage.resize(ratio); }
    chapters.measure(h);
    wide = w >= 1024;
    const T = 2 * Math.tan((11 * Math.PI) / 180);
    // The drawing takes exactly what the headline leaves free.
    if (wide) { const left = Math.max(24, w / 2 - 552) + 478, unit = Math.min(h / (69 * T), (w * 1.03 - left) / 29.6); hero.d = h / (unit * T); hero.s = (left + 14.9 * unit) / w - 0.5; }
    // Every chapter gets its final framing here, once. Framing that depends on the current chapter would jump when the chapter changes.
    const narrow = Math.max(1, 1.62 / (w / h));
    poses = ids.map((id) => {
      const { cam: p, far, low = -0.2, dx = 0 } = ACTS[id], first = id === "hero";
      if (wide) return first ? { ...hero } : { ...p, d: p.d * narrow };
      return { ...p, x: p.x + dx, z: p.z + (id === "grid" ? LOWER : 0), s: 0, d: first ? 78 : (far ?? p.d * 1.42), v: first ? 0.27 : low };
    });
    table.bench.arrange(wide); fresh = 3; shown = -1;
  }

  // ---- state -----------------------------------------------------------------------------------------------------------
  let calm = o.calm; const opening = o.opening && !calm;
  let T = opening ? 0 : END, build = opening ? 0 : 1, front = opening ? -11 : 99, power = opening ? 0 : 1;
  let day = 0, act = ids[0], since = 0, clock = 0, u = 0, manual: number[] = [], mode: "auto" | Mode = "auto", hot = -1, dirty = true;
  let dark = o.theme === "dark" ? 1 : 0, shade = dark, locale = o.locale, words: (() => Texture)[] = [];
  dusk(shade);
  let mx = 0, my = 0, px = 0, py = 0, placed = false, shown = -1;
  const pose = { ...hero }, vel = Object.fromEntries(KEYS.map((k) => [k, 0])) as unknown as Cam, lastFocus = V(99, 0, 99);

  function step(dt: number, draw = true) {
    clock += dt; since += dt; u = calm ? Math.round(chapters.at()) : chapters.at();
    const i = Math.min(ids.length - 2, Math.floor(u)), f = u - i, a = ACTS[ids[i]], b = ACTS[ids[i + 1]], now = ids[Math.round(u)], A = ACTS[now];
    if (now !== act) { act = now; since = 0; mode = "auto"; }
    if (T < END) T = Math.min(END, T + dt * (u > 0.04 ? 3 : 1)); // whoever scrolls on does not have to wait
    let moving = T < END;
    if (shade !== dark) { const by = dt / NIGHTFALL; shade = calm ? dark : dark ? Math.min(1, shade + by) : Math.max(0, shade - by); dusk(smooth(shade)); moving = true; }

    // camera: scroll sets the goal, inertia gets there
    let goal = travel(poses[i], poses[i + 1], f);
    const hand = handAt(T);
    if (T < END) {
      const k = quint((T - 1.1) / 4.9), near: Cam = { x: hand.p.x * 0.8 + 1, y: 0, z: hand.p.z, az: -3, el: 58, d: goal.d * 0.58, s: goal.s + (wide ? 0.06 : 0), v: goal.v };
      goal = lerp(near, goal, Math.max(k, smooth(u / 0.45)));
    }
    px = damp(px, mx, 2.5, dt); py = damp(py, my, 2.5, dt);
    if (wide && !calm) { goal.az += px * 2.4; goal.el -= py * 1.6; }
    const stiff = T < END && u < 0.04 ? 3.4 : 6;
    for (const k of KEYS) {
      if (!placed || calm) { pose[k] = goal[k]; vel[k] = 0; continue; }
      const x = pose[k] - goal[k], t = (vel[k] + stiff * x) * dt, e = Math.exp(-stiff * dt); vel[k] = (vel[k] - stiff * t) * e; pose[k] = goal[k] + (x + t) * e;
    }
    placed = true;

    // the building
    const want = T < DONE - 0.3 ? 0 : (A.build ?? 1), rate = dt / (want ? 2.3 : 1.2), was = build;
    build += Math.max(-rate, Math.min(rate, want - build)); if (build !== was) moving = true;
    power = damp(power, build > 0.92 ? 1 : 0, 3, dt);
    board.set([...new Set([...(A.down ?? []), ...manual])].sort(), manual.length ? [] : A.routes);

    // the iron
    let { tip, dir } = table.rest, grip = 3.1, work = false;
    if (T < DONE) { tip = hand.p; dir = WORK; grip = T < 0.5 ? 7 : 15; work = hand.work; }
    else if (A.iron === "chip") {
      const n = Math.floor(clock / 0.95) % 9, p = (clock / 0.95) % 1;
      tip = V(-2.4 + n * 0.2, 0.13 + 0.62 * smooth((p - 0.62) / 0.2) * (1 - smooth((p - 0.86) / 0.14)), 3.5); dir = SIDE; grip = since < 1.4 ? 4 : 13; work = p < 0.55;
    } else if (A.iron === "blank") { tip = V(blank.x - 5.7, 0.11, blank.z); dir = WORK; grip = 3; work = true; }
    else { const far = table.tipAt.distanceTo(tip); if (far > 1.2) tip = tip.clone().addScaledVector(dir, Math.min(3.4, far * 0.6)).add(V(0, Math.min(3, far * 0.25), 0)); } // comes in along the coil
    const near = work && table.tipAt.distanceTo(tip) < 0.35;
    table.heat = damp(table.heat, near ? 1 : T < DONE ? 0.45 : 0, near ? 9 : 1.6, dt);
    if (table.moveIron(dt, tip, dir, calm ? 60 : grip)) moving = true;
    table.smokeFrom(dt, near && !calm);
    if (T >= DONE) front = front > 8 ? 99 : front + dt * 7; else if (T > 0.3 && table.tipAt.y < 0.45) front = Math.max(front, Math.min(table.tipAt.x, hand.p.x) + 0.03);

    // everything else on the table
    const before = ids.indexOf(act) < ids.indexOf("p1"), falling = Math.max(0, 12 - Math.floor(Math.max(0, since - 1.6) / 0.09));
    const servers = mode === "eager" ? 12 : mode !== "auto" ? 0 : act === "p1" ? falling : before ? 12 : 0;
    if (mode === "tool" && since > 3.2 && !calm) mode = "lazy";
    if (act === "p1") o.onMemory(mode === "tool" ? "tool" : servers ? "eager" : "lazy", mode === "tool" ? 130 : Math.round(41 + servers * 90));
    if (table.props(dt, { servers, tool: mode === "tool", approved: act === "p2" && since > 2.2, revs: A.revs ?? 0, bars: !!A.bars && build < 0.35, bench: { open: act === "grid", since, hot: act === "grid" ? hot : -1 } })) moving = true;
    day = damp(day, a.day + (b.day - a.day) * smooth(f), 4, dt);
    const focus = V(Math.round(pose.x * 2) / 2, 0, Math.round(pose.z * 2) / 2);
    if (focus.distanceTo(lastFocus) > 0.1) { lastFocus.copy(focus); moving = true; }
    board.update(dt, build, front, power);
    dirty ||= moving;
    if (draw) { table.light(day, focus); render(dirty || fresh > 0); dirty = false; if (fresh) fresh--; }
  }
  function render(shadows: boolean) {
    const r = Math.PI / 180, { d, x, y, z, az, el } = pose;
    camera.position.set(x + Math.sin(az * r) * Math.cos(el * r) * d, y + Math.sin(el * r) * d, z + Math.cos(az * r) * Math.cos(el * r) * d);
    camera.lookAt(x, y, z);
    camera.setViewOffset(w, h, -pose.s * w, -pose.v * h, w, h);
    renderer.shadowMap.autoUpdate = shadows; renderer.render(scene, camera);
  }
  /** Runs the chapter to its end without showing it, then draws the last picture. */
  function settle() {
    T = END; front = 99;
    for (let n = 0; n < 160; n++) step(0.05, false);
    fresh = 1; step(0.05);
  }

  // ---- pointer ---------------------------------------------------------------------------------------------------------
  const off = new AbortController(), on = { signal: off.signal };
  const at = (e: MouseEvent, y: number) => {
    const r = canvas.getBoundingClientRect(), ray = new Raycaster();
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / w) * 2 - 1, 1 - ((e.clientY - r.top) / h) * 2), camera);
    return ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3());
  };
  const room = (e: MouseEvent) => { const p = build > 0.9 && act !== "grid" ? at(e, 0.25) : null; return p ? ROOMS.findIndex((m) => p.x > m.x && p.x < m.x + m.w && p.z > m.z && p.z < m.z + m.d) : -1; };
  const thing = (e: MouseEvent) => { const p = act === "grid" ? at(e, 0.6) : null; return p ? table.bench.pick(p.x, p.z) : -1; };
  const hover = (i: number) => { if (i === hot) return; hot = i; shown = -1; o.onHover(i); };
  const toggleRoom = (i: number) => { manual = manual.includes(i) ? manual.filter((x) => x !== i) : [...manual, i].sort(); board.set(manual); shown = -1; o.onRooms(manual, board.alive()); };
  canvas.addEventListener("click", (e) => { const i = thing(e); if (i >= 0) { hover(i); return o.onPick(i); } const r = room(e); if (r >= 0) toggleRoom(r); }, on);
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = (e.clientX / w) * 2 - 1; my = (e.clientY / h) * 2 - 1;
    if (e.target !== canvas) return;
    const i = thing(e); if (act === "grid") hover(i);
    canvas.style.cursor = i >= 0 || room(e) >= 0 ? "pointer" : "";
  }, on);

  // ---- loop ------------------------------------------------------------------------------------------------------------
  /** Fewer pixels when the graphics card cannot keep up; if that is not enough, still pictures. */
  let slow = 0;
  function pace(raw: number) {
    slow = raw > 0.026 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 24 && ratio > 0.55) { ratio *= 0.8; slow = 0; stage.resize(ratio); fresh = 1; }
    else if (slow > 90 && raw > 0.07) { calm = true; shown = -1; o.onCalm(); }
  }
  let id = 0, last = performance.now();
  function frame(t: number) {
    id = requestAnimationFrame(frame);
    const raw = (t - last) / 1000; last = t;
    if (document.hidden) return;
    const job = words.shift(); if (job) { renderer.initTexture(job()); if (!words.length) shown = -1; }
    if (calm) { const n = Math.round(chapters.at()); if (n !== shown) { shown = n; settle(); } return; }
    // a slow frame must not slow the hand down
    const n = Math.max(1, Math.ceil(Math.min(0.2, raw) * 45)), dt = Math.max(0.001, Math.min(0.2, raw)) / n;
    for (let k = 1; k <= n; k++) step(dt, k === n);
    if (!o.full && !job && raw < 1) pace(raw);
  }

  layout();
  table.jump(opening ? V(-6.5, 5, -1.5) : table.rest.tip, opening ? WORK : table.rest.dir);
  if (!calm) { await renderer.compileAsync(scene, camera); table.light(1.5, V(0, 0, 0)); table.everything(() => { renderer.setViewport(0, 0, 1, 1); render(true); renderer.setViewport(0, 0, w, h); }); /* one pixel is enough to upload it all */ last = performance.now(); }
  frame(last);

  return {
    mode(m) { mode = m; since = m === "tool" ? 0 : 10; shown = -1; },
    toggleRoom, hover, layout,
    theme(t) { const to = t === "dark" ? 1 : 0; if (to !== dark) { dark = to; shown = -1; } },
    say(l) { if (l !== locale) { locale = l; words = table.say(WORDS[l]); } },
    calm(yes) { calm = yes; shown = -1; slow = 0; fresh = 3; },
    dispose() { cancelAnimationFrame(id); off.abort(); stage.dispose(); },
  };
}
