import { Color, type Material, type WebGLProgramParametersWithUniforms } from "three";
import { BOARD } from "./plan/data";

/** 0 = the light theme, 1 = the dark one. One scene serves both: every shader reads this uniform, and `dusk()` moves the plain colours. */
export const night = { value: 0 };

/** A colour that has one value per theme. */
export function fade(day: string, dark: string, scale = 1) {
  const a = new Color(day).multiplyScalar(scale), b = new Color(dark).multiplyScalar(scale);
  return (to: Color, k: number) => to.lerpColors(a, b, k);
}
export const mix = (day: number, dark: number, k: number) => day + (dark - day) * k;

const glsl = (c: Color) => `vec3(${c.toArray().map((n) => n.toFixed(5)).join()})`;
/** For pictures painted with the blues of BOARD.light: paper and ink move to those of BOARD.dark. Copper and white stay as they are. */
export function inked<M extends Material>(m: M): M {
  const d = BOARD.light, n = BOARD.dark, sheet = new Color(d.sheet), line = new Color(d.line), sum = (c: Color) => c.r + c.g + c.b;
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.uNight = night;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;").replace("#include <map_fragment>", `#include <map_fragment>
{ vec3 c = diffuseColor.rgb; float ink = clamp((c.r + c.g + c.b - ${sum(sheet).toFixed(4)}) / ${(sum(line) - sum(sheet)).toFixed(4)}, 0., 1.), blue = smoothstep(0., .2, (c.b - c.r) / max(c.b, 1e-3));
  diffuseColor.rgb = max(c + uNight * blue * mix(${glsl(new Color(n.sheet).sub(sheet))}, ${glsl(new Color(n.line).sub(line))}, ink), 0.); }`);
  };
  m.customProgramCacheKey = () => "inked";
  return m;
}
