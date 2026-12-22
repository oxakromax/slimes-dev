import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, PlaneGeometry, Quaternion, RepeatWrapping, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, TubeGeometry,
  Vector3, type Material, type Scene, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { fade, inked, mix, night } from "./night";
import { damp, smooth, surface, type Scans } from "./stage";
import deskUrl from "./textures/desk.avif?url";
import { BOARD, NETS, NET_ROOMS, ROOMS } from "./plan/data";
import { Bench, BENCH } from "./bench";
import type { Words } from "./words";
import makeIron from "./models/iron";
import { renew } from "./models/kit";
import makePhone, { type Phone } from "./models/phone";
import makeTray, { type Tray } from "./models/tray";

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const UP = V(0, 1, 0);
/** The server that wakes up when a tool is called: docs, in the back row, where the reader sees it leave its seat. */
const LIFTED = 2;
const MONO = '"JetBrains Mono Variable", monospace';
const DAY = {
  light: [ // morning, afternoon, night
    { key: 4.3, color: "#fff3e2", env: 0.62, rim: 1.1, lamp: 0, dir: V(-19, 27, -9) },
    { key: 4.1, color: "#ffdcae", env: 0.52, rim: 0.9, lamp: 0, dir: V(-24, 20, 3) },
    { key: 0.5, color: "#8fb2ea", env: 0.13, rim: 0.8, lamp: 4300, dir: V(-19, 27, -9) },
  ],
  dark: { key: 0.9, color: "#7fa8e6", env: 0.16, rim: 1.2, lamp: 4100, dir: V(-19, 27, -9) },
};
/** Drawings are painted in the blues of the light theme; `inked` turns them at night. */
const INK = BOARD.light;
export const PLACES = { stand: V(15.4, 0, -4.6), tray: V(29, 0, -1.5), phone: V(18.4, 0, 6.2), revs: V(0, 0, -27), blank: V(31, 0, -29), bench: V(25, 0, 21) };
/** Rooms that the plan already had at each stage of the career, in the order of `Words.revisions`. */
export const REVS = [[0], [0, 1, 2], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5, 7], [0, 1, 2, 3, 4, 5, 6, 7, 8]];

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t;
}

export class Table {
  root = new Group();
  private iron: Group;
  private tip = { p: V(0, 0, 0), v: V(0, 0, 0), q: new Quaternion() };
  private cable: Mesh; private glow: MeshStandardMaterial; heat = 0;
  private spot: SpotLight; private smoke: { s: Sprite; a: number; v: Vector3 }[] = []; private puff = 0;
  private chips: { on: number; y: number }[] = []; private tray: Tray; private phone: Phone; private approved = false;
  private revs: { g: Group; k: number; home: Vector3; a: number }[] = [];
  private bars: { m: Mesh; h: number; k: number }[] = []; private barLabels: Mesh[] = [];
  bench: Bench;
  readonly rest = { tip: V(15.2, 1.05, -4.2), dir: V(-0.42, 0.5, -0.76).normalize() };

  /** The wood, the bars, the smoke and the shade of the window. */
  private turn!: (k: number) => void;
  private drawings: ((w: Words) => () => Texture)[] = [];

  static async load(words: Words) {
    const load = async (u: string) => { const t = await new TextureLoader().loadAsync(u); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t; };
    const [wood, photo, iron, phone, tray, ...bench] = await Promise.all([load(deskUrl), load("/img/nicolas-640.webp"), makeIron(words), makePhone(words) as Promise<Phone>, makeTray(words) as Promise<Tray>, ...BENCH.map(([, make]) => make(words))]);
    wood.wrapS = wood.wrapT = RepeatWrapping;
    return { wood, photo, iron, phone, tray, bench };
  }

  constructor(private scene: Scene, private lights: { key: DirectionalLight; rim: DirectionalLight }, scans: Scans, words: Words, private made: Awaited<ReturnType<typeof Table.load>>) {
    const { wood, photo } = made;
    const ink = INK;
    const mat = (o: object) => new MeshPhysicalMaterial(o);
    const mesh = (g: BufferGeometry, m: Material | Material[], to: Group = this.root, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const group = (x: number, z: number, a = 0, to: Group = this.root) => { const g = new Group(); g.position.set(x, 0, z); g.rotation.y = a; to.add(g); return g; };
    // soft contact shade: what makes an object sit on the table instead of floating over it
    const shade = canvas(128, 128, (g) => { const im = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const px = Math.max(0, Math.abs(x - 63.5) - 32) / 31, py = Math.max(0, Math.abs(y - 63.5) - 32) / 31; const a = smooth(1 - Math.hypot(px, py)); im.data.set([20, 14, 10, 255 * a * a], (y * 128 + x) * 4); } g.putImageData(im, 0, 0); });
    const sit = (to: Group, w: number, d: number, x = 0, z = 0, o = 0.55) => { const m = mesh(new PlaneGeometry(w * 1.7, d * 1.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: shade, transparent: true, opacity: o, depthWrite: false }), to, x, 0.02, z); m.castShadow = m.receiveShadow = false; m.renderOrder = 1; m.userData.shade = true; };

    const top = new PlaneGeometry(220, 170).rotateX(-Math.PI / 2), uv = top.getAttribute("uv"), at = top.getAttribute("position");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / 30 + 0.13, at.getZ(i) / 30);
    const plank = new MeshStandardMaterial({ map: wood, roughness: 0.6 }); mesh(top, plank).castShadow = false;

    const black = surface(mat({ color: "#1d232c", roughness: 0.62 }), { scan: scans.concrete, tile: 3, color: 0.3, rough: 0.35, relief: 0.004 });
    const grip = surface(mat({ color: "#e8730f", roughness: 0.68 }), { scan: scans.concrete, tile: 2.4, color: 0.3, rough: 0.3 });
    const card = surface(mat({ color: ink.wall, roughness: 0.8 }), { scan: scans.concrete, tile: 7, color: 0.35, rough: 0.2, relief: 0.02 });
    const sheetMat = (map: Texture) => inked(new MeshStandardMaterial({ map, roughness: 0.92, side: 2 }));
    /** A drawing with words in it, which can be painted again in another language. */
    const worded = (paint: (w: Words) => CanvasTexture) => { const t = paint(words); this.drawings.push((w) => () => renew(t, paint(w))); return t; };
    const curled = (w: number, d: number, k: number) => { const g = new PlaneGeometry(w, d, 40, 28).rotateX(-Math.PI / 2), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const c = Math.max(0, p.getX(i) / w + 0.5 + p.getZ(i) / d + 0.5 - 1.66) / 0.34; p.setY(i, c * c * k); } g.computeVertexNormals(); return g; };

    // soldering iron: the tip is the origin, the handle runs up +y. Its stand and the reel of solder come with their place on the table.
    const { iron, glow, stand, reel } = made.iron.parts as Record<string, Group>;
    this.iron = iron; this.glow = (glow as unknown as Mesh).material as MeshStandardMaterial; this.root.add(iron, stand, reel); sit(stand, 4.7, 3.7); sit(reel, 2.9, 2.9);
    this.cable = mesh(new BufferGeometry(), black);

    // Countersign: the phone that approves
    const phone = group(PLACES.phone.x, PLACES.phone.z, made.phone.angle); sit(phone, ...made.phone.footprint); phone.add((this.phone = made.phone).root);

    // mcp-lazy: twelve servers in a parts tray; only the hub stays powered
    const tray = group(PLACES.tray.x, PLACES.tray.z, made.tray.angle), under = made.tray.hubFootprint; sit(tray, ...made.tray.footprint); tray.add((this.tray = made.tray).root);
    sit(group(...under.at, under.angle, tray), ...under.size); this.chips = made.tray.leds.map(() => ({ on: 1, y: 0.25 }));

    const text = (s: string, w: number, h: number, c: string, px: number, back: string) => canvas(Math.round(256 * (w / h)), 256, (g) => { if (back) { g.fillStyle = back; g.beginPath(); g.roundRect(0, 0, 256 * (w / h), 256, 40); g.fill(); } g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${px}px ${MONO}`; g.fillText(s, 128 * (w / h), 128); });
    const tag = (s: string, w: number, h: number, c = "#dfe8f3", px = 90, back = "", map: CanvasTexture = text(s, w, h, c, px, back)) => new Mesh(new PlaneGeometry(w, h).rotateX(-Math.PI / 2), inked(new MeshBasicMaterial({ map, transparent: true, depthWrite: false })));
    this.bench = new Bench(this.root, { group, sit, tag }, PLACES.bench, ink, made.bench);

    // five revisions of the same drawing, one per stage of the career, and a print of the author
    REVS.forEach((rooms, n) => {
      const map = worded((words) => canvas(1280, 860, (g) => {
        g.fillStyle = ink.sheet; g.fillRect(0, 0, 1280, 860); g.setTransform(68, 0, 0, 68, 600, 400); g.strokeStyle = ink.faint; g.lineWidth = 0.02; for (let x = -8; x <= 9; x++) { g.beginPath(); g.moveTo(x, -5.4); g.lineTo(x, 5.4); g.stroke(); } for (let z = -5; z <= 5; z++) { g.beginPath(); g.moveTo(-8.3, z); g.lineTo(9.4, z); g.stroke(); }
        g.strokeStyle = ink.line; g.lineWidth = 0.05; g.strokeRect(-8.4, -5.5, 17.9, 11.9); g.strokeStyle = ink.copper; g.lineWidth = 0.13; g.lineJoin = "round"; NETS.forEach((net, i) => { if (!NET_ROOMS[i].every((k) => rooms.includes(k))) return; g.beginPath(); net.pts.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(Math.max(-8, p[0]), p[1]))); g.stroke(); });
        g.strokeStyle = ink.line; g.lineWidth = 0.24; for (const k of rooms) { const m = ROOMS[k]; g.strokeRect(m.x, m.z, m.w, m.d); } g.fillStyle = ink.sheet; for (const k of rooms) { const m = ROOMS[k]; g.fillRect(m.at[0] - 0.55, m.at[1] - 0.55, 1.1, 1.1); } g.lineWidth = 0.08; for (const k of rooms) { const m = ROOMS[k]; g.strokeRect(m.at[0] - 0.55, m.at[1] - 0.55, 1.1, 1.1); }
        g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ink.line; g.font = `700 50px ${MONO}`; g.fillText(`REV 0${n + 1}`, 52, 800); g.textAlign = "right"; g.fillText(words.revisions[n][0], 1222, 800); g.font = `600 34px ${MONO}`; g.textAlign = "center"; g.fillText(words.revisions[n][1], 640, 797);
      }));
      const g = group(0, 0), s = mesh(curled(14.4, 9.7, n === 4 ? 0.9 : 0), sheetMat(map), g); s.castShadow = true;
      this.revs.push({ g, k: 0, home: V(PLACES.revs.x - 5.4 + n * 2.7, 0.05 + n * 0.07, PLACES.revs.z - 3.4 + n * 1.7), a: [0.1, -0.05, 0.07, -0.03, 0.03][n] });
    });
    const print = group(PLACES.revs.x + 12.6, PLACES.revs.z - 6.6, -0.14); sit(print, 6, 7, 0, 0, 0.4); mesh(new BoxGeometry(6, 0.05, 7.2), new MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.7 }), print, 0, 0.06);
    const pg = new PlaneGeometry(5.3, 5.5).rotateX(-Math.PI / 2), pu = pg.getAttribute("uv"); for (let i = 0; i < pu.count; i++) pu.setY(i, 0.17 + pu.getY(i) * 0.83); mesh(pg, new MeshStandardMaterial({ map: photo, roughness: 0.35 }), print, 0, 0.09, -0.45).castShadow = false;

    // the next drawing: empty, except for its title block
    const next = worded((words) => canvas(1800, 1200, (g) => {
      g.fillStyle = ink.sheet; g.fillRect(0, 0, 1800, 1200); g.strokeStyle = ink.faint; for (let i = 1; i < 36; i++) { g.lineWidth = i % 2 ? 1 : 2.5; g.beginPath(); g.moveTo(i * 50, 60); g.lineTo(i * 50, 1140); g.stroke(); if (i < 24) { g.beginPath(); g.moveTo(60, i * 50); g.lineTo(1740, i * 50); g.stroke(); } }
      g.strokeStyle = ink.line; g.lineWidth = 6; g.strokeRect(56, 56, 1688, 1088); g.fillStyle = ink.sheet; g.fillRect(1130, 990, 611, 151); g.lineWidth = 4; g.strokeRect(1130, 990, 614, 154); g.fillStyle = ink.line; g.font = `700 50px ${MONO}`; g.fillText(words.next[0], 1165, 1058); g.font = `500 32px ${MONO}`; g.fillText(words.next[1], 1165, 1112);
    }));
    const blank = group(PLACES.blank.x, PLACES.blank.z); sit(blank, 20, 13.4, 0, 0, 0.3); mesh(curled(21, 14, 1.3), sheetMat(next), blank, 0, 0.05);
    const cu = surface(mat({ color: ink.copper, metalness: 0.9, roughness: 0.55 }), { scan: scans.brushed, tile: 2.2, color: 0.4, rough: 0.3 });
    for (let i = 0; i < 9; i++) mesh(new BoxGeometry(1.1, 0.04, 0.2), cu, blank, -8.4, 0.08, (i - 4) * 0.32); for (let i = 0; i < 3; i++) mesh(new BoxGeometry(2.2, 0.035, 0.08), cu, blank, -6.8, 0.08, (i - 1) * 0.17);

    // measurements standing on the grid; each pair keeps its own scale
    ([[-5.4, 5, "", 0], [-3, 5 * (41 / 1126), "41 MB", 1], [2.2, 5, "131 MB", 0], [4.6, 5 * (61 / 131), "61 MB", 1]] as [number, number, string, number][]).forEach(([x, h, s, hot]) => {
      const m = mesh(new RoundedBoxGeometry(1.5, 1, 1.5, 3, 0.04).translate(0, 0.5, 0), hot ? grip : card, this.root, x, 0.06, 0); this.bars.push({ m, h, k: 0 });
      const label = (s: string) => text(s, 2.3, 0.86, "#ffffff", 132, ink.sheet), t = tag(s, 2.3, 0.86, "", 0, "", s ? label(s) : worded((w) => label(w.memory))); t.position.set(x, 0.12, 1.62); this.root.add(t); this.barLabels.push(t);
    });
    for (const [x, s] of [[-4.2, "mcp-lazy"], [3.4, "Swell"]] as [number, string][]) { const t = tag(s, 4.7, 0.95, ink.copper, 130, ink.sheet); t.position.set(x, 0.13, 2.62); this.root.add(t); this.barLabels.push(t); }

    // smoke from the flux
    const fog = canvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    for (let i = 0; i < 26; i++) { const s = new Sprite(new SpriteMaterial({ map: fog, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; s.renderOrder = 9; this.root.add(s); this.smoke.push({ s, a: 9, v: V(0, 0, 0) }); }

    // light: a window by day, one lamp by night. The window stands still in the world while the shadow camera follows the view.
    const { key } = lights; key.shadow.mapSize.set(2560, 2560); key.shadow.radius = 7; key.shadow.normalBias = 0.07; key.castShadow = true;
    Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 130 }); key.shadow.camera.updateProjectionMatrix();
    const frame = new Group(); {
      const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false }); frame.position.copy(DAY.light[0].dir).multiplyScalar(0.8); frame.lookAt(0, 0, 0); frame.rotateZ(0.22);
      const bar = (w: number, h: number, x: number, y: number) => { mesh(new BoxGeometry(w, h, 0.2), ghost, frame, x, y).receiveShadow = false; };
      for (const x of [-67, -25, 17, 59]) bar(1.3, 150, x, 0); for (const y of [-42, -14.5, 13, 40.5]) bar(170, 1, 0, y); this.root.add(frame);
    }
    const spot = (this.spot = new SpotLight("#ffe2bd", 0, 100, 0.55, 1, 2)); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.03; spot.shadow.radius = 7; spot.shadow.camera.near = 8; spot.shadow.autoUpdate = false; this.root.add(spot, spot.target);
    const table = fade("#f4f3f2", "#6d6563"), bars = fade(INK.wall, BOARD.dark.wall), puff = fade("#ffffff", "#9fb6d4");
    this.turn = (k) => { table(plank.color, k); bars(card.color, k); frame.visible = k < 0.5; for (const { s } of this.smoke) { puff(s.material.color, k); s.material.blending = k < 0.5 ? NormalBlending : AdditiveBlending; } };
    this.jump(this.rest.tip, this.rest.dir);
  }

  light(day: number, focus: Vector3) {
    const i = Math.min(1, Math.floor(day)), f = day - i, a = DAY.light[i], b = DAY.light[i + 1], n = DAY.dark, k = night.value, { key, rim } = this.lights, at = (v: "key" | "rim" | "env" | "lamp") => mix(mix(a[v], b[v], f), n[v], k);
    // One light casts the shadows of the sun and of the moon: the first goes out before the second comes up, so nobody sees it move.
    const moon = k > 0.5; key.intensity = moon ? n.key * (2 * k - 1) : mix(a.key, b.key, f) * (1 - 2 * k); if (moon) key.color.set(n.color); else key.color.set(a.color).lerp(new Color(b.color), f);
    rim.intensity = at("rim"); this.scene.environmentIntensity = at("env");
    const dir = moon ? n.dir.clone() : a.dir.clone().lerp(b.dir, f); key.target.position.copy(focus); key.position.copy(focus).addScaledVector(dir, 1.6); key.target.updateMatrixWorld();
    this.spot.intensity = at("lamp"); this.spot.position.set(focus.x - 5, 34, focus.z - 15); this.spot.target.position.set(focus.x + 1, 0, focus.z - 1); this.spot.shadow.needsUpdate = this.spot.intensity > 1;
  }

  dusk(k: number) { this.turn(k); this.phone.dusk!(k); this.bench.dusk(k); }
  /** Everything on the table with words on it, in another language: one job per drawing. */
  say(words: Words) { const { iron, phone } = this.made; return [...this.drawings.map((d) => d(words)), ...[iron, phone].flatMap((m) => m.say!(words)), ...this.bench.say(words)]; }

  jump(tip: Vector3, dir: Vector3) { this.tip.p.copy(tip); this.tip.v.set(0, 0, 0); this.tip.q.setFromUnitVectors(UP, dir); this.moveIron(0, tip, dir, 8); }
  get tipAt() { return this.tip.p; }
  /** Follows its target like a hand: never starts or stops at once, and leans into the movement. */
  moveIron(dt: number, tip: Vector3, dir: Vector3, stiffness: number) {
    const { p, v, q } = this.tip, w = stiffness, e = Math.exp(-w * dt);
    const x = p.clone().sub(tip), t = v.clone().addScaledVector(x, w).multiplyScalar(dt);
    v.addScaledVector(t, -w).multiplyScalar(e); p.copy(tip).add(x.add(t).multiplyScalar(e));
    const lean = dir.clone().addScaledVector(V(v.x, 0, v.z), 0.02).normalize();
    q.slerp(new Quaternion().setFromUnitVectors(UP, lean), 1 - Math.exp(-w * 0.8 * dt));
    const { iron } = this; iron.position.copy(p); iron.quaternion.copy(q); this.glow.emissiveIntensity = 0.1 + this.heat * 1.7;
    if (dt && v.length() < 0.004 && x.length() < 0.002) return false;
    const end = V(0, 7.8, 0).applyMatrix4((iron.updateMatrix(), iron.matrix)), up = UP.clone().applyQuaternion(q), sag = Math.max(0.6, end.y * 0.5);
    const far = smooth((-13 - p.z) / 12), lay = (x: number, z: number, x2: number, z2: number) => V(x + (x2 - x) * far, 0.14, z + (z2 - z) * far); // over the last sheet the cable leaves by the far side
    const path = new CatmullRomCurve3([end, end.clone().addScaledVector(up, 1.3), V(end.x + (24 + far * 16 - end.x) * 0.42, sag, end.z + (-9 - far * 34 - end.z) * 0.3 - 1.6), lay(22, -11.5, 40, -42), lay(27, -9.5, 47, -41), lay(44, -15, 66, -48)], false, "centripetal");
    this.cable.geometry.dispose(); this.cable.geometry = new TubeGeometry(path, 90, 0.11, 8); return true;
  }

  smokeFrom(dt: number, on: boolean) {
    this.puff -= dt;
    if (on && this.puff < 0) { this.puff = 0.11; const f = this.smoke.find((m) => m.a > 2.2); if (f) { f.a = 0; f.s.position.copy(this.tip.p).add(V((Math.random() - 0.5) * 0.1, 0.12, 0)); f.v.set((Math.random() - 0.5) * 0.35, 1.15 + Math.random() * 0.4, -0.25); } }
    let live = false;
    for (const f of this.smoke) { if (f.a > 2.2) { f.s.visible = false; continue; } live = true; f.a += dt; const k = f.a / 2.2; f.s.visible = true; f.v.x += Math.sin(f.a * 3 + f.s.id) * 0.5 * dt; f.s.position.addScaledVector(f.v, dt); f.s.scale.setScalar(0.25 + k * 1.7); f.s.material.opacity = 0.5 * smooth(k / 0.12) * (1 - smooth(k)); }
    return live;
  }

  /** Everything that answers to the chapter being read. */
  props(dt: number, s: { servers: number; tool: boolean; approved: boolean; revs: number; bars: boolean; bench: { open: boolean; since: number; hot: number } }) {
    let moving = false; const to = (a: number, b: number, k: number) => { const n = damp(a, b, k, dt); if (Math.abs(n - b) > 0.002) { moving = true; return n; } return b; };
    this.chips.forEach((c, i) => { const on = s.tool ? i === LIFTED : i < s.servers; c.on = to(c.on, on ? 1 : 0, 6); c.y = to(c.y, s.tool && i === LIFTED ? 1.7 : on ? 0.25 : 0.02, 5); this.tray.leds[i].emissiveIntensity = c.on * 1.9; this.tray.parts![`chip${i}`].position.y = c.y; });
    if (s.approved !== this.approved) this.phone.approve((this.approved = s.approved)); this.phone.update!(dt, { hot: false, since: 0, open: true });
    this.revs.forEach((r, i) => { r.k = to(r.k, i < s.revs ? 1 : 0, 3.4); const e = 1 - r.k; r.g.visible = r.k > 0.01; r.g.position.set(r.home.x + e * 26, r.home.y + Math.sin(Math.PI * Math.min(1, e)) * 1.6, r.home.z + e * 9); r.g.rotation.y = r.a - e * 0.7; });
    this.bars.forEach((b, i) => { b.k = to(b.k, s.bars ? 1 : 0, 4.5 - i * 0.6); b.m.visible = b.k > 0.01; b.m.scale.y = Math.max(0.001, b.k * b.h); });
    this.barLabels.forEach((l) => { l.visible = this.bars[0].k > 0.3; (l.material as MeshBasicMaterial).opacity = smooth((this.bars[0].k - 0.3) / 0.5); });
    if (this.bench.update(dt, s.bench.open, s.bench.since, s.bench.hot)) moving = true;
    return moving;
  }

  /** Runs `draw` with every object on stage, so that nothing has to be compiled or uploaded in the middle of a scroll. */
  everything(draw: () => void) {
    const back: (() => void)[] = [];
    this.scene.traverse((o) => { const { visible, frustumCulled } = o; back.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; }); o.visible = true; o.frustumCulled = false; });
    this.spot.shadow.needsUpdate = true; draw(); back.forEach((f) => f());
  }
}
