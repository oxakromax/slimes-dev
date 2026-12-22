import { BoxGeometry, BufferAttribute, BufferGeometry, Color, PlaneGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { D, H, LOCAL, NOTCH, ROOMS, RUNS, T, VIAS, W, WALLS, type P, type Pin, type Run } from "./data";

/** Top of the paper: everything on the board rests here. */
export const PAPER = 0.05;
const unit = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

/** The same line, `d` to one side. */
export function offset(pts: P[], d: number): P[] {
  return pts.map((p, i) => {
    const a = i ? unit(pts[i - 1], p) : unit(p, pts[1]), b = i < pts.length - 1 ? unit(p, pts[i + 1]) : a, n: P = [-(a[1] + b[1]), a[0] + b[0]], k = d / Math.max(0.5, n[0] * -a[1] + n[1] * a[0]);
    return [p[0] + n[0] * k, p[1] + n[1] * k];
  });
}
/** Corners become short arcs. */
export function fillet(pts: P[], cut = 0.1, n = 4): P[] {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = unit(p, pts[i - 1]), b = unit(p, pts[i + 1]), len = (q: P) => Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.48, c = Math.min(cut, len(pts[i - 1]), len(pts[i + 1]));
    for (let k = 0; k <= n; k++) { const t = k / n, u = (1 - t) * (1 - t) * c, v = t * t * c; out.push([p[0] + a[0] * u + b[0] * v, p[1] + a[1] * u + b[1] * v]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
const finger = (k: number) => 1.6 + (k - 3.5) * 0.32;
export interface Trace { pts: P[]; pads: Pin[] }
const isPin = (p: P | Pin): p is Pin => !Array.isArray(p), lay = (r: Run): Trace => ({ pts: fillet(r.map((p) => (isPin(p) ? p.at : p)), 0.07, 3), pads: r.filter(isPin) });
/** Every single trace, net by net, and the short ones that stay inside a room. */
export const TRACES: Trace[][] = RUNS.map((net) => net.map(lay));
export const LOCALS: Trace[] = LOCAL.map(lay);

const lin = (h: string): number[] => new Color(h).toArray();
type Metal = { c: number[]; r: number; m: number };
const ETCH: Metal = { c: lin("#07101d"), r: 0.95, m: 0 }, HOLE: Metal = { c: lin("#03060b"), r: 1, m: 0 };
/** Copper, tin, gold and solder: one mesh, told apart by vertex colour, roughness and metalness. */
export function copperGeometry(copper: string) {
  const CU: Metal = { c: lin(copper), r: 0.4, m: 1 }, TIN: Metal = { c: lin("#c3c9cf"), r: 0.34, m: 1 }, SOLDER: Metal = { c: lin("#dfe4e8"), r: 0.24, m: 1 }, GOLD: Metal = { c: lin("#f0c16a"), r: 0.36, m: 1 };
  const pos: number[] = [], nor: number[] = [], col: number[] = [], srf: number[] = [], own: number[] = [], idx: number[] = []; let net = -1;
  const vert = (x: number, y: number, z: number, nx: number, ny: number, nz: number, m: Metal) => { const l = Math.hypot(nx, ny, nz); pos.push(x, PAPER + y, z); nor.push(nx / l, ny / l, nz / l); col.push(...m.c); srf.push(m.r, m.m); own.push(net); return pos.length / 3 - 1; };
  /** A strip with rounded shoulders and a dark etched line at each side. `round`: the ends close in an arc of that share of the width. */
  const strip = (line: P[], w: number, h: number, m: Metal, round = 0, taper = 0, etch = 0.022, base = 0) => {
    const s0 = w - Math.min(w * 0.45, 0.02), sec: { p: P; k: number; y: number; e: number }[] = [], L = line.length - 1;
    const arc = (p: P, d: P, first: boolean) => { for (let i = 0; i < 5; i++) { const a = ((first ? i : 4 - i) / 4) * Math.PI / 2, r = w * round; sec.push({ p: [p[0] + d[0] * (1 - Math.cos(a)) * r, p[1] + d[1] * (1 - Math.cos(a)) * r], k: 1 - round + round * Math.sin(a), y: i === (first ? 0 : 4) ? 0 : 1, e: Math.cos(a) * (first ? -1 : 1) }); } };
    if (round) { arc(line[0], unit(line[0], line[1]), true); if (taper) sec.forEach((s) => (s.y *= 0.25)), sec.push({ p: [line[0][0] + taper, line[0][1]], k: 1, y: 1, e: 0 }); for (let i = 1; i < L; i++) sec.push({ p: line[i], k: 1, y: 1, e: 0 }); arc(line[L], unit(line[L], line[L - 1]), false); }
    else line.forEach((p) => sec.push({ p, k: 1, y: 1, e: 0 }));
    let last = -1;
    sec.forEach(({ p, k, y, e }, i) => {
      const a = i ? unit(sec[i - 1].p, p) : unit(p, sec[1].p), b = i < sec.length - 1 ? unit(p, sec[i + 1].p) : a, t = unit([0, 0], [a[0] + b[0], a[1] + b[1]]), n: P = [-t[1], t[0]], q = 1 / Math.max(0.7, n[0] * -a[1] + n[1] * a[0]);
      const at = (s: number, yy: number, ns: number, ny: number, mm: Metal, grow = 0) => vert(p[0] + n[0] * (s * k * q + Math.sign(s) * grow) + t[0] * e * grow, yy, p[1] + n[1] * (s * k * q + Math.sign(s) * grow) + t[1] * e * grow, n[0] * ns + t[0] * e * 0.5, ny, n[1] * ns + t[1] * e * 0.5, mm);
      const top = base + h * y, v = pos.length / 3, o = base + 0.003;
      at(-w, 0.0025, 0, 1, ETCH, etch); at(-w, 0.0035, 0, 1, ETCH);
      at(-w, o, -1, 0.25, m); at(-(w + s0) / 2, base + (top - base) * 0.72, -0.75, 0.7, m); at(-s0, top, -0.16, 1, m); at(s0, top, 0.16, 1, m); at((w + s0) / 2, base + (top - base) * 0.72, 0.75, 0.7, m); at(w, o, 1, 0.25, m);
      at(w, 0.0035, 0, 1, ETCH); at(w, 0.0025, 0, 1, ETCH, etch);
      if (last >= 0) for (const j of [0, 2, 3, 4, 5, 6, 8]) idx.push(last + j, last + j + 1, v + j, last + j + 1, v + j + 1, v + j);
      last = v;
    });
  };
  /** Turned shape: [radius, height, normal out, normal up]. Stretched along `dir`. */
  const lathe = (x: number, z: number, prof: [number, number, number, number, Metal][], seg: number, dir: P = [1, 0], stretch = 1) => {
    const v = pos.length / 3;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const [r, y, nr, ny, m] of prof) { const u = c * r * stretch, w = s * r, nu = (c * nr) / stretch, nw = s * nr; vert(x + dir[0] * u - dir[1] * w, y, z + dir[1] * u + dir[0] * w, dir[0] * nu - dir[1] * nw, ny, dir[1] * nu + dir[0] * nw, m); } }
    const n = prof.length;
    for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { if (prof[j][4] !== prof[j + 1][4]) continue; const a = v + i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const via = (x: number, z: number, s = 1, m = TIN) => lathe(x, z, [[0.135 * s, 0.0025, 0, 1, ETCH], [0.106 * s, 0.0035, 0, 1, ETCH], [0.108 * s, 0.004, 1, 0.2, m], [0.1 * s, 0.026, 0.7, 0.7, m], [0.086 * s, 0.033, 0.1, 1, m], [0.066 * s, 0.032, -0.2, 1, m], [0.054 * s, 0.024, -0.8, 0.6, m], [0.05 * s, 0.006, -1, 0.1, m], [0.051 * s, 0.006, 0, 1, HOLE], [0, 0.0055, 0, 1, HOLE]], 20);
  /** Solder pulls up in the middle and thins out at the foot. */
  const joint = (x: number, z: number, r: number, h: number, dir: P, stretch: number, base: number, seg = 12) => lathe(x, z, [[r, base, 0.45, 1, SOLDER], [r * 0.84, base + h * 0.16, 0.7, 1, SOLDER], [r * 0.62, base + h * 0.52, 1.1, 1, SOLDER], [r * 0.36, base + h * 0.86, 0.6, 1, SOLDER], [0, base + h, 0, 1, SOLDER]], seg, dir, stretch);

  // everything here stays lower than the pads of the components, which land on top
  const laid = new Set<string>(), draw = ({ pts, pads }: Trace) => {
    strip(pts, 0.042, 0.026, CU);
    for (const { mid: [x, z], out: [ox, oz], w, l } of pads) {
      const key = x.toFixed(2) + z.toFixed(2), h = l / 2; if (laid.has(key)) continue; laid.add(key);
      strip([[x - ox * h, z - oz * h], [x + ox * h, z + oz * h]], w, 0.0235, TIN, Math.min(0.5, (h * 0.5) / w)); joint(x, z, w * 0.74, 0.005, [ox, oz], (h * 0.8) / (w * 0.74), 0.0225, 10);
    }
  };
  TRACES.forEach((all, i) => { net = i; all.forEach(draw); }); net = -1; LOCALS.forEach(draw);
  for (const r of ROOMS) { // ground pad under each component, where the iron rests; CACHE has one per bank
    const [x, z] = r.at; if (r.kind === "mem") { for (const o of [-0.53, 0, 0.53]) { strip([[x + o, z - 0.3], [x + o, z + 0.3]], 0.13, 0.03, CU, 0.18); joint(x + o, z, 0.09, 0.05, [0, 1], 1.5, 0.028, 18); } continue; }
    const s = r.kind === "queue" ? 0.13 : 0.24; strip([[x - s, z], [x + s, z]], s, 0.03, CU, 0.18); joint(x, z, s * 0.72, 0.075, [1, 0], 1, 0.028, 26);
  }
  for (let k = 0; k < 8; k++) { // edge connector
    const z = finger(k); strip([[-10.6, z], [-9.45, z]], 0.105, 0.036, GOLD, 0.35, 0.2, 0.024);
    if (k < 2 || k > 5) { strip([[-9.5, z], [-9.02, z]], 0.034, 0.028, CU); via(-8.95, z, 0.72); }
  }
  VIAS.forEach(([x, z]) => via(x, z));
  for (const q of [[[-6.4, 3.6], [-5.6, 3.6]], [[-3, 3.9], [-2.6, 3.9]]] as P[][]) for (let i = 0; i < (q[1][0] - q[0][0]) / 0.4 - 0.01; i++) strip([[q[0][0] + i * 0.4 + 0.09, q[0][1]], [q[0][0] + i * 0.4 + 0.31, q[0][1]]], 0.034, 0.028, CU);
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("aColor", new BufferAttribute(new Float32Array(col), 3)); g.setAttribute("aSurf", new BufferAttribute(new Float32Array(srf), 2)); g.setAttribute("aNet", new BufferAttribute(new Float32Array(own), 1)); g.setIndex(idx); return g;
}

/** How deep the walls go below the paper, so that a wall that springs up a little too far never shows its foot. */
const ROOT = 0.12;
/** Model walls: foam board panels that meet edge to edge, with thin metal jambs at the doors. `aPart`: x of the panel (its turn in the wave), distance to the middle of the panel, material, tone. */
export function wallGeometry() {
  const out: BufferGeometry[] = []; let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const box = (ax: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, kind: 0 | 1, turn: number, wide = T) => {
    const l = b - a, m = (a + b) / 2, h = y1 - y0, g = new RoundedBoxGeometry(wide, h, l, 1, kind ? 0.007 : 0.013) as BufferGeometry, n = g.getAttribute("position").count, part = new Float32Array(n * 4), tone = rnd(), p = g.getAttribute("position");
    for (let i = 0; i < n; i++) part.set([turn, p.getX(i), kind, tone], i * 4);
    g.setAttribute("aPart", new BufferAttribute(part, 4)); g.deleteAttribute("uv"); if (ax === "z") g.rotateY(Math.PI / 2);
    out.push(g.translate(ax === "x" ? at : m, y0 + h / 2, ax === "x" ? m : at));
  };
  const G = 0.0025; // hairline between panels
  for (const [ax, at, a, b, doors] of WALLS) {
    const outer = ax === "x" && Math.abs(at) === 7, e = outer ? T / 2 : -T / 2, joints = ax === "z" && Math.abs(at) === 4.5 ? [-3.7, 0.5, 3.4] : at === 7 && ax === "x" ? [0] : [];
    const cuts: [number, "end" | "door" | "joint"][] = [[a - e, "end"], ...doors.flatMap(([m, w]): [number, "door"][] => [[m - w / 2, "door"], [m + w / 2, "door"]]), ...joints.flatMap((j): [number, "joint"][] => [[j, "joint"], [j, "joint"]]), [b + e, "end"]]; cuts.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < cuts.length; i += 2) {
      const [[p, ka], [q, kb]] = [cuts[i], cuts[i + 1]], J = 0.028, turn = ax === "x" ? at : (p + q) / 2, lo = p + (ka === "door" ? J : G), hi = q - (kb === "door" ? J : G), top = PAPER + H;
      if (ax === "z" && at === NOTCH[1] && p < NOTCH[0] && q > NOTCH[0]) { const n0 = NOTCH[0] - NOTCH[2] / 2, n1 = NOTCH[0] + NOTCH[2] / 2; box(ax, at, lo, n0, -ROOT, top, 0, turn); box(ax, at, n1, hi, -ROOT, top, 0, turn); box(ax, at, n0 - 0.02, n1 + 0.02, PAPER + 0.17, top, 0, turn); }
      else box(ax, at, lo, hi, -ROOT, top, 0, turn);
      if (ka === "door") box(ax, at, p, p + J, -ROOT, top + 0.004, 1, turn, T + 0.014); if (kb === "door") box(ax, at, q - J, q, -ROOT, top + 0.004, 1, turn, T + 0.014);
    }
  }
  return mergeGeometries(out)!;
}

const lift = (x: number, z: number) => { const k = Math.max(0, x / W + 0.5 + z / D + 0.5 - 1.72) / 0.28, q = Math.max(0, 0.5 - x / W + 0.5 - z / D - 1.8) / 0.2; return [k * k * 1.1 + q * q * 0.7, k * k * k * 0.32 - q * q * q * 0.24]; };
/** A thin slab: face, back and cut edge (`aSide` 0, 1, 2), with two corners that remember the roll. */
export function sheetGeometry() {
  const nx = 60, nz = 40, thick = 0.034, pos: number[] = [], side: number[] = [], idx: number[] = [], row = nx + 1;
  const at = (i: number, j: number, y: number, s: number) => { const x = (i / nx - 0.5) * W, z = (j / nz - 0.5) * D, [up, pull] = lift(x, z); pos.push(x - pull, PAPER + up - y, z - pull); side.push(s); };
  for (const s of [0, 1]) { const v = pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) at(i, j, s * thick, s); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = v + j * row + i, b = a + 1, c = a + row, d = c + 1; if (s) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
  const rim: [number, number][] = []; for (let i = 0; i < nx; i++) rim.push([i, 0]); for (let j = 0; j < nz; j++) rim.push([nx, j]); for (let i = nx; i > 0; i--) rim.push([i, nz]); for (let j = nz; j > 0; j--) rim.push([0, j]);
  const v = pos.length / 3; [...rim, rim[0]].forEach(([i, j]) => { at(i, j, 0, 2); at(i, j, thick, 2); }); rim.forEach((_, i) => { const a = v + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); });
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("aSide", new BufferAttribute(new Float32Array(side), 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Two strips of masking tape over the flat corners. They follow the step from the table to the paper. */
export function tapeGeometry() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [cx, cz, a, len] of [[-11.62, 7.5, -0.72, 3.5], [11.56, -7.62, -0.86, 3.2]]) {
    const nu = 44, nv = 14, v = pos.length / 3, c = Math.cos(a), s = -Math.sin(a), tear = [0, 1].map(() => Array.from({ length: nv + 1 }, () => (rnd() - 0.5) * 0.13));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const end = i === 0 ? -Math.abs(tear[0][j]) : i === nu ? Math.abs(tear[1][j]) : 0, u = (i / nu - 0.5) * len + end, w = (j / nv - 0.5) * 0.92, x = cx + c * u - s * w, z = cz + s * u + c * w, inside = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z)), k = Math.min(1, Math.max(0, (inside + 0.16) / 0.17));
      pos.push(x, 0.012 + 0.048 * k * k * (3 - 2 * k) + (i === 0 || i === nu ? 0.012 : 0), z); uv.push(u, w); if (i < nu && j < nv) { const q = v + i * (nv + 1) + j; idx.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
    }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** A slug of light (aGlow = 0) and the light it throws on the copper around it (aGlow = 1). It travels towards +z. */
export function pulseGeometry() {
  const slug = new BoxGeometry(2, 1, 2, 4, 2, 6), p = slug.getAttribute("position");
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i); const l = Math.max(Math.abs(x), Math.abs(z), y) / (Math.hypot(x, y, z) || 1); x *= l; y *= l; z *= l; const tail = z < 0 ? 1 - 0.75 * z * z : 1; p.setXYZ(i, x * 0.032 * tail, y * 0.026 * tail, z * (z < 0 ? 0.2 : 0.06)); }
  slug.computeVertexNormals(); const pool = new PlaneGeometry(0.62, 1.05).rotateX(-Math.PI / 2).translate(0, 0.004, -0.08), all = [pool, slug].map((g, k) => { const q = g.toNonIndexed(), n = q.getAttribute("position").count; q.setAttribute("aGlow", new BufferAttribute(new Float32Array(n).fill(k ? 0 : 1), 1)); q.deleteAttribute("uv"); return q; });
  return mergeGeometries(all)!;
}
