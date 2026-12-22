/** The house: rooms, walls, nets and routes. Shared by the drawing, the geometry and the board. */
export type P = [number, number];
export const W = 24, D = 16, T = 0.24, H = 0.72;
// Walls as segments with door gaps: [fixed axis, coordinate, from, to, doors as [centre, width]]
export type Wall = ["x" | "z", number, number, number, [number, number][]];
export const WALLS: Wall[] = [
  ["x", -7, -4.5, 4.5, [[1.6, 1.5]]], ["x", 7, -4.5, 4.5, []], ["z", -4.5, -7, 7, []], ["z", 4.5, -7, 7, []],
  ["x", -3.7, -4.5, 4.5, [[-3, 1.1], [-0.8, 1.1], [2.4, 1.1]]], ["z", -1.7, -7, -3.7, [[-5.3, 1.1]]],
  ["z", 0, -3.7, 0.5, []], ["x", 0.5, -4.5, 4.5, [[-3, 1.1], [-0.75, 0.9], [0.75, 0.9], [3, 1.1]]],
  ["z", -1.5, 0.5, 3.4, []], ["z", 1.5, 0.5, 3.4, [[2, 1.1]]], ["x", 3.4, -4.5, 4.5, [[-3, 1.1], [-0.75, 0.9], [3, 1.1]]], ["z", 0, 3.4, 7, []],
];
export interface Room { id: string; x: number; z: number; w: number; d: number; kind: "chip" | "db" | "mem" | "queue"; at: P; size: P }
export const ROOMS: Room[] = [
  { id: "WEB", x: -7, z: -1.7, w: 3.3, d: 6.2, kind: "chip", at: [-5.3, 1.6], size: [1.5, 1.5] },
  { id: "AUTH", x: -7, z: -4.5, w: 3.3, d: 2.8, kind: "chip", at: [-5.3, -3], size: [1.1, 1.1] },
  { id: "API 1", x: -3.7, z: -4.5, w: 4.2, d: 4.5, kind: "chip", at: [-1.6, -2.2], size: [1.9, 1.9] },
  { id: "API 2", x: -3.7, z: 0, w: 4.2, d: 4.5, kind: "chip", at: [-1.6, 2.2], size: [1.9, 1.9] },
  { id: "CACHE", x: 0.5, z: -4.5, w: 2.9, d: 3, kind: "mem", at: [1.95, -3], size: [1.5, 1.5] },
  { id: "QUEUE", x: 0.5, z: -1.5, w: 2.9, d: 3, kind: "queue", at: [1.95, 0], size: [1.7, 0.7] },
  { id: "JOBS", x: 0.5, z: 1.5, w: 2.9, d: 3, kind: "chip", at: [1.95, 3], size: [1.1, 1.1] },
  { id: "DB", x: 3.4, z: -4.5, w: 3.6, d: 4.5, kind: "db", at: [5.3, -2.4], size: [1.7, 1.7] },
  { id: "DB·R", x: 3.4, z: 0, w: 3.6, d: 4.5, kind: "db", at: [5.3, 2.4], size: [1.7, 1.7] },
];
// Copper: each net is a polyline with 45° corners, drawn as `n` parallel traces.
export const NETS: { pts: P[]; n: number }[] = [
  { pts: [[-9.6, 1.6], [-5.3, 1.6]], n: 4 },
  { pts: [[-5.3, 1.6], [-5.3, -3]], n: 2 },
  { pts: [[-5.3, 1.6], [-4.4, 1.6], [-3.6, 2.4], [-2.9, 2.4], [-2.7, 2.2], [-1.6, 2.2]], n: 3 },
  { pts: [[-5.3, 0.9], [-4.6, 0.2], [-4.6, 0], [-3.8, -0.8], [-3.1, -0.8], [-1.7, -2.2], [-1.6, -2.2]], n: 3 },
  { pts: [[-5.3, -3], [-3, -3], [-2.2, -2.2], [-1.6, -2.2]], n: 2 },
  { pts: [[-1.6, -2.2], [-0.8, -2.2], [0, -3], [1.95, -3]], n: 3 },
  { pts: [[-1.6, -2.2], [-1, -1.6], [-1, -1.45], [-0.3, -0.75], [0.9, -0.75], [1.6, -0.05], [1.95, 0]], n: 2 },
  { pts: [[-1.6, 2.2], [-1, 1.6], [-1, 1.45], [-0.3, 0.75], [0.9, 0.75], [1.6, 0.05], [1.95, 0]], n: 2 },
  { pts: [[-1.6, 2.2], [-0.8, 2.2], [0, 3], [1.95, 3]], n: 2 },
  { pts: [[1.95, -3], [4.4, -3], [5, -2.4], [5.3, -2.4]], n: 3 },
  { pts: [[1.95, 0], [2.7, -0.75], [3.6, -0.75], [5.25, -2.4]], n: 2 },
  { pts: [[1.95, 0], [1.95, 3]], n: 2 },
  { pts: [[1.95, 3], [4.4, 3], [5, 2.4], [5.3, 2.4]], n: 3 },
  { pts: [[5.3, -2.4], [6.2, -1.5], [6.2, 1.5], [5.3, 2.4]], n: 2 },
];
export const ROUTES = [[0, 3, 5, 9], [0, 2, 7, 10], [0, 1, 4, 5, 9], [0, 2, 8, 12], [0, 3, 6, 11, 12]];

export const NET_ROOMS = [[0], [0, 1], [0, 3], [0, 2], [1, 2], [2, 4], [2, 5], [3, 5], [3, 6], [4, 7], [5, 7], [5, 6], [6, 8], [7, 8]];
export interface BoardTheme { sheet: string; line: string; faint: string; wall: string; copper: string; chip: string; pin: string; ink: string; pulse: string }
export const BOARD: Record<"light" | "dark", BoardTheme> = {
  light: { sheet: "#0f2744", line: "#dce9f8", faint: "rgba(150,190,232,.28)", wall: "#eef2f7", copper: "#f0a868", chip: "#1c222b", pin: "#cfd6de", ink: "#dfe8f3", pulse: "#ff7a12" },
  dark: { sheet: "#132f54", line: "#cfe2f7", faint: "rgba(127,178,229,.22)", wall: "#c9d5e3", copper: "#f0a868", chip: "#10151c", pin: "#cfd6de", ink: "#dfe8f3", pulse: "#ff7a12" },
};
/** The main route, from the edge connector to the database: the iron follows it. */
export const MAIN: P[] = ROUTES[0].flatMap((n) => NETS[n].pts);

/** Terminals of the real components (models/componentes): how far from the centre their pads end, half the width of a pad and its length. */
export const FEET: { r: P; w: number; l: number }[] = [
  { r: [1.148, 1.148], w: 0.06, l: 0.2 }, { r: [0.903, 0.903], w: 0.06, l: 0.18 }, { r: [1.402, 1.402], w: 0.06, l: 0.23 }, { r: [1.402, 1.402], w: 0.06, l: 0.23 },
  { r: [0.74, 0.795], w: 0.04, l: 0.11 }, { r: [0.842, 0.35], w: 0.112, l: 0.16 }, { r: [0.903, 0.903], w: 0.06, l: 0.18 }, { r: [1.03, 0.85], w: 0.16, l: 0.18 }, { r: [1.03, 0.85], w: 0.16, l: 0.18 },
];
/** One end of a trace, on a terminal: where the copper stops, which way it leaves, and the middle of the pad. */
export interface Pin { at: P; out: P; mid: P; w: number; l: number }
const WAY: Record<string, P> = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
/** `off`: along the side of the component. Leads: every 0.2. CACHE: banks at -0.53, 0, 0.53, leads at 0.05 and 0.15 from their middle, north and south only. QUEUE: one per capacitor, every 0.36. DB: two wide ones at 0.36, east and west only; `share` puts two traces on one. */
const pin = (room: number, side: "N" | "S" | "W" | "E", off: number, share = 0): Pin => {
  const [x, z] = ROOMS[room].at, o = WAY[side], { r, w, l } = FEET[room], d = o[0] ? r[0] : r[1], q = (k: number, e: number): P => [x + o[0] * k + Math.abs(o[1]) * e, z + o[1] * k + Math.abs(o[0]) * e];
  return { at: q(d - 0.05, off + share), out: o, mid: q(d - 0.01 - l / 2, off), w, l };
};
export type Run = (P | Pin)[];
/** Half the distance between two traces that share a terminal. */
const S = 0.085, flip = (r: P[]): P[] => r.map(([x, z]) => [x, -z]);
const [WEB, AUTH, API1, API2, CACHE, QUEUE, JOBS, DB, DBR] = ROOMS.map((_, i) => i);
const toQueue: P[][] = [[[-1, -0.76], [-0.9, -0.66], [1.49, -0.66], [1.59, -0.56]], [[-1.2, -0.59], [-1.1, -0.49], [1.15, -0.49], [1.23, -0.41]]];
const twin: P[][] = [[[6.61, -2.125], [6.71, -2.025], [6.71, -1.5], [6.285, -1.075]], [[6.44, -1.955], [6.54, -1.855], [6.54, -1.57], [6.115, -1.145]]];
/** How the copper is really laid for each net: the same rooms and doors as NETS, but every trace goes from a real terminal to a real terminal. */
export const RUNS: Run[][] = [
  [-0.4, -0.2, 0.2, 0.4].map((d, k) => { const a = 1.6 + (k - 1.5) * 0.32, b = 1.6 + d; return [[-9.6, a], [-8.7, a], [-8.7 + Math.abs(b - a), b], pin(WEB, "W", d)]; }),
  [-0.4, -0.2].map((d) => [pin(WEB, "N", d), pin(AUTH, "S", d)]),
  [[pin(WEB, "E", 0.2), [-3.98, 1.8], [-3.78, 2], pin(API2, "W", -0.2)], [pin(WEB, "E", 0.4), [-4.03, 2], [-3.83, 2.2], pin(API2, "W", 0)], [pin(WEB, "E", 0.6), [-4.08, 2.2], [-3.88, 2.4], pin(API2, "W", 0.2)]],
  [[pin(WEB, "N", 0.2), [-5.1, 0.02], [-4.26, -0.82], [-3.56, -0.82], [-3.46, -0.92], [-3.46, -1.7], [-3.36, -1.8], pin(API1, "W", 0.4)],
    [pin(WEB, "N", 0.4), [-4.9, 0.06], [-4.18, -0.66], [-3.4, -0.66], [-3.3, -0.76], [-3.3, -1.5], [-3.2, -1.6], pin(API1, "W", 0.6)],
    [pin(WEB, "N", 0.6), [-4.7, 0.1], [-4.1, -0.5], [-3.24, -0.5], [-3.14, -0.6], [-3.14, -1.32], [-3.06, -1.4], pin(API1, "W", 0.8)]],
  [[pin(AUTH, "E", 0), pin(API1, "W", -0.8)], [pin(AUTH, "E", 0.2), pin(API1, "W", -0.6)]],
  [[pin(API1, "E", -0.8), [0.94, -3], [1.04, -2.9], [1.04, -2.18], [1.14, -2.08], [1.29, -2.08], [1.37, -2.16], pin(CACHE, "S", -0.58)],
    [pin(API1, "E", -0.6), [0.78, -2.8], [0.88, -2.7], [0.88, -2.02], [0.98, -1.92], [1.8, -1.92], [1.9, -2.02], pin(CACHE, "S", -0.05)],
    [pin(API1, "E", -0.4), [0.62, -2.6], [0.72, -2.5], [0.72, -1.86], [0.82, -1.76], [2.33, -1.76], [2.43, -1.86], pin(CACHE, "S", 0.48)]],
  toQueue.map((r, k) => [pin(API1, "S", k ? 0.4 : 0.6), ...r, pin(QUEUE, "N", k ? -0.72 : -0.36)]),
  toQueue.map((r, k) => [pin(API2, "N", k ? 0.4 : 0.6), ...flip(r), pin(QUEUE, "S", k ? -0.72 : -0.36)]),
  [[pin(API2, "E", 0.6), pin(JOBS, "W", -0.2)], [pin(API2, "E", 0.8), pin(JOBS, "W", 0)]],
  [[pin(CACHE, "N", 0.05), [2, -3.98], [2.1, -4.08], [3.04, -4.08], [3.14, -3.98], [3.14, -2.945], [3.24, -2.845], pin(DB, "W", -0.36, -S)],
    [pin(CACHE, "N", 0.58), [2.53, -3.84], [2.61, -3.92], [2.88, -3.92], [2.98, -3.82], [2.98, -2.775], [3.08, -2.675], pin(DB, "W", -0.36, S)]],
  [[pin(QUEUE, "N", 0.36), [2.31, -0.75], [2.41, -0.85], [3.68, -0.85], [3.78, -0.95], [3.78, -2.025], [3.88, -2.125], pin(DB, "W", 0.36, -S)],
    [pin(QUEUE, "N", 0.72), [2.67, -0.58], [2.77, -0.68], [3.85, -0.68], [3.95, -0.78], [3.95, -1.855], [4.05, -1.955], pin(DB, "W", 0.36, S)]],
  [[pin(QUEUE, "S", 0), [1.95, 0.9], [1.75, 1.1], pin(JOBS, "N", -0.2)], [pin(QUEUE, "S", 0.36), [2.31, 0.83], [1.95, 1.19], pin(JOBS, "N", 0)]],
  [[pin(JOBS, "E", -0.2), [3.72, 2.8], [3.845, 2.675], pin(DBR, "W", 0.36, -S)], [pin(JOBS, "E", 0), [3.79, 3], [3.945, 2.845], pin(DBR, "W", 0.36, S)]],
  twin.map((r, k) => [pin(DB, "E", 0.36, k ? S : -S), ...r, ...flip([...r].reverse()), pin(DBR, "E", -0.36, k ? -S : S)]),
];
/** The crystal of JOBS feeds two of its own leads. */
const xtal = (x: number): Pin => ({ at: [x, 1.9], out: [0, 1], mid: [x, 1.88], w: 0.075, l: 0.16 });
export const LOCAL: Run[] = [[xtal(2.17), pin(JOBS, "N", 0.2)], [xtal(2.955), [2.955, 2.52], [2.875, 2.6], pin(JOBS, "E", -0.4)]];
/** Where the copper crosses a wall that has no door, the wall gets a cable notch: [x, z, width]. */
export const NOTCH: [number, number, number] = [6.2, 0, 0.46];
export const VIAS: P[] = [[-6.4, 3.6], [-6, 3.6], [-5.6, 3.6], [-3, 3.9], [-2.6, 3.9], [-2, -4], [6.6, -0.6], [6.6, 0.6], [0, -4], [2.9, 1.1], [6.5, -4], [4, 4]];
