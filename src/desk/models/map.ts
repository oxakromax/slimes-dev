import { Mesh, MeshDepthMaterial, MeshStandardMaterial, type Object3D } from "three";
import url from "./map.glb?url";
import { load, renew, type Make } from "./kit";
import { BACK, back, front } from "./chart";

/** Paper is thinner than a texel of the shadow map and the light grazes it: its shadow is cast from slightly further back, or it would speckle itself. */
function caster(slope: number) {
  const m = new MeshDepthMaterial(); m.polygonOffset = slope > 0; m.polygonOffsetFactor = slope; m.polygonOffsetUnits = 1;
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("vHighPrecisionZW =", "gl_Position.z += 0.0009 * gl_Position.w;\n\tvHighPrecisionZW ="); }; return m;
}

const make: Make = async (words) => {
  const { root, part } = await load(url), done = new Set<MeshStandardMaterial>(), sheetCast = caster(4), pinCast = caster(0);
  root.traverse((o) => { if (!(o instanceof Mesh)) return; const m = o.material as MeshStandardMaterial; done.add(m); o.customDepthMaterial = m.name === "atlas" ? pinCast : sheetCast; });
  const named = (n: string) => [...done].filter((m) => m.name === n), paper = named("frente")[0], a = front(words.map), b = back(a.image as HTMLCanvasElement, words.map); a.flipY = b.flipY = false; paper.map = a; paper.needsUpdate = true;
  root.children[0].position.x += 0.09; // the slopes pull the right side in: centre it again
  // The folded panel borrows the paper's own relief, mirrored: the second column of the sheet, where a crease crosses at the same height and no pin does.
  const relief = paper.normalMap!.clone(), wide = (2 * BACK.k) / BACK.w; relief.repeat.set(-0.25 / wide, 1); relief.offset.set(0.5, 0); relief.needsUpdate = true;
  for (const m of named("reverso")) { m.map = b; m.normalMap = relief; m.needsUpdate = true; }

  // Pins hop along their own needle.
  const pins = [0, 1, 2, 3, 4].map((i) => part<Object3D>("pin" + i)), rest = pins.map((p) => p.position.clone()), up = pins.map((p) => p.position.clone().set(0, 1, 0).applyQuaternion(p.quaternion));
  const alive = [0, 2, 1], HOP = 0.46, SETTLE = 0.2, GAP = 0.12, END = GAP * 2 + HOP + SETTLE; let t = END, was = false;
  const lift = (s: number) => { if (s <= 0 || s >= HOP + SETTLE) return 0; if (s < HOP) { const k = s / HOP, e = k < 0.42 ? 1 - (1 - k / 0.42) ** 3 : 1 - ((k - 0.42) / 0.58) ** 2.4; return 0.5 * e; } const k = (s - HOP) / SETTLE; return 0.045 * Math.sin(Math.PI * k) * (1 - k); };
  return {
    root, footprint: [7.8, 5.6], angle: 0.08, parts: Object.fromEntries(pins.map((p, i) => ["pin" + i, p])),
    say: (w) => [() => renew(a, front(w.map)), () => renew(b, back(a.image as HTMLCanvasElement, w.map))],
    update(dt, { hot }) {
      if (hot && !was && t >= END) t = 0; was = hot; if (t >= END) return false;
      t = Math.min(END, t + dt); alive.forEach((i, n) => pins[i].position.copy(rest[i]).addScaledVector(up[i], lift(t - n * GAP))); return true;
    },
  };
};
export default make;
