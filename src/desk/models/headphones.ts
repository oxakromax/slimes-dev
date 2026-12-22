import { MeshStandardMaterial } from "three";
import url from "./headphones.glb?url";
import { drawing, load, swap, type Make } from "./kit";
/** Open-back hi-fi headphones for Swell. Nothing moves. The orange ring is the right channel, as the red mark on a hi-fi lead. */
const make: Make = async () => {
  const { root, part } = await load(url);
  const map = drawing(512, 256, (g) => {
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [i, c] of ["L", "R"].entries()) { g.fillStyle = "#1d232c"; g.font = '700 190px "Inter Variable"'; g.fillText(c, 128 + 256 * i, 138); }
  });
  map.flipY = false; // glTF convention
  const m = swap(part("mark"), new MeshStandardMaterial({ map, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.castShadow = false;
  return { root, footprint: [8.6, 7.4], angle: 0.16 };
};
export default make;
