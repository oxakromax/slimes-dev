import {
  ACESFilmicToneMapping, Color, DirectionalLight, DoubleSide, Light, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, Sprite,
  Texture, TextureLoader, WebGLRenderer, type MeshPhysicalMaterial,
} from "three";
import brushedUrl from "./textures/brushed.avif?url";
import concreteUrl from "./textures/concrete.avif?url";

export type Theme = "light" | "dark";
export const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

function studioEnvironment(renderer: WebGLRenderer) {
  const s = new Scene();
  s.background = new Color(0x30363d);
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 4, 0);
    s.add(m);
  };
  panel("#ffffff", 9, 14, 9, [-14, 16, 12]);
  panel("#dfeaff", 6, 3, 18, [17, 7, -3]);
  panel("#ffffff", 2.4, 26, 3, [0, 20, -10]);
  panel("#fff3e4", 1.6, 10, 10, [10, 6, 20]);
  const floor = new Mesh(new PlaneGeometry(80, 80), new MeshBasicMaterial({ color: 0x9aa5b1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  s.add(floor);
  const gen = new PMREMGenerator(renderer);
  const target = gen.fromScene(s, 0.03);
  gen.dispose();
  s.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });
  return target;
}

export class Stage {
  readonly scene = new Scene();
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(22, 1, 1, 200);
  readonly key = new DirectionalLight(0xffffff, 3);
  readonly rim = new DirectionalLight(0xcfe2ff, 1);
  private env: ReturnType<typeof studioEnvironment>;

  constructor(readonly canvas: HTMLCanvasElement) {
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }));
    r.debug.checkShaderErrors = import.meta.env.DEV; // asking for the errors makes the page wait for every shader
    r.toneMapping = ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.env = studioEnvironment(r);
    this.scene.environment = this.env.texture;
    const { key, rim } = this;
    key.shadow.bias = -0.0004;
    rim.position.set(12, 9, -13);
    rim.target.position.set(0, 5, 0);
    this.scene.add(key, key.target, rim, rim.target);
  }

  /** `scale` lowers the resolution when the graphics card cannot keep up. */
  resize(scale = 1) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 560 ? 1.5 : 1.75) * scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    const textures = new Set<Texture>();
    this.scene.traverse((o) => {
      if (o instanceof Light) o.dispose();
      if (!(o instanceof Mesh || o instanceof Sprite)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        for (const v of Object.values(m)) if (v instanceof Texture) textures.add(v);
        m.dispose();
      }
    });
    textures.forEach((t) => t.dispose());
    this.env.dispose();
    this.renderer.dispose();
    // Browsers cap live contexts and drop the oldest one, so release this one now instead of at garbage collection.
    this.renderer.forceContextLoss();
  }
}

/** The scanned materials, packed as R = colour, G = roughness, B = height. */
export type Scans = Record<"concrete" | "brushed", Texture>;
export async function loadScans(): Promise<Scans> {
  const load = async (url: string) => {
    const t = await new TextureLoader().loadAsync(url);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const [concrete, brushed] = await Promise.all([concreteUrl, brushedUrl].map(load));
  return { concrete, brushed };
}

interface Surface {
  scan: Texture;
  /** Size of one texture tile, in scene units. */
  tile: number;
  /** Strength of the colour, roughness and height channels. */
  color: number;
  rough: number;
  relief?: number;
}
/** Scanned surface without UVs: projected along the three axes in object space. */
export function surface(m: MeshPhysicalMaterial, { scan, tile, color, rough, relief = 0 }: Surface) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uScan = { value: scan };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vR; varying vec3 vRN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvR = position; vRN = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vR; varying vec3 vRN;
uniform sampler2D uScan;
vec3 scanAt() {
  vec3 p = vR / ${tile.toFixed(2)}, w = pow(abs(normalize(vRN)), vec3(6.)); w /= w.x + w.y + w.z;
  return texture2D(uScan, p.zy).rgb * w.x + texture2D(uScan, p.xz).rgb * w.y + texture2D(uScan, p.xy).rgb * w.z;
}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
vec3 scan = scanAt();
diffuseColor.rgb *= mix(1., scan.r * 2., ${color.toFixed(2)});`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (scan.g - .5) * ${(rough * 2).toFixed(3)}, .06, 1.);`)
      .replace("#include <normal_fragment_maps>", !relief ? "#include <normal_fragment_maps>" : `#include <normal_fragment_maps>
{ vec3 q = -vViewPosition, dx = dFdx(q), dy = dFdy(q), r1 = cross(dy, normal), r2 = cross(normal, dx);
  float det = dot(dx, r1), h = scan.b * ${relief.toFixed(4)};
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`);
  };
  m.customProgramCacheKey = () => [tile, color, rough, relief].join("|");
  return m;
}
