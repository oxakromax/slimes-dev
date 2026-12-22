import url from "./mouse.glb?url";
import { load, type Make } from "./kit";
/** A notch is one tooth of the wheel. When the reader points at the mouse it rolls a few notches and eases to a stop. */
const NOTCH = (Math.PI * 2) / 32;
const make: Make = async () => {
  const { root, part } = await load(url), wheel = part("wheel"); let was = false, turn = 0, goal = 0;
  return { root, footprint: [3.8, 6], angle: 0.6,
    update(dt, { hot }) { if (hot && !was) goal += NOTCH * 7; was = hot; if (goal - turn > 1e-3) { turn += (goal - turn) * (1 - Math.exp(-dt * 4.5)); wheel.rotation.x = -turn; } return false; } };
};
export default make;
