import { Group, type Mesh, type Texture, Vector3 } from "three";
import { damp } from "./stage";
import type { Make, Model } from "./models/kit";
import envelopes from "./models/envelopes";
import headphones from "./models/headphones";
import timer from "./models/timer";
import map from "./models/map";
import mouse from "./models/mouse";
import type { Words } from "./words";
import monitor from "./models/monitor";

/** One object per project, in the order of the list on the page. */
export const BENCH: [string, Make][] = [
  ["Prospecta", envelopes], ["Swell", headphones], ["root-lease", timer], ["Eventus", map], ["mousecraft", mouse], ["UiPath Monitor", monitor],
];
export interface Kit {
  group(x: number, z: number, a?: number, to?: Group): Group;
  sit(to: Group, w: number, d: number, x?: number, z?: number, o?: number): void;
  tag(s: string, w: number, h: number, c?: string, px?: number, back?: string): Mesh;
}

/** On a phone the objects take one more row, so the whole group stands further down, clear of the phone and the tray. */
export const LOWER = 8;

/** The small projects, laid out on a free corner of the table. */
export class Bench {
  private items: { at: Group; g: Group; y: number; model: Model }[] = [];

  constructor(root: Group, { group, sit, tag }: Kit, private centre: Vector3, ink: { sheet: string; line: string }, models: Model[]) {
    models.forEach((model, i) => {
      const at = group(0, 0, 0, root), floor = group(0, 0, model.angle, at), g = group(0, 0, model.angle, at), [w, d] = model.footprint;
      sit(floor, w, d, 0, 0, 0.42); g.add(model.root);
      const name = tag(BENCH[i][0], 5.4, 0.98, ink.line, 118, ink.sheet); name.position.set(0, 0.06, (d * Math.cos(model.angle) + w * Math.sin(Math.abs(model.angle))) / 2 + 0.95); at.add(name);
      this.items.push({ at, g, y: 0, model });
    });
    this.arrange(true);
  }

  dusk(k: number) { for (const { model } of this.items) model.dusk?.(k); }
  say(words: Words): (() => Texture)[] { return this.items.flatMap(({ model }) => model.say?.(words) ?? []); }

  /** Three by two on a wide screen, two by three on a phone. */
  arrange(wide: boolean) {
    const cols = wide ? 3 : 2, rows = 6 / cols, px = wide ? 9.6 : 9.2, pz = wide ? 10.4 : 10;
    this.items.forEach((o, i) => o.at.position.set(this.centre.x + ((i % cols) - (cols - 1) / 2) * px, 0, this.centre.z + (wide ? 0 : LOWER) + (Math.floor(i / cols) - (rows - 1) / 2) * pz));
  }
  /** The object under a point of the table, or -1. */
  pick(x: number, z: number) { return this.items.findIndex(({ at }) => Math.abs(x - at.position.x) < 4 && Math.abs(z - at.position.z) < 3.6); }

  update(dt: number, open: boolean, since: number, hot: number) {
    let moving = false;
    this.items.forEach((o, i) => {
      const t = since - 0.25 - i * 0.13, want = hot === i ? 1.1 : open && hot < 0 && t > 0 && t < 0.42 ? 0.9 : 0, y = damp(o.y, want, want ? 9 : 6, dt);
      if (Math.abs(y - o.y) > 0.0005) moving = true; o.y = y; o.g.position.y = y; o.g.rotation.y = o.model.angle + y * 0.05;
      if (o.model.update?.(dt, { hot: hot === i, since, open })) moving = true;
    });
    return moving;
  }
}
