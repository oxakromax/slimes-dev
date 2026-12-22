// The printed sheet, drawn as vectors on a canvas. Units are the model's own (1 = 1.9 cm); x to the right, y downwards, the sheet is 8 x 5.8.
// The city is invented: river from the Andes (east) to the south-west, a hill park on its north bank, a colonial grid on the south one.
import type { Words } from "../words";
import { drawing } from "./kit";
type P = [number, number];
type G = CanvasRenderingContext2D;
export const W = 8, H = 5.8, FX = [2, 4, 6], FY = 2.9;
export const PINS: P[] = [[4.56, 3.2], [6.42, 2.5], [5.42, 4.62], [7.3, 3.72], [5.02, 1.06]];
const SANS = '"Inter Variable"', MONO = '"JetBrains Mono Variable"';
const C = { paper: "#f4eee0", street: "#fbf8ef", block: ["#e0d2b5", "#e4d7bd", "#dbccac", "#e6dbc3"], old: ["#c6ab81", "#cdb38b", "#bfa277"], ink: "#1d232c", navy: "#27405f", water: "#74a0c3", bank: "#4c7ca3", park: "#a7bd7e", tree: "#7b975a", hill: "#9cb375", road: "#f6dc93", roadEdge: "#a58a55", way: "#d8a548", wayEdge: "#7f5a22", brown: "#a9744a", teal: "#357a80" };

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3) * 0.16;

/** Catmull-Rom through the points, sampled every few hundredths. */
function curve(p: P[], closed = false, n = 14): P[] {
  const o: P[] = [], m = p.length, at = (i: number) => (closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))]);
  for (let i = 0; i < (closed ? m : m - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } }
  if (!closed) o.push(p[m - 1]); return o;
}
const offset = (l: P[], d: number): P[] => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / k) * d, p[1] + ((b[0] - a[0]) / k) * d]; });
const trace = (g: G, l: P[], close = false) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const line = (g: G, l: P[], w: number, c: string) => { trace(g, l); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const nearest = (l: P[], x: number, y: number) => { let m = 9; for (const p of l) m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); return m; };

/** Letters one by one along a line. */
function along(g: G, l: P[], text: string, start: number, size: number, o: { gap?: number; color?: string; weight?: number; halo?: string; dy?: number; font?: string } = {}) {
  g.save(); g.font = `${o.weight ?? 600} 100px ${o.font ?? SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; const k = size / 100, gap = o.gap ?? 0.012, len = [0];
  for (let i = 1; i < l.length; i++) len.push(len[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  const spots: [string, number, number, number][] = []; let s = start, j = 1;
  for (const ch of text) { const w = g.measureText(ch).width * k, m = s + w / 2; while (j < l.length - 1 && len[j] < m) j++; const t = (m - len[j - 1]) / (len[j] - len[j - 1] || 1), a = l[j - 1], b = l[j]; spots.push([ch, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]); s += w + gap; }
  const ends: P[] = [spots[0], spots[spots.length - 1]].map((q) => [q[1], q[2]]);
  for (const pass of o.halo ? [0, 1] : [1]) for (const [ch, x, y, r] of spots) { g.save(); g.translate(x, y); g.rotate(r); g.translate(0, o.dy ?? 0); g.scale(k, k); if (pass) { g.fillStyle = o.color ?? C.ink; g.fillText(ch, 0, 0); } else { g.lineJoin = "round"; g.lineWidth = 32; g.strokeStyle = o.halo!; g.strokeText(ch, 0, 0); } g.restore(); }
  g.restore(); return ends;
}
function text(g: G, s: string, x: number, y: number, size: number, o: { weight?: number; color?: string; align?: CanvasTextAlign; gap?: number; font?: string; halo?: string; rot?: number; italic?: boolean; width?: number } = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(size / 100, size / 100); g.font = `${o.italic ? "italic " : ""}${o.weight ?? 600} 100px ${o.font ?? SANS}`; g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic"; g.letterSpacing = `${(o.gap ?? 0) * 100}px`;
  if (o.width) { const w = g.measureText(s).width; g.scale((o.width / size) * 100 / w, 1); }
  if (o.halo) { g.lineJoin = "round"; g.lineWidth = 30; g.strokeStyle = o.halo; g.strokeText(s, 0, 0); } g.fillStyle = o.color ?? C.ink; g.fillText(s, 0, 0); g.restore();
}

/** Every name printed on the map, with the squares its letters touch: the street index is built from here, so both always agree. */
type T = Words["map"];
type Kind = keyof T["kinds"];
const PLACES = new Map<string, { kind: Kind; at: P[] }>();
const cell = ([x, y]: P) => "ABCDEFGH"[Math.max(0, Math.min(7, Math.floor((x - 0.2) / 0.95)))] + (1 + Math.max(0, Math.min(5, Math.floor((y - 0.2) / 0.9))));
const place = (name: string, kind: Kind, ...at: P[]) => { PLACES.set(name, { kind, at }); };

// ---- The city ------------------------------------------------------------------------------------------------------------------
const RIVER = curve([[8.2, 0.62], [7.5, 0.9], [6.85, 1.2], [6.35, 1.72], [5.7, 2.02], [5.05, 2.2], [4.45, 2.48], [3.75, 2.68], [3.1, 3.12], [2.55, 3.62], [1.8, 3.85], [0.9, 4.2], [-0.2, 4.45]]);
const width = (i: number) => 0.075 + 0.06 * (i / RIVER.length) + 0.012 * Math.sin(i * 0.31);
const NORTH = offset(RIVER, 0.27), SOUTH = offset(RIVER, -0.3), HUB: P = [5.8, 2.98];
const WAY = curve([[3.95, -0.1], [3.62, 0.8], [3.36, 1.7], [3.18, 2.6], [3.2, 3.4], [3.42, 4.2], [3.72, 4.95], [3.95, 5.9]]);
const MAIN = curve([[-0.1, 5.0], [1.6, 4.62], [3.35, 4.22], [4.5, 3.98], [5.3, 3.52], HUB]);
const EAST = curve([HUB, [6.3, 2.42], [6.8, 1.92], [7.35, 1.62], [8.1, 1.42]]);
const RING = curve([[7.28, -0.1], [7.12, 0.7], [7.2, 1.7], [7.06, 2.6], [7.0, 3.4], [6.72, 4.3], [6.1, 4.98], [5.2, 5.2], [4.3, 5.18], [3.4, 5.3], [1.9, 5.1], [-0.1, 5.4]]);
const AVENUES: P[][] = [
  curve([HUB, [5.98, 3.9], [5.92, 4.8], [6.05, 5.9]]), curve([HUB, [6.5, 3.5], [7.1, 4.2], [7.4, 5.0], [7.55, 5.9]]), curve([HUB, [6.6, 2.96], [7.4, 3.06], [8.1, 2.9]]),
  curve([HUB, [5.72, 2.3], [5.98, 1.6], [6.1, 0.8], [6.02, -0.1]]), curve([[-0.1, 2.7], [1.9, 2.2], [3.3, 2.0], [4.05, 1.82], [4.35, 2.2]]), curve([[4.05, 1.82], [4.12, 1.0], [4.3, 0.4], [4.35, -0.1]]),
  curve([[4.5, 3.98], [4.78, 4.5], [4.9, 5.2], [4.86, 5.9]]), curve([[3.4, 4.2], [2.9, 4.7], [2.6, 5.9]]), curve([[5.94, 4.35], [5.4, 4.2], [4.62, 4.18]]), curve([[6.1, 0.8], [6.6, 0.6], [7.1, 0.72]]),
];
const METRO1 = curve([[-0.1, 5.05], [1.6, 4.67], [3.35, 4.27], [4.5, 4.03], [5.32, 3.56], [5.85, 2.98], [6.34, 2.47], [6.84, 1.97], [7.5, 1.66]]), METRO2 = curve([[4.24, 5.9], [4.3, 5.1], [4.42, 4.4], [4.5, 4.03], [4.52, 3.5], [4.2, 2.86], [3.98, 2.3], [3.9, 1.5], [3.98, 0.8], [4.2, 0.1], [4.2, -0.1]]);
const PEAK: P = [5.02, 1.06];
const HILL = curve([[4.32, 1.95], [4.3, 1.5], [4.38, 0.98], [4.66, 0.6], [5.1, 0.46], [5.55, 0.6], [5.86, 1.0], [5.8, 1.46], [5.5, 1.78], [4.95, 1.96]], true), KNOLL = curve([[5.06, 3.02], [5.3, 2.98], [5.44, 3.14], [5.36, 3.36], [5.14, 3.42], [5.0, 3.24]], true);
const ANDES = curve([[7.34, -0.2], [7.38, 0.5], [7.5, 1.3], [7.46, 2.1], [7.6, 2.8], [7.5, 3.6], [7.68, 4.5], [7.9, 5.4], [8.0, 6.1]]);
/** Height of the ground: it feeds the contour lines and the shaded relief. */
const ground = (x: number, y: number) => {
  const dx = x - PEAK[0], dy = y - PEAK[1], a = dx * 0.9 - dy * 0.42, b = dx * 0.42 + dy * 0.9, hill = 0.62 * Math.exp(-(a * a) / 0.36 - (b * b) / 0.16) * (0.75 + 0.5 * fbm(x * 3.1, y * 3.1)), k = 0.2 * Math.exp(-((x - 5.23) ** 2 + (y - 3.2) ** 2) / 0.022);
  const e = Math.max(0, x - 7.2 - 0.12 * Math.sin(y * 1.7)); return hill + k + e * (0.35 + 1.9 * noise(x * 1.7 + 3, y * 2.3)) + (e > 0 ? 0.34 * e * Math.abs(Math.sin(y * 3.4 + 1.6 * noise(x * 2, y * 2))) : 0);
};

/** A district: blocks between streets of its own direction, cut by a polygon. Some neighbours are merged. */
function district(g: G, poly: P[], o: { at: P; rot: number; bx: number; by: number; seed: number; street?: number; old?: boolean; merge?: number; nx?: number; ny?: number }) {
  const r = rng(o.seed), st = o.street ?? 0.026, nx = o.nx ?? 16, ny = o.ny ?? 16; g.save(); trace(g, poly, true); g.clip(); g.fillStyle = C.street; g.fillRect(-1, -1, 10, 8); g.translate(...o.at); g.rotate(o.rot);
  const xs = [0], ys = [0]; for (let i = 0; i < nx * 2; i++) xs.push(xs[i] + o.bx * (o.old ? 1 : 0.8 + 0.45 * r())); for (let i = 0; i < ny * 2; i++) ys.push(ys[i] + o.by * (o.old ? 1 : 0.8 + 0.45 * r())); const used = new Set<number>(), cx = xs[nx], cy = ys[ny];
  for (let j = 0; j < ny * 2; j++) for (let i = 0; i < nx * 2; i++) {
    if (used.has(j * 999 + i)) continue; let ex = 1, ey = 1; if (r() < (o.merge ?? 0.14)) { if (r() < 0.6) ex = 2; else ey = 2; } for (let a = 0; a < ex; a++) for (let b = 0; b < ey; b++) used.add((j + b) * 999 + i + a);
    const x0 = xs[i] - cx + st / 2, y0 = ys[j] - cy + st / 2, w = (xs[i + ex] ?? xs[i] + o.bx) - cx - st / 2 - x0, h = (ys[j + ey] ?? ys[j] + o.by) - cy - st / 2 - y0, plaza = o.old && i === nx && j === ny;
    if (plaza) { g.fillStyle = C.park; g.fillRect(x0, y0, w, h); g.strokeStyle = C.street; g.lineWidth = 0.014; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0 + h); g.moveTo(x0 + w, y0); g.lineTo(x0, y0 + h); g.stroke(); g.fillStyle = C.street; g.beginPath(); g.arc(x0 + w / 2, y0 + h / 2, 0.034, 0, 7); g.fill(); g.fillStyle = C.tree; for (let q = 0; q < 12; q++) { const a = (q / 12) * 6.283 + 0.26; g.beginPath(); g.arc(x0 + w / 2 + Math.cos(a) * w * 0.33, y0 + h / 2 + Math.sin(a) * h * 0.33, 0.011, 0, 7); g.fill(); } continue; }
    if (!o.old && r() < 0.035) { g.fillStyle = C.park; g.fillRect(x0, y0, w, h); g.fillStyle = C.tree; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x0 + w * (0.15 + 0.7 * r()), y0 + h * (0.2 + 0.6 * r()), 0.011, 0, 7); g.fill(); } continue; }
    const tone = o.old ? C.old : C.block; g.fillStyle = tone[(r() * tone.length) | 0]; g.fillRect(x0, y0, w, h);
    if (o.old) { // patios, galleries and one public building in darker ink every few blocks
      const big = r() < 0.1; if (big) { g.fillStyle = "#8d7250"; g.fillRect(x0 + 0.018, y0 + 0.018, w - 0.036, h - 0.036); }
      g.fillStyle = big ? "#c9b28c" : "#e8dcc3"; const n = big ? 1 : 2 + ((r() * 3) | 0); for (let q = 0; q < n; q++) { const a = big ? 0.34 : 0.13 + 0.1 * r(), b = big ? 0.34 : 0.14 + 0.16 * r(), u = big ? 0.33 : 0.12 + (q + 0.2 * r()) * (0.78 / n), v = big ? 0.33 : 0.18 + 0.45 * r(); g.fillRect(x0 + w * u, y0 + h * v, w * a, h * b); }
    } else if (r() < 0.05) { g.fillStyle = "#c3ad86"; g.fillRect(x0 + w * 0.2, y0 + h * 0.24, w * 0.55, h * 0.45); }
  }
  g.restore();
}
/** Contour lines by marching squares, from `lo` upwards; every fourth is thicker. */
function contours(g: G, box: [number, number, number, number], step: number, lo: number, inside?: P[]) {
  const [x0, y0, x1, y1] = box, d = 0.032, nx = Math.ceil((x1 - x0) / d), ny = Math.ceil((y1 - y0) / d), f: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) f.push(ground(x0 + i * d, y0 + j * d));
  g.save(); if (inside) { trace(g, inside, true); g.clip(); } g.strokeStyle = C.brown; g.lineCap = "round"; const max = Math.max(...f);
  for (let l = Math.ceil(lo / step); l * step < max; l++) { const v = l * step; g.lineWidth = l % 4 ? 0.0065 : 0.0135; g.globalAlpha = l % 4 ? 0.62 : 0.9; g.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = f[j * (nx + 1) + i], b = f[j * (nx + 1) + i + 1], c = f[(j + 1) * (nx + 1) + i + 1], e = f[(j + 1) * (nx + 1) + i], q: P[] = []; if (a > v !== b > v) q.push([i + (v - a) / (b - a), j]); if (b > v !== c > v) q.push([i + 1, j + (v - b) / (c - b)]); if (e > v !== c > v) q.push([i + (v - e) / (c - e), j + 1]); if (a > v !== e > v) q.push([i, j + (v - a) / (e - a)]); for (let k = 0; k + 1 < q.length; k += 2) { g.moveTo(x0 + q[k][0] * d, y0 + q[k][1] * d); g.lineTo(x0 + q[k + 1][0] * d, y0 + q[k + 1][1] * d); } }
    g.stroke(); }
  g.restore();
}
/** Relief shaded from the north-west, as in a school atlas. */
function shade(g: G, box: [number, number, number, number], inside: P[], gain: number) {
  const [x0, y0, x1, y1] = box, n = 40, w = Math.ceil((x1 - x0) * n), h = Math.ceil((y1 - y0) * n), c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d")!, im = q.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i / n, y = y0 + j / n, s = (ground(x + 0.02, y + 0.02) - ground(x - 0.02, y - 0.02)) * gain, k = (j * w + i) * 4; if (s > 0) { im.data[k] = 255; im.data[k + 1] = 250; im.data[k + 2] = 230; im.data[k + 3] = Math.min(150, s * 420); } else { im.data[k] = 74; im.data[k + 1] = 62; im.data[k + 2] = 48; im.data[k + 3] = Math.min(120, -s * 420); } }
  q.putImageData(im, 0, 0); g.save(); trace(g, inside, true); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(c, x0, y0, x1 - x0, y1 - y0); g.restore();
}
function trees(g: G, inside: P[], n: number, seed: number, keep: (x: number, y: number) => boolean = () => true) {
  const r = rng(seed), xs = inside.map((p) => p[0]), ys = inside.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; g.save(); trace(g, inside, true); g.clip();
  for (let i = 0; i < n; i++) { const x = x0 + w * r(), y = y0 + h * r(), s = 0.012 + 0.009 * r(); if (!keep(x, y)) continue; g.fillStyle = "rgba(52,70,38,.42)"; g.beginPath(); g.arc(x + 0.006, y + 0.007, s, 0, 7); g.fill(); g.fillStyle = r() < 0.5 ? C.tree : "#7a955c"; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = "rgba(226,236,190,.55)"; g.beginPath(); g.arc(x - s * 0.3, y - s * 0.3, s * 0.4, 0, 7); g.fill(); } g.restore();
}
function road(g: G, ls: P[][], w: number, edge: number, fill: string, dark: string) { g.lineCap = "butt"; g.lineJoin = "round"; for (const l of ls) line(g, l, w + edge * 2, dark); for (const l of ls) line(g, l, w, fill); }
function station(g: G, x: number, y: number, c: string, hub = false) { g.beginPath(); g.arc(x, y, hub ? 0.066 : 0.043, 0, 7); g.fillStyle = "#fffdf6"; g.fill(); g.lineWidth = hub ? 0.026 : 0.02; g.strokeStyle = c; g.stroke(); if (hub) { g.beginPath(); g.arc(x, y, 0.026, 0, 7); g.fillStyle = c; g.fill(); } }
const spot = (l: P[], t: number) => l[Math.round(t * (l.length - 1))];

function city(g: G, t: T) {
  g.fillStyle = C.street; g.fillRect(0, 0, W, H); const all: P[] = [[-1, -1], [9, -1], [9, 7], [-1, 7]];
  const upto = (l: P[], a: number, b: number) => l.slice(Math.round(a * l.length), Math.round(b * l.length) + 1);
  // Districts, from the far ones to the centre. The avenues are drawn later over the seams.
  district(g, all, { at: [5, 5], rot: 0.07, bx: 0.235, by: 0.15, seed: 3, nx: 22, ny: 34 });
  district(g, [[-1, -1], ...NORTH.slice().reverse(), [9, -1]], { at: [3, 1.2], rot: -0.21, bx: 0.17, by: 0.21, seed: 11, nx: 34, ny: 14 });
  district(g, [...upto(WAY, 0, 0.5), [3.9, 2.7], [4.4, 2.3], [4.25, 1.4], [4.35, -0.2]], { at: [4, 1], rot: 0.2, bx: 0.15, by: 0.2, seed: 21 });
  district(g, [HUB, ...upto(EAST, 0, 1), [8.2, 3.1], [6.6, 2.98]], { at: [6.6, 2.4], rot: -0.72, bx: 0.23, by: 0.145, seed: 5 });
  district(g, [HUB, [6.6, 2.98], [8.2, 3.05], [8.2, 6], [7.5, 5.9], [7.4, 5], [7.1, 4.2], [6.5, 3.5]], { at: [7, 3.6], rot: 0.06, bx: 0.19, by: 0.165, seed: 8 });
  district(g, [HUB, [6.5, 3.5], [7.1, 4.2], [7.4, 5], [7.5, 5.9], [6.05, 5.9], [5.92, 4.8], [5.98, 3.9]], { at: [6.4, 4.4], rot: 0.82, bx: 0.21, by: 0.15, seed: 13 });
  district(g, [...MAIN.slice(28), [5.98, 3.9], [5.92, 4.8], [5.9, 5.2], [3.9, 5.3], ...upto(WAY, 0.72, 0.9).reverse()], { at: [5, 4.5], rot: -0.32, bx: 0.2, by: 0.15, seed: 34 });
  district(g, [...upto(SOUTH, 0.32, 0.72), ...upto(WAY, 0.45, 0.72), ...upto(MAIN, 0.44, 1)], { at: [4.33, 3.24], rot: -0.3, bx: 0.186, by: 0.186, seed: 2, old: true, merge: 0.05, street: 0.03, nx: 12, ny: 12 });
  // Industrial strip next to the railway.
  // Mountains.
  const east: P[] = [...ANDES, [9, 6], [9, -1]]; trace(g, east, true); g.fillStyle = "#dccfae"; g.fill(); shade(g, [7.1, 0, 8.1, 5.8], east, 1.3); contours(g, [7.2, 0, 8.05, 5.8], 0.085, 0.17, east);
  // Parks.
  g.fillStyle = C.hill; trace(g, HILL, true); g.fill(); shade(g, [4.2, 0.3, 6, 2.1], HILL, 1.5);
  const paths = [curve([[4.36, 1.72], [4.62, 1.5], [4.5, 1.2], [4.78, 1.12], [4.7, 0.86], [4.98, 0.84], [5.24, 0.94], [5.2, 1.14], [5.02, 1.06]]), curve([[5.02, 1.06], [5.2, 1.28], [5.46, 1.2], [5.6, 1.42], [5.44, 1.62], [5.72, 1.6]])];
  trees(g, HILL, 420, 41, (x, y) => paths.every((l) => nearest(l, x, y) > 0.035) && Math.hypot(x - PEAK[0], y - PEAK[1]) > 0.1 && noise(x * 5, y * 5) > 0.34); contours(g, [4.2, 0.3, 6, 2.1], 0.062, 0.05, HILL); for (const l of paths) { line(g, l, 0.03, "#7f8b5c"); line(g, l, 0.019, "#fbf6e4"); } g.lineWidth = 0.012; g.strokeStyle = "#7f9660"; trace(g, HILL, true); g.stroke();
  g.fillStyle = C.hill; trace(g, KNOLL, true); g.fill(); shade(g, [4.9, 2.9, 5.5, 3.5], KNOLL, 1); trees(g, KNOLL, 60, 9); contours(g, [4.95, 2.9, 5.5, 3.5], 0.05, 0.04, KNOLL);
  const south: P[] = [[4.98, 4.42], [5.72, 4.3], [5.78, 4.86], [5.06, 4.98]]; g.fillStyle = C.park; trace(g, south, true); g.fill(); trees(g, south, 130, 6, (x, y) => ((x - 5.52) / 0.22) ** 2 + ((y - 4.6) / 0.15) ** 2 > 1 && Math.abs(y - 4.66 + (x - 5.3) * 0.15) > 0.03); line(g, [[4.98, 4.7], [5.76, 4.58]], 0.022, C.street); line(g, [[5.3, 4.36], [5.4, 4.93]], 0.022, C.street);
  g.beginPath(); g.ellipse(5.56, 4.72, 0.13, 0.075, -0.2, 0, 7); g.fillStyle = C.water; g.fill(); g.lineWidth = 0.01; g.strokeStyle = C.bank; g.stroke();
  // Stadium.
  g.save(); g.translate(6.34, 4.3); g.rotate(0.12); g.fillStyle = C.park; g.fillRect(-0.26, -0.2, 0.52, 0.4); for (const [a, b, c] of [[0.2, 0.15, "#a98f66"], [0.15, 0.1, "#d99e7e"], [0.115, 0.066, "#8fae6a"]] as const) { g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); } g.strokeStyle = "#f5f2e2"; g.lineWidth = 0.007; g.strokeRect(-0.07, -0.04, 0.14, 0.08); g.beginPath(); g.moveTo(0, -0.04); g.lineTo(0, 0.04); g.stroke(); g.restore();
  // Riverside park and river, with its bed drawn finer upstream.
  const ribbon = [...upto(offset(RIVER, -0.09), 0.36, 0.66), ...upto(SOUTH, 0.36, 0.66).reverse()]; trace(g, ribbon, true); g.fillStyle = C.park; g.fill(); trees(g, ribbon, 520, 17);
  const l = RIVER.map((_, i) => offset(RIVER, width(i))[i]), r = RIVER.map((_, i) => offset(RIVER, -width(i))[i]), bed: P[] = [...l, ...r.slice().reverse()]; trace(g, bed, true); g.fillStyle = C.water; g.fill();
  g.save(); g.clip(); for (const d of [-0.055, -0.03, 0, 0.03, 0.055]) { g.setLineDash([0.16 + d, 0.07, 0.05, 0.09 - d]); line(g, offset(RIVER, d), 0.006, "rgba(255,255,255,.55)"); } g.setLineDash([]); g.restore(); g.lineWidth = 0.016; g.strokeStyle = C.bank; trace(g, l); g.stroke(); trace(g, r); g.stroke();
  // Railway.
  const rail = curve([[-0.1, 5.62], [1.8, 5.35], [2.7, 4.92], [3.05, 4.62], [3.02, 3.9], [2.8, 2.9], [2.78, 1.9], [2.6, -0.1]]); line(g, rail, 0.034, "#5c5449"); g.setLineDash([0.06, 0.06]); line(g, rail, 0.02, "#fbf8ef"); g.setLineDash([]);
  // Streets that cross the river, then roads by rank.
  road(g, [[[4.72, 2.0], [4.9, 2.72]], [[6.38, 1.32], [6.66, 2.06]]], 0.036, 0.01, "#fffdf5", "#8d8471"); road(g, [NORTH, SOUTH], 0.045, 0.009, "#fdf3d3", C.roadEdge);
  road(g, AVENUES, 0.058, 0.011, C.road, C.roadEdge); road(g, [RING], 0.07, 0.012, C.road, C.roadEdge); road(g, [MAIN, EAST], 0.1, 0.013, C.road, C.roadEdge);
  g.lineCap = "round"; line(g, offset(WAY, 0.0), 0.142, C.wayEdge); line(g, WAY, 0.112, C.way); line(g, WAY, 0.012, "#fff3cf");
  // Roundabout.
  for (const [q, c] of [[0.135, C.roadEdge], [0.122, C.road], [0.066, C.roadEdge], [0.056, C.park]] as const) { g.beginPath(); g.arc(...HUB, q, 0, 7); g.fillStyle = c; g.fill(); }
  // Metro.
  for (const [m, c] of [[METRO2, C.teal], [METRO1, C.navy]] as const) { line(g, m, 0.066, "rgba(255,253,246,.85)"); line(g, m, 0.038, c); }
  for (const t of [0.3, 0.4, 0.47, 0.545, 0.72, 0.8, 0.88, 0.99]) station(g, ...spot(METRO1, t), C.navy); for (const t of [0.09, 0.2, 0.42, 0.55, 0.64, 0.74, 0.84, 0.93]) station(g, ...spot(METRO2, t), C.teal); station(g, 4.5, 4.03, C.navy, true); station(g, 5.85, 2.98, C.navy, true);
  // Names.
  const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const street = { color: "#4a3a22", gap: 0.014, weight: 650 }; place("Av. del Libertador", "streets", ...along(g, MAIN, "AVENIDA DEL LIBERTADOR", 2.95, 0.068, { ...street, dy: -0.001, halo: C.road })); place("Av. Los Andes", "streets", ...along(g, EAST, "AV. LOS ANDES", 0.42, 0.062, { ...street, dy: -0.001, halo: C.road }));
  place("Av. Los Peumos", "streets", ...along(g, AVENUES[0], "AV. LOS PEUMOS", 0.42, 0.044, street)); place("Av. Quillay", "streets", ...along(g, AVENUES[1], "AV. QUILLAY", 0.7, 0.044, street)); place("Av. Irarremo", "streets", ...along(g, AVENUES[2], "AV. IRARREMO", 0.32, 0.044, street)); place(title(t.ring), "streets", ...along(g, RING.slice().reverse(), t.ring, 5.0, 0.046, street)); place("Av. El Salto", "streets", ...along(g, AVENUES[5].slice().reverse(), "AV. EL SALTO", 0.62, 0.042, street));
  place(title(t.river), "places", ...along(g, offset(RIVER.slice().reverse(), 0.0), t.river, 2.25, 0.074, { color: "#1d4766", gap: 0.02, weight: 650 })); along(g, offset(RIVER.slice().reverse(), 0.0), t.river, 6.6, 0.066, { color: "#24506f", gap: 0.05, weight: 650 });
  place(title(t.route), "streets", ...along(g, WAY, t.route, 0.82, 0.066, { color: "#4d3511", gap: 0.02, weight: 750, halo: C.way })); 
  const zone = (s: string, x: number, y: number, rot = 0, size = 0.086) => (place(title(s), "districts", [x, y]), text(g, s, x, y, size, { align: "center", gap: 0.26, weight: 750, color: "#4b4437", halo: "rgba(251,247,236,.88)", rot }));
  zone(t.centre, 4.86, 3.6, -0.3, 0.098); zone("LOS AROMOS", 6.72, 5.3); zone("EL MIRADOR", 6.62, 0.36, -0.12, 0.07); zone("LA CHIMBA", 3.72, 1.42, 0.2, 0.066); zone("SAN ELÍAS", 4.02, 4.66, -0.1, 0.07); zone("ÑUÑUL", 6.56, 3.28, 0, 0.076); zone(t.south, 5.5, 5.44); 
  const green = (s: string, x: number, y: number, z = 0.056, rot = 0) => (place(title(s), "places", [x, y]), text(g, s, x, y, z, { align: "center", italic: true, weight: 650, color: "#33471f", halo: "rgba(222,232,196,.82)", rot })); green(t.hill, 5.04, 1.36, 0.076); green(t.park, 5.22, 4.56, 0.058, -0.15); green(t.stadium, 6.34, 4.6, 0.056); text(g, "863", 5.1, 1.09, 0.056, { weight: 750, halo: "rgba(222,232,196,.8)" }); g.fillStyle = C.ink; g.beginPath(); g.moveTo(PEAK[0], PEAK[1] - 0.05); g.lineTo(PEAK[0] + 0.043, PEAK[1] + 0.028); g.lineTo(PEAK[0] - 0.043, PEAK[1] + 0.028); g.fill();
  place(title(t.range), "places", [7.64, 4.1], [7.72, 3.35]); text(g, t.range, 7.66, 4.3, 0.09, { rot: -1.45, gap: 0.42, weight: 700, color: "#6f4a2a", halo: "rgba(226,214,184,.7)" }); text(g, t.height, 7.6, 2.42, 0.045, { color: C.brown, weight: 700, halo: "#dccfae" }); 
  const tiny = (s: string, x: number, y: number, rot: number) => text(g, s, x, y, 0.036, { align: "center", rot, weight: 650, color: "#54472f", gap: 0.05, halo: C.street });
  // Streets of the centre: names run in the white between the blocks.
  const cen = (i: number, j: number): P => { const x = i * 0.186, y = j * 0.186, c = Math.cos(-0.3), s = Math.sin(-0.3); return [4.33 + x * c - y * s, 3.24 + x * s + y * c]; };
  for (const [s, i, j, up] of [["COMPAÑÍA", 2, -1, 0], ["CATEDRAL", -1.8, 0, 0], ["MONJITAS", 2.6, 0, 0], ["HUÉRFANOS", -0.95, 2, 0], ["MERCED", 2.5, 1, 0], ["SAN MARTÍN", -2, 1.4, 1], ["BANDERA", 0, 2.4, 1], ["ESTADO", 1, -1.4, 1], ["AGUSTINAS", 1.9, 3, 0]] as const) { const [x, y] = cen(i, j); place(title(s), "streets", [x, y]); tiny(s, x + (up ? 0.012 : 0.004), y + (up ? -0.004 : 0.012), -0.3 - (up ? Math.PI / 2 : 0)); }
  place("Plaza Mayor", "places", cen(0.5, 1.02)); text(g, "Plaza Mayor", ...cen(0.5, 1.02), 0.04, { align: "center", rot: -0.3, weight: 700, color: "#33471f", halo: "rgba(251,247,236,.9)" });
}

function legend(g: G, t: T) {
  const x = 2.2, y = 0.3, w = 1.12, h = 1.52; g.fillStyle = "rgba(70,55,30,.22)"; g.fillRect(x + 0.02, y + 0.024, w, h); g.fillStyle = "#fbf7ec"; g.fillRect(x, y, w, h); g.lineWidth = 0.016; g.strokeStyle = C.navy; g.strokeRect(x, y, w, h); g.lineWidth = 0.006; g.strokeRect(x + 0.03, y + 0.03, w - 0.06, h - 0.06); g.fillStyle = C.navy; g.fillRect(x + 0.03, y + 0.03, w - 0.06, 0.19); text(g, t.legend, x + w / 2 + 0.01, y + 0.165, 0.105, { align: "center", gap: 0.2, weight: 750, color: "#f8f3e6" });
  const row = (i: number, s: string, f: (x: number, y: number) => void) => { const v = y + 0.32 + i * 0.117; f(x + 0.1, v); text(g, s, x + 0.44, v + 0.024, 0.066, { weight: 580 }); }, seg = (a: number, b: number): P[] => [[a, b], [a + 0.26, b]];
  row(0, t.rows[0], (a, b) => { line(g, seg(a, b), 0.07, C.wayEdge); line(g, seg(a, b), 0.05, C.way); }); row(1, t.rows[1], (a, b) => { line(g, seg(a, b), 0.066, C.roadEdge); line(g, seg(a, b), 0.048, C.road); }); row(2, t.rows[2], (a, b) => { line(g, seg(a, b), 0.034, C.navy); station(g, a + 0.13, b, C.navy); }); row(3, t.rows[3], (a, b) => { line(g, seg(a, b), 0.034, "#5c5449"); g.setLineDash([0.04, 0.04]); line(g, seg(a, b), 0.02, "#fbf8ef"); g.setLineDash([]); }); row(4, t.rows[4], (a, b) => { g.fillStyle = C.park; g.fillRect(a, b - 0.035, 0.26, 0.07); g.fillStyle = C.tree; for (const q of [0.05, 0.13, 0.21]) { g.beginPath(); g.arc(a + q, b, 0.02, 0, 7); g.fill(); } }); row(5, t.rows[5], (a, b) => { for (const d of [-0.025, 0, 0.025]) line(g, curve([[a, b + d], [a + 0.09, b + d - 0.02], [a + 0.17, b + d + 0.015], [a + 0.26, b + d]]), 0.009, C.brown); });
  // Scale bar and compass.
  const sx = x + 0.1, sy = y + 1.27; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#fbf7ec" : C.ink; g.fillRect(sx + i * 0.13, sy, 0.13, 0.036); } g.lineWidth = 0.008; g.strokeStyle = C.ink; g.strokeRect(sx, sy, 0.52, 0.036); text(g, "0", sx, sy - 0.022, 0.048, { align: "center" }); text(g, "1", sx + 0.26, sy - 0.022, 0.048, { align: "center" }); text(g, "2 km", sx + 0.54, sy - 0.022, 0.048, { align: "center" }); text(g, t.scale, sx, sy + 0.12, 0.062, { font: MONO, weight: 650 });
  g.save(); g.translate(x + 0.89, y + 1.255); g.lineWidth = 0.009; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, 0, 0.13, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { g.save(); g.rotate((k * Math.PI) / 4); const z = k % 2 ? 0.085 : 0.165; for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, -z); g.lineTo(s * 0.032, -0.036); g.lineTo(0, 0); g.closePath(); g.fillStyle = s > 0 ? C.navy : "#fbf7ec"; g.fill(); g.lineWidth = 0.006; g.stroke(); } g.restore(); } text(g, "N", 0, -0.185, 0.08, { align: "center", weight: 800 }); g.restore();
}

/** Where the ink cracked along the folds and the white fibre shows. `cross` widens the wear. */
function wear(g: G, lines: { a: P; b: P; k: number }[], cross: P[], seed: number, scale = 1) {
  const r = rng(seed); g.lineCap = "round";
  for (const { a, b, k } of lines) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    for (const [w, c] of [[0.13, "rgba(255,252,242,.10)"], [0.06, "rgba(255,252,242,.16)"]] as const) line(g, [a, b], w * k, c); line(g, [[a[0] + uy * 0.016, a[1] - ux * 0.016], [b[0] + uy * 0.016, b[1] - ux * 0.016]], 0.012, "rgba(80,62,36,.36)");
    for (let s = 0; s < L; s += 0.011) { const x = a[0] + ux * s, y = a[1] + uy * s, near = Math.max(0, ...cross.map((p) => 1 - Math.hypot(p[0] - x, p[1] - y) / 0.42)), worn = noise(s * 5 + seed, k * 9) * 0.85 + near * 0.75 + noise(s * 31, seed) * 0.25; if (worn < 0.46) continue; const o = (r() - 0.5) * 0.03 * (0.6 + near * 2.6) * k * scale, z = (0.005 + 0.016 * r() * (worn - 0.35)) * k * scale; g.strokeStyle = `rgba(255,253,246,${0.45 + 0.5 * r()})`; g.lineWidth = z; g.beginPath(); g.moveTo(x - uy * o, y + ux * o); g.lineTo(x - uy * (o + (r() - 0.5) * 0.018) + ux * 0.02, y + ux * (o + (r() - 0.5) * 0.018) + uy * 0.02); g.stroke(); } }
  for (const [x, y] of cross) { // paper rubbed through to the fibre: irregular star, loose threads and a slit
    for (const q of [0.24, 0.17, 0.11]) { g.fillStyle = "rgba(104,80,46,.1)"; g.beginPath(); g.arc(x, y, q * scale, 0, 7); g.fill(); }
    const n = 72, arms = [0, 1, 2, 3].map(() => 0.05 + 0.09 * r()), blob: P[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, arm = Math.max(0, Math.cos(2 * a) ** 2 - 0.12) ** 5 * 1.7, q = (0.026 + arms[Math.round(a / 1.5708) % 4] * arm * (0.55 + 0.7 * r()) + 0.022 * noise(a * 2.2 + seed, x * 3) + 0.012 * r()) * scale; blob.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } trace(g, blob, true); g.lineJoin = "round"; g.lineWidth = 0.009; g.strokeStyle = "rgba(104,80,46,.28)"; g.stroke(); g.fillStyle = "rgba(255,253,247,.94)"; g.fill();
    for (let i = 0; i < 46; i++) { const a = r() * 6.2832, q = (0.02 + 0.12 * r() * r()) * scale; line(g, curve([[x + Math.cos(a) * q, y + Math.sin(a) * q], [x + Math.cos(a) * q * 1.3 + 0.012 * (r() - 0.5), y + Math.sin(a) * q * 1.3 + 0.012 * (r() - 0.5)], [x + Math.cos(a + 0.2) * q * 1.6, y + Math.sin(a + 0.2) * q * 1.6]], false, 4), 0.0045, `rgba(255,253,247,${0.4 + 0.5 * r()})`); }
    for (let i = 0; i < 10; i++) { const a = r() * 6.2832, q = 0.045 * r() * scale; line(g, [[x + Math.cos(a) * q, y + Math.sin(a) * q], [x + Math.cos(a) * (q + 0.02), y + Math.sin(a) * (q + 0.025)]], 0.004, "rgba(146,124,88,.5)"); } }
}
/** Worn ink on a crease: fine grains and short fibres, dense in some stretches and absent in others. */
function rub(g: G, a: P, b: P, seed: number, k: number) {
  const r = rng(seed), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; g.lineCap = "round";
  for (let i = 0; i < L * 900 * k; i++) { const s = L * r(), m = noise(s * 3.1 + seed, 2) * 0.7 + noise(s * 13, seed) * 0.5; if (r() > (m - 0.22) * 1.5) continue; const o = (r() + r() + r() - 1.5) * 0.034, x = a[0] + ux * s - uy * o, y = a[1] + uy * s + ux * o, l = 0.003 + 0.013 * r() * r(), d = (r() - 0.5) * 1.6; line(g, [[x, y], [x + (ux * Math.cos(d) - uy * Math.sin(d)) * l, y + (uy * Math.cos(d) + ux * Math.sin(d)) * l]], 0.0025 + 0.0035 * r(), `rgba(238,232,216,${(0.2 + 0.5 * r()) * Math.max(0.3, 1 - Math.abs(o) * 18)})`); }
}
function age(g: G, w: number, h: number, seed: number) { // handling: warmer edges, a few smudges, fine speckle
  const r = rng(seed); for (const [x, y, q, a] of [[w, h, 1.6, 0.13], [0, 0, 1.4, 0.1], [w, 0, 1.2, 0.09], [w * 0.62, h * 0.55, 0.9, 0.05]]) { const e = g.createRadialGradient(x, y, 0, x, y, q); e.addColorStop(0, `rgba(134,98,48,${a})`); e.addColorStop(1, "rgba(134,98,48,0)"); g.fillStyle = e; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(96,74,44,.13)" : "rgba(255,254,248,.13)"; const s = 0.004 + 0.007 * r(); g.fillRect(w * r(), h * r(), s, s); }
}

export const front = (t: T, px = 2048, py = 1400) => drawing(px, py, (g) => {
  g.scale(px / W, py / H); g.fillStyle = C.paper; g.fillRect(0, 0, W, H); const m = 0.2; g.save(); g.beginPath(); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip(); city(g, t);
  // Reference grid, one square per 1/8 of the width.
  g.globalAlpha = 0.3; for (let i = 1; i < 8; i++) line(g, [[i * 0.95 + m, 0], [i * 0.95 + m, H]], 0.006, C.navy); for (let j = 1; j < 6; j++) line(g, [[0, m + j * 0.9], [W, m + j * 0.9]], 0.006, C.navy); g.globalAlpha = 1; legend(g, t); g.restore();
  g.lineWidth = 0.02; g.strokeStyle = C.navy; g.strokeRect(m, m, W - 2 * m, H - 2 * m); g.lineWidth = 0.006; g.strokeRect(m - 0.035, m - 0.035, W - 2 * m + 0.07, H - 2 * m + 0.07);
  for (let i = 0; i < 8; i++) for (const y of [0.128, H - 0.052]) text(g, "ABCDEFGH"[i], m + 0.475 + i * 0.95, y, 0.092, { align: "center", weight: 700, color: C.navy }); for (let j = 0; j < 6; j++) for (const x of [0.085, W - 0.085]) text(g, String(j + 1), x, m + 0.48 + j * 0.9, 0.092, { align: "center", weight: 700, color: C.navy });
  age(g, W, H, 77); wear(g, [...FX.map((x, i) => ({ a: [x, 0] as P, b: [x, H] as P, k: [0.9, 1.1, 0.95][i] })), { a: [0, FY], b: [W, FY], k: 1 }], FX.map((x) => [x, FY] as P), 5);
  for (const [x, y] of PINS) { const s = g.createRadialGradient(x, y, 0, x, y, 0.06); s.addColorStop(0, "rgba(28,20,10,.75)"); s.addColorStop(0.3, "rgba(60,44,24,.34)"); s.addColorStop(1, "rgba(60,44,24,0)"); g.fillStyle = s; g.fillRect(x - 0.1, y - 0.1, 0.2, 0.2); }
});

// ---- The other side: cover and street index on the folded panel; the ticket shares the canvas -----------------------------------
export const BACK = { w: 1024, h: 1400, k: 1400 / 5.8, ticket: { x: 530, y: 14, k: 360, len: 3.2, wid: 1.3, perf: 2.36 }, sheet: [536, 1190, 464, 197.2] as const };
/** `print` is the finished front: it shows faintly through the paper. Call front() first, the index reads what it printed. */
export const back = (print: CanvasImageSource, words: T) => drawing(BACK.w, BACK.h, (g) => {
  const k = BACK.k; g.fillStyle = "#efe7d6"; g.fillRect(0, 0, BACK.w, BACK.h); g.save(); g.scale(k, k); g.beginPath(); g.rect(0, 0, 2.06, 5.8); g.clip();
  // Upper panel: index of what the map names. The left margin leaves room for the paper that turns into the fold.
  const L = 0.42, R = 1.86; g.fillStyle = "#f3ecdd"; g.fillRect(0, 0, 2.1, 2.9); g.fillStyle = C.navy; g.fillRect(L, 0.2, R - L, 0.19); text(g, words.index, (L + R) / 2 + 0.005, 0.331, 0.098, { align: "center", weight: 750, gap: 0.08, color: "#f8f3e6" });
  const rows = (kinds: Kind[], x: number, w: number) => { let y = 0.55; for (const k of kinds) { text(g, words.kinds[k], x, y, 0.062, { weight: 800, color: C.navy, gap: 0.1 }); g.fillStyle = C.navy; g.fillRect(x, y + 0.024, w, 0.007); y += 0.13; for (const [n, p] of [...PLACES].filter(([, p]) => p.kind === k).sort(([a], [b]) => a.localeCompare(b, "es"))) { text(g, n, x, y, 0.062, { weight: 540, color: "#343a43" }); text(g, [...new Set(p.at.map(cell))].sort().join("-"), x + w, y, 0.052, { align: "right", weight: 650, color: C.navy, font: MONO }); y += 0.119; } y += 0.05; } };
  rows(["streets"], L, 0.74); rows(["districts", "places"], L + 0.82, R - L - 0.82);
  // Lower panel: cover.
  g.fillStyle = C.navy; g.fillRect(0, 2.9, 2.1, 2.9); g.save(); g.beginPath(); g.rect(0, 2.9, 2.1, 2.9); g.clip(); g.translate(0.02, 2.9);
  g.lineJoin = "round"; for (let i = 0; i < 13; i++) { const l: P[] = []; for (let s = 0; s <= 150; s++) { const t = (s / 150) * 6.2832, q = 0.1 + i * 0.125, z = 1 + 0.34 * (noise(Math.cos(t) * 1.15 + 5.4 + i * 0.05, Math.sin(t) * 1.15 + 5.3) - 0.5) * 2; l.push([1.42 + Math.cos(t) * q * z, 2.02 + Math.sin(t) * q * z * 0.86]); } line(g, l, i % 4 ? 0.0085 : 0.017, `rgba(158,184,210,${i % 4 ? 0.42 : 0.7})`); }
  const flow = curve([[2.2, 1.25], [1.6, 1.5], [1.2, 1.95], [0.7, 2.15], [-0.1, 2.5]]); line(g, flow, 0.12, C.navy); line(g, flow, 0.085, "#8fb3cf"); g.restore();
  const T = R - L - 0.02; g.fillStyle = "#f4eee0"; g.fillRect(L, 3.14, 0.46, 0.034); text(g, words.cover[0], L - 0.01, 3.47, 0.36, { weight: 800, color: "#f4eee0", width: T + 0.01 }); text(g, words.cover[1], L, 3.69, 0.19, { weight: 650, color: "#f4eee0", width: T }); text(g, words.cover[2], L, 3.85, 0.082, { weight: 650, color: "#c3d4e6", width: T });
  text(g, words.scale, L, 5.5, 0.125, { font: MONO, weight: 700, color: "#f4eee0" }); g.lineWidth = 0.012; g.strokeStyle = "#f4eee0"; g.save(); g.translate(1.72, 5.45); g.beginPath(); g.arc(0, 0, 0.12, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0.045, 0.06); g.lineTo(0, 0.025); g.lineTo(-0.045, 0.06); g.closePath(); g.fillStyle = "#f4eee0"; g.fill(); g.restore();
  age(g, 2.06, 5.8, 31); rub(g, [0, 2.9], [2.06, 2.9], 8, 1); rub(g, [0.17, 0], [0.17, 5.8], 9, 0.55); rub(g, [2.0, 2.9], [2.0, 5.8], 10, 0.6); g.restore();
  // Ticket: its length runs down the canvas; x along it, y across. The colour of the live pins, because it is for one of them.
  const t = BACK.ticket, OR = "#dd5c06", CR = "#fdf3df"; g.save(); g.translate(t.x + t.wid * t.k, t.y); g.rotate(Math.PI / 2); g.scale(t.k, t.k); g.fillStyle = OR; g.fillRect(-0.03, -0.03, t.len + 0.06, t.wid + 0.06);
  g.lineWidth = 0.022; g.strokeStyle = CR; for (const y of [0.1, t.wid - 0.1]) { line(g, [[0.1, y], [t.perf - 0.2, y]], 0.022, CR); line(g, [[t.perf + 0.2, y], [t.len - 0.14, y]], 0.022, CR); }
  text(g, words.ticket[0], 0.62, 0.63, 0.5, { weight: 850, color: CR, width: 1.56 }); text(g, words.ticket[1], 0.62, 0.945, 0.29, { weight: 800, font: MONO, color: C.ink, width: 1.56 }); text(g, words.ticket[2], 0.625, 1.085, 0.075, { weight: 700, color: "#5a2503", gap: 0.05, width: 1.55 });
  g.lineCap = "round"; g.setLineDash([0.001, 0.062]); line(g, [[t.perf, 0.19], [t.perf, t.wid - 0.17]], 0.03, "#7c3603"); g.setLineDash([]); g.lineCap = "butt";
  g.save(); g.translate(2.76, 0.5); g.fillStyle = CR; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, z = i % 2 ? 0.125 : 0.29; g.lineTo(Math.cos(a) * z, Math.sin(a) * z + 0.02); } g.closePath(); g.fill(); g.restore();
  const q = rng(4); g.fillStyle = C.ink; for (let x = 2.54; x < 2.97; ) { const w = 0.008 + 0.02 * q(); g.fillRect(x, 0.86, w, 0.23); x += w + 0.01 + 0.014 * q(); }
  age(g, t.len, t.wid, 3); rub(g, [0, 0.012], [t.len, 0.012], 14, 0.35); rub(g, [0, t.wid - 0.012], [t.len, t.wid - 0.012], 15, 0.35); g.restore();
  // Back of the sheet: warm uncoated paper, the print showing through, creases and long fibres.
  const [x, y, w, h] = BACK.sheet; g.save(); g.fillStyle = "#fae6ba"; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.globalAlpha = 0.2; g.drawImage(print, x, y, w, h); g.globalAlpha = 1;
  const f = rng(23); for (let i = 0; i < 1500; i++) { const a = x + w * f(), b = y + h * f(), d = f() * 6.28, l = 1.5 + 5 * f(); line(g, [[a, b], [a + Math.cos(d) * l, b + Math.sin(d) * l]], 0.7, f() < 0.55 ? "rgba(120,86,44,.2)" : "rgba(255,250,234,.5)"); }
  for (const c of FX) { line(g, [[x + c * 58, y], [x + c * 58, y + h]], 1.4, "rgba(110,80,42,.45)"); line(g, [[x + c * 58 + 1.4, y], [x + c * 58 + 1.4, y + h]], 1.2, "rgba(255,252,240,.8)"); } line(g, [[x, y + FY * 34], [x + w, y + FY * 34]], 1.4, "rgba(110,80,42,.45)"); g.restore();
});
