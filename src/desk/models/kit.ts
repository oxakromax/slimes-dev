import { take } from "../files";
import { CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material, type Object3D, type Texture } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Words } from "../words";
/** What every model file returns from its default export. */
export interface Model {
  /** Rests on y = 0, centred on x = z = 0, its front towards +z. */
  root: Group;
  /** Width and depth of what touches the table: it gets a soft contact shade of that size. */
  footprint: [number, number];
  /** Angle at which it looks best on the table, in radians. */
  angle: number;
  /** Parts that the table drives itself. */
  parts?: Record<string, Object3D>;
  /** Called on every frame. `hot`: the reader points at it. Return true while something that casts a shadow moves. */
  update?(dt: number, s: { hot: boolean; since: number; open: boolean }): boolean;
  /** Colours of the theme that no shader reads from `night`: 0 = light, 1 = dark. Called while the theme changes. */
  dusk?(k: number): void;
  /** Another language: one job per drawing with words in it. Each one redraws and returns its texture. */
  say?(words: Words): (() => Texture)[];
}
export type Make = (words: Words) => Promise<Model>;

/** Load a packed GLB. Parts are found by the name they had in Blender. */
export async function load(url: string) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await take(url), ""), root = new Group(); root.add(scene);
  scene.traverse((o) => { if (!(o instanceof Mesh)) return; o.castShadow = o.receiveShadow = true; const m = o.material as MeshStandardMaterial; for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8; });
  const part = <T extends Object3D = Mesh>(name: string) => { const o = scene.getObjectByName(name); if (!o) throw new Error(`no part called ${name}`); return o as T; };
  return { root, part };
}
/** Live drawing for screens and labels: text stays sharp and weighs nothing. The page fonts are "Inter Variable" and "JetBrains Mono Variable". */
export function drawing(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t;
}
/** The same texture with a new drawing of the same size. */
export function renew(t: Texture, fresh: Texture) { t.image = fresh.image; t.needsUpdate = true; return t; }
export const swap = (o: Mesh, m: Material) => { o.material = m; return o; };
