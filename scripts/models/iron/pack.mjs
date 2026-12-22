// Same as lib/pack.mjs, with coarser vertex data (the shared one keeps 16-bit normals, which alone cost 100 KB here) and its own size per texture.
import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url'; import { join, dirname } from 'path'; import { statSync } from 'fs';
const dir = dirname(fileURLToPath(import.meta.url)), lib = join(dir, '../lib/'), rq = createRequire(join(lib, 'pack.mjs')), get = (n) => import(pathToFileURL(rq.resolve(n)).href);
const { NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS, EXTTextureAVIF } = await get('@gltf-transform/extensions'), { dedup, prune, weld, quantize, meshopt } = await get('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder } = await get('meshoptimizer'), sharp = (await get('sharp')).default;
await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), doc = await io.read(join(dir, 'raw.glb')); doc.createExtension(EXTTextureAVIF).setRequired(true);
const SETS = { atlas: { at: 'tex', base: [1024, 60], normal: [1024, 62], orm: [512, 58] }, bench: { at: 'tex/bench', base: [1024, 49], normal: [768, 54], orm: [512, 52] } }, kb = [];
for (const m of doc.getRoot().listMaterials()) {
  const s = SETS[m.getName()]; if (!s) continue;
  const tex = async (f) => { const b = await sharp(join(dir, s.at, f + '.png')).resize({ width: s[f][0] }).removeAlpha().avif({ quality: s[f][1], chromaSubsampling: f === 'base' ? '4:2:0' : '4:4:4', effort: 7 }).toBuffer(); kb.push(`${m.getName()}/${f} ${s[f][0]} ${Math.round(b.length / 1024)}KB`); return doc.createTexture(f).setMimeType('image/avif').setImage(b); };
  const orm = await tex('orm'); m.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(await tex('base')).setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setNormalTexture(await tex('normal'));
}
const Q = { quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 12 };
await doc.transform(dedup(), prune({ keepAttributes: false }), quantize(Q), weld(), meshopt({ encoder: MeshoptEncoder, level: 'high', ...Q })); await io.write(join(dir, 'cautin.glb'), doc);
let tris = 0, v = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { tris += p.getIndices().getCount() / 3; v += p.getAttribute('POSITION').getCount(); }
console.log('cautin KB', (statSync(join(dir, 'cautin.glb')).size / 1024).toFixed(1), 'triangles', tris, 'vertices', v, kb.join(', '));
