"""Status monitor for a fleet of software robots: cast head hung between the arms of a steel yoke, clamped by two knurled knobs.
Clay check: blender -b --factory-startup -P models/monitor/build.py -- --clay.  Pack with the flags in run.sh.
Face frame F: origin in the middle of the front panel, x right, y up the slope, z out of the face. TILT, PIVOT and the layout are repeated in monitor.ts."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, numpy as np
from mathutils import Matrix, Vector
bl.reset(); D = bl.HERE(__file__); CLAY = "--clay" in sys.argv; SIZE = 256 if CLAY else 1024; tau = math.tau; I = Matrix.Identity(4)
TILT, PIVOT, PZ = math.radians(30), (0, -0.1, 2.2), -0.5
F = Matrix.Translation(PIVOT) @ Matrix.Rotation(math.pi / 2 - TILT, 4, "X") @ Matrix.Translation((0, 0, -PZ))
HW, HH, RIM, CR = 2.7, 1.875, 0.14, 0.56                      # head: half width, half height, wall, corner radius
SX, SY, SW, SH, FL = -0.5, 0.272, 1.75, 1.128, 0.2            # screen: centre, half size, width of its frame
LX, PITCH, LR = 2.0, SH / 2, 0.19                              # lamps: one per row of the screen
KX, KY, KS = 2.0, -1.3, 0.8                                       # brightness knob
SPLIT, BACK = -0.95, -1.55

# ---------- materials ----------
def nodes(t):
    L = t.links.new
    def n(kind, **k):
        x = t.nodes.new("ShaderNode" + kind)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def M(op, a, b=0.0):
        x = n("Math", operation=op)
        for i, v in enumerate((a, b)):
            if hasattr(v, "links"): L(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def R(v, a, b, lo=0.0, hi=1.0):
        x = n("MapRange"); L(v, x.inputs[0])
        for i, k in enumerate((a, b, lo, hi)): x.inputs[i + 1].default_value = k
        return x.outputs[0]
    def X(f, a, b):
        x = n("Mix", data_type="RGBA"); s = [i for i in x.inputs if i.type == "RGBA"]
        if hasattr(f, "links"): L(f, x.inputs[0])
        else: x.inputs[0].default_value = f
        for sk, v in zip(s, (a, b)):
            if hasattr(v, "links"): L(v, sk)
            else: sk.default_value = bl.srgb(v)
        return next(o for o in x.outputs if o.type == "RGBA")
    def noise(scale, detail=3, rough=0.55, stretch=None):
        x = n("TexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough; v = n("TexCoord").outputs["Object"]
        if stretch: q = n("Mapping"); q.inputs["Scale"].default_value = stretch; L(v, q.inputs["Vector"]); v = q.outputs[0]
        L(v, x.inputs["Vector"]); return x.outputs[0]
    def edge(): return n("Attribute", attribute_name="edge").outputs["Fac"]
    def bump(b, h, dist, strength=1.0):
        x = n("Bump"); x.inputs["Distance"].default_value = dist; x.inputs["Strength"].default_value = strength; L(h, x.inputs["Height"]); L(x.outputs[0], b.inputs["Normal"])
    return L, n, M, R, X, noise, edge, bump

def enamel():
    m, t, b = bl.mat("enamel", "#27405f", 0.42); L, n, M, R, X, noise, edge, bump = nodes(t); e = edge()
    c = X(R(noise(0.7, 4), 0.35, 0.7), "#26405f", "#2a4566"); rub = M("MULTIPLY", e, R(noise(1.6, 4), 0.35, 0.8)); c = X(M("MULTIPLY", rub, 0.55), c, "#5a7695")
    chip = M("MULTIPLY", R(e, 0.55, 0.9), R(noise(3.1, 5, 0.72), 0.86, 0.88)); c = X(chip, c, "#aeb7c0"); L(c, b.inputs["Base Color"])
    z = n("SeparateXYZ"); L(n("TexCoord").outputs["Object"], z.inputs[0]); dust = R(z.outputs[2], 1.2, 0.3)
    L(M("ADD", M("SUBTRACT", R(noise(5, 4), 0.3, 0.75, 0.38, 0.47), M("MULTIPLY", rub, 0.08)), M("MULTIPLY", dust, 0.1)), b.inputs["Roughness"]); L(M("MULTIPLY", chip, 0.9), b.inputs["Metallic"])
    bump(b, M("SUBTRACT", M("MULTIPLY", noise(26, 2), 0.22), M("MULTIPLY", chip, 0.5)), 0.02, 0.8); return m
def plain(name, color, rough, metal=0.0, light=None, brushed=False):
    m, t, b = bl.mat(name, color, rough, metal); L, n, M, R, X, noise, edge, bump = nodes(t)
    L(X(M("MULTIPLY", edge(), 0.6), color, light or color), b.inputs["Base Color"]); L(R(noise(2.2, 4, stretch=(0.5, 14, 14)) if brushed else noise(7, 4), 0.3, 0.75, rough - (0.03 if brushed else 0.06), rough + (0.05 if brushed else 0.1)), b.inputs["Roughness"]); return m
ENAMEL = enamel(); YOKE = plain("yoke", "#b7c0c9", 0.42, 1.0, "#e6ebef", True); RUBBER = plain("rubber", "#1b1e23", 0.86); GRIP = plain("grip", "#222a35", 0.46, 0.0, "#56616f")
DARK = plain("dark", "#1d232c", 0.5, 0.0, "#4a5563"); STEEL = plain("steel", "#c9d1da", 0.28, 1.0, "#eef2f5"); PIT = plain("pit", "#0c1118", 0.8)

# ---------- modelling ----------
def finish(o, edges=None):
    if edges is not None: a = o.data.attributes.new("edge", "FLOAT", "POINT"); a.data.foreach_set("value", edges)
    bl.active(o); bpy.ops.object.shade_smooth(); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o
def unroll(o, uvs):
    """UVs in real units, one per corner in face order: atlas space is shared out later."""
    d = o.data.uv_layers.new(name="uv").data; d.foreach_set("uv", np.array(uvs, np.float32).ravel())
def sheet(name, rows, material, edge=(), cap0=None, cap1=None, cuts=1):
    """Quads between closed loops, counter-clockwise seen from the end. `edge` lists the rows that are worn. A capped sheet unrolls as a disc, an open one as `cuts` strips."""
    k = len(rows[0]); v = [Vector(p) for r in rows for p in r]; f, uv = [], []; e = [1.0 if i in edge else 0.0 for i, r in enumerate(rows) for _ in r]; m = len(rows)
    prof = [0.0]
    for i in range(1, m): prof.append(prof[-1] + float(np.median([(rows[i][j] - rows[i - 1][j]).length for j in range(k)])))
    if cap0 is not None or cap1 is not None:
        z0 = 0 if cap0 is not None else m - 1; base = rows[z0]; c0 = c = Vector(cap0 if cap0 is not None else cap1); nz = sum(((base[j] - c).cross(base[(j + 1) % k] - c) for j in range(k)), Vector()).normalized(); ax = (base[0] - c); ax = (ax - nz * ax.dot(nz)).normalized(); ay = nz.cross(ax)
        P = [Vector(((p - c).dot(ax), (p - c).dot(ay))) for p in base]; T = [(P[(j + 1) % k] - P[j - 1]).normalized() for j in range(k)]; s = 1 if cap0 is None else -1
        at_ = lambda i, j, end: ((P[j % k].x + T[j % k].y * abs(prof[i] - prof[z0])) * s, P[j % k].y - T[j % k].x * abs(prof[i] - prof[z0]))
    else:
        big = max(rows, key=lambda r: sum((r[j] - r[j - 1]).length for j in range(k))); run = [0.0]
        for j in range(k): run.append(run[-1] + (big[(j + 1) % k] - big[j]).length)
        # neighbours in the strip share a column; each cut starts a new island
        at_ = lambda i, j, end: (run[j], prof[i] + ((j - end) * cuts // k) * 1e4)
    for i in range(m - 1):
        for j in range(k): a, b = i * k + j, i * k + (j + 1) % k; f.append((a, b, b + k, a + k)); uv += [at_(i, j, 0), at_(i, j + 1, 1), at_(i + 1, j + 1, 1), at_(i + 1, j, 0)]
    for c, r in ((cap0, 0), (cap1, m - 1)):
        if c is None: continue
        v.append(Vector(c)); e.append(0.0); q = len(v) - 1; up = r > 0 or cap0 is None
        for j in range(k):
            x, y = r * k + j, r * k + (j + 1) % k; f.append((x, y, q) if up else (y, x, q)); A, B = at_(r, j, 0), at_(r, j + 1, 1); uv += [A, B, (0, 0)] if up else [B, A, (0, 0)]
    o = bl.obj(name, [tuple(p) for p in v], f, material); unroll(o, uv); return finish(o, e)
def quad(name, fr, pts, m):
    o = bl.obj(name, [fr @ Vector(p) for p in pts], [(0, 1, 2, 3)], m); unroll(o, [p[:2] for p in pts]); return finish(o, [0.0] * 4)
def lathe(name, prof, material, frame, seg=32, edge=(), wave=None, cap=True):
    rows = [[frame @ Vector(((r - (wave(j, i) if wave else 0)) * math.sin(-tau * j / seg), (r - (wave(j, i) if wave else 0)) * math.cos(tau * j / seg), z)) for j in range(seg)] for i, (r, z) in enumerate(prof) if r > 0]
    return sheet(name, rows, material, edge, cap1=frame @ Vector((0, 0, prof[-1][1])) if cap and prof[-1][0] == 0 else None)
def rr(w, h, r, z, frame=F, n=9, at=(0, 0)):
    """Rounded rectangle, counter-clockwise."""
    r = max(r, 1e-3); return [frame @ Vector((at[0] + sx * (w - r) + r * math.cos(a), at[1] + sy * (h - r) + r * math.sin(a), z)) for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in [math.pi / 2 * (q + i / (n - 1)) for i in range(n)]]
head = lambda off, z: rr(HW + off, HH + off, CR + off, z)
at = lambda x, y, z=0.0, fr=F: fr @ Matrix.Translation((x, y, z))
def screw(fr, r, turn):
    o = [lathe("screw", [(r * 1.25, 0.0), (r * 1.25, 0.004), (r, 0.006), (r, 0.022), (r * 0.8, 0.034), (0, 0.037)], STEEL, fr, 14, edge=(3, 4))]
    c, q = math.cos(turn), math.sin(turn); w, h = r * 0.82, r * 0.14
    o.append(quad("slot", fr, [(a * c - b * q, a * q + b * c, 0.04) for a, b in ((-w, -h), (w, -h), (w, h), (-w, h))], PIT)); return o
def grille(fr, w, h, r, pitch, bar, m=DARK, rise=0.05):
    """Frame with upright bars over a dark floor."""
    o = [sheet("lip", [rr(w, h, r, 0, fr, 7), rr(w, h, r, rise - 0.015, fr, 7), rr(w - 0.015, h - 0.015, r - 0.015, rise, fr, 7), rr(w - 0.045, h - 0.045, r - 0.045, rise, fr, 7), rr(w - 0.055, h - 0.055, r - 0.055, 0.006, fr, 7)], m, edge=(1, 2)),
         sheet("floor", [rr(w - 0.05, h - 0.05, r - 0.05, 0.006, fr, 7)], PIT, cap1=fr @ Vector((0, 0, 0.006)))]
    n = int((w - 0.1) / pitch)
    for i in range(-n, n + 1):
        x = i * pitch; e = max(0, abs(x) - (w - r)); y = h - r + math.sqrt(max(0, r * r - e * e)) - 0.05
        if y < 0.05: continue
        p = [(-bar, 0.006), (-bar * 0.55, rise - 0.006), (bar * 0.55, rise - 0.006), (bar, 0.006)]; v = [fr @ Vector((x + a, s * y, z)) for s in (1, -1) for a, z in p]
        b = bl.obj("bar", v, [(j, j + 4, j + 5, j + 1) for j in range(3)], m); t = (0, 0.05, 0.05 + bar, 0.1 + bar); unroll(b, [(t[a % 4], -y if a > 3 else y) for j in range(3) for a in (j, j + 4, j + 5, j + 1)]); o.append(finish(b, [0, .6, .6, 0] * 2))
    return o

body = []
# front casting: lower edge at the joint, straight wall, rolled rim, inner wall down to the panel
r = 0.075; roll = [(-0.02 - r * (1 - math.cos(a)), 0.15 - r * (1 - math.sin(a))) for a in [math.pi / 2 * i / 4 for i in range(5)]]
ribs = [p for z in (-0.8, -0.62, -0.44, -0.26) for p in ((-0.012, z - 0.058), (0.028, z - 0.034), (0.028, z + 0.034), (-0.012, z + 0.058))]
prof = [(-0.09, SPLIT), (-0.02, SPLIT), (0.0, SPLIT + 0.02), (0.0, SPLIT + 0.04)] + ribs + [(-0.018, 0.0)] + roll + [(-RIM + 0.02, 0.15), (-RIM, 0.13), (-RIM - 0.012, -0.02)]
body.append(sheet("front", [head(*p) for p in prof], ENAMEL, edge=(2, *(i for k in range(4) for i in (5 + 4 * k, 6 + 4 * k)), 22, 23, 24, 25), cuts=4))
# rear cover: tapers like a cast lid
gap = 0.035; rear = [(-0.62, BACK), (-0.56, BACK), (-0.5, BACK + 0.015), (-0.45, BACK + 0.055), (-0.42, BACK + 0.11), (-0.1, SPLIT - 0.2), (-0.055, SPLIT - 0.15), (-0.02, SPLIT - 0.1), (-0.005, SPLIT - gap - 0.02), (-0.025, SPLIT - gap), (-0.09, SPLIT - gap)]
rear = [(max(o, -0.54) if i else -0.555, z) for i, (o, z) in enumerate(rear)]
body.append(sheet("rear", [head(*p) for p in rear], ENAMEL, edge=(2, 3, 5, 6, 8), cap0=F @ Vector((0, 0, BACK))))
body.append(sheet("gasket", [head(-0.05, SPLIT - gap - 0.01), head(-0.05, SPLIT + 0.01)], RUBBER))
# screen frame
fr = lambda w, z, r=0.07: rr(SW + w, SH + w, r, z, F, 5, (SX, SY))
body.append(sheet("frame", [fr(FL, 0, 0.12), fr(FL, 0.085, 0.12), fr(FL - 0.02, 0.105, 0.1), fr(0.062, 0.105, 0.05)], DARK, edge=(1, 2), cuts=4))
body.append(sheet("chamfer", [fr(0.066, 0.1, 0.05), fr(0.06, 0.124, 0.05), fr(0.03, 0.128, 0.04), fr(-0.012, 0.05, 0.02), fr(-0.014, 0.03, 0.02)], STEEL, edge=(1, 2), cuts=4))
for i, (x, y) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): body += screw(at(SX + x * (SW + 0.128), SY + y * (SH + 0.128), 0.103), 0.04, 0.4 + i * 1.1)
for i, (x, y) in enumerate(((2.36, 1.53), (-2.36, -1.53))): body += screw(at(x, y, 0.0), 0.055, 1.0 + i * 0.8)
for i in range(4): body.append(lathe("socket", [(LR + 0.065, 0), (LR + 0.065, 0.075), (LR + 0.05, 0.092), (LR + 0.02, 0.092), (LR + 0.004, 0.03)], STEEL, at(LX, SY + (1.5 - i) * PITCH), 28, edge=(1, 2), cap=False))
body += grille(at(-1.36, -1.385), 0.8, 0.165, 0.165, 0.098, 0.026)
# brightness knob
kn = at(KX, KY) @ Matrix.Scale(KS, 4); flute = lambda j, i: (0.0, 0.002, 0.02, 0.002)[j % 4] if i in (1, 2) else 0
body += [lathe("skirt", [(0.36, 0.0), (0.36, 0.045), (0.348, 0.06), (0.27, 0.075), (0.27, 0.1)], STEEL, kn, 40, edge=(1, 2), cap=False),
         lathe("grip", [(0.27, 0.08), (0.305, 0.1), (0.292, 0.33), (0.27, 0.36)], GRIP, kn, 104, edge=(2, 3), wave=flute, cap=False),
         lathe("crown", [(0.272, 0.35), (0.272, 0.362), (0.255, 0.378), (0.235, 0.378), (0.12, 0.362), (0, 0.358)], STEEL, kn, 40, edge=(1, 2))]
a = math.radians(52); body.append(quad("mark", kn, [(x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a), z) for x, y, z in ((-0.02, 0.1, 0.366), (0.02, 0.1, 0.366), (0.02, 0.232, 0.3815), (-0.02, 0.232, 0.3815))], PIT))
# back: vent, screws, power socket
bk = lambda x, y, z=0.0: F @ Matrix.Translation((x, y, BACK - z)) @ Matrix.Rotation(math.pi, 4, "Y")
body += grille(bk(0, 0.3), 1.55, 0.62, 0.16, 0.2, 0.055, rise=0.045)
for i, (x, y) in enumerate(((-1.85, 1.03), (1.85, 1.03), (1.85, -1.03), (-1.85, -1.03))): body += screw(bk(x, y), 0.07, i * 0.7)
so = bk(-1.0, -0.82)
body += [lathe("flange", [(0.33, 0), (0.33, 0.03), (0.315, 0.045), (0.2, 0.045)], DARK, so, 32, edge=(1, 2), cap=False), lathe("shell", [(0.205, 0.04), (0.205, 0.1), (0.19, 0.115), (0.19, 0.145), (0.205, 0.16), (0.205, 0.23), (0.19, 0.245), (0.16, 0.245), (0.15, 0.235), (0.15, 0.08)], STEEL, so, 28, edge=(1, 4, 5, 6, 7), cap=False),
         lathe("well", [(0.151, 0.085), (0, 0.085)], PIT, so, 20)]
for a in (45, 135, 225, 315): x, y = math.cos(math.radians(a)), math.sin(math.radians(a)); body.append(lathe("pin", [(0.02, 0.08), (0.02, 0.19), (0, 0.2)], STEEL, so @ Matrix.Translation((x * 0.075, y * 0.075, 0)), 8))
for s in (-1, 1): body += screw(so @ Matrix.Translation((s * 0.265, 0, 0.043)), 0.032, 0.5)

# yoke: one strip of plate, bent twice; its arms taper up to the pivot
def yoke():
    T, X0, Z0, B = 0.11, HW + 0.05, 0.15, 0.24; py, pz = PIVOT[1], PIVOT[2]; rt = 0.4; st = []       # stations: x, z, normal towards the inside, y0, y1
    ease = lambda t: t * t * (3 - 2 * t)
    def width(z):
        if z > pz: h = math.sqrt(max(0, rt * rt - (z - pz) ** 2)); return py - h, py + h
        t = 1 - (z - Z0) / (pz - Z0); k = t ** 1.7; return py - rt + k * (-1.62 - py + rt), py + rt + k * (1.28 - py - rt)
    for i in range(1, 9): st.append((X0, pz + rt * math.cos(math.pi / 2 * i / 8 * 1.0), (-1, 0)))
    for i in range(1, 13): st.append((X0, pz + (Z0 + T + B - pz) * i / 12, (-1, 0)))
    for i in range(1, 15): a = math.pi / 2 * i / 14; st.append((X0 - B - (T * 0) + B * math.cos(a), Z0 + T + B - B * math.sin(a), (-math.cos(a), math.sin(a))))
    full = st + [(-x, z, (-n[0], n[1])) for x, z, n in st[::-1]]; v, f = [], []
    for x, z, n in full:
        w = width(z); o = (x - n[0] * T, z - n[1] * T); v += [(x, w[0], z), (x, w[1], z), (o[0], w[1], o[1]), (o[0], w[0], o[1])]
    m = len(full)
    for i in range(m - 1):
        for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; f.append((a, a + 4, b + 4, b))
    f += [(0, 1, 2, 3), tuple(range((m - 1) * 4, m * 4))[::-1]]; o = bl.obj("yoke", v, f, YOKE); import bmesh
    q = bmesh.new(); q.from_mesh(o.data); bmesh.ops.recalc_face_normals(q, faces=q.faces); q.to_mesh(o.data); q.free(); o = bl.apply(bl.bevel(o, 0.022, 2, 50))
    bl.active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    l = o.data.uv_layers.active; l.name = "uv"; uv = np.empty(len(l.data) * 2, np.float32); l.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    flat = sum(abs(sum(uv[a][0] * uv[b][1] - uv[b][0] * uv[a][1] for a, b in zip(p.loop_indices, list(p.loop_indices)[1:] + [p.loop_indices[0]]))) / 2 for p in o.data.polygons)
    l.data.foreach_set("uv", (uv * math.sqrt(sum(p.area for p in o.data.polygons) / flat)).ravel()); return o
body.append(yoke())
for x in (-2.2, 2.2):
    for y in (-1.17, 0.9): body.append(lathe("foot", [(0.27, 0.0), (0.29, 0.02), (0.29, 0.16)], RUBBER, Matrix.Translation((x, y, 0)), 40, cap=False))
# pivots: cast boss on the head, washer, knurled clamp knob
for s in (-1, 1):
    ax = Matrix.Translation(PIVOT) @ Matrix.Rotation(s * math.pi / 2, 4, "Y") @ Matrix.Translation((0, 0, HW - 0.02)); FLT = lambda j, i: (0.0, 0.004, 0.03, 0.004)[j % 4] if i in (1, 2) else 0
    body += [lathe("boss", [(0.45, 0), (0.45, 0.045), (0.42, 0.07)], ENAMEL, ax, 32, cap=False), lathe("washer", [(0.3, 0.17), (0.3, 0.2), (0.28, 0.215), (0.2, 0.215)], STEEL, ax, 28, edge=(1, 2), cap=False),
             lathe("clamp", [(0.33, 0.2), (0.375, 0.225), (0.37, 0.4), (0.34, 0.435), (0.25, 0.44)], GRIP, ax, 88, edge=(2, 3), wave=FLT, cap=False),
             lathe("cap", [(0.25, 0.43), (0.25, 0.447), (0.235, 0.458), (0.1, 0.45), (0, 0.45)], STEEL, ax, 28, edge=(1, 2)), lathe("hex", [(0.092, 0.4505), (0.088, 0.4525), (0, 0.4525)], PIT, ax, 6)]
body = bl.join("cuerpo", body)

blank = lambda n: bpy.data.materials.new(n)
panel = bl.apply(sheet("panel", [head(-RIM - 0.004, 0.0)], blank("panel"), cap1=F @ Vector((0, 0, 0)))); panel.name = "panel"
screen = finish(bl.obj("pantalla", [F @ Vector((SX + x * (SW + 0.01), SY + y * (SH + 0.01), 0.045)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], blank("screen"))); screen = bl.apply(screen)
glass = blank("lamp"); lamps = bl.join("lamparas", [lathe("lens", [(LR + 0.012, 0.035), (LR + 0.004, 0.1), (LR * 0.87, 0.165), (LR * 0.64, 0.205), (LR * 0.34, 0.228), (0, 0.235)], glass, at(LX, SY + (1.5 - i) * PITCH), 24) for i in range(4)])

# ---------- atlas: more texels where the macro looks, fewer underneath ----------
def density(o):
    me = o.data; names = [m.name for m in me.materials]; w = np.empty(len(me.polygons), np.float32); inv = F.inverted()
    for p in me.polygons:
        n = names[p.material_index]; k = {"enamel": 1.0, "steel": 1.4, "grip": 0.8, "dark": 0.9, "yoke": 0.6, "rubber": 0.35, "pit": 0.35}[n]; c = inv @ p.center
        if c.z < -0.9: k *= 0.6
        if n == "yoke" and (abs(p.center.x) < 2.4 and p.normal.z > -0.5 or p.normal.z < -0.6): k = 0.3 if p.normal.z > 0 else 0.12
        w[p.index] = k
    return w
W = density(body)
def islands(o):
    """Every island takes one scale: the largest that its faces ask for."""
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); par = list(range(len(me.polygons)))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    seen = {}
    for p in me.polygons:
        for l in p.loop_indices: r = seen.setdefault((me.loops[l].vertex_index, round(float(uv[l, 0]), 5), round(float(uv[l, 1]), 5)), p.index); a, b = root(r), root(p.index); par[a] = b
    g = {}
    for p in me.polygons: g.setdefault(root(p.index), []).append(p.index)
    for fs in g.values():
        k = max(W[i] for i in fs)
        for i in fs:
            for l in me.polygons[i].loop_indices: uv[l] *= k
    me.uv_layers.active.data.foreach_set("uv", uv.ravel()); print("ISLANDS", len(g))
islands(body); bl.active(body); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=0.006); bpy.ops.object.mode_set(mode="OBJECT")
bl.bake([body], os.path.join(D, "tex"), SIZE, ao_distance=0.9)
bl.export(os.path.join(D, "raw.glb"), [body, panel, screen, lamps])
