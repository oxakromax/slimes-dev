// raw.glb + tex/*.png -> <name>.glb (avif + meshopt). Usage: node models/lib/pack.mjs <name> [--size 1024] [--normal 512] [--q 82]
import { NodeIO, ImageUtils } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureAVIF } from '@gltf-transform/extensions'; import { dedup, prune, weld, meshopt } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import { existsSync, readdirSync, statSync } from 'fs'; import { fileURLToPath } from 'url'; import { dirname, join } from 'path';
const [name, ...rest] = process.argv.slice(2), opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : +rest[i + 1]; }, dir = join(dirname(fileURLToPath(import.meta.url)), '..', name);
await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(join(dir, 'raw.glb')); doc.createExtension(EXTTextureAVIF).setRequired(true);
// Each material may have its own set: tex/base.png for "atlas", tex/<material>/base.png for the others.
for (const m of doc.getRoot().listMaterials()) {
  const at = m.getName() === 'atlas' ? join(dir, 'tex') : join(dir, 'tex', m.getName()); if (!existsSync(join(at, 'base.png'))) continue;
  const tex = async (f, size, q) => doc.createTexture(f).setMimeType('image/avif').setImage(await sharp(join(at, f + '.png')).resize({ width: size, withoutEnlargement: true }).removeAlpha().avif({ quality: q, chromaSubsampling: f === 'base' ? '4:2:0' : '4:4:4', effort: 5 }).toBuffer());
  const size = opt('size', 1024), orm = await tex('orm', opt('orm', Math.min(size, 512)), opt('oq', 72));
  m.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(await tex('base', size, opt('q', 66))).setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setNormalTexture(await tex('normal', opt('normal', size), opt('nq', 84)));
}
await doc.transform(dedup(), prune({ keepAttributes: false }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(join(dir, name + '.glb'), doc);
let tris = 0, prims = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { prims++; tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; }
console.log(name, 'KB', Math.round(statSync(join(dir, name + '.glb')).size / 1024), 'triangles', tris, 'draw calls', prims, 'textures', doc.getRoot().listTextures().map((t) => `${t.getName()} ${t.getSize()?.join('x')} ${Math.round(t.getImage().length / 1024)}KB`).join(', '), 'nodes', doc.getRoot().listNodes().map((n) => n.getName()).join(' '));
