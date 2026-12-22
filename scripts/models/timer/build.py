"""Mechanical interval timer. Pack with: node models/lib/pack.mjs temporizador --oq 66 --nq 78 --q 66
 Leaning cast housing + aluminium sill, machined bezel, two-level dial, knurled knob with pointer.
Face frame F: origin on the dial axis, x right, y up the slope, z out of the face. TILT/YC/ZC are repeated in temporizador.ts."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import convex_hull_2d
bl.reset(); D = bl.HERE(__file__); CLAY = "--clay" in sys.argv; SIZE = 512 if CLAY else 1024
TILT, YC, ZC = math.radians(17), 0.36, 1.74
F = Matrix.Translation((0, YC, ZC)) @ Matrix.Rotation(TILT, 4, "X"); I = Matrix.Identity(4)
N, tau = 76, math.tau

# ---------- materials ----------
def nodes(t):
    L = t.links.new
    def n(kind, **k):
        x = t.nodes.new("ShaderNode" + kind)
        for a, v in k.items():
            if a.startswith("_"): x.inputs[a[1:].replace("_", " ")].default_value = v
            else: setattr(x, a, v)
        return x
    def math_(op, a, b=0.0, c=0.0):
        x = n("Math", operation=op)
        for i, v in enumerate((a, b, c)):
            if hasattr(v, "links"): L(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def ramp(v, a, b, lo=0.0, hi=1.0):
        x = n("MapRange"); L(v, x.inputs[0])
        for i, k in enumerate((a, b, lo, hi)): x.inputs[i + 1].default_value = k
        return x.outputs[0]
    def mix(f, a, b):
        x = n("Mix", data_type="RGBA"); s = [i for i in x.inputs if i.type == "RGBA"]; L(f, x.inputs[0]) if hasattr(f, "links") else setattr(x.inputs[0], "default_value", f)
        for sk, v in zip(s, (a, b)):
            if hasattr(v, "links"): L(v, sk)
            else: sk.default_value = bl.srgb(v)
        return next(o for o in x.outputs if o.type == "RGBA")
    def noise(scale, detail=3, vec=None, rough=0.55):
        x = n("TexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough
        L(vec if vec else n("TexCoord").outputs["Object"], x.inputs["Vector"]); return x.outputs[0]
    def edge(): return n("Attribute", attribute_name="edge").outputs["Fac"]
    def bump(b, h, dist, strength=1.0):
        x = n("Bump"); x.inputs["Distance"].default_value = dist; x.inputs["Strength"].default_value = strength; L(h, x.inputs["Height"]); L(x.outputs[0], b.inputs["Normal"])
    return L, n, math_, ramp, mix, noise, edge, bump

def enamel():
    m, t, b = bl.mat("enamel", "#27405f", 0.36); L, n, M, R, X, noise, edge, bump = nodes(t)
    big = noise(0.7, 4); fine = noise(7, 4); peel = noise(16, 1); e = edge()
    c = X(R(big, 0.35, 0.7), "#27405f", "#284161"); rub = M("MULTIPLY", e, R(noise(1.6, 4), 0.35, 0.8)); c = X(M("MULTIPLY", rub, 0.55), c, "#54708f")
    chip = M("MULTIPLY", R(e, 0.5, 0.9), R(noise(3.1, 5, rough=0.72), 0.8, 0.82)); c = X(chip, c, "#aeb7c0")
    z = n("SeparateXYZ"); L(n("TexCoord").outputs["Object"], z.inputs[0]); 
    # The joint between lid and body is drawn in temporizador.ts. Here: the slots at the back that let the bell be heard
    slot = M("ABSOLUTE", M("SUBTRACT", M("FLOORED_MODULO", M("ADD", z.outputs[0], 0.13), 0.26), 0.13))
    slot = M("MULTIPLY", R(slot, 0.062, 0.045), M("MULTIPLY", M("LESS_THAN", M("ABSOLUTE", z.outputs[0]), 0.91), M("MULTIPLY", M("GREATER_THAN", z.outputs[1], 1.5), R(M("ABSOLUTE", M("SUBTRACT", z.outputs[2], 1.12)), 0.33, 0.31))))
    cut = slot; c = X(cut, c, "#0b111a"); L(c, b.inputs["Base Color"]); dust = R(z.outputs[2], 0.75, 0.3)
    r = M("ADD", R(fine, 0.3, 0.75, 0.37, 0.41), M("MULTIPLY", dust, 0.12)); L(M("SUBTRACT", r, M("MULTIPLY", rub, 0.08)), b.inputs["Roughness"]); L(M("MULTIPLY", chip, 0.9), b.inputs["Metallic"])
    bump(b, M("SUBTRACT", M("MULTIPLY", peel, 0.0), M("ADD", M("MULTIPLY", chip, 0.4), M("MULTIPLY", cut, 1.6))), 0.02); return m

def plain(name, color, rough, metal=0.0, light=None):
    m, t, b = bl.mat(name, color, rough, metal); L, n, M, R, X, noise, edge, bump = nodes(t); f = noise(9, 4)
    L(X(M("MULTIPLY", edge(), 0.6), color, light or color), b.inputs["Base Color"]); L(R(f, 0.3, 0.75, rough - 0.06, rough + 0.1), b.inputs["Roughness"]); return m

def satin(name, color, rough):
    m, t, b = bl.mat(name, color, rough, 1.0); L, n, M, R, X, noise, edge, bump = nodes(t); L(X(M("MULTIPLY", edge(), 0.5), color, "#eef2f5"), b.inputs["Base Color"]); return m
ENAMEL = enamel(); ALU, KNOB = satin("alu", "#c6ced6", 0.3), satin("knob", "#c4ccd5", 0.29)  # tool marks: see temporizador.ts
SILL = plain("sill", "#aab3bd", 0.44, 1.0, "#e6ebef"); RUBBER = plain("rubber", "#1b1e23", 0.86); GRIP = plain("grip", "#222a35", 0.46, 0.0, "#56616f"); DARK = plain("dark", "#1d232c", 0.5, 0.0, "#3a434f"); STEEL = plain("steel", "#c9d1da", 0.3, 1.0)

# ---------- modelling ----------
def finish(o, edges=None):
    if edges is not None:
        a = o.data.attributes.new("edge", "FLOAT", "POINT"); a.data.foreach_set("value", edges)
    bl.active(o); bpy.ops.object.shade_smooth(); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o

def sheet(name, rows, material, edge=(), cap0=None, cap1=None, flip=False):
    """Quads between closed loops of points; rows go from the bottom outside to the top inside. `edge` lists the rows that are worn."""
    k = len(rows[0]); v = [tuple(p) for r in rows for p in r]; f = []; e = [1.0 if i in edge else 0.0 for i, r in enumerate(rows) for _ in r]
    for i in range(len(rows) - 1):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k; f.append((a, b, b + k, a + k))
    for c, r in ((cap0, 0), (cap1, len(rows) - 1)):
        if c is None: continue
        v.append(tuple(c)); e.append(0.0); q = len(v) - 1
        for j in range(k): x, y = r * k + j, r * k + (j + 1) % k; f.append((x, y, q) if r else (y, x, q))
    if flip: f = [t[::-1] for t in f]
    return finish(bl.obj(name, v, f, material), e)

def lathe(name, prof, material, at=(0, 0), seg=N, frame=F, edge=(), wave=None, cap=True):
    rows = [[frame @ Vector((at[0] + (r - (wave(j, i) if wave else 0)) * math.sin(-tau * j / seg), at[1] + (r - (wave(j, i) if wave else 0)) * math.cos(tau * j / seg), z)) for j in range(seg)] for i, (r, z) in enumerate(prof) if r > 0]
    end = frame @ Vector((at[0], at[1], prof[-1][1])) if cap and prof[-1][0] == 0 else None
    return sheet(name, rows, material, edge, cap1=end)

CORNER = 0.62; HW, FRONT, DRUM = 2.42, 2.6, 2.32
def hull(off):
    pts = [Vector((cx + (r + off) * math.sin(-tau * i / 480), cy + (r + off) * math.cos(tau * i / 480))) for cx, cy, r in ((0, YC, DRUM), (HW - CORNER, CORNER - FRONT, CORNER), (CORNER - HW, CORNER - FRONT, CORNER)) for i in range(480)]
    h = [pts[i] for i in convex_hull_2d(pts)]; h = h if sum(a.x * b.y - b.x * a.y for a, b in zip(h, h[1:] + h[:1])) > 0 else h[::-1]; k = max(range(len(h)), key=lambda i: (h[i].y, -abs(h[i].x))); return h[k:] + h[:k]
def rays(k):
    """Directions from the dial axis: as many samples in a corner as the corner turns, few along the straight sides."""
    h = hull(0); w = [0.0]; m = len(h)
    for i in range(m):
        a, b, c = h[i], h[(i + 1) % m], h[(i + 2) % m]; w.append(w[-1] + 0.35 * (b - a).length / 15 + 0.65 * abs((b - a).angle_signed(c - b)) / tau)
    out = []
    for t in np.linspace(0, w[-1], k, endpoint=False):
        i = max(0, int(np.searchsorted(w, t, "right")) - 1); p = h[i].lerp(h[(i + 1) % m], (t - w[i]) / max(1e-9, w[i + 1] - w[i])) - Vector((0, YC)); out.append(p.normalized())
    return out
RAYS = rays(N)
def outline(off):
    """Plan of the housing seen from above: the drum around the dial, opening into a square chin."""
    h = hull(off); out = []
    for d in RAYS:
        for a, b in zip(h, h[1:] + h[:1]):
            a, b = a - Vector((0, YC)), b - Vector((0, YC)); c0, c1 = d.x * a.y - d.y * a.x, d.x * b.y - d.y * b.x
            if c0 <= 0 < c1: q = a.lerp(b, -c0 / (c1 - c0)); out.append((q.x, q.y + YC)); break
    assert len(out) == N, len(out); return out
top = lambda y: ZC + math.tan(TILT) * (y - YC)
def ring(off, z): return [Vector((x, y, z(y) if callable(z) else z)) for x, y in outline(off)]

B, DRAFT = 0.2, 0.1; rows = [ring(DRAFT - 0.14, 0.36), ring(DRAFT - 0.05, 0.36), ring(DRAFT - 0.012, 0.372), ring(DRAFT, 0.41)]
rows += [ring(0.0, lambda y: top(y) - B)]
for i in range(1, 6): a = math.pi / 2 * i / 5; rows.append(ring(-B * (1 - math.cos(a)), lambda y, a=a: top(y) - B * (1 - math.sin(a))))
circle = lambda r, z: [F @ Vector((r * d.x / math.hypot(d.x, d.y / math.cos(TILT)), r * d.y / math.cos(TILT) / math.hypot(d.x, d.y / math.cos(TILT)), z)) for d in RAYS]
rows += [circle(2.04, 0)]
UP = 0.07
# denser wall so that the wear of the bevel does not bleed down the whole side
rows.insert(5, [p.lerp(q, 0.0) for p, q in zip(rows[4], rows[5])]); rows[4] = [q.lerp(p, 0.08) for p, q in zip(rows[3], rows[5])]
body = [sheet("shell", rows, ENAMEL, edge=(2, 3, 8, 9))]
body.append(lathe("boss", [(2.1, 0.0), (2.06, 0.016), (2.03, 0.055), (2.01, 0.07), (1.9, 0.07)], ENAMEL, edge=(2, 3), cap=False))  # cast step under the bezel
s = 0.02; body.append(sheet("sill", [ring(DRAFT + 0.02 - s, 0.12), ring(DRAFT + 0.02, 0.12 + s), ring(DRAFT + 0.02, 0.3 - s), ring(DRAFT + 0.02 - s, 0.3), ring(DRAFT - 0.12, 0.3), ring(DRAFT - 0.12, 0.4)], SILL, edge=(0, 1, 2, 3)))
for x, y in ((1.62, -1.9), (-1.62, -1.9), (1.3, 1.75), (-1.3, 1.75)): body.append(lathe("foot", [(0.36, 0), (0.36, 0.16)], RUBBER, (x, y), 24, I, cap=False))
# bezel: flange that carries the screws, raised lip, long chamfer down to the dial
body.append(lathe("bezel", [(1.96, UP), (1.96, UP + 0.1), (1.94, UP + 0.12), (1.775, UP + 0.12), (1.765, UP + 0.13), (1.765, UP + 0.22), (1.745, UP + 0.24), (1.705, UP + 0.24), (1.685, UP + 0.225), (1.60, 0.12), (1.594, 0.1), (1.594, -0.06)], ALU, edge=(1, 2, 5, 6, 7, 8), cap=False))
def screw(x, y, z, r, turn, frame=F):
    o = [lathe("screw", [(r, z - 0.02), (r, z + 0.012), (r * 0.8, z + 0.03), (0, z + 0.034)], STEEL, (x, y), 16, frame)]
    c, q = math.cos(turn), math.sin(turn); w, h = r * 0.84, r * 0.13
    p = [frame @ Vector((x + a * c - b * q, y + a * q + b * c, z + 0.0365)) for a, b in ((-w, -h), (w, -h), (w, h), (-w, h))]; o.append(finish(bl.obj("slot", p, [(0, 1, 2, 3)], RUBBER), [0.0] * 4)); return o
for i, a in enumerate((45, 135, 225, 315)): body += screw(1.858 * math.sin(math.radians(a)), 1.858 * math.cos(math.radians(a)), UP + 0.12, 0.06, (0.4, 1.3, 2.2, 0.9)[i])
# chin: lamp socket, legend plate, release button
LX, LY = -1.76, -2.38; BX = 1.76
body.append(lathe("socket", [(0.26, 0), (0.26, 0.07), (0.243, 0.088), (0.205, 0.088), (0.19, 0.0)], STEEL, (LX, LY), 32, edge=(1, 2), cap=False))
body.append(lathe("collar", [(0.29, 0), (0.29, 0.07), (0.27, 0.09), (0.225, 0.09), (0.21, 0.0)], STEEL, (BX, LY), 32, edge=(1, 2), cap=False))
body.append(lathe("button", [(0.195, 0.0), (0.195, 0.15), (0.185, 0.17), (0.165, 0.18), (0, 0.155)], DARK, (BX, LY), 28, edge=(2, 3)))
PW, PH, PY = 0.66, 0.18, -2.52
def slab(name, x, y, w, h, z0, z1, m, c=0.012):
    q = lambda a, z: [F @ Vector((x + i * (w - a), y + j * (h - a), z)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return sheet(name, [q(0, z0), q(0, z1 - c), q(c, z1)], m, edge=(1, 2), cap1=F @ Vector((x, y, z1)))
body.append(slab("plate", 0, PY, PW, PH, 0, 0.055, STEEL, 0.024))
for x in (-1, 1): body.append(lathe("rivet", [(0.05, 0.05), (0.048, 0.066), (0.036, 0.082), (0.018, 0.09), (0, 0.092)], STEEL, (x * 0.555, PY), 16, edge=(2, 3)))
body = bl.join("cuerpo", body)

# dial: chapter ring falls slightly towards the well; the legend shares its material. UVs are made in the .ts from the positions.
paint = bpy.data.materials.new("dial"); Q = 72
dial = [lathe("ring", [(1.61, -0.02), (1.02, -0.05), (1.008, -0.06), (1.0, -0.14), (0.34, -0.14)], paint, seg=Q, cap=False),
        finish(bl.obj("legend", [F @ Vector((x * (PW - 0.03), PY + y * (PH - 0.03), 0.0565)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], paint), [0.0] * 4)]
dial = bl.join("esfera", dial)
lamp = lathe("lampara", [(0.196, 0.02), (0.188, 0.09), (0.16, 0.15), (0.115, 0.19), (0.06, 0.211), (0, 0.217)], bpy.data.materials.new("lamp"), (LX, LY), 28); lamp = bl.apply(lamp)

# knob + pointer, axis on its own origin (local z)
FL = 30; wave = lambda j, i: (0.0, 0.003, 0.027, 0.003)[j % 4] if i in (1, 2) else 0
crown = lathe("crown", [(0.3, 0.36), (0.392, 0.36), (0.392, 0.386), (0.372, 0.389), (0.364, 0.402), (0.349, 0.406), (0.328, 0.402), (0.16, 0.38), (0, 0.374)], KNOB, seg=72, frame=I, edge=(4, 5))
def slot(o):
    """The index is a real milled slot."""
    bm = bpy.context.scene; bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.232, 0.405)); c = bpy.context.object; c.scale = (0.044, 0.18, 0.07); c.data.materials.append(RUBBER); c = bl.apply(c)
    bpy.ops.object.select_all(action="DESELECT"); o = bl.apply(o); me = o.data; import bmesh
    b = bmesh.new(); b.from_mesh(me); e = [x for x in b.edges if x.is_boundary]; bmesh.ops.contextual_create(b, geom=e); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    m = o.modifiers.new("slot", "BOOLEAN"); m.operation = "DIFFERENCE"; m.solver = "EXACT"; m.object = c; m.material_mode = "TRANSFER"; o = bl.apply(o); bpy.data.objects.remove(c)
    me = o.data; b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z < -0.9], context="FACES"); b.to_mesh(me); b.free()
    if "custom_normal" in me.attributes: me.attributes.remove(me.attributes["custom_normal"])
    bl.active(o); bpy.ops.object.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50)); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o
crown = slot(crown)
knob = [lathe("skirt", [(0.49, -0.1), (0.49, -0.03), (0.475, -0.012), (0.39, 0.0), (0.39, 0.07)], KNOB, seg=60, frame=I, edge=(1, 2), cap=False),
        lathe("grip", [(0.39, 0.05), (0.435, 0.08), (0.42, 0.35), (0.39, 0.386)], GRIP, seg=FL * 4, frame=I, edge=(2, 3), wave=wave, cap=False), crown]
def blade():
    prof = [(0.36, 0.046), (1.0, 0.032), (1.4, 0.019), (1.48, 0.004)]; v, f = [], []
    for y, w in prof: v += [(-w, y, 0.0), (-w * 0.8, y, 0.03), (0, y, 0.042), (w * 0.8, y, 0.03), (w, y, 0.0)]
    for i in range(3):
        for j in range(4): a = i * 5 + j; f.append((a, a + 1, a + 6, a + 5)[::-1])
    return finish(bl.obj("blade", v, f, DARK), [0.0, 0.6, 1.0, 0.6, 0.0] * 4)
knob.append(blade()); knob = bl.join("perilla", knob); knob.matrix_world = F; bpy.context.view_layer.update()

# ---------- atlas: more texels where the macro looks, fewer underneath ----------
def density(o):
    me = o.data; names = [m.name for m in me.materials]; w = np.empty(len(me.polygons), np.float32); inv = F.inverted()
    for p in me.polygons:
        n = names[p.material_index]; k = {"enamel": 1.0, "alu": 1.9, "knob": 2.1, "steel": 1.6, "grip": 1.0, "dark": 1.3, "sill": 0.8, "rubber": 0.4}[n]
        if o.name == "cuerpo":
            c = p.center
            if p.normal.z < -0.7: k = 0.15
            elif n == "enamel" and (inv @ c).z < -0.3: k = 0.62 if c.y > 0.5 else 0.8
            elif n == "enamel" and (inv @ c).xy.length < 2.02: k = 0.2
        w[p.index] = k
    return w
parts = [body, knob]; bl.active(*parts); W = {o.name: density(o) for o in parts}
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.004, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
def strip(o):
    """The fluted grip is one flat strip instead of forty slivers."""
    me = o.data; d = me.uv_layers.active.data; g = [m.name for m in me.materials].index("grip"); q = next(p for p in me.polygons if me.materials[p.material_index].name == "knob" and p.area > 0.002)
    u = [d[l].uv for l in q.loop_indices]; k = math.sqrt(abs(sum(a.x * b.y - b.x * a.y for a, b in zip(u, u[1:] + u[:1]))) / 2 / q.area)
    for p in me.polygons:
        if p.material_index != g: continue
        a = [math.atan2(me.vertices[me.loops[l].vertex_index].co.y, me.vertices[me.loops[l].vertex_index].co.x) for l in p.loop_indices]
        if max(a) - min(a) > 3: a = [x + tau if x < 0 else x for x in a]
        for l, x in zip(p.loop_indices, a): c = me.vertices[me.loops[l].vertex_index].co; d[l].uv = (x * 0.43 * k * 0.6, (c.z + 0.9 * (0.435 - c.xy.length)) * k if c.z > 0.2 else (c.z - 0.9 * (0.435 - c.xy.length)) * k)
strip(knob)
def islands(o):
    """Faces joined by shared UV corners; every island takes one scale (the largest that its faces ask for)."""
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); par = list(range(len(me.polygons)))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    seen = {}
    for p in me.polygons:
        for l in p.loop_indices:
            q = (me.loops[l].vertex_index, round(float(uv[l, 0]), 5), round(float(uv[l, 1]), 5)); r = seen.setdefault(q, p.index); a, b = root(r), root(p.index); par[a] = b
    g = {}
    for p in me.polygons: g.setdefault(root(p.index), []).append(p.index)
    for fs in g.values():
        k = max(W[o.name][i] for i in fs) if len(fs) < 400 else float(np.median(W[o.name][fs]))
        for i in fs:
            for l in me.polygons[i].loop_indices: uv[l] *= k
    me.uv_layers.active.data.foreach_set("uv", uv.ravel()); print("ISLANDS", o.name, len(g))
for o in parts: islands(o)
bl.active(*parts); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=0.008); bpy.ops.object.mode_set(mode="OBJECT")
bl.bake(parts, os.path.join(D, "tex"), SIZE, ao_distance=0.9)
bl.export(os.path.join(D, "raw.glb"), [body, knob, dial, lamp])
