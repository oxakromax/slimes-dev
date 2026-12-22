import { Float32BufferAttribute, Group, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import url from "./timer.glb?url";
import { drawing, load, type Make } from "./kit";

// Same numbers as build.py: the frame of the leaning face.
const TILT = (17 * Math.PI) / 180, YC = 0.36, ZC = 1.74;
/** 0 and 60 do not meet: the mechanism has a stop between them. */
const START = 12, SWEEP = 336, SECONDS = 24, STEPS = 120;
// Canvas: a disc of radius R (units) on a square of 900 px, and the legend plate on a strip below.
const S = 1024, R = 1.62, C = 450, PX = C / R, PLATE = { y: -2.52, w: 0.63, h: 0.15 };
const MONO = '"JetBrains Mono Variable"', INK = "#1d232c", PAPER = "#f1ebdd";

const print = () => drawing(S, S, (g) => {
  g.fillStyle = PAPER; g.fillRect(0, 0, S, S); g.save(); g.translate(C, C); g.textAlign = "center"; g.textBaseline = "middle";
  // The recess shades the rim, and the paper has yellowed a little there.
  const rim = g.createRadialGradient(0, 0, 1.3 * PX, 0, 0, R * PX); rim.addColorStop(0, "rgba(92,72,40,0)"); rim.addColorStop(0.8, "rgba(92,72,40,.13)"); rim.addColorStop(1, "rgba(40,32,22,.5)"); g.fillStyle = rim; g.beginPath(); g.arc(0, 0, C, 0, 7); g.fill();
  const at = (min: number, f: () => void) => { g.save(); g.rotate(((START + (min / 60) * SWEEP) * Math.PI) / 180); f(); g.restore(); };
  g.fillStyle = INK;
  for (let i = 0; i <= 120; i++) { const m = i / 2, five = m % 5 === 0, one = m % 1 === 0, w = five ? 0.034 : one ? 0.017 : 0.01, l = five ? 0.19 : one ? 0.12 : 0.065; at(m, () => g.fillRect((-w / 2) * PX, -1.55 * PX, w * PX, l * PX)); }
  for (let m = 0; m <= 60; m += 5) { const a = ((START + (m / 60) * SWEEP) * Math.PI) / 180; g.font = `${m % 10 ? 600 : 750} ${(m % 10 ? 0.155 : 0.235) * PX}px "Inter Variable"`; g.fillText(String(m), Math.sin(a) * 1.2 * PX, -Math.cos(a) * 1.2 * PX + 0.01 * PX); }
  g.font = `700 ${0.105 * PX}px ${MONO}`; g.fillText("MIN", 0, -1.44 * PX);
  // Edge and floor of the well where the sector shows.
  g.fillStyle = "#0f141b"; g.beginPath(); g.arc(0, 0, 1.012 * PX, 0, 7); g.fill(); g.fillStyle = "#1a212b"; g.beginPath(); g.arc(0, 0, 0.985 * PX, 0, 7); g.fill(); g.restore();
  g.fillStyle = INK; g.fillRect(0, 906, S, S - 906); g.fillStyle = PAPER; g.textAlign = "center"; g.textBaseline = "middle"; g.translate(S / 2, 906 + 62); g.scale((1024 / 118) / (PLATE.w / PLATE.h), 1); g.font = `750 92px ${MONO}`; g.letterSpacing = "16px"; g.fillText("ROOT", 8, 0);
});

/** Lathe marks and the lid joint, computed per pixel around the axis of `frame`: sharp at any distance and free of texture. */
function machine(m: MeshStandardMaterial, toFrame: Matrix4, joint: boolean) {
  const out = m.clone(); out.onBeforeCompile = (s) => {
    s.uniforms.uFrame = { value: toFrame };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uFrame; varying vec3 vTurn; varying mat3 vToView;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTurn = (uFrame * vec4(position, 1.0)).xyz; vToView = mat3(modelViewMatrix) * inverse(mat3(uFrame));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vTurn; varying mat3 vToView;
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
// Arcs of random length on every ring; they fade out before they would shimmer.
float arcs(float r, float a, float f, float n) {
  float i = floor(r * f), t = fract(r * f), v[2];
  for (int k = 0; k < 2; k++) { float j = i + float(k), x = mod(a * n + hash2(vec2(j, 3.0)) * n, n), c = floor(x); v[k] = mix(hash2(vec2(j, c)), hash2(vec2(j, mod(c + 1.0, n))), smoothstep(0.0, 1.0, x - c)); }
  return (mix(v[0], v[1], smoothstep(0.0, 1.0, t)) * 2.0 - 1.0) * smoothstep(0.75, 0.3, fwidth(r) * f);
}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{
  float r = length(vTurn.xz);
${joint ? "" : `  // Cap of the knob: its colour does not come from the atlas, so the milled slot keeps a clean edge.
  if (r < 0.345 && vTurn.y > mix(0.374, 0.38, min(r / 0.16, 1.0)) + max(r - 0.16, 0.0) * 0.131 - 0.0025) { metalnessFactor = 1.0; roughnessFactor = 0.29; diffuseColor.rgb = vec3(0.552, 0.604, 0.665); }
`}  if (metalnessFactor > 0.5 && r < 1.97 && vTurn.y > -0.2) {
    float a = atan(vTurn.z, vTurn.x) / 6.2831853 + 0.5, w = r + vTurn.y * 0.7, k = cos(w * 72.0 * 6.2831853) * smoothstep(0.6, 0.2, fwidth(w) * 72.0) * 0.45 + arcs(w, a, 170.0, 5.0) * 0.6;
    vec3 out_ = normalize(vToView * vec3(vTurn.x, 0.0, vTurn.z) + 1e-5); float fan = pow(abs(dot(normalize(out_.xy + 1e-5), vec2(0.5, 0.866))), 4.0) * smoothstep(0.02, 0.12, r);
    normal = normalize(nonPerturbedNormal + out_ * k * 0.05); roughnessFactor = clamp(roughnessFactor + k * 0.07, 0.12, 1.0); diffuseColor.rgb *= (1.0 + k * 0.1) * mix(0.84, 1.2, fan);
  }${joint ? `
  if (metalnessFactor < 0.5) { // gap between lid and body, with the lower lip catching some light
    float d = vTurn.y + 0.46, p = fwidth(d) + 1e-5, gap = smoothstep(0.017 + p, 0.017 - p, abs(d)) , lip = smoothstep(0.012 + p, 0.012 - p, abs(d + 0.03));
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.075, 0.145, 0.235), lip * 0.6), vec3(0.003, 0.005, 0.009), gap); roughnessFactor = mix(roughnessFactor, 0.95, gap);
  }` : ""}
}`);
  };
  out.customProgramCacheKey = () => "machine" + joint; return out;
}

const make: Make = async () => {
  const { root, part } = await load(url), dial = part("esfera"), knob = part("perilla"), lamp = part("lampara");
  const axis = new Group(); axis.position.set(0, ZC, -YC); axis.rotation.x = TILT; root.add(axis); root.updateMatrixWorld(true);

  // Dial: UVs come from the position on the face.
  const p = dial.geometry.getAttribute("position"), uv = new Float32Array(p.count * 2), v = new Vector3(), toFace = axis.matrixWorld.clone().invert().multiply(dial.matrixWorld);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(toFace); const x = v.x, y = -v.z, plate = y < -R - 0.1; uv[2 * i] = plate ? 0.5 + x / PLATE.w / 2 : (C + x * PX) / S; uv[2 * i + 1] = plate ? (906 + 59 - ((y - PLATE.y) / PLATE.h) * 59) / S : (C - y * PX) / S; }
  dial.geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  const map = print(), left = { value: 0.75 }; map.flipY = false;
  const face = new MeshStandardMaterial({ map, roughness: 0.62 });
  face.onBeforeCompile = (s) => {
    s.uniforms.uLeft = left;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLeft;").replace("#include <map_fragment>", `#include <map_fragment>
{ // time left: an orange sector on the floor of the well
  vec2 q = (vMapUv * ${S}.0 - ${C}.0) / ${PX.toFixed(4)}; float r = length(q), px = fwidth(r) + 1e-4, a = atan(q.x, -q.y); a = a < 0.0 ? a + ${(2 * Math.PI).toFixed(6)} : a;
  float from = ${((START * Math.PI) / 180).toFixed(6)}, to = from + uLeft * ${((SWEEP * Math.PI) / 180).toFixed(6)}, soft = px / max(r, 0.1);
  float k = smoothstep(from - soft, from + soft, a) * smoothstep(to + soft, to - soft, a) * step(0.0005, uLeft) * smoothstep(0.965 + px, 0.965 - px, r);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.807, 0.168, 0.0048), k);
}`);
  };
  dial.material = face; dial.castShadow = false;

  const glow = new MeshStandardMaterial({ color: "#5a1c05", emissive: "#c25205", emissiveIntensity: 1, roughness: 0.18 }); lamp.material = glow;
  // A jewel, not a bulb: the light sits deep, so the rim of the lens stays darker.
  glow.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.12, 1.15, pow(saturate(dot(normal, normalize(vViewPosition))), 2.2));"); }; lamp.castShadow = false;
  axis.attach(knob); const spin = new Group(); axis.add(spin); spin.attach(knob);
  root.updateMatrixWorld(true); const body = part("cuerpo"), metal = body.material as MeshStandardMaterial, rel = (a: Group, o: { matrixWorld: Matrix4 }) => a.matrixWorld.clone().invert().multiply(o.matrixWorld);
  body.material = machine(metal, rel(axis, body), true); knob.material = machine(metal, rel(spin, knob), false);

  let time = 0.75, shown = 0.75, from = 0, wind = -1, lit = 1, was = false;
  const pose = () => { left.value = shown; spin.rotation.y = (-(START + shown * SWEEP) * Math.PI) / 180; glow.emissiveIntensity = lit; };
  pose();
  return {
    root, footprint: [5, 5.2], angle: 0.1, parts: { knob: spin, dial, lamp },
    update(dt, { hot, open }) {
      if (hot && !was) { from = time; wind = 0; } was = hot;
      if (wind >= 0) { wind = Math.min(1, wind + dt / 0.75); const e = wind < 0.5 ? 4 * wind ** 3 : 1 - (2 - 2 * wind) ** 3 / 2; time = from + (1 - from) * e; if (wind === 1) wind = -1; }
      else if (hot) time = 1;
      else if (open) time = Math.max(0, time - dt / SECONDS);
      // It runs down with an escapement: half a minute per beat, and rests between beats (no new shadow then).
      const goal = wind >= 0 ? time : Math.ceil(time * STEPS - 1e-6) / STEPS, before = shown; shown += (goal - shown) * (wind >= 0 ? 1 : 1 - Math.exp(-dt * 40)); if (Math.abs(goal - shown) < 2e-4) shown = goal;
      lit += ((shown > 0 ? 1 : 0) - lit) * (1 - Math.exp(-dt * 14)); pose(); return shown !== before;
    },
  };
};
export default make;
