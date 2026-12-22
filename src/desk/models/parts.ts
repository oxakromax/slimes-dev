import { BufferAttribute, BufferGeometry, Color, FrontSide, Group, Matrix4, Mesh, MeshStandardMaterial, NoColorSpace, Quaternion, Vector3, type CanvasTexture } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import url from "./parts.glb?url";
import { fade, mix, night } from "../night";
import { drawing, load } from "./kit";

// The GLB holds a kit (one lead, one drum, one capacitor...). Here it is repeated into nine components: one mesh and one draw call each, one shared material.
const MONO = '"JetBrains Mono Variable", monospace', CELL = 512, COLS = 4, ROWS = 3;

/* ---------- engraving: red = laser mark on epoxy, green = dark engraving on metal, blue = orange inlay ---------- */
type Draw = (g: CanvasRenderingContext2D) => void;
/** One square cell per part; `size` units wide, drawn in units from its centre (x right, y towards the reader). */
const cell = (g: CanvasRenderingContext2D, i: number, size: number, draw: Draw) => { const k = CELL / size; g.save(); g.beginPath(); g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); g.clip(); g.translate(((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL); g.scale(k, k); draw(g); g.restore(); };
const say = (g: CanvasRenderingContext2D, s: string, x: number, y: number, h: number, w = 600, space = 0, align: CanvasTextAlign = "center") => { g.save(); g.translate(x, y); g.scale(h / 100, h / 100); g.font = `${w} 100px ${MONO}`; g.letterSpacing = `${space * 100}px`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, align === "center" ? space * 50 : 0, 0); g.restore(); };
/** The little square code that every factory prints on its chips. */
const code = (g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) => { const n = 12, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { seed = (seed * 16807) % 2147483647; if (i === 0 || j === n - 1 || (j === 0 && i % 2 === 0) || (i === n - 1 && j % 2) || (i && j && i < n - 1 && j < n - 1 && seed % 100 < 48)) g.fillRect(x + i * q, y + j * q, q * 1.02, q * 1.02); } };
const R = "#f00", G = "#0f0", B = "#00f";
const LABELS: [number, Draw][] = [
  [1.5, (g) => { g.fillStyle = R; say(g, "WEB", 0, -0.02, 0.5, 700, 0.03); g.fillStyle = "#b00"; say(g, "EDGE 443 TLS", 0, 0.38, 0.105, 600, 0.04); code(g, 0.4, -0.58, 0.17, 77); }],
  [1.1, (g) => { g.fillStyle = G; say(g, "AUTH", 0, 0.205, 0.255, 750, 0.03); say(g, "OIDC MFA", 0, 0.378, 0.072, 700, 0.08); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(s * (0.24 + i * 0.062), -0.2 + j * 0.062, 0.018, 0, 7); g.fill(); } }],
  ...["1", "2"].map((n, i) => [1.9, (g: CanvasRenderingContext2D) => { g.fillStyle = R; say(g, "API " + n, 0, -0.02, 0.5, 700); g.fillStyle = "#b00"; say(g, "SD-4410-" + n, -0.68, 0.5, 0.125, 600, 0.03, "left"); say(g, "REST  2651", -0.68, 0.67, 0.095, 500, 0.03, "left"); code(g, 0.44, 0.47, 0.24, 31 + i * 1000); }] as [number, Draw]),
  [1.6, (g) => { for (let i = 0; i < 3; i++) { g.save(); g.translate((i - 1) * 0.53, 0.03); g.rotate(-Math.PI / 2); g.fillStyle = R; say(g, "CACHE", 0.02, -0.05, 0.22, 700, 0.02); g.fillStyle = "#b00"; say(g, "BANK " + i, 0.02, 0.095, 0.07, 600, 0.06); g.restore(); } }],
  [1.9, (g) => { for (let i = 0; i < 5; i++) { g.save(); g.translate((i - 2) * 0.36, 0); g.fillStyle = R; g.fillRect(-0.14, -0.235, 0.28, 0.075); say(g, "0" + (i + 1), 0, 0.045, 0.155, 700); g.restore(); } }],
  [1.1, (g) => { g.fillStyle = R; say(g, "JOBS", 0, 0, 0.33, 700); g.fillStyle = "#b00"; say(g, "CRON * * * *", 0, 0.27, 0.078, 600, 0.03); }],
  ...["DB", "DB·R"].map((n, i) => [1.4, (g: CanvasRenderingContext2D) => { g.fillStyle = R; say(g, n, 0, 0.0, i ? 0.36 : 0.46, 700, 0.02); g.fillStyle = "#c00"; say(g, i ? "REPLICA" : "PRIMARY", 0, 0.29, 0.092, 600, 0.1); g.fillStyle = g.strokeStyle = B; g.beginPath(); g.arc(0, -0.38, i ? 0.045 : 0.055, 0, 7); g.lineWidth = 0.022; if (i) { g.strokeStyle = R; g.stroke(); } else g.fill(); }] as [number, Draw]),
  [0.62, (g) => { g.fillStyle = G; say(g, "16.000", 0, 0, 0.135, 700, 0.02); }],
];
const engraving = () => { const t = drawing(CELL * COLS, CELL * ROWS, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, CELL * COLS, CELL * ROWS); LABELS.forEach(([s, d], i) => cell(g, i, s, d)); }); t.colorSpace = NoColorSpace; return t; };

const LID_DAY = "#4a8bc2", LID = (() => { const a = new Color(LID_DAY), b = new Color("#34719f"); return `vec3(${[b.r / a.r, b.g / a.g, b.b / a.b].map((n) => n.toFixed(4)).join()})`; })();

/* ---------- material: the baked atlas + what must stay sharp from close ---------- */
function finish(m: MeshStandardMaterial, marks: CanvasTexture) {
  m.vertexColors = true; m.side = FrontSide; m.onBeforeCompile = (s) => {
    s.uniforms.uMarks = { value: marks }; s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aMark; varying vec3 vMark, vAt; varying mat3 vTo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMark = aMark; vAt = position; vTo = normalMatrix;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform sampler2D uMarks; uniform float uNight; varying vec3 vMark, vAt; varying mat3 vTo;
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z) - .5; }
`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{
  float px = length(fwidth(vAt)); vec3 mk = texture2D(uMarks, vMark.xy).rgb;
  // At night the solder of the leads is duller and the blue of the lids deeper.
  diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.), vec3(.72), step(-.4, vMark.z) * step(vMark.z, -.1)) * mix(vec3(1.), ${LID}, step(.5, vMark.z) * step(.001, vMark.x)), uNight);
  if (metalnessFactor < .24) { // moulded epoxy: fine matte grain, in two sizes
    float f = 74., k = smoothstep(.8, .25, px * f), k2 = smoothstep(.8, .25, px * 190.); vec3 q = vAt * f, q2 = vAt * 190., g = vec3(n3(q), n3(q + 19.7), n3(q + 47.1)) * .6 + vec3(n3(q2), n3(q2 + 11.3), n3(q2 + 31.9)) * .9 * k2;
    normal = normalize(normal + vTo * g * .42 * k * (1. - mk.r)); diffuseColor.rgb *= 1. + g.x * .5 * k;
  } else if (vMark.z > .5) { // turned on a lathe
    float r = length(vAt.xz), w = r + vAt.y * .8, k = sin(w * 520.) * smoothstep(.5, .15, px * 83.) * .5 + n3(vec3(w * 190., atan(vAt.z, vAt.x) * 1.5, 3.)) * smoothstep(.8, .2, px * 190.) * 1.3;
    vec3 o = normalize(vTo * vec3(vAt.x, 0., vAt.z) + 1e-5); float fan = pow(abs(dot(normalize(o.xy + 1e-5), vec2(.45, .893))), 3.) * smoothstep(.02, .2, r);
    float side = 1. - smoothstep(.3, .6, abs(normalize(vNormal * vTo).y)), y = vMark.z - 1., t = atan(vAt.z, vAt.x) * 72. / 6.2831853 + 72.5, five = step(mod(floor(t), 6.), .5), aa = fwidth(vAt.y) + 1e-5, ta = min(length(fwidth(vAt.xz)) * 14.3, .5);
    float tick = side * (1. - smoothstep(.08 - ta * .5, .08 + ta * .5, abs(fract(t) - .5))) * smoothstep(.05 - aa, .05 + aa, y) * (1. - smoothstep(.09 + five * .045 - aa, .09 + five * .045 + aa, y)); // index marks round the waist
    diffuseColor.rgb *= 1. - .85 * tick; roughnessFactor += .25 * tick; k *= 1. - tick;
    k += side * (1. - tick) * sin(vAt.y * 400.) * smoothstep(.55, .2, px * 64.) * .9; // coarser cut on the wall
    normal = normalize(normal + mix(o, vTo * vec3(0., 1., 0.), side) * k * mix(.05, .12, side)); roughnessFactor = clamp(roughnessFactor + k * .08, .12, 1.); diffuseColor.rgb *= (1. + k * .12) * mix(.86, 1.22, fan * step(.9, abs(normalize(vNormal * vTo).y)));
  }
  else if (vMark.z < -.5) { // sheet steel, brushed across
    float k = (n3(vec3(vAt.x * 5., vAt.y * 60., vAt.z * 170.)) + n3(vec3(vAt.x * 11., vAt.y * 60., vAt.z * 330.)) * .7) * smoothstep(.9, .3, px * 170.);
    normal = normalize(normal + vTo * vec3(0., 0., 1.) * k * .16); roughnessFactor = clamp(roughnessFactor + k * .12, .1, 1.); diffuseColor.rgb *= 1. + k * .22;
  }
  float a = max(mk.r, max(mk.g, mk.b));
  if (a > .01) { // engraving: frosted where the laser burnt the resin, dark on metal
    vec3 c = (vec3(.5, .54, .58) * (1. + .5 * uNight * step(.5, vMark.z)) * mk.r + vec3(.018, .024, .034) * mk.g + vec3(.807, .168, .005) * mk.b) / max(mk.r + mk.g + mk.b, .001);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, smoothstep(0., .55, a)); roughnessFactor = mix(roughnessFactor, mk.b > .5 ? .35 : .82, a); metalnessFactor *= 1. - smoothstep(.4, 1., a);
  }
}`).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
if (uNight > 0.) { // the lamp's reflection has a ceiling: metal keeps its shape, the blue lids keep their colour and their names
  float lid = step(.5, vMark.z) * step(.001, vMark.x), top = lid * smoothstep(.6, .95, (normalize(vNormal) * vTo).y); vec3 sp = reflectedLight.directSpecular;
  reflectedLight.directSpecular = mix(sp, sp * mix(1., .22, top) / (1. + max(sp.r, max(sp.g, sp.b)) * mix(mix(.55, 1.6, 1. - step(.5, abs(vMark.z))), 1.5, top)), uNight); reflectedLight.indirectSpecular *= mix(1., .55, top * uNight);
}`);
  };
  m.customProgramCacheKey = () => "componentes"; return m;
}

/* ---------- assembly ---------- */
interface Put { p?: [number, number, number]; r?: number; s?: [number, number, number]; tint?: string; mark?: [cell: number, x?: number, z?: number]; lathe?: boolean; brushed?: boolean; lead?: boolean }
/** Plain float copy of a packed part: meshopt stores small integers plus a matrix. */
function plain(m: Mesh) {
  const g = m.geometry as BufferGeometry, out = new BufferGeometry(), n = g.getAttribute("position").count; m.updateWorldMatrix(true, false);
  for (const [k, c] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const a = g.getAttribute(k), v = new Float32Array(n * c); for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) v[i * c + j] = a ? a.getComponent(i, j) : 0; out.setAttribute(k, new BufferAttribute(v, c)); }
  out.setIndex(Array.from(g.index!.array)); out.applyMatrix4(m.matrixWorld); return out;
}
const Y = new Vector3(0, 1, 0);
export async function makeParts(): Promise<{ groups: Group[]; dusk(k: number): void }> {
  const [{ root }] = await Promise.all([load(url), document.fonts.load(`700 20px ${MONO}`), document.fonts.load(`500 20px ${MONO}`)]);
  const kit: Record<string, BufferGeometry> = {}; let atlas!: MeshStandardMaterial;
  root.updateMatrixWorld(true); root.traverse((o) => { if (o instanceof Mesh) { kit[o.name] = plain(o); atlas = o.material as MeshStandardMaterial; } });
  const material = finish(atlas, engraving()), dim = fade("#ffffff", "#dfe3ea");
  let bits: BufferGeometry[] = [];
  const put = (name: string, { p = [0, 0, 0], r = 0, s = [1, 1, 1], tint = "#ffffff", mark, lathe, brushed, lead }: Put = {}) => {
    const g = kit[name].clone().applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromAxisAngle(Y, r), new Vector3(...s))), at = g.getAttribute("position"), n = at.count, c = new Color(tint), col = new Float32Array(n * 3), mk = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      c.toArray(col, i * 3); mk[i * 3 + 2] = lathe ? (mark ? 1 : 1 + at.getY(i) - p[1]) : brushed ? -1 : lead ? -0.25 : 0;
      if (mark) { const [k, x = 0, z = 0] = mark, size = LABELS[k][0], e = 0.499, u = Math.max(-e, Math.min(e, (at.getX(i) - x) / size)), v = Math.max(-e, Math.min(e, (at.getZ(i) - z) / size)); mk[i * 3] = ((k % COLS) + 0.5 + u) / COLS; mk[i * 3 + 1] = 1 - (Math.floor(k / COLS) + 0.5 + v) / ROWS; }
    }
    g.setAttribute("color", new BufferAttribute(col, 3)); g.setAttribute("aMark", new BufferAttribute(mk, 3)); bits.push(g);
  };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Leads on the four sides. Hand-soldered: no two joints are exactly alike. */
  const leads = (w: number, n: number, reach: number, pitch = 0.2) => { for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) { const a = (side * Math.PI) / 2, t = (i - (n - 1) / 2) * pitch, v = 0.9 + rnd() * 0.1, q = new Vector3(t, 0, w / 2).applyAxisAngle(Y, a); put(rnd() < 0.5 ? "lead_a" : "lead_b", { lead: true, p: [q.x, 0, q.z], r: a, s: [1, 1, reach * (0.985 + rnd() * 0.03)], tint: new Color(v, v, v * (0.985 + rnd() * 0.015)).getStyle() }); } };
  const done = (name: string) => { const o = new Mesh(mergeGeometries(bits)!, material), g = new Group(); bits = []; o.name = name; o.castShadow = o.receiveShadow = true; g.name = name; g.add(o); return g; };
  const qfp = (name: string, body: string, w: number, n: number, reach: number, mark: number | null) => { put(body, mark === null ? {} : { mark: [mark] }); leads(w, n, reach); return () => done(name); };

  const out: Group[] = [];
  out.push(qfp("WEB", "body_m", 1.5, 7, 0.88, 0)());
  { const end = qfp("AUTH", "body_s", 1.1, 5, 0.78, null); put("shield", { mark: [1], brushed: true }); out.push(end()); }
  out.push(qfp("API 1", "body_l", 1.9, 9, 1, 2)(), qfp("API 2", "body_l", 1.9, 9, 1, 3)());
  for (const x of [-0.53, 0, 0.53]) { put("body_mem", { p: [x, 0, 0], mark: [4] }); for (const s of [0, 1]) for (let i = 0; i < 4; i++) put("lead_m", { p: [x + (i - 1.5) * 0.1, 0, s ? -0.59 : 0.59], r: s * Math.PI }); }
  out.push(done("CACHE"));
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.36; put("cap", { p: [x, 0, 0], tint: i < 3 ? "#4f8fc4" : "#2b333e", mark: [5] }); put("cap_ends", { p: [x, 0, 0] }); }
  out.push(done("QUEUE"));
  { const end = qfp("JOBS", "body_s", 1.1, 5, 0.78, 6); put("crystal", { p: [0.62, 0, -1.12], mark: [9, 0.62, -1.12], brushed: true }); out.push(end()); }
  for (const k of [7, 8]) { put("db_base"); for (let i = 0; i < 3; i++) put("drum", { p: [0, 0.206 + i * 0.25, 0], r: i * 2.1, lathe: true, tint: i === 2 ? "#4f8fc4" : "#dfe5ec" }); put("lid", { p: [0, 0.93, 0], lathe: true, tint: LID_DAY, mark: [k] }); out.push(done(k === 7 ? "DB" : "DB·R")); }
  return { groups: out, dusk(k) { dim(material.color, k); material.roughness = mix(1, 1.3, k); } }; // the lamp is a small, strong light: softer metal at night
}

