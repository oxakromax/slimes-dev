import { AddEquation, BoxGeometry, BufferGeometry, Color, CustomBlending, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector4, type Texture, type WebGLProgramParametersWithUniforms } from "three";
import { H, NETS, ROOMS, T, type BoardTheme } from "./data";
import { PAPER } from "./geo";

/** Everything that changes while the page runs, shared by all the materials of the board. */
export interface Live { uFront: { value: number }; uBuild: { value: number }; uOff: { value: number[] }; /** 0 = in use, 1 = dead, by net. */ uNet: { value: number[] }; /** Requests are taking a detour. */ uAlt: { value: number }; uGrain: { value: Texture }; uField: { value: Texture } }
const f = (n: number) => n.toFixed(4);
const HEAD = `
varying vec3 vR; varying vec3 vRN;
uniform sampler2D uGrain, uField; uniform float uFront, uBuild, uOff[${ROOMS.length}];
/** How far a wall whose turn comes at x has risen. Same curve as land() in board.ts. */
float risen(float x) { float k = clamp(uBuild * 2. - (x + 7.) / 14. * .62, 0., 1.), q = k - 1.; return k <= 0. ? 0. : 1. + 2.1 * q * q * q + 1.1 * q * q; }
/** 1 inside a room without power. */
float offAt(vec2 p) { float o = 0.;
${ROOMS.map((r, i) => `  if (uOff[${i}] > .001) { vec2 q = min(p - vec2(${f(r.x)}, ${f(r.z)}), vec2(${f(r.x + r.w)}, ${f(r.z + r.d)}) - p); o += uOff[${i}] * smoothstep(-.02, .02, min(q.x, q.y)); }`).join("\n")}
  return min(o, 1.); }
vec3 field(vec2 p) { return texture2D(uField, p / vec2(24., 16.) + .5).rgb; }
vec3 tilt(vec3 n, vec3 t) { return normalize(n + (viewMatrix * vec4(t, 0.)).xyz); }
/** Bump from a height, from screen derivatives. */
vec3 bump(vec3 n, vec3 eye, float h) { vec3 q = -eye, dx = dFdx(q), dy = dFdy(q), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
`;
interface Hook { vary?: string; copy?: string; head?: string; color: string; rough?: string; metal?: string; normal?: string; glow?: string }
function hook(m: MeshStandardMaterial, name: string, live: Live, extra: Record<string, { value: unknown }>, h: Hook) {
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, live, extra); const vary = h.vary ?? "";
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vR; varying vec3 vRN;\n${vary}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvR = position; vRN = normal;\n${h.copy ?? ""}`);
    const put = (chunk: string, code = "") => { if (code) s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${HEAD}${vary.replace(/attribute[^;]*;/g, "")}${h.head ?? ""}`);
    put("color_fragment", h.color); put("roughnessmap_fragment", h.rough); put("metalnessmap_fragment", h.metal); put("normal_fragment_maps", h.normal); put("emissivemap_fragment", h.glow);
  };
  m.customProgramCacheKey = () => "plano-" + name; return m;
}

/** Cyanotype paper: a blue wash with brush marks over visible fibre, folded once and opened again. */
export function sheetMaterial(t: BoardTheme, live: Live, ink: { map: Texture; scale: number }) {
  const uSheet = { value: new Color(t.sheet) }, uLine = { value: new Color(t.line) };
  const material = hook(new MeshStandardMaterial({ color: "#ffffff", roughness: 0.86 }), "sheet", live, { uInk: { value: ink.map }, uSheet, uLine }, {
    vary: "attribute float aSide; varying float vSide;", copy: "vSide = aSide;",
    head: `uniform sampler2D uInk; uniform vec3 uSheet, uLine;
/** An antialiased grid line that keeps its weight when it gets thinner than a pixel. */
float rule(float x, float every, float w, float px) { float d = abs(fract(x / every - .5) - .5) * every, a = max(w, px * .6); return (1. - smoothstep(a - px * .5, a + px * .5, d)) * min(1., w / a); }
float crease(float d, float n) { return smoothstep(.03, .0, abs(d) + (n - .45) * .035); }`,
    color: `vec2 p = vR.xz; vec3 fib = texture2D(uGrain, p / 2.4).rgb, cloud = texture2D(uGrain, p / 19. + .37).rgb, mid = texture2D(uGrain, p.yx / 6.7).rgb;
float px = max(length(dFdx(p)), length(dFdy(p))), brush = texture2D(uGrain, vec2(p.x / 34., p.y / 2.3)).g, off = vSide < .5 ? offAt(p) : 0.;
vec2 iuv = p / vec2(24., 16.) + .5, k = texture2D(uInk, iuv + (fib.rb - .4) * vec2(.00038, .00056)).rg; float busy = smoothstep(.03, .16, textureLod(uInk, iuv, max(4.6, log2(px * ${f(ink.scale)}) + 1.)).r); float sharp = clamp(.9 / (px * ${f(ink.scale)}), 1., 2.6); k.r = clamp((k.r - .5) * sharp + .5, 0., 1.);
vec2 fr = vec2(11.3, 7.3) - abs(p); float inFrame = smoothstep(0., .02, min(fr.x, fr.y));
float grid = inFrame * max(max(rule(p.x, .5, .0035, px), rule(p.y, .5, .0035, px)) * .4, max(rule(p.x, 1., .005, px), rule(p.y, 1., .005, px)) * .6) * (1. - busy);
vec3 wash = uSheet * 1.16 * (1. + (cloud.g - .5) * .62 + (mid.g - .5) * .34 + (brush - .5) * .4) + vec3(.02, .03, .045) * smoothstep(.18, .6, fib.r);
float fold = max(max(crease(p.x + 6., fib.r + mid.g * .5), crease(p.x - 6., fib.r + mid.g * .5)), max(crease(p.x, fib.r + mid.g * .5), crease(p.y, fib.r + mid.g * .5)));
{ vec2 e = abs(vec2(p.x - 6. * floor(p.x / 6. + .5), p.y)); if (abs(p.x) > 9.) e.x = 9.; wash *= 1. - .13 * smoothstep(.16, .02, min(e.x, e.y)); }
wash = mix(wash, uSheet * 1.7 + .03, fold * .5 * smoothstep(.25, .65, mid.g)); float rubbed = 1. - fold * .3;
float body = .84 + fib.r * .5 + (mid.g - .5) * .16;
vec3 lit = wash; lit = mix(lit, uLine, grid * .3 * (1. - off)); lit = mix(lit, uLine * body, k.g * .74 * rubbed * (1. - off * .55)); lit = mix(lit, uLine * min(body, 1.04), k.r * .95 * rubbed * (1. - off * .62));
vec3 near = field(p); float up = risen(p.x);
lit *= 1. - near.r * .62 * up; lit *= 1. - near.g * .34 * step(vR.x, uFront);
if (off > 0.) { float hatch = rule((p.x + p.y) * .7071, .2, .008, px); lit = mix(lit, mix(vec3(dot(lit, vec3(.3, .6, .1))), lit, .6) * .36, off); lit = mix(lit, uLine, hatch * .1 * off); }
if (vSide > .5) lit = vSide > 1.5 ? mix(uSheet, vec3(.82, .87, .92), .72) * (.8 + fib.r) : mix(uSheet, vec3(.62, .7, .8), .55) * (.9 + fib.r * .5);
diffuseColor.rgb = lit;`,
    rough: "roughnessFactor = clamp(roughnessFactor + (cloud.g - .5) * .34 + (mid.g - .5) * .16 - k.r * .1 + fold * .1, .5, 1.);",
    normal: `if (vSide < .5) { vec2 q = vec2(p.x - 6. * floor(p.x / 6. + .5), p.y); vec2 b = sign(q) * exp(-abs(q) / .42) * vec2(abs(p.x) < 9. ? .1 : 0., .08); normal = tilt(normal, vec3(b.x, 0., b.y) + vec3(cloud.g - .5, 0., mid.g - .5) * .05); normal = bump(normal, vViewPosition, fib.r * .0012 + fib.b * .001); }`,
    glow: "{ float hot = pow(smoothstep(1.5, 0., uFront - vR.x), 2.) * smoothstep(.35, 0., vR.x - uFront); totalEmissiveRadiance += vec3(1., .42, .1) * near.b * hot * .5; }",
  });
  return { material, uSheet, uLine };
}

/** Foam board: matt paper faces, a warm core at every cut edge, steel at the doors. */
export function wallMaterial(t: BoardTheme, live: Live) {
  return hook(new MeshStandardMaterial({ color: t.wall, roughness: 0.86 }), "wall", live, { uJamb: { value: new Color("#b9c1ca") } }, {
    vary: "attribute vec4 aPart; varying vec4 vPart;", copy: "vPart = aPart;", head: "uniform vec3 uJamb;",
    color: `vec3 an = abs(vRN); vec2 uv = an.y > .7 ? vR.xz : an.x > an.z ? vR.zy : vR.xy; vec3 fib = texture2D(uGrain, uv / 1.9 + vPart.w).rgb, mid = texture2D(uGrain, uv.yx / 5.3 + vPart.w * 3.).rgb;
float jamb = step(.5, vPart.z), px = fwidth(vPart.y), core = (1. - jamb) * (1. - smoothstep(${f(T / 2 - 0.027)} - px * .5, ${f(T / 2 - 0.027)} + px * .5, abs(vPart.y)));
diffuseColor.rgb *= .98 + vPart.w * .03 + (fib.r - .16) * .1 + (mid.g - .5) * .05;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .57, .44) * (.88 + (fib.b - .5) * .9 + (mid.g - .5) * .2), core);
float seam = (1. - jamb) * (1. - smoothstep(.004, .004 + max(px, .003), abs(abs(vPart.y) - ${f(T / 2 - 0.027)}))) * min(1., .008 / max(px, .004)); diffuseColor.rgb *= 1. - seam * .5;
float outer = (1. - jamb) * step(an.y, .5) * step(.04, max(vR.x * vRN.x - 7., vR.z * vRN.z - 4.5)), up = vR.y - ${f(PAPER)}, along = an.x > an.z ? vR.z : vR.x, ax = fwidth(along) + 1e-4, ay = fwidth(up) + 1e-4;
{ vec3 card = vec3(.2, .29, .42) * (.92 + (fib.r - .16) * .2 + (mid.g - .5) * .22); // a printed elevation, very faint
  float tick = abs(fract(along * 2. - .5) - .5) * .5, big = abs(fract(along - .5) - .5), l = (1. - smoothstep(.004, .004 + ax, tick)) * step(up, .07) + (1. - smoothstep(.004, .004 + ax, big)) * step(up, .12) + (1. - smoothstep(.004, .004 + ay, abs(up - .6)));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(card, vec3(.62, .72, .84), min(1., l) * .5), outer * (1. - core)); }
float brushed = texture2D(uGrain, vec2(vR.x + vR.z, vR.y * 9.) / 3.).g; diffuseColor.rgb = mix(diffuseColor.rgb, uJamb * (.94 + brushed * .12), jamb);
float h = vR.y - ${f(PAPER)}, foot = smoothstep(0., .42, h); vec3 in3 = field(vR.xz + vRN.xz * .16);
float inner = smoothstep(.34, .72, in3.r) * (1. - step(.7, vRN.y));
diffuseColor.rgb *= mix(vec3(.6, .67, .8), vec3(1.), foot * .7 + .3) * (1. - inner * .32 * (1.15 - .4 * smoothstep(0., ${f(H)}, h)));
float off = offAt(vR.xz + vRN.xz * .2) * (1. - step(.7, vRN.y)); diffuseColor.rgb *= 1. - off * .5;`,
    rough: "roughnessFactor = mix(roughnessFactor + (mid.g - .5) * .12 + core * .08, .36 + (brushed - .5) * .1, jamb);",
    metal: "metalnessFactor = jamb * .95;",
    normal: "normal = bump(normal, vViewPosition, mix(fib.r * .0006 + fib.b * .0012, fib.b * .006, core) * (1. - jamb));",
  });
}

export function copperMaterial(live: Live) {
  return hook(new MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, metalness: 1 }), "copper", live, {}, {
    vary: `attribute vec3 aColor; attribute vec2 aSurf; attribute float aNet; uniform float uNet[${NETS.length}], uAlt; varying vec3 vC; varying vec2 vS; varying float vNet;`, copy: "vC = aColor; vS = aSurf; vNet = aNet < -.5 ? -1. : uNet[int(aNet + .5)];",
    color: `if (vR.x > uFront) discard;
vec3 fib = texture2D(uGrain, vR.xz / .9).rgb, mid = texture2D(uGrain, vR.xz / 3.1).rgb; float off = vNet < -.5 ? offAt(vR.xz) : vNet, age = smoothstep(.42, .8, mid.g) * vS.y;
diffuseColor.rgb = vC * mix(vec3(1.), vec3(.74, .62, .56), age * .32) * (1. - (fib.r - .16) * .25 * vS.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))) * vec3(.86, .95, 1.1), min(1., off * 1.1) * .82) * (1. - off * .84);`,
    rough: "roughnessFactor = clamp(vS.x + (mid.g - .5) * .12 + (fib.r - .16) * .16 + age * .08 + off * .3, .1, 1.);",
    metal: "metalnessFactor = vS.y;",
    glow: "{ float hot = smoothstep(1.7, 0., uFront - vR.x); totalEmissiveRadiance += vec3(1., .28, .045) * hot * hot * 1.5 * vS.y; if (vNet > -.5) totalEmissiveRadiance += vec3(1., .33, .06) * .2 * uAlt * max(0., 1. - vNet * 2.5) * vS.y; }",
  });
}

export function tapeMaterial(live: Live) {
  return hook(new MeshStandardMaterial({ color: "#dfc48a", roughness: 0.8, transparent: true, opacity: 0.96, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), "tape", live, {}, {
    vary: "varying vec2 vT;", copy: "vT = uv;",
    color: "vec3 fib = texture2D(uGrain, vT / 1.7).rgb, crepe = texture2D(uGrain, vec2(vT.x / .55, vT.y / 6.)).rgb; diffuseColor.rgb *= .9 + (crepe.g - .5) * .16 + (fib.r - .16) * .3; diffuseColor.rgb *= 1. - .22 * smoothstep(.4, .46, abs(vT.y));",
    normal: "normal = bump(normal, vViewPosition, crepe.g * .012 + fib.r * .003);",
  });
}

/** Light slugs: the slug covers what is behind it, the pool only adds light. One material, premultiplied. */
export function pulseMaterial(color: string) {
  return new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uColor: { value: new Color(color) } },
    vertexShader: `attribute float aGlow; varying vec3 vP; varying float vGlow, vK, vUp;
void main() { vP = position; vGlow = aGlow; vK = length(instanceMatrix[0].xyz); vec4 w = instanceMatrix * vec4(position, 1.); vUp = normalize(mat3(instanceMatrix) * normal).y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; varying vec3 vP; varying float vGlow, vK, vUp;
void main() { if (vGlow > .5) { vec2 q = vec2(vP.x / .29, (vP.z + .08) / .5); float a = max(0., 1. - length(q)); gl_FragColor = vec4(mix(uColor, vec3(1., .5, .15), .4) * a * a * .2 * vK, 0.); }
  else { float head = smoothstep(-.26, .06, vP.z); gl_FragColor = vec4(mix(uColor * vec3(.9, .55, .3), mix(uColor, vec3(1., .7, .3), .35), head * (.5 + .5 * vUp)) * 1.9, 1.) * smoothstep(-.24, -.12, vP.z); }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}

/** The veil of a room without power: thin dark air that is as thick as the way the eye goes through it, so it has no visible faces. */
export const veilGeometry = (w: number, h: number, d: number): BufferGeometry => new BoxGeometry(w, h, d);
/** How dark that air is, next to the paper. */
export const VEIL = 0.55;
export function veilMaterial(color: string, half: [number, number, number]) {
  return new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uColor: { value: new Color(color).multiplyScalar(VEIL) }, uAlpha: { value: 0 }, uHalf: { value: new Vector4(...half, 0) } },
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha; uniform vec4 uHalf; varying vec3 vP; uniform mat4 modelMatrix;
void main() { vec3 o = cameraPosition - modelMatrix[3].xyz, d = normalize(vP - o), a = (-uHalf.xyz - vP) / d, b = (uHalf.xyz - vP) / d, m = max(a, b); float l = max(0., min(m.x, min(m.y, m.z)));
  gl_FragColor = vec4(uColor, uAlpha * (1. - exp(-l * 1.15)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
