import { Box3, CanvasTexture, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, NoColorSpace, Quaternion, RepeatWrapping, RingGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import url from "./iron.glb?url";
import { drawing, load, renew, type Make } from "./kit";
import type { Words } from "../words";

const MONO = '"JetBrains Mono Variable", monospace';
/** Where the iron rests, in the page's world coordinates (see Desk.rest). */
const REST = { tip: new Vector3(15.2, 1.05, -4.2), dir: new Vector3(-0.42, 0.5, -0.76).normalize() };

/** Scale of the temperature ring, and what is printed on the handle. Same canvas: ring above, handle below. */
const scale = () => drawing(2048, 512, (g) => {
  g.fillStyle = "#171b21"; g.fillRect(0, 0, 2048, 256); g.textAlign = "center"; g.textBaseline = "middle";
  const mid = 1024, step = 210; g.lineCap = "round";
  for (let i = -30; i <= 30; i++) { const x = mid + (i * step) / 10, big = i % 10 === 0, half = i % 5 === 0; g.strokeStyle = big ? "#f3eee2" : "#9aa3ad"; g.lineWidth = big ? 8 : 5; g.beginPath(); g.moveTo(x, 240); g.lineTo(x, big ? 196 : half ? 206 : 218); g.stroke(); }
  [200, 250, 300, 350, 400, 450].forEach((v, i) => { g.fillStyle = v === 350 ? "#f0842a" : "#f3eee2"; g.font = `700 104px ${MONO}`; g.fillText(String(v), mid + (i - 3) * step, 108); });
  g.fillText("°C", mid + 3 * step, 108);
  g.fillStyle = "#f3eee2"; g.beginPath(); g.moveTo(1024, 268); g.lineTo(1062, 336); g.lineTo(986, 336); g.fill();
});
const label = (t: Words["solder"]) => drawing(1024, 1024, (g) => {
  const c = 512, ink = "#1f2a38"; g.fillStyle = "#f3eee2"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? "rgba(120,100,70,.05)" : "rgba(255,255,255,.12)"; g.fillRect((i * 389) % 1024, (i * 727) % 1024, 2 + (i % 7), 1.5); }
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.strokeStyle = "#27405f"; g.lineWidth = 7; g.beginPath(); g.arc(c, c, 486, 0, 7); g.stroke();
  const say = (s: string, y: number, px: number, w = 700, f = MONO, col = ink) => { g.fillStyle = col; g.font = `${w} ${px}px ${f}`; g.fillText(s, c, y); };
  g.save(); g.beginPath(); g.arc(c, c, 482, 0, 7); g.clip(); g.fillStyle = "#27405f"; g.fillRect(0, 0, 1024, 318); g.fillStyle = "#e8730f"; g.fillRect(0, 318, 1024, 14); g.restore();
  say(t.name, 150, 58, 700, MONO, "#c9d1da"); say("Sn60/Pb40", 272, 112, 700, MONO, "#f3eee2");
  g.fillStyle = ink; g.font = `700 106px ${MONO}`; g.fillText("0.8", 164, 530); g.fillText("250", 860, 530); g.font = `600 50px ${MONO}`; g.fillText("mm", 164, 592); g.fillText("g", 860, 592);
  say(t.core, 792, 42, 600); say("183–190 °C", 862, 56); say(t.warning, 928, 34, 500, '"Inter Variable", sans-serif');
});
/** How hot each part of the metal glows: column 0 is the outside (the neck; the tinned point stays metal), column 1 the heater seen through the vents. */
const embers = () => { const t = drawing(2, 256, (g) => {
  for (const [x, stops] of [[0, [[0, 0], [0.2, 0.004], [0.3, 0.02], [0.345, 0.13], [0.375, 0.2], [0.4, 0.07], [0.44, 0.045], [0.52, 0.015], [0.62, 0], [1, 0]]], [1, [[0, 0.9], [0.45, 0.9], [0.7, 0.7], [1, 0.1]]]] as [number, [number, number][]][]) {
    const l = g.createLinearGradient(0, 256, 0, 0); for (const [p, v] of stops) l.addColorStop(p, `rgb(${[v, v, v].map((k) => Math.round(255 * Math.pow(k, 1 / 2.2))).join()})`); g.fillStyle = l; g.fillRect(x, 0, 1, 256);
  }
  /* the winding of the heater */ g.fillStyle = "rgba(0,0,0,.55)"; for (let y = 0; y < 256; y += 6) g.fillRect(1, y, 1, 2); }); t.generateMipmaps = false; t.minFilter = t.magFilter = 1006; (t as CanvasTexture).channel = 1; return t; };

/** Fine cast grain as a tiling normal map. Drawn here because the shared atlas has no room for something this small. */
const grain = () => {
  const N = 512, h = new Float32Array(N * N); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [cells, k] of [[64, 0.25], [128, 0.8], [256, 0.7]]) {
    const q = N / cells, a = Float32Array.from({ length: cells * cells }, rnd), ease = (x: number) => x * x * (3 - 2 * x);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = Math.floor(x / q), j = Math.floor(y / q), u = ease(x / q - i), v = ease(y / q - j), i1 = (i + 1) % cells, j1 = ((j + 1) % cells) * cells, j0 = j * cells;
      h[y * N + x] += k * ((a[j0 + i] * (1 - u) + a[j0 + i1] * u) * (1 - v) + (a[j1 + i] * (1 - u) + a[j1 + i1] * u) * v);
    }
  }
  const t = drawing(N, N, (g) => {
    const d = g.createImageData(N, N), at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = at(x - 1, y) - at(x + 1, y), dy = at(x, y + 1) - at(x, y - 1), l = 127 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; d.data[i] = 128 + dx * l; d.data[i + 1] = 128 + dy * l; d.data[i + 2] = 128 + l; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  });
  t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.channel = 1; return t;
};
/** Second UVs in table units, each face seen along its main axis. */
const boxed = (m: Mesh, size: number) => {
  m.updateMatrix(); const g = m.geometry.toNonIndexed(), p = g.getAttribute("position"), v = [new Vector3(), new Vector3(), new Vector3()], n = new Vector3(), uv: number[] = [];
  for (let i = 0; i < p.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, i + k).applyMatrix4(m.matrix)); n.crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); for (const q of v) uv.push(...(y >= x && y >= z ? [q.x, -q.z] : x > z ? [q.z, q.y] : [q.x, q.y]).map((k) => k / size)); }
  g.setAttribute("uv1", new Float32BufferAttribute(uv, 2)); m.geometry = g; return m;
};

const make: Make = async (words) => {
  const { part } = await load(url), shadow = (m: Mesh) => { m.castShadow = m.receiveShadow = true; return m; };
  const iron = new Group(), stand = new Group(), reel = new Group(); iron.name = "iron"; stand.name = "stand"; reel.name = "reel";

  // the metal that heats up has its own material, and a second set of UVs that runs along the iron
  const glow = part("glow"); glow.updateMatrix(); const p = glow.geometry.getAttribute("position"), v = new Vector3(), heat: number[] = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(glow.matrix); heat.push(v.y > 1.095 && Math.hypot(v.x, v.z) < 0.18 ? 0.75 : 0.25, v.y / 2.5); }
  glow.geometry.setAttribute("uv1", new Float32BufferAttribute(heat, 2));
  const metal = (glow.material as MeshStandardMaterial).clone(); metal.emissive.set("#ff5a12"); metal.emissiveMap = embers(); metal.emissiveIntensity = 0.1; glow.material = metal;

  // printed scale: a sleeve on the ring and a mark on the handle, one drawing
  const uv = (g: CylinderGeometry, f: (u: number, v: number) => [number, number]) => { const a = g.getAttribute("uv"); for (let i = 0; i < a.count; i++) a.setXY(i, ...f(a.getX(i), a.getY(i))); return g; };
  const band = uv(new CylinderGeometry(0.4535, 0.4535, 0.2, 60, 1, true, Math.PI, Math.PI * 2).translate(0, 6.356, 0), (u, v) => [u, 0.5 + v * 0.5]);
  const mark = uv(new CylinderGeometry(0.4425, 0.4425, 0.16, 8, 1, true, -0.24, 0.48).translate(0, 6.135, 0), (u, v) => [0.5 + (u - 0.5) * 0.0764, 0.16 + v * 0.34]);
  const print = shadow(new Mesh(mergeGeometries([band, mark])!, new MeshStandardMaterial({ map: scale(), roughness: 0.55, transparent: true }))); print.castShadow = false;
  iron.add(glow, part("iron"), print); iron.position.copy(REST.tip); iron.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), REST.dir));

  const base = boxed(part("base"), 0.9), coat = (base.material as MeshStandardMaterial).clone(); coat.normalMap = grain(); coat.normalScale = new Vector2(0.65, 0.65); base.material = coat;
  stand.add(part("stand"), base); stand.position.set(15.4, 0, -4.6); stand.rotation.y = 0.5;
  const reelLabel = label(words.solder), paper = shadow(new Mesh(new RingGeometry(0.515, 1.27, 60, 1).rotateX(-Math.PI / 2).translate(0, 1.2985, 0), new MeshStandardMaterial({ map: reelLabel, roughness: 0.86 }))); paper.castShadow = false;
  reel.add(part("reel"), paper); reel.position.set(9.6, 0, -10.9);

  const root = new Group(), world = new Group(); world.add(iron, stand, reel); root.add(world);
  const c = new Box3().setFromObject(world).getCenter(new Vector3()); world.position.set(-c.x, 0, -c.z);
  return { root, footprint: [0.01, 0.01], angle: 0, parts: { iron, glow, stand, reel }, say: (w) => [() => renew(reelLabel, label(w.solder))] };
};
export default make;
