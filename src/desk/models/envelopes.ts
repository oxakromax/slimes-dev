import { Group, Mesh, MeshStandardMaterial, NoColorSpace, type CanvasTexture } from "three";
import url from "./envelopes.glb?url";
import { drawing, load, renew, swap, type Make } from "./kit";
import { fade, mix, night } from "../night";
import type { Words } from "../words";

// build.py prints these: x, y, z of the centre of the rubber face and its turn in degrees, on the pad and on the letter.
const REST = [2.98, 0.27, 0.62, 85] as const, MARK = [-0.252, 0.655, 1.634, 8.8] as const;
/** Letter: canvas px per unit and first px of the strip that belongs to the envelope below. */
const STRIP = 779;
const MONO = '"JetBrains Mono Variable"', TYPE = "#2a2f38", PENCIL = "#4a4f58";

/** Smooth stroke through points, like a hand would do it. */
function hand(g: CanvasRenderingContext2D, x: number, y: number, k: number, strokes: number[][]) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = "round";
  for (const s of strokes) { g.beginPath(); g.moveTo(s[0], s[1]); for (let i = 2; i < s.length - 2; i += 2) g.quadraticCurveTo(s[i], s[i + 1], (s[i] + s[i + 2]) / 2, (s[i + 1] + s[i + 3]) / 2); g.lineTo(s[s.length - 2], s[s.length - 1]); g.stroke(); }
  g.restore();
}
const noise = (seed: number) => {
  const h = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); }, e = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = e(x - i), b = e(y - j); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
};

/** [day, night]: lamp light is warm and eats green, so at night the ink is purer and covers more. `COVER` = opacity once it has dried. */
const TINT = ["#084a34", "#004a2e"] as const, DENSE = [0.76, 1.1] as const, COVER = [0.75, 0.95] as const;

/** The print of the stamp. `mask`: how much ink there is, by night in red and by day in green. `mark`: the same print in its colour, for the envelope below. */
function ink([big, small]: Words["stamp"]) {
  const mark = document.createElement("canvas"), w = (mark.width = 1024), h = (mark.height = 374);
  const mask = drawing(w, h, (g) => {
    const m = mark.getContext("2d", { willReadFrequently: true })!; press(m, w, h, big, small);
    const a = m.getImageData(0, 0, w, h), d = a.data; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const out = g.createImageData(w, h);
    const [R, G, B] = [1, 3, 5].map((i) => parseInt(TINT[0].slice(i, i + 2), 16));
    for (let i = 0; i < d.length; i += 4) { out.data[i] = d[i]; out.data[i + 1] = d[i + 1]; out.data[i + 3] = 255; const both = (d[i] + d[i + 1]) / 2; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = both; }
    g.putImageData(out, 0, 0); m.putImageData(a, 0, 0);
  });
  mask.colorSpace = NoColorSpace; return { mask, mark };
}
/** Leaves the amount of ink in the red (night) and green (day) channels. The rubber die prints more where the hand leaned (lower left), squeezes ink to the edges and skips the hollows of the paper. */
function press(g: CanvasRenderingContext2D, w: number, h: number, big: string, small: string) {
  g.fillStyle = g.strokeStyle = "#000"; g.lineWidth = 15; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 34); g.stroke(); g.lineWidth = 4; g.beginPath(); g.roundRect(36, 36, w - 72, h - 72, 18); g.stroke();
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `800 172px "Inter Variable"`; const fit = (w - 130) / g.measureText(big).width; g.save(); g.translate(w / 2, h * 0.64); g.scale(fit, 1); g.fillText(big, 0, 0); g.restore();
  g.font = `700 37px ${MONO}`; g.letterSpacing = "4px"; g.fillText(small, w / 2 + 2, h * 0.83); g.letterSpacing = "0px";
  const soft = document.createElement("canvas"); soft.width = w; soft.height = h; const q = soft.getContext("2d", { willReadFrequently: true })!; q.filter = "blur(7px)"; q.drawImage(g.canvas, 0, 0);
  const a = g.getImageData(0, 0, w, h), b = q.getImageData(0, 0, w, h).data, d = a.data, n = noise(3), m = noise(8), s = (x0: number, x1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, cover = d[i + 3] / 255; d[i] = d[i + 1] = 0; d[i + 3] = 255; if (!cover) continue;
    const press = 1 - 0.55 * s(0.45, 1.25, (x / w) * 0.75 + (1 - y / h) * 0.6), cloud = n(x / 95, y / 70) * 0.65 + n(x / 31 + 9, y / 31) * 0.35, grain = m(x / 3.1, y / 3.1) * 0.6 + m(x / 7.5 + 40, y / 6) * 0.4;
    const keep = s(0.30, 0.50, press * 0.66 + cloud * 0.66 - grain * 0.46 - 0.09), edge = 1 - b[i + 3] / 255, more = 0.3 * cloud * press + 0.55 * edge * press, full = 255 * cover * (0.1 + 0.9 * keep);
    d[i] = full * Math.min(1, DENSE[1] + more); d[i + 1] = full * Math.min(1, DENSE[0] + more);
  }
  g.putImageData(a, 0, 0);
}

const page = (mark: CanvasImageSource, letter: Words["letter"]) => drawing(1024, 1024, (g) => {
  // The letter: written by a machine, corrected by a person.
  g.save(); g.beginPath(); g.rect(0, 0, 1024, STRIP - 8); g.clip(); g.fillStyle = "rgba(247,214,74,.62)"; g.save(); g.translate(0, 268); g.rotate(-0.006); g.beginPath(); g.moveTo(74, 6); g.lineTo(840, -1); g.lineTo(846, 37); g.lineTo(70, 42); g.fill(); g.restore();
  g.fillStyle = TYPE; g.font = `480 29px ${MONO}`; g.textBaseline = "alphabetic"; const X = 84;
  const time = letter[5].indexOf("10:00"); [74, 118, 162, 206, 298, 388, 470, 716].map((y, i) => [y, letter[i]] as const).forEach(([y, s]) => g.fillText(s, X, y));
  g.strokeStyle = PENCIL; g.lineWidth = 3.4; g.globalAlpha = 0.9; const cw = g.measureText("0").width;
  hand(g, X + cw * time - 4, 378, 1, [[0, 0, 28, -6, 52, 0, 88, -7], [3, 5, 38, -1, 60, 2, 86, -3]]);
  hand(g, X + cw * time - 2, 352, 1.35, [[2, -22, 10, -30, 10, -30, 8, -14, 8, 0], [24, -22, 32, -30, 32, -30, 30, -14, 29, 0], [41, -18, 42, -17], [40, -5, 41, -4], [50, -26, 58, -32, 66, -26, 60, -17, 55, -16, 66, -14, 66, -3, 54, 2, 48, -4], [84, -30, 74, -24, 74, -6, 84, 2, 94, -8, 92, -26, 82, -30]]);
  hand(g, 52, 296, 1, [[8, -44, -8, -40, -4, -20, -14, -14, -4, -8, -8, 10, 8, 14]]);
  g.globalAlpha = 1; g.strokeStyle = "#1f3f73"; g.lineWidth = 3.6; // signature
  hand(g, X + 6, 640, 1.25, [[0, 0, 16, -70, 44, -104, 52, -76, 30, -30, 18, 6, 34, -26, 58, -44, 66, -24, 60, -4, 78, -20, 92, -40, 96, -20, 98, -4, 116, -26, 132, -36, 128, -10, 150, -14, 210, -34], [-10, 14, 60, 2, 130, 4, 186, -4]]);
  g.restore();
  // Front of the approved envelope that shows below: sorting code and its own mark.
  g.save(); g.translate(0, STRIP); g.fillStyle = "#27405f"; for (let i = 0; i < 44; i++) { const k = (i * 7 + ((i * i) % 5)) % 4; g.fillRect(330 + i * 9, 206 - (k & 1 ? 9 : 0), 3.6, 11 + (k & 1 ? 9 : 0) + (k & 2 ? 9 : 0)); }
  g.translate(905, 150); g.rotate(-0.07); g.globalAlpha = 0.85; g.drawImage(mark, -105, -38, 210, 77); g.restore();
});

const ease = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); };
const TIME = 1.4, HOVER = 1.75;

const make: Make = async (words) => {
  const { root, part } = await load(url), body = part("cartas"), stamp = part("stamp"), print = part("print"), mark = part("mark");
  let stamped = ink(words.stamp); const letter = page(stamped.mark, words.letter), skin = (map: CanvasTexture, roughness: number, k: number) => { map.flipY = false; return new MeshStandardMaterial({ map, roughness, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k }); };
  const wet = skin(stamped.mask, 0.7, 3), tint = fade(...TINT); swap(print, skin(letter, 0.8, 1));
  wet.onBeforeCompile = (s) => { s.uniforms.uNight = night; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;").replace("#include <map_fragment>", "{ vec2 much = texture2D(map, vMapUv).rg; diffuseColor.a *= mix(much.g, much.r, uNight); }"); }; wet.customProgramCacheKey = () => "stamp";
  swap(mark, wet); print.castShadow = mark.castShadow = false; print.renderOrder = 1; mark.renderOrder = 2;

  const pivot = new Group(), turn = Math.PI / 180; pivot.name = "stamp-pivot"; pivot.position.set(REST[0], REST[1], REST[2]); pivot.rotation.y = REST[3] * turn; root.add(pivot); root.updateMatrixWorld(true); pivot.attach(stamp);
  let t = TIME, was = false, dry = 0, cover: number = COVER[0]; wet.opacity = cover; // dry: 0 = old ink, 1 = just stamped
  const pose = () => {
    const go = ease(0.08, 0.52, t) - ease(0.84, 1.3, t), up = ease(0, 0.3, t) * (1 - ease(0.44, 0.62, t)), up2 = ease(0.72, 0.96, t) * (1 - ease(1.1, TIME, t));
    const down = t < 0.72 ? ease(0.3, 0.44, t) : 1 - ease(0.96, 1.1, t), floor = REST[1] + (MARK[1] - REST[1]) * down, dip = ease(0.6, 0.66, t) * (1 - ease(0.68, 0.76, t));
    pivot.position.set(REST[0] + (MARK[0] - REST[0]) * go, floor + (HOVER - floor) * Math.max(up, up2) - 0.03 * dip, REST[2] + (MARK[2] - REST[2]) * go);
    const v = (ease(0.08, 0.3, t) - ease(0.3, 0.52, t)) - (ease(0.84, 1.07, t) - ease(1.07, 1.3, t)); pivot.rotation.set(0, (REST[3] + (MARK[3] - REST[3]) * go) * turn, 0); pivot.rotateZ(0.12 * v); // the hand leads, the foot follows
  };
  return {
    root, footprint: [7.2, 5.4], angle: 0, parts: { stamp: pivot, mark, letters: body as Mesh },
    dusk(k) { tint(wet.color, k); wet.roughness = mix(0.7, 1, k); cover = mix(...COVER, k); wet.opacity = cover + (1 - cover) * dry; },
    say: (w) => [() => { const next = ink(w.stamp); stamped = next; return renew(wet.map!, next.mask); }, () => renew(letter, page(stamped.mark, w.letter))],
    update(dt, { hot }) {
      if (hot && !was && t >= TIME) t = 0; was = hot;
      const moving = t < TIME; if (moving) { t = Math.min(TIME, t + dt); if (t > 0.62 && t < 1) dry = 1; pose(); } else if (!hot && dry > 0) dry = Math.max(0, dry - dt / 8);
      wet.opacity = cover + (1 - cover) * dry; return moving;
    },
  };
};
export default make;
