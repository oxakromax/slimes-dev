import { Color, Float32BufferAttribute, MeshStandardMaterial, Vector3, type Mesh } from "three";
import url from "./phone.glb?url";
import { mix } from "../night";
import type { Words } from "../words";
import { drawing, load, renew, type Make, type Model } from "./kit";

export interface Phone extends Model {
  /** Swaps the request for its approval. The change takes about a second of `update`; `now` skips it. */
  approve(on: boolean, now?: boolean): void;
}
// Same numbers as build.py: the lit part of the glass, in units.
const AX = 1.695, AY = 3.795, AR = 0.435, W = 860, H = Math.round((W * AY) / AX), PX = W / 2 / AX;
const NIGHT = "#0b1420", CARD = "#14243a", EDGE = "#22395a", WHITE = "#f4f8fd", SOFT = "#93abc8", BLUE = "#7fb2e5", ORANGE = "#f07a14", GREEN = "#3dd68c";
const SANS = '"Inter Variable", system-ui, sans-serif', MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
/** One rhythm for both states: GAP between header, title, card, fingerprint, instruction and button. Everything in canvas pixels. */
const GAP = 64, HEAD = 156, TITLE = HEAD + 76 + GAP, CARD_Y = TITLE + 176 + GAP, CARD_H = 414, FP = { x: W / 2, y: CARD_Y + CARD_H + GAP + 262, rx: 180, ry: 226, gap: 36 }, SAY = FP.y + 262 + GAP, KEY = SAY + 36 + GAP;
/** The mark that lands on the fingerprint, and the height of the camera. */
const BADGE = { x: FP.x + 156, y: FP.y + 174, r: 62 }, EYE = 66;
/** A whorl grown by huella.py: strokes from the centre of the print, first point absolute and the rest relative. FAR has few, thick ridges for small sizes. */
const RIDGES = "0,-199 15,-1 14,0 13,1 15,3 15,4 11,4 9,5 10,6 11,8 9,8 11,12 9,10;-82,-154 14,-7 13,-4 15,-3 16,-3 17,-1 16,1 17,1 16,3 15,5 13,5 12,7 11,7 9,8 8,9 9,11 7,11 6,10 5,11 5,11 5,13 4,12 4,13 4,12 4,13 4,11 5,11 7,14;-142,-122 7,-12 10,-14 7,-9 7,-9 10,-9 14,-9 14,-8 11,-4 14,-4 15,-3 15,-4 14,-5 13,-2 15,0 15,0;-100,-112 10,-6 13,-7 12,-5 11,-3 14,-3 13,-2 14,-1 15,0 13,2 14,2 13,4 13,6 14,8 11,9 9,11 11,13 8,13 7,14 4,11 3,10 4,10 4,13 4,15 4,13 5,11 4,14 5,13 4,15 5,12 7,14;95,-71 4,15 6,15 4,12 4,15 4,15 2,15;-93,-64 11,-8 13,-7 12,-4 14,-3 15,-2 13,-1 15,2 12,3 15,7 11,8 8,10 7,12 6,15 4,13 1,15 0,14 -2,15 -7,12 -7,13 -6,9 -8,10 -12,7 -13,4 -12,1 -15,-2 -13,-5 -13,-10 -9,-11 -6,-15 -2,-13 1,-15;-57,-55 -12,8 -13,11 -8,9 -7,11 -5,10 -5,14 -3,15 -2,15 2,15 4,14 6,11 6,10 7,9 8,8 10,7 10,7 11,6 15,5 14,3 16,0 15,-3 14,-4 12,-5 13,-7 12,-8 10,-9 8,-9 6,-11 5,-11 5,-14 2,-15 1,-14 0,-15 -2,-15 -3,-15 -4,-14 -4,-11 -4,-13 -4,-13 -5,-12 -10,-12 -14,-10 -15,-8 -15,-4 -14,-3 -15,0 -15,0 -14,2 -14,2 -13,4 -13,6 -14,7 -10,6 -9,8 -7,9 -6,10 -6,10 -7,12 -5,11 -5,11 -5,12 -4,14 -3,15 -2,15 -1,14 1,15 1,15 3,15 4,12 4,12 5,12 5,12 5,10 8,13 11,13 13,13 11,8;-159,-46 12,-12 7,-15 6,-11 6,-9 8,-10 7,-10 11,-14 12,-9 11,-5 12,-4 13,-4 15,-3 15,-2 15,-1 15,0 14,1 16,3 15,5 15,6 13,8 9,8 8,8 9,10 6,9 6,9 7,13 5,12 5,13 4,12 4,11 3,13 4,12 4,12 5,12 7,15 8,13;-159,-46 -4,15 -5,15 -4,14 -3,15;-159,-46 -2,-15 6,-16 5,-11 5,-10 8,-11 10,-12 12,-15 9,-10 7,-9 14,-12 14,-9 12,-4 16,-4 15,-3 15,-1 16,1 15,1 15,2 17,2 14,4 14,6 10,6 10,7 10,8 8,7 7,8 9,11 6,9 6,9 5,11 4,11 5,13 5,13 4,12 4,15 4,11;-19,-38 11,-2 11,8 7,12 4,11 3,15 3,14;-19,-35 10,10 7,15 5,15 3,11 6,13 11,3 6,-10 3,-14 -1,-15 -4,-13 -5,-12 -7,-9 -10,-9 -13,-4 -14,-1 -15,4 -12,7 -14,11 -11,11 -8,12 -5,10 -5,14 -2,14 0,15 4,15 6,14 8,11 11,11 9,7 14,7 15,5 14,2 15,0 15,-3 14,-5 9,-5 11,-7 9,-8 9,-10 6,-11 4,-11 3,-12 1,-15 0,-15 -1,-15 -2,-15 -4,-15 -5,-15 -5,-11 -8,-15 -13,-14 -15,-10 -15,-5 -14,-3 -13,-1 -14,1 -14,2 -15,3 -13,4 -11,5 -14,10 -11,11 -7,12 -6,11 -6,10 -5,10 -5,11 -4,11 -4,15 -3,15 -1,15 0,15 1,15 2,13 3,14 5,13 4,12 5,11 6,11 8,12 11,11 11,10 9,7 10,6 10,5 12,5 12,4 14,3 15,2 12,-6;-19,-35 -6,10 -3,14 -2,15;-40,-28 -4,15 -3,13 -1,14 2,14 6,14 7,7 8,7 12,6 15,3 12,-2 15,-5;-40,-28 -13,5 -8,11 -7,10 -6,11 -3,13 0,13 3,14 5,13 11,14 12,10 15,8 13,3 15,1 14,-1 14,-5 9,-5 11,-8 7,-7 8,-11 6,-12 3,-15;-16,-11 4,12 3,11 -1,11;-30,4 -3,12 5,13 7,9 10,8 13,3 14,-1 12,-4 11,-10 5,-10 4,-14 0,-15 -3,-15 -6,-15 -6,-12 -9,-10 -12,-8 -15,-5 -13,-2 -15,1 -12,2 -14,2 -15,5 -15,9 -13,11 -6,10 -6,9 -5,11 -5,13 -4,15 -2,15 -1,13 2,15 1,15;119,16 -4,13 -1,14 -2,15 -4,15 -7,12 -6,10 -7,10 -8,8 -11,8 -15,9 -15,7 -12,5 -11,4 -14,4 -15,1 -14,-2 -14,-3 -14,-6 -12,-7 -10,-8 -8,-9;119,16 8,12 3,10 1,14;131,52 8,10 3,15 0,15 -1,15;131,52 -5,12 0,13 0,15 -3,14 -5,15 -9,12 -8,13 -8,10 -11,8 -14,10 -13,5 -10,3 -15,3 -15,0 -13,-1 -14,-3 -13,-4 -6,-11;-126,74 12,9 7,14 5,10 5,13 8,13 10,10 11,9 10,6 14,6 13,2;-126,74 1,15 4,14 5,11 5,12 7,13 11,13 12,11 9,7 11,6 13,6 11,5 13,5 15,4 14,7;114,88 -6,16 -8,13 -8,11;141,107 7,11 3,15 1,12;141,107 -5,14 -1,13 -4,15 -4,12 -5,12 -4,10;92,128 -5,12 -9,9 -13,9 -14,6 -13,4 -14,2 -13,-2 -14,-1 -15,0 -13,-1;92,128 -14,4 -12,8 -15,8 -13,6 -15,4;120,139 -6,13 -5,11 -5,13 -6,12 -8,12;75,190 -15,3 -12,4 -13,4 -15,2 -15,0";
const FAR = "-121,-135 9,-24 14,-17 20,-13 25,-11 21,-3 26,-1 25,3 25,7 22,9 18,13 15,13 14,15 14,18 8,15 9,22 10,26 11,25 10,25;-121,-135 -18,23 -14,22 -12,20;-104,-131 23,-11 20,-7 25,-6 25,-1 22,3 24,6 19,9 20,15 15,14 15,16;49,-55 9,22 7,25 -2,25 -7,21 -14,20 -20,12 -24,1 -24,-10 -16,-19 -7,-21 -2,-24 6,-23 9,-25;-36,-51 25,-3 20,13 11,24 2,25 -6,19 -16,-1 -11,-22 -4,-25;-36,-51 -25,0 -18,16 -11,21 -6,23 -2,25 6,29 8,19 11,14 13,13 17,12 23,7 22,3 25,-1 25,-6 19,-14 14,-21 13,-26 6,-25 3,-25 9,-21;116,-8 20,17 8,22 6,20 8,25 7,26;116,-8 -5,-23 -14,-21 -16,-15 -22,-14 -22,-10 -23,-8 -25,-6 -25,3 -21,6 -25,10 -24,18 -15,17 -9,16 -7,15 -8,24 -4,26 1,25 6,25 9,26 13,21 21,25 25,19 25,9 26,2 21,0 25,-1 26,-5 24,-6 20,-9 14,-14 8,-13 7,-18 3,-23";

function print(g: CanvasRenderingContext2D, ridges: string, width: number, color: string, x0 = FP.x, y0 = FP.y) {
  g.save(); g.translate(x0, y0); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.beginPath();
  for (const s of ridges.split(";")) {
    let x = 0, y = 0; const p = s.split(" ").map((q) => { const [a, b] = q.split(",").map(Number); return [(x += a), (y += b)]; }), n = p.length - 1;
    g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(p[n][0], p[n][1]);
  }
  g.stroke(); g.restore();
}

const screen = (ok: boolean, t: Words["phone"]) => drawing(W, H, (g) => {
  const box = (x: number, y: number, w: number, h: number, r: number, fill?: string, line?: string, lw = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  const text = (s: string, x: number, y: number, px: number, w: number, c: string, align: CanvasTextAlign = "left", f = SANS, track = 0) => { g.font = `${w} ${px}px ${f}`; g.letterSpacing = `${track * px}px`; g.textAlign = align; g.fillStyle = c; g.fillText(s, x, y); };
  const line = (w: number, c: string, ...p: number[][]) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const M = 56;
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);

  // Status bar: the lens of the camera sits in the middle of it.
  text("9:41", 88, EYE + 14, 40, 650, WHITE);
  for (let i = 0; i < 4; i++) box(612 + i * 13, EYE + 14 - (10 + i * 6), 8, 10 + i * 6, 2, WHITE);
  g.lineCap = "round"; g.strokeStyle = WHITE; g.lineWidth = 6; for (const r of [13, 24]) { g.beginPath(); g.arc(696, EYE + 11, r, -Math.PI * 0.76, -Math.PI * 0.24); g.stroke(); } g.beginPath(); g.arc(696, EYE + 10, 4.5, 0, 7); g.fillStyle = WHITE; g.fill();
  box(735, EYE - 13, 52, 27, 8, undefined, "#a9b8c9", 3); box(740, EYE - 8, 34, 17, 4, WHITE); box(790, EYE - 5, 5, 11, 2.5, "#a9b8c9");

  // Header
  g.save(); g.translate(M, HEAD); box(0, 0, 76, 76, 20, BLUE); g.beginPath(); g.moveTo(38, 16); g.lineTo(59, 24); g.lineTo(59, 40); g.bezierCurveTo(59, 51, 50, 58, 38, 62); g.bezierCurveTo(26, 58, 17, 51, 17, 40); g.lineTo(17, 24); g.closePath(); g.fillStyle = NIGHT; g.fill(); line(6.5, BLUE, [29, 39], [36, 46], [48, 32]);
  text("Countersign", 98, 53, 44, 650, WHITE, "left", SANS, -0.012); text(t.now, W - 2 * M, 52, 36, 500, SOFT, "right"); g.restore();

  // What is being asked: what, how long (the value that matters most), what for; through what, in a quiet line.
  if (ok) { text(t.approved, M - 5, TITLE + 134, 128, 720, GREEN, "left", SANS, -0.035); }
  else { text(t.ask[0], M - 4, TITLE + 65, 90, 700, WHITE, "left", SANS, -0.03); text(t.ask[1], M - 4, TITLE + 159, 90, 700, WHITE, "left", SANS, -0.03); }
  g.save(); g.translate(M, CARD_Y); const CW = W - 2 * M, P = 40; box(0, 0, CW, CARD_H, 40, CARD, EDGE, 3);
  box(P, 36, 76, 76, 20, "#1d3453"); text("#", P + 38, 92, 50, 700, BLUE, "center", MONO); text(t.what, P + 98, 92, 52, 650, WHITE, "left", SANS, -0.02);
  text(t.time, P - 6, 222, 112, 760, WHITE, "left", SANS, -0.04);
  text(t.for, P, 291, 44, 500, SOFT, "left", SANS, -0.01); const at = P + g.measureText(t.for + " ").width; text(t.reason, at, 291, 44, 620, WHITE, "left", SANS, -0.015);
  g.fillStyle = EDGE; g.fillRect(P, 325, CW - 2 * P, 3); text(t.via, P, 380, 37, 500, SOFT); const by = P + g.measureText(t.via).width; text("root-lease", by, 380, 36, 560, SOFT, "left", MONO, -0.02); g.restore();

  // Fingerprint: its ring, the scan and the change of colour are drawn by the material below.
  print(g, RIDGES, 7.6, ok ? GREEN : ORANGE);
  if (ok) { g.beginPath(); g.arc(BADGE.x, BADGE.y, BADGE.r + 14, 0, 7); g.fillStyle = NIGHT; g.fill(); g.beginPath(); g.arc(BADGE.x, BADGE.y, BADGE.r, 0, 7); g.fillStyle = GREEN; g.fill(); line(15, NIGHT, [BADGE.x - 27, BADGE.y + 2], [BADGE.x - 8, BADGE.y + 21], [BADGE.x + 28, BADGE.y - 19]); }
  text(ok ? t.expires : t.hold, W / 2, SAY + (ok ? 38 : 36), ok ? 54 : 50, 620, WHITE, "center", SANS, -0.018);
  box(M, KEY, W - 2 * M, 104, 52, undefined, "#3a5676", 3.5); text(ok ? t.done : t.deny, W / 2, KEY + 68, 46, 600, "#bccde2", "center");
  box(W / 2 - 140, H - 38, 280, 10, 5, "#8a9bb0");
});

const PANE = [new Color(0.0115, 0.0122, 0.0138), new Color(0.0075, 0.0058, 0.004)] as const;

const make = async (words: Words): Promise<Phone> => {
  await Promise.all([document.fonts.load('650 20px "Inter Variable"'), document.fonts.load('700 20px "JetBrains Mono Variable"')]);
  const { root, part } = await load(url), glass = part("cristal") as Mesh, maps = [screen(false, words.phone), screen(true, words.phone)], far = drawing(512, 640, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 640); print(g, FAR, 20, "#fff", 256, 320); });

  // Coordinates on the glass: x to the right, y towards the top of the phone, in units.
  root.updateMatrixWorld(true); const p = glass.geometry.getAttribute("position"), uv = new Float32Array(p.count * 2), v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(glass.matrixWorld); uv[2 * i] = v.x; uv[2 * i + 1] = -v.z; }
  glass.geometry.setAttribute("plane", new Float32BufferAttribute(uv, 2));

  const u = { uAsk: { value: maps[0] }, uOk: { value: maps[1] }, uFar: { value: far }, uDone: { value: 0 }, uTime: { value: 0 }, uHot: { value: 0 }, uLit: { value: 1 }, uPane: { value: new Color() }, uOrange: { value: new Color(ORANGE) }, uGreen: { value: new Color(GREEN) } };
  const face = new MeshStandardMaterial({ color: "#05070a", roughness: 0.07, metalness: 0 }); face.toneMapped = false; // the interface keeps its exact colours
  face.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 plane; varying vec2 vPlane;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlane = plane;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vPlane; uniform sampler2D uAsk, uOk, uFar; uniform float uDone, uTime, uHot, uLit; uniform vec3 uOrange, uGreen, uPane;
float disc(float d, float px) { return smoothstep(px, -px, d); }
float pill(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{
  float px = length(fwidth(vPlane)) * 0.6 + 1e-5;
  vec2 st = vec2(vPlane.x / ${(2 * AX).toFixed(4)} + 0.5, 0.5 + vPlane.y / ${(2 * AY).toFixed(4)}), c = vec2(st.x, 1.0 - st.y) * vec2(${W}.0, ${H}.0);
  vec3 ask = texture2D(uAsk, st).rgb, ok = texture2D(uOk, st).rgb, night = vec3(0.0033, 0.0070, 0.0144);
  // Fingerprint: f is 1 on the edge of the oval, e is the distance in canvas pixels to the ring around it.
  vec2 q = c - vec2(${FP.x}.0, ${FP.y}.0), rr = vec2(${FP.rx + FP.gap}.0, ${FP.ry + FP.gap}.0); float f = length(q / vec2(${FP.rx + 20}.0, ${FP.ry + 20}.0)), e = (length(q / rr) - 1.0) * length(q / rr) / max(length(q / (rr * rr)), 1e-5), cp = px * ${PX.toFixed(1)};
  float inside = smoothstep(1.03, 1.0, f), pend = 1.0 - smoothstep(0.0, 0.18, uDone);
  float badge = smoothstep(2.0, -2.0, length(c - vec2(${BADGE.x}.0, ${BADGE.y}.0)) - ${BADGE.r + 14}.0);
  // Seen small, the fine ridges would melt into a disc: a print with few thick ones takes their place.
  float small = smoothstep(3.9, 5.4, cp), thick = texture2D(uFar, vec2(q.x / 512.0 + 0.5, 0.5 - q.y / 640.0)).r;
  ask = mix(ask, mix(night, uOrange, thick), small * inside); ok = mix(ok, mix(night, uGreen, thick), small * inside * (1.0 - badge)); vec3 turned = mix(night, uGreen, clamp(ask.r / uOrange.r, 0.0, 1.0)); // turned: ridges under the mark, before it lands
  // Pending: a line of light goes up and down the print, the ring breathes.
  float beat = 0.5 - 0.5 * cos(uTime * 2.1), sy = cos(uTime * 1.05) * ${FP.ry - 14}.0, d = q.y - sy, dir = sin(uTime * 1.05) > 0.0 ? 1.0 : -1.0, trail = exp(-max(d * dir, 0.0) / 74.0) * exp(-max(-d * dir, 0.0) / 9.0);
  ask = mix(ask, ask * 0.72 + ask * trail * 0.6 + vec3(0.5, 0.42, 0.3) * ask.r * trail * 0.55, inside * pend);
  ask += uOrange * inside * pend * (exp(-abs(d) / 2.2) * 0.5 + trail * 0.012);
  // Approved: the print fills with green from below, the ring closes, then the words change.
  float fill = smoothstep(0.0, 0.62, uDone), level = mix(${FP.ry + 20}.0, -${FP.ry + 20}.0, fill), up = smoothstep(level - 10.0, level + 10.0, q.y), late = smoothstep(0.5, 1.0, uDone);
  float text_ = step(${TITLE - 20}.0, c.y) * step(c.y, ${CARD_Y - 20}.0) + step(${SAY - 20}.0, c.y) * step(c.y, ${KEY - 20}.0) + step(${KEY + 10}.0, c.y) * step(c.y, ${KEY + 94}.0) * step(abs(c.x - ${W / 2}.0), 300.0);
  vec3 both = mix(min(ask, ok), night, min(text_, 1.0)), words = late < 0.5 ? mix(ask, both, late * 2.0) : mix(both, ok, late * 2.0 - 1.0); // old words leave before the new ones come; what both states share stays
  vec3 ui = mix(words, mix(ask, mix(ok, mix(turned, ok, max(late * 2.0 - 1.0, 0.0)), badge), up), inside); ui = mix(ui, words, badge * (1.0 - inside));
  ui += uGreen * inside * exp(-abs(q.y - level) / 5.0) * step(0.001, uDone) * step(uDone, 0.61) * 0.8;
  float turn = abs(atan(q.x, q.y)) / PI, ring = disc(abs(e) - 3.2 - 2.5 * small, cp), closed = smoothstep(fill + 0.004, fill - 0.004, turn) * step(0.001, uDone);
  vec3 rim = mix(uOrange * (0.3 + 0.42 * beat + 0.24 * uHot) * mix(1.0, 0.35, 1.0 - pend), uGreen, closed);
  ui = mix(ui, rim, ring * (1.0 - badge * late));
  // Camera in its hole, black mask of the glass, earpiece.
  vec2 k = vPlane - vec2(0.0, ${(AY - EYE / PX).toFixed(4)}); float r = length(k);
  ui *= 1.0 - disc(r - 0.092, px);
  vec3 lens = vec3(0.010, 0.013, 0.018) * disc(abs(r - 0.066) - 0.006, px) + vec3(0.006, 0.014, 0.034) * disc(r - 0.044, px) + vec3(0.05, 0.09, 0.17) * disc(length(k - vec2(-0.014, 0.016)) - 0.011, px);
  float lit = disc(pill(vPlane, vec2(${AX}, ${AY}), ${AR}), px), slit = pill(vPlane - vec2(0.0, ${(AY + 0.062).toFixed(4)}), vec2(0.34, 0.021), 0.021);
  vec3 mesh_ = vec3(0.020, 0.023, 0.028) * disc(abs(slit + 0.004) - 0.004, px) + vec3(0.006) * disc(slit, px) * (0.5 + 0.5 * sin(vPlane.x * 260.0) * smoothstep(0.02, 0.006, px));
  totalEmissiveRadiance = (ui * lit + lens) * uLit + mesh_;
}`).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
{ // The room stays faint on the glass, so that the screen is always read; the two panes of a window slide over it as the eye moves.
  reflectedLight.indirectSpecular *= 0.4;
  float shown = disc(pill(vPlane, vec2(${AX}, ${AY}), ${AR}), 0.05); reflectedLight.directSpecular *= 1.0 - shown; // coated: a lamp glints on the curved edge, never over the words
  vec3 up = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec2 w = up.xz / max(up.y, 0.05); float s = w.x * 0.94 + w.y * 0.34, soft = 0.006 + fwidth(s);
  float pane = smoothstep(-0.285 - soft, -0.285 + soft, s) * smoothstep(-0.185 + soft, -0.185 - soft, s) + smoothstep(-0.17 - soft, -0.17 + soft, s) * smoothstep(-0.115 + soft, -0.115 - soft, s);
  reflectedLight.directSpecular += uPane * pane;
}`);
  };
  glass.material = face;

  let goal = 0, time = 0.9;
  const phone: Phone = {
    root, footprint: [4.2, 8.2], angle: -0.3, parts: { screen: glass },
    dusk(k) { u.uLit.value = mix(1, 0.86, k); u.uPane.value.lerpColors(PANE[0], PANE[1], k); },
    say: (w) => [false, true].map((ok, i) => () => renew(maps[i], screen(ok, w.phone))),
    approve(on, now = false) { goal = on ? 1 : 0; if (now) u.uDone.value = goal; },
    update(dt, { hot }) {
      const d = u.uDone; if (d.value !== goal) d.value = goal ? Math.min(1, d.value + dt / 1.1) : Math.max(0, d.value - dt / 0.35);
      if (d.value < 1) time = (time + dt) % (Math.PI * 40); u.uTime.value = time; u.uHot.value += ((hot ? 1 : 0) - u.uHot.value) * (1 - Math.exp(-dt * 8)); return false;
    },
  };
  return phone;
};
export default make satisfies Make;
