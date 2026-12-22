"""Phone in a corner-guard case. Usage: build.py [-- --clay]. Pack with: node models/lib/pack.mjs telefono --normal 512 --nq 70
Aluminium band with chamfers, glass with a 2.5D edge, navy case that is tall at the corners and low along the sides,
so that the band, the keys, the port and the speaker stay in the open. HX, HY, R and the glass offsets are repeated in telefono.ts."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, numpy as np
bl.reset(); D = bl.HERE(__file__); CLAY = "--clay" in sys.argv; SIZE = 1024
HX, HY, R, T = 1.88, 3.98, 0.62, 0.12          # band: half width, half length, corner radius; case thickness
LOW, HIGH = 0.155, 0.49                        # height of the case wall along the sides and at the corners
smooth = lambda t: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, t)))

# ---------- materials ----------
def nodes(t):
    L = t.links.new
    def n(kind, **k):
        x = t.nodes.new("ShaderNode" + kind)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def M(op, a, b=0.0, c=0.0):
        x = n("Math", operation=op)
        for i, v in enumerate((a, b, c)):
            if hasattr(v, "links"): L(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def Rm(v, a, b, lo=0.0, hi=1.0):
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
    def pos(): return n("TexCoord").outputs["Object"]
    def noise(scale, detail=3, rough=0.55, stretch=None):
        x = n("TexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough; v = pos()
        if stretch: m = n("Mapping"); m.inputs["Scale"].default_value = stretch; L(v, m.inputs["Vector"]); v = m.outputs[0]
        L(v, x.inputs["Vector"]); return x.outputs[0]
    def xyz(): s = n("SeparateXYZ"); L(pos(), s.inputs[0]); return s.outputs
    def edge(): return n("Attribute", attribute_name="edge").outputs["Fac"]
    def bump(b, h, dist, strength=1.0):
        x = n("Bump"); x.inputs["Distance"].default_value = dist; x.inputs["Strength"].default_value = strength; L(h, x.inputs["Height"]); L(x.outputs[0], b.inputs["Normal"])
    return L, n, M, Rm, X, noise, xyz, edge, bump

ANT = 2.56   # antenna breaks, measured from the middle of the long sides
def band():
    m, t, b = bl.mat("band", "#bcc4cd", 0.34, 1.0); L, n, M, Rm, X, noise, xyz, edge, bump = nodes(t); p = xyz(); e = edge()
    grain = noise(5, 3, 0.6, (1, 1, 26)); cloud = noise(1.1, 4)
    c = X(M("MULTIPLY", M("SUBTRACT", 1.0, e), Rm(grain, 0.3, 0.7)), "#b9c1ca", "#c4cbd3"); c = X(e, c, "#dfe5ea")
    line = M("MULTIPLY", Rm(M("ABSOLUTE", M("SUBTRACT", M("ABSOLUTE", p[1]), ANT)), 0.03, 0.022), M("GREATER_THAN", M("ABSOLUTE", p[0]), 1.7))
    line = M("MAXIMUM", line, M("MULTIPLY", Rm(M("ABSOLUTE", M("SUBTRACT", p[0], -0.98)), 0.03, 0.022), M("GREATER_THAN", M("ABSOLUTE", p[1]), 3.8)))
    # card tray on the left side: a fine joint and the pin hole
    ty, tz = M("SUBTRACT", M("ABSOLUTE", M("SUBTRACT", p[1], 1.45)), 0.36), M("SUBTRACT", M("ABSOLUTE", M("SUBTRACT", p[2], 0.255)), 0.02)
    d = M("SUBTRACT", M("SQRT", M("ADD", M("POWER", M("MAXIMUM", ty, 0.0), 2.0), M("POWER", M("MAXIMUM", tz, 0.0), 2.0))), 0.045); tray = M("MULTIPLY", Rm(M("ABSOLUTE", d), 0.011, 0.004), M("LESS_THAN", p[0], -1.8))
    c = X(line, c, "#7d8793"); c = X(tray, c, "#1a1e24"); L(c, b.inputs["Base Color"])
    L(M("SUBTRACT", 1.0, M("MAXIMUM", line, tray)), b.inputs["Metallic"]); r = M("ADD", Rm(grain, 0.3, 0.7, 0.33, 0.37), Rm(cloud, 0.35, 0.7, -0.015, 0.025)); r = M("SUBTRACT", r, M("MULTIPLY", e, 0.1)); L(X(line, r, "#8a8a8a"), b.inputs["Roughness"])
    bump(b, M("SUBTRACT", M("MULTIPLY", grain, M("MULTIPLY", M("SUBTRACT", 1.0, e), 0.22)), M("ADD", M("MULTIPLY", line, 0.3), tray)), 0.012); return m
def case():
    m, t, b = bl.mat("case", "#27405f", 0.62); L, n, M, Rm, X, noise, xyz, edge, bump = nodes(t); p = xyz(); e = edge()
    grain = noise(46, 2); cloud = noise(0.7, 2); worn = M("MULTIPLY", M("POWER", e, 2.0), M("ADD", M("MULTIPLY", Rm(noise(1.5, 2), 0.3, 0.7), 0.6), M("MULTIPLY", Rm(noise(9, 5, 0.7), 0.52, 0.62), 0.6))); corner = M("MULTIPLY", Rm(M("ABSOLUTE", p[1]), 3.2, 3.9), Rm(M("ABSOLUTE", p[0]), 1.2, 1.8)); worn = M("MULTIPLY", worn, M("ADD", 0.25, M("MULTIPLY", corner, 0.75)))
    c = X(Rm(cloud, 0.35, 0.7), "#263e5d", "#284160"); c = X(M("MULTIPLY", worn, 0.36), c, "#58738f"); dust = M("MULTIPLY", Rm(p[2], 0.1, 0.02), 0.35); c = X(dust, c, "#56606c"); L(c, b.inputs["Base Color"])
    L(M("SUBTRACT", M("ADD", Rm(grain, 0.3, 0.7, 0.57, 0.62), Rm(noise(2.2, 4, 0.65), 0.45, 0.7, 0.0, 0.07)), M("MULTIPLY", worn, 0.18)), b.inputs["Roughness"]); return m
def flat(name, c, r, metal=0.0): return bl.mat(name, c, r, metal)[0]
BAND, CASE = band(), case(); HOLE = flat("hole", "#0a0c10", 0.8); KEY = flat("key", "#c9d1d9", 0.27, 1.0); TONGUE = flat("tongue", "#2b3038", 0.5)
GLASS = bpy.data.materials.new("glass")

# ---------- modelling ----------
def outline(off, seg=20, long=(), short=()):
    """Rounded rectangle seen from above, counter-clockwise. `long`/`short`: extra points on the straight sides (from the middle)."""
    out = []; hx, hy, r = HX - R, HY - R, R + off
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(seg + 1): a = math.pi / 2 * (k + i / seg); out.append((sx * hx + r * math.cos(a), sy * hy + r * math.sin(a)))
        extra = [(q, hy + r) for q in short] if k == 0 else [(-hx - r, q) for q in long] if k == 1 else [(-q, -hy - r) for q in short] if k == 2 else [(hx + r, -q) for q in long]
        out += extra
    return out
def finish(o, edges=None, angle=40):
    if edges is not None: a = o.data.attributes.new("edge", "FLOAT", "POINT"); a.data.foreach_set("value", edges)
    bl.active(o); bpy.ops.object.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(angle)); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o
def sheet(name, rows, material, edge=(), bottom=None, top=None, angle=40):
    k = len(rows[0]); v = [p for r in rows for p in r]; e = [1.0 if i in edge else 0.0 for i, r in enumerate(rows) for _ in r]
    f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(rows) - 1) for j in range(k)]
    if bottom: f.append(tuple(reversed(range(k))))
    if top: f.append(tuple(range((len(rows) - 1) * k, len(rows) * k)))
    return finish(bl.obj(name, v, f, material), e, angle)
ring = lambda off, z, **k: [(x, y, z) for x, y in outline(off, **k)]

def stadium(w, h, seg=8):
    """Outline of a pill, width w along the first axis."""
    r = h / 2; return [(sx * (w / 2 - r) + r * math.cos(a), r * math.sin(a)) for sx, a0 in ((1, -math.pi / 2), (-1, math.pi / 2)) for a in (a0 + math.pi * i / seg for i in range(seg + 1))]
def prism(name, pts, prof, frame, material, edge=(), cap=True):
    """Stack of scaled outlines. prof: (inset, depth). frame maps (a, b, depth) to the world."""
    def shrink(p, i):
        out = []
        for (a, b) in p: r = max(abs(b), 1e-9); m = max(q[1] for q in p); c = max(q[0] for q in p) - m; ca = max(-c, min(c, a)); da, db = a - ca, b; l = math.hypot(da, db); s = (l - i) / l; out.append((ca + da * s, db * s))
        return out
    rows = [[frame(a, b, z) for a, b in shrink(pts, i)] for i, z in prof]; o = sheet(name, rows, material, edge, bottom=True, top=cap)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
RIGHT = lambda y0, z0: (lambda a, b, d: (HX + d, y0 + a, z0 + b))
BOTTOM = lambda x0, z0: (lambda a, b, d: (x0 + a, -HY - d, z0 + b))
TOP = lambda x0, z0: (lambda a, b, d: (x0 + a, HY + d, z0 + b))
ZK = 0.253

frame = sheet("band", [ring(-0.02, 0.09), ring(0, 0.11), ring(0, 0.345), ring(-0.007, 0.358), ring(-0.038, 0.389), ring(-0.046, 0.394), ring(-0.058, 0.394), ring(-0.061, 0.36)], BAND, edge=(3, 4, 5), bottom=True, top=True, angle=60)
cutters, extra = [], []
KEYS = [(2.02, 0.56), (1.36, 0.56), (0.42, 0.66)]    # volume up, volume down, power
for y, w in KEYS:
    cutters.append(prism("cut", stadium(w, 0.148), [(0, -0.05), (0, 0.05)], RIGHT(y, ZK), HOLE))
    extra.append(prism("key", stadium(w - 0.026, 0.122), [(0, -0.06), (0, 0.022), (0.006, 0.034), (0.02, 0.04)], RIGHT(y, ZK), KEY, edge=(2,)))
cutters.append(prism("cut", stadium(0.48, 0.17, 10), [(0, -0.3), (0, 0.05)], BOTTOM(0, ZK), HOLE)); extra.append(prism("tongue", stadium(0.33, 0.045, 4), [(0, -0.3), (0, -0.05), (0.008, -0.04)], BOTTOM(0, ZK), TONGUE))
def round_(r, seg=10): return [(r * math.cos(math.tau * i / seg), r * math.sin(math.tau * i / seg)) for i in range(seg)]
def drill(x, r, frame_): 
    pts = round_(r); rows = [[frame_(a, b, z) for a, b in pts] for z in (-0.09, 0.05)]; o = sheet("cut", rows, HOLE, bottom=True, top=True); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
for s in (-1, 1):
    for i in range(5): cutters.append(drill(0, 0.036, BOTTOM(s * (0.43 + i * 0.112), ZK)))
cutters.append(drill(0, 0.022, TOP(0.55, ZK)))
cut = bl.join("cut", cutters); frame = bl.apply(frame); b = frame.modifiers.new("cut", "BOOLEAN"); b.operation = "DIFFERENCE"; b.solver = "EXACT"; b.object = cut; b.material_mode = "TRANSFER"; frame = bl.apply(frame); bpy.data.objects.remove(cut)
me = frame.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.z) > 0.99 and f.calc_area() > 4], context="FACES"); bm.to_mesh(me); bm.free()
if "custom_normal" in me.attributes: me.attributes.remove(me.attributes["custom_normal"])
finish(frame, angle=28)

# case: tall at the corners, low along the sides
CS = 26; LO = [3.3 - 0.075 * i for i in range(9)]; LO = LO + [-q for q in reversed(LO)]; SH = [1.2, 1.14, 1.08, 1.02, 0.95]; SH = SH + [-q for q in reversed(SH)]
def tall(x, y):
    """1 at the corners, 0 along the sides. The shoulder starts on the straight and ends inside the corner arc."""
    hx, hy = HX - R, HY - R; ax, ay = abs(x), abs(y); a = math.atan2(max(0, ay - hy), max(1e-9, ax - hx)) if ax > hx else math.pi / 2
    dl = ay if ay <= hy else hy + R * a; ds = ax if ax <= hx else hx + R * (math.pi / 2 - a)
    return min(smooth((dl - 2.68) / 0.8), smooth((ds - 0.95) / 0.5))
base = outline(0, CS, LO, SH); W = [tall(x, y) for x, y in base]
def wall(off, z):
    """off and z may depend on w (tall) and h (height of the wall there)."""
    out = []
    for i, w in enumerate(W):
        h = LOW + (HIGH - LOW) * w; o = off(w) if callable(off) else off; x, y = outline(o, CS, LO, SH)[i] if o not in CACHE else CACHE[o][i]; out.append((x, y, z(h) if callable(z) else z))
    return out
CACHE = {}
for o in (T, T - 0.012, T - 0.04, T - 0.1, T - 0.05, T - 0.015, T - 0.3, 0.0): CACHE[o] = outline(o, CS, LO, SH)
lip = lambda a: (lambda w: a - 0.032 * w)
shell = sheet("case", [wall(T - 0.3, 0.0), wall(T - 0.1, 0.0), wall(T - 0.05, 0.012), wall(T - 0.015, 0.045), wall(T, 0.09), wall(T, lambda h: h - 0.04), wall(T - 0.012, lambda h: h - 0.012), wall(T - 0.04, lambda h: h), wall(lip(0.03), lambda h: h), wall(lip(0.012), lambda h: h - 0.01), wall(lip(0.006), lambda h: h - 0.03), wall(lip(0.004), lambda h: max(0.1, h - 0.1))], CASE, edge=(5, 6, 7, 8, 9), bottom=True, angle=80)

glass = sheet("cristal", [ring(-0.066, 0.37), ring(-0.066, 0.402), ring(-0.071, 0.416), ring(-0.085, 0.43), ring(-0.11, 0.441), ring(-0.145, 0.448), ring(-0.19, 0.45)], GLASS, top=True, angle=80)
glass = bl.apply(glass)
body = bl.join("cuerpo", [frame, shell, *extra]); print("PARTS", bl.tris(body), bl.tris(glass))

# ---------- atlas ----------
def islands(o):
    """Scale every UV island by what the camera asks of it, and split nothing."""
    me = o.data; names = [m.name for m in me.materials]; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); par = list(range(len(me.polygons)))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    seen = {}
    for p in me.polygons:
        for l in p.loop_indices: q = (me.loops[l].vertex_index, *np.round(uv[l], 5).tolist()); r = seen.setdefault(q, p.index); a, c = root(r), root(p.index); par[a] = c
    g = {}
    for p in me.polygons: g.setdefault(root(p.index), []).append(p)
    for ps in g.values():
        A = sum(p.area for p in ps); nz = sum(p.normal.z * p.area for p in ps) / max(A, 1e-9); z = sum(p.center.z * p.area for p in ps) / max(A, 1e-9); name = names[ps[0].material_index]
        k = 0.06 if nz < -0.8 and A > 1 else {"band": 1.0, "case": 1.0, "key": 1.6, "hole": 0.5, "tongue": 0.6}[name]
        for p in ps:
            for l in p.loop_indices: uv[l] *= k
    me.uv_layers.active.data.foreach_set("uv", uv.ravel()); print("ISLANDS", len(g))
if not CLAY:
    bl.active(body); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.004, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
    islands(body); bl.active(body); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=0.008); bpy.ops.object.mode_set(mode="OBJECT")
    bl.bake([body], os.path.join(D, "tex"), SIZE, ao_distance=0.5)
bl.export(os.path.join(D, "raw.glb"), [body, glass])
