/** The packed models, asked for as soon as the page script runs and not when the 3D code has arrived. This module must stay free of three.js. */
const MODELS = Object.values(import.meta.glob<string>("./models/*.glb", { query: "?url", import: "default", eager: true }));
const SCANS = Object.values(import.meta.glob<string>("./textures/*.avif", { query: "?url", import: "default", eager: true }));

const early = new Map<string, Promise<ArrayBuffer>>();
async function get(url: string, onBytes?: (n: number) => void) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  if (!onBytes || !r.body) return r.arrayBuffer();
  const parts: BlobPart[] = [], reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(parts).arrayBuffer();
    parts.push(value); onBytes(value.length);
  }
}
/** `onBytes` hears every piece that arrives. A failure waits for whoever takes the file. */
export function fetchEarly(onBytes: (n: number) => void) {
  for (const url of MODELS) { const p = get(url, onBytes); p.catch(() => {}); early.set(url, p); }
  for (const url of SCANS) new Image().src = url;
}
/** Each early copy is handed out once, so it does not stay in memory. Later ones come from the browser's cache. */
export function take(url: string) {
  const p = early.get(url) ?? get(url);
  early.delete(url);
  return p;
}
