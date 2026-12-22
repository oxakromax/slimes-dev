import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGFormat, RepeatWrapping, RGBAFormat } from "three";
import { D, H, NOTCH, ROOMS, T, VIAS, W, WALLS, type P } from "./data";
import { LOCALS, offset, TRACES } from "./geo";

const MONO = '"JetBrains Mono Variable", monospace', SANS = '"Inter Variable", sans-serif';
/** Doors that are not hung at their first jamb, opening towards +: [which way they close, which side they open to]. It keeps leaves away from lettering and copper. */
const HUNG: Record<string, [number, number]> = { "x-3.7 -0.8": [-1, 1], "x0.5 -3": [1, -1], "x0.5 0.75": [-1, 1], "x3.4 -0.75": [-1, 1], "z1.5 2": [-1, -1], "z-1.7 -5.3": [-1, 1] };
/** Grid lines, blue and paper live in the shader. The canvas only holds ink: red = heavy lines and lettering (kept sharp when enlarged), green = fine lines. */
export function drawInk() {
  const wide = Math.max(innerWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) > 1500 && innerWidth >= 700, S = wide ? 170 : 128, c = document.createElement("canvas"); c.width = W * S; c.height = Math.floor((D * S) / 2) * 2;
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.setTransform(S, 0, 0, S, c.width / 2, c.height / 2); g.globalCompositeOperation = "lighter"; g.lineJoin = "miter";
  const R = (a = 1) => `rgb(${Math.round(255 * a)},0,0)`, G = (a = 1) => `rgb(0,${Math.round(255 * a)},0)`;
  const path = (pts: P[], close = false) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); if (close) g.closePath(); };
  const line = (pts: P[], w: number, col = R(), dash: number[] = [], close = false) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); path(pts, close); g.stroke(); g.setLineDash([]); };
  const arc = (x: number, z: number, r: number, w: number, col = R(), a = 0, b = Math.PI * 2) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, z, r, a, b); g.stroke(); };
  const dot = (x: number, z: number, r: number, col = R()) => { g.fillStyle = col; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  const solid = (pts: P[], col = R()) => { g.fillStyle = col; path(pts, true); g.fill(); };
  const clear = (f: () => void) => { g.save(); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; f(); g.restore(); };
  // text is set in pixels: canvas fonts below one unit are not reliable
  const text = (s: string, x: number, z: number, h: number, o: { align?: CanvasTextAlign; w?: number; font?: string; col?: string; turn?: number; track?: number } = {}) => {
    g.save(); g.setTransform(1, 0, 0, 1, c.width / 2 + x * S, c.height / 2 + z * S); g.rotate(o.turn ?? 0); g.font = `${o.w ?? 600} ${h * S}px ${o.font ?? MONO}`; if ("letterSpacing" in g) g.letterSpacing = `${(o.track ?? 0) * h * S}px`;
    g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic"; g.fillStyle = o.col ?? R(); g.fillText(s, 0, h * S * 0.36); g.restore();
  };

  // frame: trim line, heavy border, centring marks
  const fx = 11.3, fz = 7.3; line([[-fx, -fz], [fx, -fz], [fx, fz], [-fx, fz]], 0.055, R(), [], true); line([[-fx - 0.2, -fz - 0.2], [fx + 0.2, -fz - 0.2], [fx + 0.2, fz + 0.2], [-fx - 0.2, fz + 0.2]], 0.012, G(0.7), [], true);
  for (const s of [-1, 1]) { line([[0, s * (fz + 0.2)], [0, s * (fz - 0.18)]], 0.03); line([[s * (fx + 0.2), 0], [s * (fx - 0.18), 0]], 0.03); }
  // axes
  const X = [-7, -3.7, 0.5, 3.4, 7], Z = [-4.5, 0, 4.5], chain = [0.42, 0.1, 0.05, 0.1];
  const bubble = (x: number, z: number, s: string) => { clear(() => { g.beginPath(); g.arc(x, z, 0.33, 0, 7); g.fill(); }); arc(x, z, 0.32, 0.032); text(s, x, z, 0.32, { align: "center", w: 650 }); };
  X.forEach((x, i) => { line([[x, -5.95], [x, 5.3]], 0.014, G(0.8), chain); bubble(x, -6.28, String(i + 1)); });
  Z.forEach((z, i) => { line([[-8.1, z], [7.75, z]], 0.014, G(0.8), chain); bubble(8.1, z, "ABC"[i]); });
  // dimensions: thin line, extension lines, oblique ticks
  const dim = (a: P, b: P, s: string) => {
    const up = a[0] === b[0], ext = (p: P) => (up ? line([[p[0] - 0.24, p[1]], [p[0] + 0.1, p[1]]], 0.012, G()) : line([[p[0], p[1] - 0.24], [p[0], p[1] + 0.1]], 0.012, G())), tick = (p: P) => line([[p[0] - 0.09, p[1] + 0.09], [p[0] + 0.09, p[1] - 0.09]], 0.036);
    line([a, b], 0.014, G()); ext(a); ext(b); tick(a); tick(b); const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (up) text(s, m[0] + 0.2, m[1], 0.2, { align: "center", w: 500, turn: -Math.PI / 2 }); else text(s, m[0], m[1] + 0.24, 0.2, { align: "center", w: 500 });
  };
  for (let i = 0; i < 4; i++) dim([X[i], 5.62], [X[i + 1], 5.62], (X[i + 1] - X[i]).toFixed(2)); dim([-7, 6.2], [7, 6.2], "14.00"); dim([7.55, -4.5], [7.55, 0], "4.50");
  // section A-A
  for (const [z, s] of [[-5.35, -1], [5.02, 1]]) { line([[2.3, z], [2.3, z - s * 0.42]], 0.055); solid([[2.3, z + 0.13], [2.3, z - 0.13], [2.62, z]]); line([[2.0, z], [2.3, z]], 0.02); text("A", 2.78, z, 0.24, { w: 700 }); }

  // printed circuitry that leaves the building: ink on paper, copper indoors
  const ink: P[][] = [], fan = (n: number, f: (i: number, e: number) => P[]) => { for (let i = 0; i < n; i++) ink.push(f(i, (i % 2) * 0.32)); };
  fan(7, (i, e) => { const x = -2.6 + i * 0.24; return [[x, -4.62], [x, -5.3 - e]]; });
  const bend = (pts: P[], down: number) => fan(6, (i, e) => { const q = offset(pts, (i - 2.5) * 0.24), [x, z] = q.pop()!; return [...q, [x, z + e * down]]; }); // a bundle that turns together
  bend([[7.12, 2.1], [8.9, 2.1], [9.5, 2.7], [9.5, 4.75]], 1); bend([[-7.12, -2], [-8.3, -2], [-8.9, -2.6], [-8.9, -4.6]], -1);
  fan(6, (i, e) => { const x = 4.6 + i * 0.24; return [[x, 4.62], [x, 4.95 + e * 0.8]]; });
  g.lineJoin = "round"; for (const q of ink) { line(q, 0.036, R(0.9)); const [x, z] = q[q.length - 1]; clear(() => { g.beginPath(); g.arc(x, z, 0.08, 0, 7); g.fill(); }); arc(x, z, 0.07, 0.034, R(0.95)); }
  // the circuit as drawn, before the iron lays the copper over it
  for (const { pts, pads } of [...TRACES.flat(), ...LOCALS]) { line(pts, 0.013, G(0.62)); for (const { mid: [x, z], out: [ox], w, l } of pads) { const u = ox ? l / 2 : w, v = ox ? w : l / 2; line([[x - u, z - v], [x + u, z - v], [x + u, z + v], [x - u, z + v]], 0.013, G(0.8), [], true); } }
  for (const [x, z] of VIAS) arc(x, z, 0.1, 0.014, G(0.9));

  // walls in plan, door leaves and their swing
  g.lineJoin = "miter";
  for (const [ax, at, a, b, doors] of WALLS) {
    const o = ax === "x" ? T / 2 : 0, cuts = [a - o, ...doors.flatMap(([m, w]) => [m - w / 2, m + w / 2]).sort((p, q) => p - q), b + o], q = (u: number, v: number): P => (ax === "x" ? [at + v, u] : [u, at + v]);
    clear(() => { for (let i = 0; i < cuts.length; i += 2) { path([q(cuts[i], -T / 2), q(cuts[i + 1], -T / 2), q(cuts[i + 1], T / 2), q(cuts[i], T / 2)], true); g.fill(); g.fillStyle = R(); g.fill(); g.fillStyle = "#000"; } });
    for (const [m, w] of doors) {
      for (const v of [-T / 2, T / 2]) line([q(m - w / 2, v), q(m + w / 2, v)], 0.012, G(0.9), [0.06, 0.05]); // threshold
      const [a, k] = HUNG[`${ax}${at} ${m}`] ?? [1, 1], h = m - (a * w) / 2; line(Array.from({ length: 25 }, (_, i) => q(h + a * w * Math.sin((i / 24) * Math.PI / 2), k * w * Math.cos((i / 24) * Math.PI / 2))), 0.014, G()); line([q(h + a * 0.022, 0), q(h + a * 0.022, k * w)], 0.04, R(0.95));
    }
  }
  clear(() => g.fillRect(NOTCH[0] - NOTCH[2] / 2, NOTCH[1] - T / 2 + 0.03, NOTCH[2], T - 0.06));
  // rooms: name, number, size; outline of the component that lands there
  ROOMS.forEach((r, i) => {
    const right = r.id === "QUEUE", x = right ? r.x + r.w - 0.24 : r.x + 0.3, align = right ? "right" : "left", up = r.id === "JOBS" ? 0.07 : 0; text(r.id, x, r.z + 0.38 - up, 0.27, { align, w: 750, track: 0.02 }); text(`R${i + 1}  ${r.w.toFixed(1)}×${r.d.toFixed(1)}`, right ? x - 0.94 : x, r.z + (right ? 0.42 : 0.61) - up * 1.4, 0.115, { align, w: 500, col: R(0.8) });
    const [cx, cz] = r.at, box = (x: number, w: number, d: number) => line([[x - w, cz - d], [x + w, cz - d], [x + w, cz + d], [x - w, cz + d]], 0.018, G(), [], true);
    if (r.kind === "mem") { for (const o of [-0.53, 0, 0.53]) box(cx + o, 0.21, 0.59); return; } if (r.kind === "queue") { for (let k = -2; k <= 2; k++) box(cx + k * 0.36, 0.14, 0.235); return; }
    if (r.kind === "db") arc(cx, cz, 0.8, 0.018, G()); else { const [w, d] = [r.size[0] / 2, r.size[1] / 2]; box(cx, w, d); dot(cx - w + 0.13, cz + d - 0.13, 0.04, G()); }
    line([[cx - 0.36, cz], [cx + 0.36, cz]], 0.01, G(0.7)); line([[cx, cz - 0.36], [cx, cz + 0.36]], 0.01, G(0.7));
  });
  ["TP1", "TP2", "TP3"].forEach((s, i) => text(s, -6.4 + i * 0.4, 3.88, 0.1, { align: "center", w: 500, col: R(0.72) }));
  text("J1", -10.55, 0.24, 0.17, { w: 650 }); text("PUBLIC EDGE", -10.2, 0.255, 0.1, { w: 500, col: R(0.72) }); line([[-9.36, 0.36], [-10.74, 0.36], [-10.74, 2.84], [-9.36, 2.84]], 0.02, G());

  // north
  { const x = 10.15, z = -5.75; arc(x, z, 0.52, 0.016, G()); solid([[x, z - 0.74], [x + 0.2, z + 0.4], [x, z + 0.24]]); line([[x, z - 0.74], [x - 0.2, z + 0.4], [x, z + 0.24]], 0.022, R(), [], true); text("N", x, z - 0.95, 0.22, { align: "center", w: 750 }); }
  // legend of circuit symbols
  { const x = -10.9, z = 4.12, rows: [string, (x: number, z: number) => void][] = [
    ["TRACE", (a, b) => { for (const k of [-1, 0, 1]) line([[a, b + k * 0.075], [a + 0.24, b + k * 0.075], [a + 0.34, b + k * 0.075 - 0.08], [a + 0.6, b + k * 0.075 - 0.08]], 0.026); }],
    ["VIA", (a, b) => { arc(a + 0.3, b, 0.085, 0.05); }],
    ["SERVICE", (a, b) => { line([[a + 0.14, b - 0.13], [a + 0.46, b - 0.13], [a + 0.46, b + 0.13], [a + 0.14, b + 0.13]], 0.026, R(), [], true); for (const k of [-0.08, 0, 0.08]) { line([[a + 0.05, b + k], [a + 0.14, b + k]], 0.022); line([[a + 0.46, b + k], [a + 0.55, b + k]], 0.022); } }],
    ["STORE", (a, b) => { g.lineWidth = 0.026; g.strokeStyle = R(); g.beginPath(); g.ellipse(a + 0.3, b - 0.09, 0.17, 0.055, 0, 0, 7); g.moveTo(a + 0.13, b - 0.09); g.lineTo(a + 0.13, b + 0.1); g.ellipse(a + 0.3, b + 0.1, 0.17, 0.055, 0, Math.PI, 0, true); g.lineTo(a + 0.47, b - 0.09); g.stroke(); }],
    ["BOUNDARY", (a, b) => { line([[a + 0.1, b + 0.13], [a + 0.1, b - 0.15]], 0.03); arc(a + 0.1, b + 0.13, 0.28, 0.014, R(0.9), -Math.PI / 2, 0); line([[a, b + 0.13], [a + 0.1, b + 0.13]], 0.05); line([[a + 0.38, b + 0.13], [a + 0.56, b + 0.13]], 0.05); }]];
    text("LEGEND", x, z, 0.17, { w: 750, track: 0.12 }); line([[x, z + 0.2], [x + 2.3, z + 0.2]], 0.026); rows.forEach(([s, f], i) => { const y = z + 0.52 + i * 0.46; f(x, y); text(s, x + 0.85, y, 0.14, { w: 550 }); }); }
  // title block
  { const x0 = 6.9, x1 = fx, z0 = 6.0 + 0.02, z1 = fz, m = 10.05; clear(() => g.fillRect(7.03, z0, x1 - 7.03, z1 - z0)); const a = 7.15; void x0;
    line([[a, z1], [a, z0], [x1, z0]], 0.04); line([[m, z0], [m, z1]], 0.022); line([[a, 6.86], [x1, 6.86]], 0.014, G()); for (const x of [8.2, 9.1]) line([[x, 6.86], [x, z1]], 0.014, G());
    const tag = (s: string, x: number, z: number) => text(s, x, z, 0.085, { w: 550, col: R(0.72), track: 0.08 });
    tag("PROJECT", a + 0.13, 6.17); text("SYSTEM PLAN", a + 0.13, 6.5, 0.3, { font: SANS, w: 750 }); tag("SCALE", a + 0.13, 6.98); text("1:50", a + 0.13, 7.14, 0.15, { w: 650 }); tag("DRAWN", 8.32, 6.98); text("N.H.", 8.32, 7.14, 0.15, { w: 650 }); tag("DATE", 9.22, 6.98); text("12.26", 9.22, 7.14, 0.15, { w: 650 });
    tag("SHEET", m + 0.12, 6.17); text("A-01", m + 0.12, 6.52, 0.38, { font: SANS, w: 750 }); tag("REVISION", m + 0.12, 6.98); text("07", m + 0.12, 7.14, 0.15, { w: 650 }); }

  const t = new CanvasTexture(c); t.format = RGFormat; t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return { map: t, scale: S };
}

/** Soft masks of the plan, 40 texels per unit: red = near a wall, green = near copper, blue = light that hot copper throws around. */
export function drawField() {
  const S = 40, w = W * S, h = D * S, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.setTransform(S, 0, 0, S, w / 2, h / 2); g.globalCompositeOperation = "lighter";
  g.fillStyle = "#f00"; for (const [ax, at, a, b, doors] of WALLS) { const cuts = [a, ...doors.flatMap(([m, k]) => [m - k / 2, m + k / 2]).sort((p, q) => p - q), b]; for (let i = 0; i < cuts.length; i += 2) if (ax === "x") g.fillRect(at - T / 2, cuts[i], T, cuts[i + 1] - cuts[i]); else g.fillRect(cuts[i], at - T / 2, cuts[i + 1] - cuts[i], T); }
  g.strokeStyle = "#0f0"; g.lineWidth = 0.1; g.lineCap = "round"; for (const { pts } of [...TRACES.flat(), ...LOCALS]) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } g.fillStyle = "#0f0"; for (const [x, z] of VIAS) { g.beginPath(); g.arc(x, z, 0.11, 0, 7); g.fill(); }
  const px = g.getImageData(0, 0, w, h).data, one = (k: number) => { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = Math.min(255, px[i * 4 + k]); return a; };
  const blur = (a: Float32Array, r: number) => { const b = new Float32Array(a.length), n = 2 * r + 1; for (let pass = 0; pass < 2; pass++) { // running box, both ways
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / n; } } } return a; };
  const wall = blur(one(0), 9), trace = one(1), near = blur(trace.slice(), 2), glow = blur(trace, 9), out = new Uint8Array(w * h * 4); for (let i = 0; i < wall.length; i++) { out[i * 4] = Math.min(255, wall[i]); out[i * 4 + 1] = Math.min(255, near[i]); out[i * 4 + 2] = Math.min(255, glow[i] * 1.6); out[i * 4 + 3] = 255; }
  c.width = c.height = 0; const t = new DataTexture(out, w, h, RGBAFormat); t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true; return t;
}

/** One tile of paper, 512 px: red = fibres, green = soft clouds, blue = fine grain. Made here, so it weighs nothing. */
export function drawGrain() {
  const N = 512; let seed = 97; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#000"; g.fillRect(0, 0, N, N); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  for (let i = 0; i < 2600; i++) { const x = rnd() * N, y = rnd() * N, a = rnd() * 6.283, l = 8 + rnd() * 34, b = a + (rnd() - 0.5) * 1.5, v = Math.round(22 + rnd() * 62); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.7 + rnd() * 1.1; for (const ox of x < 50 ? [0, N] : x > N - 50 ? [0, -N] : [0]) for (const oy of y < 50 ? [0, N] : y > N - 50 ? [0, -N] : [0]) { const u = x + ox, w = y + oy; g.beginPath(); g.moveTo(u, w); g.quadraticCurveTo(u + Math.cos(a) * l * 0.5, w + Math.sin(a) * l * 0.5, u + Math.cos(a) * l * 0.5 + Math.cos(b) * l * 0.5, w + Math.sin(a) * l * 0.5 + Math.sin(b) * l * 0.5); g.stroke(); } }
  const px = g.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N * 4), oct = [4, 8, 16, 32].map((n) => ({ n, v: Float32Array.from({ length: n * n }, rnd) }));
  const cloud = (x: number, y: number) => { let s = 0, w = 0.5, t = 0; for (const { n, v } of oct) { const u = (x / N) * n, q = (y / N) * n, i = Math.floor(u), j = Math.floor(q), a = u - i, b = q - j, p = a * a * (3 - 2 * a), r = b * b * (3 - 2 * b), at = (k: number, l: number) => v[(l % n) * n + (k % n)]; s += w * ((at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - r) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * r); t += w; w *= 0.55; } return s / t; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; out[i] = px[i]; out[i + 1] = Math.min(255, Math.max(0, (cloud(x, y) - 0.5) * 1.7 + 0.5) * 255); out[i + 2] = 96 + rnd() * 64 + (px[i] - 60) * 0.3; out[i + 3] = 255; }
  c.width = c.height = 0; const t = new DataTexture(out, N, N, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
void H;
