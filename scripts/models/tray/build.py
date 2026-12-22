"""Antistatic component tray, one QFP chip (the site makes twelve of it, plus the hub's) and the hub board with its ribbon.
Pack with: node models/lib/pack.mjs bandeja --size 1024 --normal 1024 --orm 512
P(x, y, z) takes site coordinates (y up, z to the reader). Loops of points run counter-clockwise seen from above, and `sheet`
rows go from the outside bottom to the inside top, then on down into a pocket. HUB, TRAY and the label are repeated in bandeja.ts."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
bl.reset(); D = bl.HERE(__file__); CLAY = "--clay" in sys.argv; SIZE = 384 if CLAY else 1024
P = lambda x, y, z: Vector((x, -z, y)); tau = math.tau
TOP, FOAM = 0.80, 0.34                       # rim of the compartments, top of the foam
CX, CZ, PX, PZ = -4.14, -2.947, 2.76, 2.947  # first chip and pitch
HX, HZ, PR = 1.27, 1.205, 0.3                # half size and corner radius of a compartment
RX, RZ, RR = 5.55, 4.44, 0.42                # stacking lip
HUB = Matrix.Translation((-0.5, -7.4, 0)) @ Matrix.Rotation(math.radians(-4), 4, "Z")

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
        x = n("TexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough
        c = n("TexCoord").outputs["Object"]
        if stretch: m = n("Mapping"); m.inputs["Scale"].default_value = stretch; L(c, m.inputs[0]); c = m.outputs[0]
        L(c, x.inputs["Vector"]); return x.outputs[0]
    def edge(): return n("Attribute", attribute_name="edge").outputs["Fac"]
    def bump(b, h, dist):
        x = n("Bump"); x.inputs["Distance"].default_value = dist; L(h, x.inputs["Height"]); L(x.outputs[0], b.inputs["Normal"])
    return L, n, M, R, X, noise, edge, bump

def moulded(name="moulded", lo="#172231", hi="#1c2939", wear="#566c86", rough=0.48):
    """Antistatic polypropylene: the spark-eroded grain comes from the shader; polished where hands and other trays rub."""
    m, t, b = bl.mat(name, lo, rough); L, n, M, R, X, noise, edge, bump = nodes(t); e = edge(); big = noise(0.55, 4); hand = noise(1.7, 4, 0.6)
    rub = M("MULTIPLY", e, R(hand, 0.36, 0.7, 0.25, 1.0)); scr = R(noise(5, 3, 0.7, (0.5, 7, 1)), 0.66, 0.72)
    c = X(R(big, 0.35, 0.68), lo, hi); c = X(M("MULTIPLY", rub, 0.6), c, wear); c = X(M("MULTIPLY", scr, 0.12), c, wear); L(c, b.inputs["Base Color"])
    L(M("SUBTRACT", R(hand, 0.3, 0.75, rough - 0.05, rough + 0.12), M("MULTIPLY", rub, 0.1)), b.inputs["Roughness"]); return m
def foam():
    """Pink antistatic foam: open cells, pressed where a chip has been sitting."""
    m, t, b = bl.mat("foam", "#b59a9c", 0.95); L, n, M, R, X, noise, edge, bump = nodes(t); c0 = n("TexCoord").outputs["Object"]
    v = n("TexVoronoi"); v.inputs["Scale"].default_value = 17; L(c0, v.inputs["Vector"]); pore = R(v.outputs["Distance"], 0.36, 0.06); v2 = n("TexVoronoi"); v2.inputs["Scale"].default_value = 34; L(c0, v2.inputs["Vector"]); p2 = R(v2.outputs["Distance"], 0.4, 0.1)
    s = n("SeparateXYZ"); L(c0, s.inputs[0]); q = M("MAXIMUM", M("ABSOLUTE", s.outputs[0]), M("ABSOLUTE", s.outputs[1])); press = R(q, 1.07, 0.97)
    c = X(R(noise(1.3, 4), 0.3, 0.7), "#8f8187", "#a19196"); c = X(M("MULTIPLY", pore, 0.55), c, "#574a51"); c = X(M("MULTIPLY", p2, 0.22), c, "#574a51"); c = X(M("MULTIPLY", press, 0.16), c, "#6a585e"); L(c, b.inputs["Base Color"])
    bump(b, M("SUBTRACT", M("MULTIPLY", press, -1.0), M("ADD", M("MULTIPLY", pore, 0.9), M("MULTIPLY", p2, 0.4))), 0.03); return m
def epoxy():
    m, t, b = bl.mat("epoxy", "#1d2128", 0.6); L, n, M, R, X, noise, edge, bump = nodes(t); g = noise(15, 3, 0.6); e = edge()
    c = X(R(g, 0.35, 0.7), "#1a1d23", "#23272e"); c = X(M("MULTIPLY", e, 0.35), c, "#4a525d"); L(c, b.inputs["Base Color"]); L(R(g, 0.3, 0.7, 0.54, 0.66), b.inputs["Roughness"]); return m
def metal(name, color, light, r0, r1, dull=None):
    m, t, b = bl.mat(name, color, r0, 1.0); L, n, M, R, X, noise, edge, bump = nodes(t); f = noise(11, 4)
    c = X(R(f, 0.35, 0.7), color, light); L(X(M("MULTIPLY", edge(), 0.5), c, "#eef2f5"), b.inputs["Base Color"]); L(R(f, 0.3, 0.75, r0, r1), b.inputs["Roughness"]); return m
def plain(name, color, rough, light=None):
    m, t, b = bl.mat(name, color, rough); L, n, M, R, X, noise, edge, bump = nodes(t); f = noise(9, 4)
    L(X(M("MULTIPLY", edge(), 0.6), color, light or color), b.inputs["Base Color"]); L(R(f, 0.3, 0.75, rough - 0.06, rough + 0.1), b.inputs["Roughness"]); return m
def ribbon():
    """Grey ribbon with its first wire marked in copper."""
    m, t, b = bl.mat("ribbon", "#8f9aa6", 0.42); L, n, M, R, X, noise, edge, bump = nodes(t); L(X(edge(), X(R(noise(2.5, 4), 0.35, 0.7), "#8a95a2", "#a3adb8"), "#955c38"), b.inputs["Base Color"]); L(R(noise(5, 3), 0.3, 0.7, 0.36, 0.5), b.inputs["Roughness"]); return m

MOULD, FOAMM, EPOXY = moulded(), foam(), epoxy(); NUM = plain("number", "#3d5470", 0.42, "#7189a3")
TIN = metal("tin", "#b9c1ca", "#d3d9df", 0.26, 0.4); STEEL = metal("steel", "#c3cbd4", "#dbe1e7", 0.28, 0.42); COPPER = metal("copper", "#c98a4b", "#dba468", 0.3, 0.42)
BLACK = plain("black", "#1d232c", 0.5, "#465160"); GREY = plain("grey", "#59636f", 0.5, "#8d98a4"); RUBBER = plain("rubber", "#1b1e23", 0.86); CERAMIC = plain("ceramic", "#a98a66", 0.5, "#c3a784"); RIB = ribbon(); FR4 = plain("fr4", "#6f7350", 0.7, "#8e9168")

# ---------- modelling ----------
def finish(o, edges=None):
    a = o.data.attributes.new("edge", "FLOAT", "POINT"); a.data.foreach_set("value", edges if edges is not None else [0.0] * len(o.data.vertices))
    bl.active(o); bpy.ops.object.shade_smooth(); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; return o
def sheet(name, rows, material, edge=(), cap0=False, cap1=False, closed=True, cuts=(0,), wear=None, grid=True):
    """Quads between loops of points, with a grid UV in world units (`cuts`: columns where a new island begins)."""
    k = len(rows[0]); v = [tuple(p) for r in rows for p in r]; f, uv = [], []; e = [wear[i][j] if wear else (1.0 if i in edge else 0.0) for i, r in enumerate(rows) for j in range(k)]; cols = k if closed else k - 1
    u = [0.0]
    for j in range(cols): u.append(u[-1] + max((r[(j + 1) % k] - r[j]).length for r in rows))
    vv = [0.0]
    for a, b in zip(rows, rows[1:]): vv.append(vv[-1] + max((q - p).length for p, q in zip(a, b)))
    isl = lambda j: sum(1 for c in cuts if c <= j)
    for i in range(len(rows) - 1):
        for j in range(cols):
            a, b = i * k + j, i * k + (j + 1) % k; f.append((a, b, b + k, a + k)); o = isl(j) * (vv[-1] + 1); uv += [(u[j], vv[i] + o), (u[j + 1], vv[i] + o), (u[j + 1], vv[i + 1] + o), (u[j], vv[i + 1] + o)]
    for c, r in ((cap0, 0), (cap1, len(rows) - 1)):
        if c: q = tuple(r * k + j for j in range(k)); q = q if r else q[::-1]; f.append(q); uv += [(100 + v[x][0], v[x][1] + r * 9 + v[x][2] * 0.5) for x in q]
    o = bl.obj(name, v, f, material); l = o.data.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", [x for p in uv for x in p]); o["grid"] = grid; return finish(o, e)
def rrect(hx, hz, r, y=0.0, K=6, side=(), cx=0.0, cz=0.0):
    """Rounded rectangle; `side` are extra points (z, ...) on the two straight sides at x = +-hx. y may be a function of (x, z)."""
    out = []
    for n, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):   # site z: front right, back right, back left, front left
        for j in range(K + 1): a = -math.pi / 2 + n * math.pi / 2 + j * math.pi / 2 / K; out.append((sx * (hx - r) + r * math.cos(a), sz * (hz - r) - r * math.sin(a)))
        if n == 0: out += [(hx, z) for z in sorted(side, reverse=True)]
        if n == 2: out += [(-hx, z) for z in sorted(side)]
    return [P(cx + x, y(x, z) if callable(y) else y, cz + z) for x, z in out]
def lathe(name, prof, material, seg=16, edge=(), at=(0, 0, 0)):
    return sheet(name, [[P(at[0] + r * math.cos(tau * j / seg), at[1] + y, at[2] - r * math.sin(tau * j / seg)) for j in range(seg)] for r, y in prof], material, edge, cap1=True, grid=False)
def slab(name, x, z, hx, hz, y0, y1, material, r=0.03, c=0.015, K=2, bottom=False):
    return sheet(name, [rrect(hx, hz, r, y0, K, cx=x, cz=z), rrect(hx, hz, r, y1 - c, K, cx=x, cz=z), rrect(hx - c * 0.3, hz - c * 0.3, r, y1 - c * 0.3, K, cx=x, cz=z), rrect(hx - c, hz - c, max(0.004, r - c), y1, K, cx=x, cz=z)], material, edge=(1, 2), cap1=True, cap0=bottom, grid=False)
def extrude(name, prof, x0, x1, material, c=0.02, edge=()):
    """Section in (z, y), counter-clockwise seen from +x with z to the left..., pushed along x with a small chamfer at both ends."""
    m = Vector((sum(p[0] for p in prof) / len(prof), sum(p[1] for p in prof) / len(prof))); q = [Vector(p) + (m - Vector(p)).normalized() * c for p in prof]
    return sheet(name, [[P(x, y, z) for z, y in s] for x, s in ((x0, q), (x0 + c, prof), (x1 - c, prof), (x1, q))], material, edge=(0, 1, 2, 3), cap0=True, cap1=True, grid=False)

# --- tray: finger notches in the walls between columns
NW, ND, S_ = 0.78, 0.27, (0.78, 0.68, 0.58, 0.48, 0.38, 0.24)
SIDE = [s for a in S_ for s in (a, -a)]
def dip(z):
    t = min(1.0, max(0.0, (NW - abs(z)) / 0.46)); return ND * t * t * (3 - 2 * t)
def notch(col): return lambda x, z: TOP - (dip(z) if (x > 0 and col < 3) or (x < 0 and col > 0) else 0.0)
sides = lambda col: SIDE
def lower(y, d): return lambda x, z: y(x, z) - d
B = 0.035; U = []; walls = {}
def pocket(col):
    y = notch(col); rows = [rrect(HX + B, HZ + B, PR + B, y, side=sides(col)), rrect(HX + B * 0.3, HZ + B * 0.3, PR + B * 0.3, lower(y, B * 0.3), side=sides(col)), rrect(HX, HZ, PR, lower(y, B), side=sides(col)), rrect(HX - 0.05, HZ - 0.05, PR - 0.05, FOAM - 0.05, side=sides(col))]
    return sheet("pocket", rows, MOULD, edge=(1,), cuts=(0, 3 + len(SIDE) + 7))
def deck():
    """Top of the walls: every compartment owns the strip around it up to the middle of the divider, or up to the lip."""
    vs, fs, es = [], [], []; ox, oz, rr = RX - 0.03, RZ - 0.03, RR - 0.03
    for i in range(12):
        c, r = i % 4, i // 4; x0, z0 = CX + c * PX, CZ + r * PZ; y = notch(c); a = rrect(HX + B, HZ + B, PR + B, y, side=sides(c)); m = 7; n0 = len(vs); out = []
        X = [-ox - x0 if c == 0 else -PX / 2, ox - x0 if c == 3 else PX / 2]; Z = [-oz - z0 if r == 0 else -PZ / 2, oz - z0 if r == 2 else PZ / 2]; idx = 0
        for n, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
            ex, ez = X[sx > 0], Z[sz > 0]; round_ = (c == (3 if sx > 0 else 0)) and (r == (2 if sz > 0 else 0))
            for j in range(m):
                p = a[idx]; idx += 1; px, pz = p.x, -p.y
                if round_: t = -math.pi / 2 + n * math.pi / 2 + j * math.pi / 2 / 6; q = (ex - sx * rr + rr * math.cos(t), ez - sz * rr - rr * math.sin(t))
                elif j == 3: q = (ex, ez)
                elif (j < 3) == (n % 2 == 0): q = (px, ez)
                else: q = (ex, pz)
                out.append(P(q[0], TOP, q[1]))
            if n in (0, 2):
                for _ in SIDE: p = a[idx]; idx += 1; out.append(P(ex, p.z, -p.y))
        k = len(a); off = P(x0, 0, z0); vs += [tuple(p + off) for p in out] + [tuple(p + off) for p in a]; es += [0.05] * k + [0.3] * k
        fs += [(n0 + j, n0 + (j + 1) % k, n0 + k + (j + 1) % k, n0 + k + j) for j in range(k)]
    o = bl.obj("deck", vs, fs, MOULD); o["grid"] = False; finish(o, es); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.001); b.to_mesh(o.data); b.free(); return o
lip = lambda d, y: rrect(RX + d, RZ + d, RR + d, y)
shell = sheet("shell", [lip(0.14, 0.0), lip(0.175, 0.025), lip(0.18, 0.06), lip(0.135, 0.6), lip(0.125, 0.63), lip(0.1, 0.642), lip(0.03, 0.642), lip(0.015, 0.655), lip(0.005, TOP - 0.03), lip(-0.006, TOP - 0.008), lip(-0.03, TOP)], MOULD, edge=(4, 9), cuts=(3, 10, 17, 24))
walls = {c: pocket(c) for c in (0, 1, 3)}; DECK = deck()
pad = sheet("pad", [rrect(HX - 0.045, HZ - 0.045, PR - 0.045, FOAM - 0.06, 4), rrect(HX - 0.05, HZ - 0.05, PR - 0.05, FOAM - 0.02, 4), rrect(HX - 0.08, HZ - 0.08, PR - 0.08, FOAM, 4)], FOAMM, cap1=True, grid=False)
walls[0].location = P(CX, 0, CZ); walls[1].location = P(CX + PX, 0, CZ); walls[3].location = P(CX + 3 * PX, 0, CZ); pad.location = P(CX, 0, CZ)
try: FONT = bpy.data.fonts.load(os.path.join(D, "..", "..", "node_modules", "@fontsource-variable", "jetbrains-mono", "files", "jetbrains-mono-latin-wght-normal.woff2"))
except RuntimeError as err: FONT = None; print("Warn: no font", err)
def number(i):
    c, r = i % 4, i // 4; cu = bpy.data.curves.new("n", "FONT"); cu.body = f"{i + 1:02d}"; cu.size = 0.25; cu.resolution_u = 1; cu.font = FONT or cu.font; cu.extrude = 0.009; cu.align_x = "LEFT"; cu.align_y = "CENTER"; cu.offset = 0.007
    o = bpy.data.objects.new("num", cu); bpy.context.scene.collection.objects.link(o); o.location = P(CX + c * PX - 0.98, TOP + 0.004, CZ + r * PZ + 1.352); cu.materials.append(NUM); bl.active(o); bpy.ops.object.convert(target="MESH"); o = bpy.context.view_layer.objects.active
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.0005); bmesh.ops.dissolve_limit(b, angle_limit=0.09, verts=b.verts, edges=b.edges); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z < -0.5], context="FACES"); b.to_mesh(o.data); b.free()
    l = o.data.uv_layers.new(name="UVMap").data; o["grid"] = True   # sides take the colour of the outline
    for x, k in zip(l, o.data.loops): x.uv = o.data.vertices[k.vertex_index].co.xy + Vector((i * 1.0, 0))
    top = [1.0 if v.co.z > 0 else 0.0 for v in o.data.vertices]; a = o.data.attributes.new("edge", "FLOAT", "POINT"); a.data.foreach_set("value", top); return o
nums = [number(i) for i in range(12)]
# label holder on the front: a sloping face with two rails; the paper itself is drawn by the site
LX0, LX1 = 1.05, 5.0
holder = [extrude("holder", [(4.5, 0.02), (5.0, 0.02), (5.02, 0.05), (5.02, 0.17), (4.99, 0.205), (4.645, 0.6), (4.61, 0.625), (4.5, 0.625)], LX0, LX1, MOULD)]
sl = Vector((0.345, -0.395)).normalized(); nr = Vector((-sl.y, sl.x)); mid = Vector((4.8175, 0.4025))
def rail(s): return extrude("rail", [tuple(mid + sl * (s + a) + nr * b) for a, b in ((0.03, -0.01), (0.03, 0.03), (0.02, 0.04), (-0.02, 0.04), (-0.03, 0.03), (-0.03, -0.01))], LX0 + 0.06, LX1 - 0.06, MOULD, 0.012)
holder += [rail(-0.225), rail(0.225)]
def quad(name, pts, m): o = bl.obj(name, [tuple(p) for p in pts], [tuple(range(len(pts)))], m); o["grid"] = False; return finish(o)
DRAW = bpy.data.materials.new("drawing"); LW, LH = 1.81, 0.2; lc = (LX0 + LX1) / 2
paper = quad("paper", [P(lc + a * LW, *(lambda q: (q.y, q.x))(mid + sl * (b * LH) + nr * 0.008)) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], DRAW)

# --- connectors and ribbon
W10 = 0.56
def plug(M_, y, name="plug"):
    """Shrouded header (black) with the ribbon plug in it (grey) and its strain relief. Local: the cable leaves towards +z."""
    o = [slab(name, 0, 0, 0.80, 0.2, y, y + 0.30, BLACK, 0.035, 0.02), slab(name, 0, 0.03, 0.67, 0.17, y + 0.28, y + 0.385, GREY, 0.03, 0.018)]
    o += [slab(name, s * 0.755, 0.0, 0.045, 0.08, y + 0.29, y + 0.42, BLACK, 0.02, 0.015) for s in (-1, 1)]
    o.append(slab(name, 0, 0.2, W10 + 0.03, 0.006, y + 0.30, y + 0.352, RUBBER, 0.004, 0.003, 1))   # mouth: the ribbon goes in pressed flat
    for x in o: x.matrix_world = M_
    return o
HUBM = HUB @ Matrix.Translation(P(0.35, 0, -0.68)) @ Matrix.Rotation(math.pi, 4, "Z"); HY = 0.24; TX = (HUBM @ P(0, 0, 1.0)).x; TRAYM = Matrix.Translation(P(TX, 0, 4.83))
socket = [slab("dock", TX, 4.8, 0.95, 0.3, 0.0, 0.2, MOULD, 0.08, 0.03)] + plug(TRAYM, 0.2)
hubplug = plug(HUBM, HY)
def cable():
    a, b = TRAYM @ P(0, 0.2 + 0.32, 0.08), HUBM @ P(0, HY + 0.32, 0.08); d0, d1 = (TRAYM.to_3x3() @ P(0, 0, 1)), (HUBM.to_3x3() @ P(0, 0, 1)); q = [a, a + d0 * 0.42, a.lerp(b, 0.5) + P(0, -0.62, 0), b + d1 * 0.42, b]
    cr = lambda t: sum((p * math.comb(4, k) * t ** k * (1 - t) ** (4 - k) for k, p in enumerate(q)), Vector())   # level at both mouths, sags between them
    T = [0, 0.05, 0.1, 0.14, 0.18, 0.23, 0.3, 0.37, 0.44]; T += [0.5] + [1 - t for t in reversed(T)]; full = lambda c: min(1.0, max(0.06, (min((c - a).length, (c - b).length) - 0.15) / 0.17))
    rows, wear = [], []; w0, w1 = Vector((1, 0, 0)), HUB.to_3x3() @ Vector((1, 0, 0)); sec = []
    for i in range(10):
        for u, h in ((0.0, 0.0), (0.28, 0.03), (0.72, 0.03)): sec.append(((i + u) / 10 * 2 - 1, h, i == 0 and u > 0))
    sec.append((1.0, 0.0, False)); sec[3] = (sec[3][0], 0.0, True); sec[0] = (sec[0][0], 0.0, True)
    for t in T:
        c = cr(t); tg = (cr(min(1, t + 0.01)) - cr(max(0, t - 0.01))).normalized(); w = w0.lerp(w1, t).normalized(); w = (w - tg * w.dot(tg)).normalized(); up = w.cross(tg); up = up if up.z > 0 else -up
        rows.append([c + w * (W10 * x) + up * h * full(c) for x, h, _ in sec]); wear.append([1.0 if o else 0.0 for *_, o in sec])
    o = sheet("cable", rows, RIB, closed=False, wear=wear); f = o.data.polygons[0].normal
    if f.z < 0: o.data.flip_normals()
    return o
CABLE = cable()

# --- hub board: 4.2 x 2, card edge at the front
BW, BD, TX0, TX1, TD = 2.1, 0.92, -0.35, 1.75, 1.08
def board():
    out = []; r = 0.12
    for n, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
        for j in range(5): a = -math.pi / 2 + n * math.pi / 2 + j * math.pi / 8; out.append((sx * (BW - r) + r * math.cos(a), sz * (BD - r) - r * math.sin(a)))
    return out + [(TX0, BD), (TX0, TD - 0.04), (TX0 + 0.04, TD), (TX1 - 0.04, TD), (TX1, TD - 0.04), (TX1, BD)]
Y0, Y1 = 0.13, 0.24; loop = board(); hub = [sheet("fr4", [[P(x, Y0, z) for x, z in loop], [P(x, Y1, z) for x, z in loop]], FR4, grid=False)]
pcb = quad("pcb", [P(x, Y1, z) for x, z in loop], DRAW)
SCREWS = [(sx * 1.92, sz * 0.74) for sx in (-1, 1) for sz in (-1, 1)]
for x, z in SCREWS: hub += [lathe("foot", [(0.12, 0.0), (0.13, 0.02), (0.13, Y0)], RUBBER, 12, at=(x, 0, z)), lathe("screw", [(0.105, Y1), (0.105, Y1 + 0.02), (0.08, Y1 + 0.045), (0.045, Y1 + 0.05), (0.04, Y1 + 0.025)], STEEL, 12, edge=(1, 2), at=(x, 0, z))]
def smd(x, z, hx, hz, h, body, turn=False):
    t = 0.3 * max(hx, hz); o = [slab("smd", x, z, hx - (0 if turn else t), hz - (t if turn else 0), Y1, Y1 + h, body, 0.006, 0.01, 1)]
    for s in (-1, 1): o.append(slab("cap", x + (0 if turn else s * (hx - t / 2)), z + (s * (hz - t / 2) if turn else 0), hx + 0.004 if turn else t / 2, t / 2 if turn else hz + 0.004, Y1, Y1 + h + 0.004, TIN, 0.008, 0.01, 1))
    return o
SMD = [(-1.55, -0.72, 0.13, 0.07, 0.1, CERAMIC, False), (-1.12, -0.72, 0.13, 0.07, 0.1, CERAMIC, False), (-0.22, 0.12, 0.06, 0.11, 0.06, BLACK, True), (-0.22, 0.45, 0.06, 0.11, 0.06, BLACK, True), (1.48, -0.6, 0.12, 0.19, 0.17, CERAMIC, True)]
for s in SMD: hub += smd(*s)
hub += [slab("xtal", -0.22, -0.27, 0.09, 0.19, Y1, Y1 + 0.12, STEEL, 0.085, 0.03, 4)]
LAMP = (0.88, 0.5, 0.86)                       # hub light: x, z, half length
hub += [slab("frame", LAMP[0], LAMP[1], LAMP[2] + 0.07, 0.12, Y1, Y1 + 0.09, BLACK, 0.05, 0.015, 3)]
def capsule(cx, cz, hl, r, y, K=5): return [P(cx + s * (hl - r) + r * math.cos(a), y, cz - r * math.sin(a)) for s, a0 in ((1, -math.pi / 2), (-1, math.pi / 2)) for a in (a0 + math.pi * j / K for j in range(K + 1))]
GLASS = bpy.data.materials.new("glass")
hublamp = sheet("hubLuz", [capsule(*LAMP, 0.07, Y1 + 0.07, 7), capsule(*LAMP, 0.07, Y1 + 0.12, 7), capsule(*LAMP[:2], LAMP[2] - 0.012, 0.055, Y1 + 0.142, 7), capsule(*LAMP[:2], LAMP[2] - 0.035, 0.03, Y1 + 0.15, 7)], GLASS, cap1=True)
for o in hub + [pcb, hublamp]: o.matrix_world = HUB

# --- chip: QFP-32. Its origin is the point where it rests on the foam.
CW, CT, PART, BAR = 0.81, 0.40, 0.2, (0.0, 0.53, 0.5, 0.055)
def cbody():
    cham = [0.05, 0.05, 0.13, 0.05]    # the corner of pin 1 is cut deeper (back left)
    def loop(d, y):
        out = []
        for n, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
            h, c = CW - d, cham[n]; q = [(sx * (h - c), sz * h), (sx * h, sz * (h - c))]; out += q if n % 2 == 0 else q[::-1]
        return [P(x, y, z) for x, z in out]
    rows = [loop(0.09, 0.06), loop(0.012, PART - 0.012), loop(0.0, PART - 0.008), loop(0.0, PART + 0.008), loop(0.012, PART + 0.012), loop(0.055, CT - 0.025), loop(0.063, CT - 0.007), loop(0.082, CT)]
    o = sheet("cbody", rows, EPOXY, edge=(5, 6, 7), grid=False); b = bmesh.new(); b.from_mesh(o.data); lay = b.verts.layers.float["edge"]; b.verts.ensure_lookup_table(); outer = b.verts[-8:]; el = [b.edges.get((outer[i], outer[(i + 1) % 8])) for i in range(8)]
    slot = [capsule(*BAR[:3], BAR[3] + 0.014, y) for y in (CT, CT - 0.05)]; dim = [[P(-0.56 + r * math.cos(tau * j / 16), y, -0.56 - r * math.sin(tau * j / 16)) for j in range(16)] for r, y in ((0.085, CT), (0.07, CT - 0.018))]
    for (r0, r1), cap in ((slot, False), (dim, True)):
        a, c = [b.verts.new(p) for p in r0], [b.verts.new(p) for p in r1]; k = len(a)
        for v in a: v[lay] = 0.5
        for j in range(k): b.faces.new((a[j], a[(j + 1) % k], c[(j + 1) % k], c[j])); el.append(b.edges.get((a[j], a[(j + 1) % k])))
        if cap: b.faces.new(c)
    g = bmesh.ops.triangle_fill(b, edges=el, use_beauty=True, use_dissolve=False, normal=(0, 0, 1))
    for f in g["geom"]:
        if isinstance(f, bmesh.types.BMFace) and f.normal.z < 0: f.normal_flip()
    for f in b.faces: f.smooth = True
    for x in el: x.smooth = False   # the top stays flat right up to its rim, the slot and the dimple
    b.to_mesh(o.data); b.free(); return o
LEG = [(0.785, 0.222), (0.862, 0.22), (0.891, 0.196), (0.922, 0.072), (0.952, 0.041), (1.035, 0.036)]
def leg():
    """Gull wing. Only the faces that can be seen: top, both edges and the toe."""
    hw, th = 0.048, 0.034; q = [Vector(p) for p in LEG]; n = []
    for i in range(len(q)): a, b = q[max(0, i - 1)], q[min(len(q) - 1, i + 1)]; t = (b - a).normalized(); n.append(Vector((t.y, -t.x)))
    lo = [p + m * th for p, m in zip(q, n)]; lo[-1].y = lo[-2].y = 0.004; v, f = [], []; e = []
    def strip(A, B):
        s = len(v); v.extend(A + B); k = len(A); f.extend((s + i, s + i + 1, s + k + i + 1, s + k + i) for i in range(k - 1))
    pt = lambda p, z: P(p.x, p.y, z)
    strip([pt(p, hw) for p in q], [pt(p, -hw) for p in q]); strip([pt(p, hw) for p in lo], [pt(p, hw) for p in q]); strip([pt(p, -hw) for p in q], [pt(p, -hw) for p in lo])
    s = len(v); v.extend([pt(lo[-1], hw), pt(lo[-1], -hw), pt(q[-1], -hw), pt(q[-1], hw)]); f.append((s, s + 1, s + 2, s + 3)); o = bl.obj("leg", [tuple(p) for p in v], f, TIN); o["grid"] = False; return finish(o)
chip = cbody(); LEG0 = leg(); LEG0.location = P(0, 0, 0.63 - 0.18 * 3)
clens = sheet("chipLuz", [capsule(*BAR, CT - 0.03), capsule(*BAR, CT + 0.004), capsule(*BAR[:2], BAR[2] - 0.018, BAR[3] - 0.018, CT + 0.016)], GLASS, cap1=True)

# ---------- atlases ----------
def unwrap(parts, weight, margin):
    """Grid sheets keep their UV; the rest is projected. Then every part takes its share of texels and all is packed."""
    for o in parts: bl.apply(o) if o.modifiers else None
    free = [o for o in parts if not o["grid"]]
    if free: bl.active(*free); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.002, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    bl.active(*parts); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
    for o in parts:
        d = o.data.uv_layers.active.data; a = np.empty(len(d) * 2, np.float32); d.foreach_get("uv", a); d.foreach_set("uv", a * weight(o))
    bl.active(*parts); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=margin, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
    a3 = sum(p.area for o in parts for p in o.data.polygons); print("PACKED", len(parts), "area", round(a3, 1))
def copy(o, M_): c = bpy.data.objects.new(o.name, o.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = M_; return c

static = [shell, DECK, *walls.values(), pad, *nums, *holder, *socket, *hubplug, CABLE, *hub]
for o in static: bl.apply(o)
W = {"shell": 0.72, "deck": 0.95, "pad": 1.7, "num": 1.5, "holder": 0.9, "rail": 0.8, "dock": 0.8, "plug": 1.2, "cable": 1.0, "foot": 0.4, "fr4": 0.8, "smd": 1.7, "cap": 1.7, "xtal": 1.7, "screw": 1.6, "frame": 1.3}
unwrap(static, lambda o: W.get(o.name.split(".")[0], 1.0), 0.006)
cells = []
for i in range(12):   # neighbours, for the occlusion; the site repeats them again when it loads the model
    c, r = i % 4, i // 4; at = P(CX + c * PX, 0, CZ + r * PZ)
    if not (r == 0 and c in (0, 1, 3)): cells.append(copy(walls[c if c in (0, 3) else 1], Matrix.Translation(at)))
    if i: cells.append(copy(pad, Matrix.Translation(at) @ Matrix.Rotation(math.pi * ((i * 5) % 2), 4, "Z") @ Matrix.Diagonal((1, 1, 1, 1))))
for o in (chip, LEG0, clens): o.hide_render = True
bl.bake(static, os.path.join(D, "tex"), SIZE, ao=0.9, ao_distance=0.8)
for o in static + cells: o.hide_render = True
for o in (chip, LEG0): o.hide_render = False
bl.apply(chip); bl.apply(LEG0); LEG0["grid"] = chip["grid"] = False; unwrap([chip, LEG0], lambda o: 1.0 if o is chip else 1.5, 0.012)
legs = [copy(LEG0, Matrix.Rotation(s * math.pi / 2, 4, "Z") @ Matrix.Translation(P(0, 0, 0.63 - 0.18 * j))) for s in range(4) for j in range(8) if (s, j) != (0, 3)]
bl.bake([chip, LEG0], os.path.join(D, "tex", "chip"), min(SIZE, 512), ao=0.9, ao_distance=0.35); chip.data.materials[0].name = "chip"
def merge(name, objs):
    for o in objs:
        if o.data.users > 1: o.data = o.data.copy()
    bl.active(*objs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = o.data.name = name; return o
for o in bpy.data.objects: o.hide_render = False
from collections import Counter
n = Counter()
for o in static: n[o.name.split(".")[0]] += bl.tris(o)
print("PARTS TRIS", dict(n))
bpy.data.batch_remove(cells + legs)
once = [o for o in static if o not in walls.values() and o is not pad]; LEG0.matrix_world = Matrix.Identity(4)
for o in (*walls.values(), pad): o.matrix_world = Matrix.Identity(4)
one = lambda name, o: merge(name, [o])
out = [merge("bandeja", once), *[one(f"pared{c}", o) for c, o in walls.items()], one("espuma", pad), one("chip", chip), one("pata", LEG0), merge("dibujo", [bl.apply(paper), bl.apply(pcb)]), one("chipLuz", bl.apply(clens)), one("hubLuz", bl.apply(hublamp))]
bl.export(os.path.join(D, "raw.glb"), out)
