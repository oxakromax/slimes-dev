import { Color, Float32BufferAttribute, Group, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import url from "./monitor.glb?url";
import { drawing, load, renew, type Make } from "./kit";
import type { Words } from "../words";

// Same numbers as build.py: the frame of the leaning face and its layout.
const TILT = Math.PI / 6, PIVOT = [0, 2.2, 0.1] as const, PZ = -0.5, SX = -0.5, SY = 0.272, SW = 1.75, SH = 1.128, LX = 2, PITCH = SH / 2, KX = 2, KY = -1.3, KS = 0.8, PW = 2.556, PH = 1.731;
const MONO = '"JetBrains Mono Variable"', SANS = '"Inter Variable"', NIGHT = "#0b1420", BLUE = "#7fb2e5", GREEN = "#3dd68c", ORANGE = "#ea6206", PALE = "#dfe8f1", INK = "#1d232c";

// Screen: four rows of 165 px; a fifth strip holds row 3 once it has been attended.
const W = 1024, ROW = 165, H = ROW * 5, BEAT0 = 724, BEAT1 = 984;
const rows: [string, keyof Words["bots"], string, number[]][] = [
  ["BOT 01", "running", BLUE, [0, 0, .1, 0, -.15, 1, -.5, 0, .12, 0, 0, 0, .1, 0, -.15, .85, -.45, 0, .12, 0, 0, 0, .1, 0, -.15, 1, -.5, 0, .12, 0, 0]],
  ["BOT 02", "queued", "#8295aa", []],
  ["BOT 03", "attention", ORANGE, [0, 0, .1, 0, -.15, 1, -.5, 0, .1, 0, 0, .9, -.8, .5, -.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["BOT 04", "done", GREEN, []],
  ["BOT 03", "done", GREEN, []],
];
const dashboard = (states: Words["bots"]) => drawing(W, H, (g) => {
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); g.textBaseline = "middle"; g.lineJoin = g.lineCap = "round";
  rows.forEach(([bot, state, c, beat], i) => {
    const y = i * ROW, m = y + ROW / 2, alarm = i === 2 || i === 4;
    if (alarm) { g.fillStyle = c; g.beginPath(); g.roundRect(14, y + 8, W - 28, ROW - 16, 20); g.fill(); }
    else if (i === 1) { g.fillStyle = "#1c2a3b"; g.fillRect(44, y, W - 88, 3); }
    g.fillStyle = alarm ? "#140a02" : PALE; g.font = `${alarm ? 800 : 700} 71px ${MONO}`; g.fillText(bot, 44, m + 4);
    g.fillStyle = alarm ? "#140a02" : c; g.font = `${alarm ? 750 : 620} 76px ${SANS}`; g.fillText(states[state], 336, m + 2);
    g.strokeStyle = g.fillStyle; g.lineWidth = 8;
    if (beat.length) { g.beginPath(); beat.forEach((v, k) => g.lineTo(BEAT0 + (k / (beat.length - 1)) * (BEAT1 - BEAT0), m - v * 46)); g.stroke(); }
    else if (i === 1) for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(BEAT0 + 16 + k * 39, m, 7, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(BEAT0, m); g.lineTo(BEAT1 - 74, m); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(BEAT1 - 52, m + 2); g.lineTo(BEAT1 - 34, m + 20); g.lineTo(BEAT1, m - 20); g.stroke(); }
  });
});

// Front panel: brushed aluminium with engraved and inked marks. 200 px per unit.
const PX = 200, CW = 1024, CH = Math.round(PH * 2 * PX);
const plate = (bright: string) => drawing(CW, CH, (g) => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#c6ced6"; g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(40,55,72,.07)"; g.fillRect(rnd() * CW * 1.3 - CW * 0.3, rnd() * CH, 120 + rnd() * 500, 1); }
  g.translate(CW / 2, CH / 2); const u = (v: number) => v * PX;
  // shade under what stands on the panel, and along the rim
  const soft = (f: () => void, blur: number, a: number) => { g.save(); g.shadowColor = `rgba(8,14,22,${a})`; g.shadowBlur = blur; g.fillStyle = "#39424d"; f(); g.restore(); };
  soft(() => { g.beginPath(); g.roundRect(u(SX - SW - 0.2), u(-SY - SH - 0.2), u(2 * SW + 0.4), u(2 * SH + 0.4), 20); g.fill(); }, 26, 0.8);
  for (let i = 0; i < 4; i++) soft(() => { g.beginPath(); g.arc(u(LX), u(-SY - (1.5 - i) * PITCH), u(0.25), 0, 7); g.fill(); }, 14, 0.7);
  soft(() => { g.beginPath(); g.arc(u(KX), u(-KY), u(0.34 * KS), 0, 7); g.fill(); }, 20, 0.8); soft(() => { g.beginPath(); g.roundRect(u(-1.36 - 0.79), u(1.385 - 0.155), u(1.58), u(0.31), u(0.155)); g.fill(); }, 14, 0.7);
  g.save(); g.shadowColor = "rgba(8,14,22,.85)"; g.shadowBlur = 24; g.strokeStyle = "#39424d"; g.lineWidth = 8; g.beginPath(); g.roundRect(-u(PW) - 3, -u(PH) - 3, u(2 * PW) + 6, u(2 * PH) + 6, u(0.42)); g.stroke(); g.restore();
  legends(g, INK, bright);
});
/** At night the legends are lit from behind, like those of a control panel: same drawing, light on black. */
const backlight = (bright: string) => drawing(CW, CH, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, CW, CH); g.translate(CW / 2, CH / 2); legends(g, "#dfe8f1", bright); });
function legends(g: CanvasRenderingContext2D, ink: string, bright: string) {
  const u = (v: number) => v * PX; g.fillStyle = ink; g.strokeStyle = ink; g.textBaseline = "middle"; g.textAlign = "center";
  for (let i = 0; i < 4; i++) { const y = u(-SY - (1.5 - i) * PITCH); g.font = `700 34px ${MONO}`; g.fillText(String(i + 1), u(LX + 0.385), y + 2); g.fillRect(u(SX + SW + 0.235), y - 2.5, u(0.12), 5); }
  for (let k = 0; k <= 8; k++) { const a = ((-135 + k * 33.75) * Math.PI) / 180; g.lineWidth = k % 4 ? 3.5 : 6; g.beginPath(); g.moveTo(u(KX) + Math.sin(a) * u(0.33), u(-KY) - Math.cos(a) * u(0.33)); g.lineTo(u(KX) + Math.sin(a) * u(0.375), u(-KY) - Math.cos(a) * u(0.375)); g.stroke(); }
  g.textAlign = "right"; g.font = `700 25px ${MONO}`; g.letterSpacing = "2px"; g.fillText(bright, u(1.42), u(1.385));
  g.textAlign = "left"; g.fillText("4 ROBOTS", u(-0.42), u(1.385));
}

/** Lathe marks on the caps of the knobs, computed per pixel: sharp at any distance and free of texture. */
function turned(m: MeshStandardMaterial, toRoot: Matrix4, toKnob: Matrix4) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uRoot = { value: toRoot }; s.uniforms.uKnob = { value: toKnob };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uRoot, uKnob; varying vec3 vSide, vKnob; varying mat3 vSideView, vKnobView;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvSide = (uRoot * vec4(position, 1.0)).xyz - vec3(${PIVOT.map((v) => v.toFixed(3)).join()}); vKnob = (uKnob * vec4(position, 1.0)).xyz; vSideView = mat3(modelViewMatrix) * inverse(mat3(uRoot)); vKnobView = mat3(modelViewMatrix) * inverse(mat3(uKnob));`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSide, vKnob; varying mat3 vSideView, vKnobView;").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
if (metalnessFactor > 0.5) {
  bool knob = vKnob.z > 0.34 && length(vKnob.xy) < 0.236, side = abs(vSide.x) > 3.1 && length(vSide.yz) < 0.236;
  if (knob || side) {
    float r = knob ? length(vKnob.xy) : length(vSide.yz); vec3 away = normalize((knob ? vKnobView * vec3(vKnob.xy, 0.0) : vSideView * vec3(0.0, vSide.yz)) + 1e-5);
    float k = (sin(r * 470.0) * 0.6 + sin(r * 291.0 + 1.3) * 0.4) * smoothstep(1.6, 0.5, fwidth(r) * 470.0), fan = pow(abs(dot(normalize(away.xy + 1e-5), vec2(0.5, 0.866))), 4.0) * smoothstep(0.01, 0.08, r);
    normal = normalize(normal + away * k * 0.04); roughnessFactor = clamp(roughnessFactor + k * 0.05, 0.12, 1.0); diffuseColor.rgb *= (1.0 + k * 0.07) * mix(0.8, 1.22, fan);
  }
}`); };
  m.customProgramCacheKey = () => "monitor-turned";
}

const make: Make = async (words) => {
  const { root, part } = await load(url), panel = part("panel"), screen = part("pantalla"), lamps = part("lamparas");
  const face = new Group(); face.position.set(PIVOT[0], PIVOT[1], PIVOT[2]); face.rotation.x = -TILT; const mid = new Group(); mid.position.z = -PZ; face.add(mid); root.add(face); root.updateMatrixWorld(true);
  const inv = mid.matrixWorld.clone().invert(), v = new Vector3();
  /** UVs and other attributes come from the position on the face. */
  const each = (o: typeof panel, name: string, n: number, f: (p: Vector3) => number[]) => { const p = o.geometry.getAttribute("position"), out: number[] = []; for (let i = 0; i < p.count; i++) out.push(...f(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv))); o.geometry.setAttribute(name, new Float32BufferAttribute(out, n)); };
  each(panel, "uv", 2, (p) => [0.5 + (p.x * PX) / CW, 0.5 - (p.y * PX) / CH]); each(screen, "uv", 2, (p) => [0.5 + (p.x - SX) / SW / 2, 0.5 - (p.y - SY) / SH / 2]);
  each(lamps, "aRow", 1, (p) => [Math.max(0, Math.min(3, Math.round(1.5 - (p.y - SY) / PITCH)))]);

  const body = part("cuerpo"); turned(body.material as MeshStandardMaterial, body.matrixWorld.clone(), new Matrix4().makeScale(1 / KS, 1 / KS, 1 / KS).multiply(new Matrix4().makeTranslation(-KX, -KY, 0)).multiply(inv).multiply(body.matrixWorld));

  const lin = (c: string) => new Color(c), glow = [lin("#2f7fd0"), lin("#5b7088"), lin("#e8630a"), lin("#17b765")], power = [1, 0.22, 1, 0.8], ok = glow[3].clone(), alert = glow[2].clone();
  const u = { uTime: { value: 0 }, uFix: { value: 0 }, uGlow: { value: glow }, uPower: { value: power } };
  const map = dashboard(words.bots); map.flipY = false;
  const lcd = new MeshStandardMaterial({ color: "#05080c", emissive: "#ffffff", emissiveMap: map, roughness: 0.24, envMapIntensity: 0.6 });
  lcd.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uTime, uFix;").replace("#include <emissivemap_fragment>", `
{ vec2 q = vec2(vEmissiveMapUv.x, vEmissiveMapUv.y * 0.8); vec3 c = texture2D(emissiveMap, q).rgb; float row = floor(vEmissiveMapUv.y * 4.0);
  if (row == 2.0) c = mix(c, texture2D(emissiveMap, q + vec2(0.0, 0.4)).rgb, uFix);
  // The trace is rewritten by a pen that travels to the right, as on a heart monitor.
  float x = (q.x - ${(BEAT0 / W).toFixed(4)}) / ${((BEAT1 - BEAT0) / W).toFixed(4)}, age = fract(uTime - x);
  if (row == 0.0 && x > -0.01) c = mix(vec3(0.0033, 0.007, 0.0144), c, smoothstep(1.0, 0.45, age) * 0.9 + 0.1);
  totalEmissiveRadiance = c * 0.92; }`); };
  screen.material = lcd; screen.castShadow = false;

  const metal = plate(words.brightness), lit = backlight(words.brightness); metal.flipY = lit.flipY = false; const alu = new MeshStandardMaterial({ map: metal, metalness: 0.62, roughness: 0.4, emissiveMap: lit, emissive: "#ffffff", emissiveIntensity: 0 });
  alu.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uGlow[4]; uniform float uPower[4];").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= smoothstep(0.03, 0.2, diffuseColor.g);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ float bare = smoothstep(0.03, 0.2, diffuseColor.g); vec2 q = (vMapUv - 0.5) * vec2(${CW}.0, -${CH}.0) / ${PX}.0; for (int i = 0; i < 4; i++) { float r = max(0.0, distance(q, vec2(${LX}.0, ${SY} + (1.5 - float(i)) * ${PITCH})) - 0.25); totalEmissiveRadiance += uGlow[i] * uPower[i] * 0.12 * bare * exp(-r * 11.0); } }`); };
  panel.material = alu; panel.castShadow = false;

  const lens = new MeshStandardMaterial({ color: "#0c0f13", roughness: 0.14 });
  lens.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aRow; varying float vRow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRow = aRow;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uGlow[4]; uniform float uPower[4]; varying float vRow;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nint row = int(vRow + 0.5); diffuseColor.rgb = uGlow[row] * 0.35 + 0.01;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = uGlow[row] * uPower[row] * mix(0.18, 1.25, pow(saturate(dot(normal, normalize(vViewPosition))), 2.0));"); };
  lamps.material = lens; lamps.castShadow = false;

  let since = 0, fixed = false, fix = 0, pulse = 0;
  return {
    root, footprint: [6, 3.8], angle: 0.1, parts: { screen, lamps },
    dusk(k) { alu.emissiveIntensity = 0.5 * k; },
    say: (w) => [() => renew(map, dashboard(w.bots)), () => renew(metal, plate(w.brightness)), () => renew(lit, backlight(w.brightness))],
    update(dt, { hot, open }) {
      // Attended half a second after the reader points at it; it asks again some seconds after they leave.
      since = hot === fixed ? 0 : since + dt; if (since > (hot ? 0.5 : 4)) { fixed = hot; since = 0; }
      fix += ((fixed ? 1 : 0) - fix) * (1 - Math.exp(-dt * 12)); if (Math.abs(fix - (fixed ? 1 : 0)) < 1e-3) fix = fixed ? 1 : 0;
      if (open || hot) { u.uTime.value = (u.uTime.value + dt / 3.4) % 1; pulse = (pulse + dt / 1.8) % 1; }
      u.uFix.value = fix; glow[2].copy(alert).lerp(ok, fix); power[2] = 1 + 0.22 * Math.sin(pulse * 2 * Math.PI) * (1 - fix) - 0.2 * fix; return false;
    },
  };
};
export default make;
