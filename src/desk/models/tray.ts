import { BufferAttribute, BufferGeometry, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector2, Vector3, Float32BufferAttribute, NoColorSpace, RepeatWrapping, ShaderChunk } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import url from "./tray.glb?url";
import { drawing, load, type Make, type Model } from "./kit";
import { night } from "../night";

export interface Tray extends Model { leds: MeshStandardMaterial[]; hubLed: MeshStandardMaterial; /** Contact shade of the hub, which stands apart from the tray. */ hubFootprint: { size: [number, number]; at: [number, number]; angle: number } }
// Same numbers as build.py.
const NAMES = ["git", "db", "docs", "web", "mail", "logs", "auth", "ci", "files", "maps", "chat", "cal"], X0 = -4.14, Z0 = -2.947, PX = 2.76, PZ = 2.947, FOAM = 0.34;
const HUB = { x: -0.5, z: 7.4, a: (-4 * Math.PI) / 180, board: 0.24 }, HUBCHIP = { x: -1.1, z: 0.14, s: 0.62 }, LABEL = { x: 3.025, z: 4.8175, w: 1.81, h: 0.2, dz: 0.345, dy: -0.395 };
const MONO = '"JetBrains Mono Variable"', AMBER = "#ff8a2e", SILK = "#e9eef3";

// Laser marking: 13 windows of 1.44 units, white on black (the shader turns it into scorched epoxy).
const CELL = 320, COLS = 4, ROWS = 4, SPAN = 1.44, U = CELL / SPAN;
const marks = () => drawing(CELL * COLS, CELL * ROWS, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, CELL * COLS, CELL * ROWS); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  [...NAMES, "hub"].forEach((s, i) => { g.save(); g.translate((i % COLS + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL);
    const hub = i === 12; g.font = `600 ${0.135 * U}px ${MONO}`; g.letterSpacing = "1px"; g.fillText(hub ? "LAZY-00" : `MCP-${String(i + 1).padStart(2, "0")}`, 0.02 * U, -0.45 * U);
    g.font = `750 ${0.45 * U}px ${MONO}`; g.letterSpacing = "0px"; g.fillText(s, 0, 0.06 * U);
    g.font = `500 ${0.115 * U}px ${MONO}`; g.letterSpacing = "1px"; g.fillText(`2651 NH${String.fromCharCode(65 + (i * 7) % 23)}${(i * 37) % 90 + 10}`, 0, 0.32 * U); g.restore(); });
});

// Hub board and paper label share one drawing: board on top, label below.
const S = 340, BW = 2.1, BZ0 = -0.92, BZ1 = 1.08, CW = 1440, BH = Math.round((BZ1 - BZ0) * S), LH = 156, CH = BH + LH + 8;
const art = (metal: boolean) => drawing(CW, CH, (g) => {
  // colour, or (metal) roughness in green and metalness in blue
  const mask = metal ? "rgb(0,138,0)" : "#1d3350", trace = metal ? "rgb(0,122,0)" : "#294768", pad = metal ? "rgb(0,82,240)" : "#d3a376", silk = metal ? "rgb(0,170,0)" : SILK, hole = metal ? "rgb(0,200,0)" : "#0b121b";
  g.fillStyle = mask; g.fillRect(0, 0, CW, BH); g.save(); g.scale(S, S); g.translate(BW, -BZ0); g.lineCap = g.lineJoin = "round";
  const line = (w: number, ...p: number[]) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }, box = (x: number, z: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x - w / 2, z - h / 2, w, h); };
  g.strokeStyle = trace; const vias: [number, number][] = [];
  // bus from the ribbon header to the chip, and from the chip to the card edge
  for (let i = 0; i < 6; i++) { const o = i * 0.062; line(0.026, -0.28 + i * 0.13, -0.6, -0.28 + i * 0.13, -0.5 + o, -0.38 - o * 0.2, -0.3 + o * 0.9 - 0.1); }
  for (let i = 0; i < 8; i++) { const x = -1.1 + (i - 3.5) * 0.1116; line(0.026, x, 0.72, x, 0.8 + (7 - i) * 0.012); }
  for (let i = 0; i < 11; i++) { const x = -0.21 + i * 0.184; line(0.034, x, 0.92, x, 0.74 - (i % 3) * 0.02); if (i % 2) vias.push([x, 0.72 - (i % 3) * 0.02]); }
  line(0.05, -1.75, 0.5, -1.86, 0.4, -1.86, -0.3, -1.7, -0.46, -1.7, -0.72); line(0.05, 1.85, 0.4, 1.85, -0.2, 1.62, -0.42, 1.48, -0.42); vias.push([-1.86, 0.1], [1.85, 0.05], [-0.02, -0.12], [-0.02, 0.62], [-0.5, 0.72]);
  // copper: chip lands, passives, header, mounting rings, card edge
  for (let s = 0; s < 4; s++) for (let i = 0; i < 8; i++) { g.save(); g.translate(-1.1, 0.14); g.rotate((s * Math.PI) / 2); box((i - 3.5) * 0.1116, 0.635, 0.066, 0.11, pad); g.restore(); }
  for (const x of [-1.66, -1.44, -1.23, -1.01]) box(x, -0.72, 0.13, 0.19, pad); for (const z of [0.02, 0.22, 0.35, 0.55]) box(-0.22, z, 0.17, 0.11, pad); for (const z of [-0.76, -0.44]) box(1.48, z, 0.29, 0.14, pad); for (const z of [-0.45, -0.09]) box(-0.22, z, 0.13, 0.08, pad);
  for (const x of [-1, 1]) for (const z of [-1, 1]) dot(x * 1.92, z * 0.74, 0.155, pad);
  for (let i = 0; i < 11; i++) { const x = -0.21 + i * 0.184; g.fillStyle = pad; g.beginPath(); g.roundRect(x - 0.062, 0.79, 0.124, 0.32, 0.03); g.fill(); }
  for (const [x, z] of vias) { dot(x, z, 0.042, pad); dot(x, z, 0.02, hole); }
  // silkscreen
  g.fillStyle = silk; g.strokeStyle = silk; g.textAlign = "left"; g.textBaseline = "alphabetic"; const text = (s: string, x: number, z: number, px: number, w = 600) => { g.save(); g.translate(x, z); g.scale(0.01, 0.01); g.font = `${w} ${px * 100}px ${MONO}`; g.fillText(s, 0, 0); g.restore(); };
  text("mcp-lazy", 0.03, 0.17, 0.36, 750); g.fillStyle = silk; text("C1", -1.36, -0.79, 0.09); text("C2", -0.93, -0.79, 0.09); text("C3", 1.25, -0.24, 0.09); 
  g.lineWidth = 0.014; g.strokeRect(-0.5, -0.9, 1.7, 0.46); dot(-1.78, -0.46, 0.028, silk); g.restore();
  // paper label
  const y = BH + 8; g.fillStyle = metal ? "rgb(0,225,0)" : "#f3eee2"; g.fillRect(0, y - 8, CW, LH + 8); if (metal) return; g.fillStyle = "#1d232c"; g.textBaseline = "middle"; g.textAlign = "left"; g.font = `750 104px ${MONO}`; g.fillText("MCP 01–12", 46, y + LH / 2 + 3);
  g.fillStyle = "#c0621a"; g.fillRect(700, y + 30, 6, LH - 60); g.fillStyle = "#1d232c"; g.font = `600 44px ${MONO}`; g.fillText("12 SERVERS", 744, y + 53); g.fillStyle = "#5b6470"; g.fillText("ESD · 26-51", 744, y + 107);
  g.fillStyle = "#1d232c"; let x = 1090; for (let i = 0; x < 1392; i++) { const w = [4, 9, 4, 14, 6, 4, 11][(i * i + 3 * i) % 7]; g.fillRect(x, y + 32, w, LH - 64); x += w + [6, 4, 10, 5][(i * 3) % 4]; }
});

/** Moulding grain: a small tile of normals, finer than what the baked maps could carry. */
const grain = () => { const n = 128, h = new Float32Array(n * n); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [cell, k] of [[4, 1], [2, 0.7]]) { const m = n / cell, v = Array.from({ length: m * m }, rnd), f = (x: number) => x * x * (3 - 2 * x); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / cell), j = Math.floor(y / cell), a = f(x / cell - i), b = f(y / cell - j), g = (p: number, q: number) => v[((j + q) % m) * m + ((i + p) % m)]; h[y * n + x] += k * ((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b); } }
  const t = drawing(n, n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = (a: number, b: number) => h[((y + b + n) % n) * n + ((x + a + n) % n)]; im.data.set([128 + 110 * (d(-1, 0) - d(1, 0)), 128 + 110 * (d(0, -1) - d(0, 1)), 255, 255], (y * n + x) * 4); } g.putImageData(im, 0, 0); });
  t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; return t; };
const LINE = "vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;", grained = (repeat: number, amount: number) => ShaderChunk.normal_fragment_maps.replace(LINE, `${LINE}\n mapN.xy += (texture2D(uGrain, vNormalMapUv * ${repeat.toFixed(1)}).xy - 0.502) * ${amount.toFixed(3)} * (1.0 - metalnessFactor);`);

/** Rolls highlights off without losing their hue: under the lamp copper stays copper and tin stays tin. */
const held = (limit: string, more = "") => `#include <aomap_fragment>\n { float lim = ${limit}, d = dot(reflectedLight.directSpecular, vec3(0.3, 0.6, 0.1)), i = dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1)); reflectedLight.directSpecular *= lim / (lim + d); reflectedLight.indirectSpecular *= lim / (lim + i); ${more} }`;

/** Light pipe: the light sits deep, brighter along its core; when off it is smoked amber. */
const pipe = () => { const m = new MeshStandardMaterial({ color: "#4a2a16", emissive: AMBER, emissiveIntensity: 0, roughness: 0.22 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.35, 1.0, pow(saturate(dot(normal, normalize(vViewPosition))), 1.5));")
    // Asleep it must read as off under any lamp: no sheen, just a dark groove.
    .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n{ float awake = smoothstep(0.0, 0.5, emissive.r); reflectedLight.directSpecular *= awake; reflectedLight.indirectSpecular *= awake; reflectedLight.directDiffuse *= mix(0.3, 1.0, awake); reflectedLight.indirectDiffuse *= mix(0.45, 1.0, awake); }"); }; m.customProgramCacheKey = () => "pipe"; return m; };

/** The file holds one compartment of each kind, one foam pad and one leg; here they are repeated into a single geometry. */
const placed = (o: Mesh, m = new Matrix4()) => {
  const g = new BufferGeometry(), full = m.clone().multiply(o.matrixWorld);
  for (const [k, n] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const a = o.geometry.getAttribute(k), out = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { out[n * i] = a.getX(i); out[n * i + 1] = a.getY(i); if (n === 3) out[3 * i + 2] = a.getZ(i); } g.setAttribute(k, new BufferAttribute(out, n)); }
  g.setIndex([...o.geometry.index!.array]); return g.applyMatrix4(full);
};
const at = (x: number, z: number, turn = 0) => new Matrix4().makeRotationY(turn).setPosition(x, 0, z);

const make: Make = async () => {
  const { root, part } = await load(url), body = part("chip"), lens = part("chipLuz"), panel = part("dibujo"), lamp = part("hubLuz"); root.updateMatrixWorld(true);
  const tray = part("bandeja"), walls = [part("pared0"), part("pared1"), part("pared1"), part("pared3")], pad = part("espuma"), leg = part("pata"), cells = NAMES.map((_, i) => [X0 + (i % 4) * PX, Z0 + Math.floor(i / 4) * PZ] as const);
  const whole = new Mesh(mergeGeometries([placed(tray), ...cells.flatMap(([x, z], i) => [placed(walls[i % 4], at(x, z)), placed(pad, at(x, z, ((i * 5) % 2) * Math.PI))])]), tray.material); whole.castShadow = whole.receiveShadow = true;
  const qfp = mergeGeometries([placed(body), ...Array.from({ length: 32 }, (_, i) => placed(leg, new Matrix4().makeRotationY(((i >> 3) * Math.PI) / 2).multiply(at(0, 0.63 - 0.18 * (i & 7)))))]);
  for (const o of [tray, ...walls, pad, leg, body, lens]) o.removeFromParent(); root.add(whole);
  if (!ShaderChunk.normal_fragment_maps.includes(LINE)) console.error("tray: three changed normal_fragment_maps, the grain is gone");
  const noise = { value: grain() }, text = marks(), base = body.material as MeshStandardMaterial; text.colorSpace = NoColorSpace; text.flipY = false;
  const plastic = whole.material as MeshStandardMaterial; plastic.onBeforeCompile = (s) => { s.uniforms.uGrain = noise; s.uniforms.uNight = night; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uGrain; uniform float uNight;").replace("#include <normal_fragment_maps>", grained(50, 0.26))
    // By lamp light the navy plastic would sink to black in the wells and turn brown on top: it gets its own blue back.
    .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n float navy = smoothstep(0.4, 0.62, 1.0 - diffuseColor.r / max(diffuseColor.b, 1e-4)) * (1.0 - metalnessFactor); vec3 dye = diffuseColor.rgb; diffuseColor.rgb *= 1.0 + navy * 0.9 * uNight;`)
    .replace("#include <aomap_fragment>", held("0.9", "reflectedLight.directSpecular *= mix(vec3(1.0), vec3(0.3, 0.42, 0.62), navy * uNight); reflectedLight.indirectDiffuse += dye * navy * 0.14 * uNight;")); };
  plastic.customProgramCacheKey = () => "tray";
  /** One body and one lens, with a window of the marking and the light it throws on its own epoxy. */
  const chip = (cell: number, led: MeshStandardMaterial) => {
    const g = new Group(), m = base.clone(), b = new Mesh(qfp, m), l = new Mesh(lens.geometry, led); l.applyMatrix4(lens.matrixWorld); b.castShadow = b.receiveShadow = l.receiveShadow = true; g.add(b, l);
    const u = { uGrain: noise, uText: { value: text }, uAt: { value: new Vector2((cell % COLS + 0.5) / COLS, (Math.floor(cell / COLS) + 0.5) / ROWS) }, uLight: { get value() { return led.emissiveIntensity; } }, uAmber: { value: new Color(AMBER) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vChip;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvChip = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uText; uniform sampler2D uGrain; uniform vec2 uAt; uniform float uLight; uniform vec3 uAmber; varying vec3 vChip; float etch;")
        .replace("#include <map_fragment>", `#include <map_fragment>
  vec2 q = vChip.xz / ${SPAN.toFixed(3)}; etch = texture2D(uText, uAt + clamp(q, -0.49, 0.49) / vec2(${COLS}.0, ${ROWS}.0)).r * step(0.39, vChip.y) * step(max(abs(q.x), abs(q.y)), 0.49);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.64, 0.65), etch * 0.92);`)
        .replace("#include <normal_fragment_maps>", grained(12, 0.5))
        .replace("#include <aomap_fragment>", held("1.1"))
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, etch);")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  { vec2 d = vec2(max(abs(vChip.x) - 0.45, 0.0), vChip.z - 0.53); float r = max(length(d) - 0.055, 0.0); totalEmissiveRadiance += uAmber * uLight * 0.1 * exp(-r * 11.0) * smoothstep(0.2, 0.4, vChip.y); }`);
    };
    m.customProgramCacheKey = () => "chip"; return g;
  };
  const leds = NAMES.map(pipe), parts: Record<string, Object3D> = {};
  NAMES.forEach((_, i) => { const p = new Object3D(), c = chip(i, leds[i]); c.position.y = FOAM - 0.02; p.add(c); p.position.set(X0 + (i % 4) * PX, 0.02, Z0 + Math.floor(i / 4) * PZ); root.add(p); parts[`chip${i}`] = p; });
  const hubLed = pipe(); hubLed.emissiveIntensity = 1.6; lamp.material = hubLed; lamp.castShadow = false;
  const hub = new Group(); hub.position.set(HUB.x, HUB.board, HUB.z); hub.rotation.y = HUB.a; root.add(hub); const brain = chip(12, hubLed); brain.position.set(HUBCHIP.x, 0, HUBCHIP.z); brain.scale.setScalar(HUBCHIP.s); hub.add(brain);

  // Board and label: UVs from the position.
  const p = panel.geometry.getAttribute("position"), uv = new Float32Array(p.count * 2), v = new Vector3(), w = new Vector3(), sl = Math.hypot(LABEL.dz, LABEL.dy); hub.updateMatrixWorld(true); const inv = hub.matrixWorld.clone().invert();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(panel.matrixWorld); const board = v.z > 5.6; w.copy(v).applyMatrix4(inv);
    uv[2 * i] = board ? ((w.x + BW) * S) / CW : 0.5 + (v.x - LABEL.x) / LABEL.w / 2; const k = ((v.z - LABEL.z) * sl) / LABEL.dz / LABEL.h; uv[2 * i + 1] = board ? ((w.z - BZ0) * S) / CH : (BH + 8 + (0.5 + k / 2) * LH) / CH; }
  panel.geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2)); const map = art(false), orm = art(true); map.flipY = orm.flipY = false; orm.colorSpace = NoColorSpace; const board = new MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }); board.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <aomap_fragment>", held("mix(0.06, 0.46, metalnessFactor)")); }; board.customProgramCacheKey = () => "board"; panel.material = board; panel.castShadow = false;

  // A state to look at until the page drives it: three servers awake, one of them (back row) in use.
  [0, 1, 2].forEach((i) => { leds[i].emissiveIntensity = 1.9; parts[`chip${i}`].position.y = i === 2 ? 1.7 : 0.25; });
  const model: Tray = { root, footprint: [11.6, 9.4], angle: 0.16, parts, leds, hubLed, hubFootprint: { size: [4.4, 2.2], at: [HUB.x, HUB.z], angle: HUB.a } };
  return model;
};
export default make;
