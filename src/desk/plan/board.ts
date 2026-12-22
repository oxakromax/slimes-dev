import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, ShaderMaterial, Vector3,
} from "three";
import { fade } from "../night";
import { BOARD, FEET, H, NET_ROOMS, ROOMS, ROUTES, T, type P } from "./data";
import { copperGeometry, PAPER, pulseGeometry, sheetGeometry, tapeGeometry, TRACES, wallGeometry } from "./geo";
import { copperMaterial, pulseMaterial, sheetMaterial, tapeMaterial, VEIL, veilGeometry, veilMaterial, wallMaterial, type Live } from "./mat";
import { drawField, drawGrain, drawInk } from "./plan";
export { BOARD, D, H, MAIN, NET_ROOMS, NETS, ROOMS, ROUTES, T, W, WALLS, type BoardTheme, type Room } from "./data";

/** A way through the copper: one trace of every net on the route, measured. */
interface Lane { pts: P[]; at: number[]; length: number }
const LANES = 3, lane = (route: number[], k: number): Lane => {
  const pts: P[] = []; for (const n of route) { const net = TRACES[n]; let q = net[k % net.length].pts; const l = pts[pts.length - 1]; if (l && Math.hypot(q[0][0] - l[0], q[0][1] - l[1]) > Math.hypot(q[q.length - 1][0] - l[0], q[q.length - 1][1] - l[1])) q = [...q].reverse(); pts.push(...q); }
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, length: at[at.length - 1] };
};

export class Board {
  root = new Group();
  private model = new Group();
  private pulses: InstancedMesh;
  private lanes: Lane[][];
  private walls: { mesh: Mesh; y: Float32Array; build: number };
  /** `parts`: one group per room, in the order of ROOMS, each modelled around its own origin and resting on y = 0.05. */
  constructor(private parts: Group[]) {
    const t = BOARD.light, { root, model } = this, live: Live = (this.live = { uFront: { value: 99 }, uBuild: { value: 1 }, uOff: { value: ROOMS.map(() => 0) }, uNet: { value: NET_ROOMS.map(() => 0) }, uAlt: { value: 0 }, uGrain: { value: drawGrain() }, uField: { value: drawField() } });
    const put = (name: string, g: BufferGeometry, m: MeshStandardMaterial | ShaderMaterial, casts: boolean, to: Group = root) => { const o = new Mesh(g, m); o.name = name; o.castShadow = casts; o.receiveShadow = true; to.add(o); return o; };
    const sheet = sheetMaterial(t, live, drawInk()), foam = wallMaterial(t, live); put("sheet", sheetGeometry(), sheet.material, true);
    put("copper", copperGeometry(t.copper), copperMaterial(live), false);
    put("tape", tapeGeometry(), tapeMaterial(live), true);
    const wall = put("walls", wallGeometry(), foam, true, model), rest = wall.geometry.getAttribute("position") as BufferAttribute; rest.setUsage(DynamicDrawUsage); wall.frustumCulled = false;
    this.walls = { mesh: wall, y: Float32Array.from({ length: rest.count }, (_, i) => rest.getY(i)), build: 1 };

    parts.forEach((g, i) => { g.position.set(ROOMS[i].at[0], 0, ROOMS[i].at[1]); model.add(g); });
    for (const r of ROOMS) { const w = r.w - T, h = H * 0.96, d = r.d - T, o = put("veil " + r.id, veilGeometry(w, h, d), veilMaterial(t.sheet, [w / 2, h / 2, d / 2]), false, model); o.position.set(r.x + r.w / 2, PAPER + 0.01 + h / 2, r.z + r.d / 2); o.receiveShadow = o.visible = false; o.renderOrder = 5; this.covers.push(o); }

    const d = BOARD.dark, paper = fade(t.sheet, d.sheet), line = fade(t.line, d.line), card = fade(t.wall, d.wall), veil = fade(t.sheet, d.sheet, VEIL), veils = this.covers.map((c) => (c.material as ShaderMaterial).uniforms.uColor.value);
    this.dusk = (k) => { paper(sheet.uSheet.value, k); line(sheet.uLine.value, k); card(foam.color, k); for (const c of veils) veil(c, k); };

    this.pulses = new InstancedMesh(pulseGeometry(), pulseMaterial(t.pulse), 46); this.pulses.name = "pulses"; this.pulses.frustumCulled = false; this.pulses.renderOrder = 3; root.add(this.pulses);
    this.lanes = ROUTES.map((r) => Array.from({ length: LANES }, (_, k) => lane(r, k)));
    root.add(model);
    this.update(0, 1, 99, 1);
  }
  private live: Live;
  /** The colours of the paper, between the light theme (0) and the dark one (1). */
  readonly dusk: (k: number) => void;
  private flow: { route: number; lane: number; u: number; v: number; s: number }[] = [];
  private covers: Mesh[] = [];
  readonly down = new Set<number>();
  private open(i: number) { return !ROUTE_ROOMS[i].some((r) => this.down.has(r)); }
  private pick() { const ok = ROUTES.map((_, i) => i).filter((i) => this.open(i) && (!this.routes.length || this.routes.includes(i))); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : -1; }
  /** What each net is worth now: 0 = in use, 1 = dead (one of its ends is off), in between = sound, but nothing comes through it any more. */
  private worth() {
    if (!this.down.size) return NET_ROOMS.map(() => 0);
    const used = new Set(ROUTES.flatMap((r, i) => (this.open(i) && (!this.routes.length || this.routes.includes(i)) ? r : [])));
    return NET_ROOMS.map((ends, n) => (ends.some((r) => this.down.has(r)) ? 1 : used.has(n) ? 0 : IDLE));
  }
  alive() { return this.pick() >= 0; }
  private routes: number[] = [];
  /** Which services are off, and which routes requests may take (empty = all). */
  set(down: number[], routes: number[] = []) {
    if (down.join() === [...this.down].join() && routes.join() === this.routes.join()) return;
    this.down.clear(); down.forEach((d) => this.down.add(d)); this.routes = routes;
    for (const f of this.flow) if (f.route < 0 || !this.open(f.route)) { f.route = this.pick(); f.u = Math.random() * 0.5; f.s = 0; }
  }
  /** build: 0 = drawing, 1 = standing model. front: how far the copper is laid. power: requests running. */
  update(dt: number, build: number, front: number, power: number) {
    const { live, walls } = this; live.uFront.value = front; live.uBuild.value = build;
    this.model.visible = build > 0.001;
    if (build !== walls.build) { // every panel slides up out of the paper when its turn comes
      walls.build = build; const p = walls.mesh.geometry.getAttribute("position") as BufferAttribute, part = walls.mesh.geometry.getAttribute("aPart") as BufferAttribute, a = p.array as Float32Array; let turn = NaN, down = 0;
      for (let i = 0; i < p.count; i++) { const x = part.getX(i); if (x !== turn) { turn = x; down = (1 - land(build, x, 0)) * (H + 0.03); } a[i * 3 + 1] = walls.y[i] - down; } p.needsUpdate = true;
    }
    ROOMS.forEach((r, i) => { const e = land(build, r.at[0], 0.34), g = this.parts[i]; g.visible = e > 0.02; g.position.y = (1 - e) * 2.6; g.scale.setScalar(0.55 + 0.45 * e); });
    this.covers.forEach((c, i) => { const { uAlpha } = (c.material as ShaderMaterial).uniforms, off = live.uOff.value; off[i] += ((this.down.has(i) && build > 0.5 ? 1 : 0) - off[i]) * (1 - Math.exp(-7 * dt)); if (off[i] < 0.004) off[i] = 0; uAlpha.value = off[i] * 0.62; c.visible = off[i] > 0; });
    const near = (a: number, b: number) => { const v = a + (b - a) * (1 - Math.exp(-7 * dt)); return Math.abs(b - v) < 0.004 ? b : v; }, on = build > 0.5;
    this.worth().forEach((v, i) => (live.uNet.value[i] = near(live.uNet.value[i], on ? v : 0))); const alt = (live.uAlt.value = near(live.uAlt.value, on && this.down.size && this.alive() ? 1 : 0));
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), at = new Vector3(), dir = new Vector3(), Z = new Vector3(0, 0, 1);
    if (!this.flow.length) for (let i = 0; i < this.pulses.count; i++) this.flow.push({ route: i % ROUTES.length, lane: i % LANES, u: (i * 0.618) % 1, v: 1.7 + (i % 5) * 0.16, s: 0 });
    this.flow.forEach((f, i) => {
      if (f.route >= 0) { f.u += (f.v * dt) / this.lanes[f.route][f.lane].length; if (f.u >= 1) { f.u %= 1; f.route = this.pick(); f.s = 0; } }
      if (f.route < 0) { m.makeScale(0, 0, 0); this.pulses.setMatrixAt(i, m); return; }
      f.s += (1 - f.s) * (1 - Math.exp(-5 * dt));
      const { pts, at: len, length } = this.lanes[f.route][f.lane], l = f.u * length; let j = 1, hi = len.length - 1; while (j < hi) { const c = (j + hi) >> 1; if (len[c] < l) j = c + 1; else hi = c; }
      const a = pts[j - 1], b = pts[j], w = Math.max(1e-5, len[j] - len[j - 1]), k = (l - len[j - 1]) / w; at.set(a[0] + (b[0] - a[0]) * k, PAPER + 0.031, a[1] + (b[1] - a[1]) * k); dir.set((b[0] - a[0]) / w, 0, (b[1] - a[1]) / w);
      m.compose(at, q.setFromUnitVectors(Z, dir), s.setScalar(Math.max(0.0001, f.s * power * smoothEnds(f.u) * outside(at) * (1 + alt * 0.3)))); this.pulses.setMatrixAt(i, m);
    });
    this.pulses.instanceMatrix.needsUpdate = true;
  }
}
/** How far a piece whose turn comes at x has risen, with a small spring at the end. The shaders know the same curve (`risen`). */
const land = (build: number, x: number, late: number) => { const k = Math.min(1, Math.max(0, build * 2 - ((x + 7) / 14) * 0.62 - late)), q = k - 1; return k <= 0 ? 0 : 1 + 2.1 * q * q * q + 1.1 * q * q; };
const smoothEnds = (u: number) => Math.min(1, u * 25, (1 - u) * 25);
/** A pulse goes out where the trace reaches a terminal and lights up again on the other side. */
const outside = (p: Vector3) => { let k = 1; ROOMS.forEach(({ at }, i) => (k = Math.min(k, Math.max(0, Math.max(Math.abs(p.x - at[0]) - FEET[i].r[0], Math.abs(p.z - at[1]) - FEET[i].r[1]) / 0.1)))); return k; };
const IDLE = 0.6;
const ROUTE_ROOMS = ROUTES.map((r) => [...new Set(r.flatMap((n) => NET_ROOMS[n]))]);
