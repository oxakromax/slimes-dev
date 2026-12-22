"""Open-back hi-fi headphones, put down with the cups swivelled flat: grilles up, pads on the wood, band resting on its edge behind.
Every part is a small grid (lathe, sweep or prism) that carries its own metric UVs, so the atlas has few, straight islands.
Pack: node models/lib/pack.mjs audifonos --normal 1024 --nq 60 --orm 512
CLAY=1 skips the bake (quick look at the proportions)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, math
import numpy as np
from mathutils import Matrix, Vector
scene = bl.reset(); D = bl.HERE(__file__); CLAY = os.environ.get("CLAY"); pi = math.pi
S = 72                       # segments of a cup
CX, CY, SPLAY = 2.40, -2.04, math.radians(11)   # cup centre and how far the stems lean outwards
K = 0.955; PIV = 1.46                   # height of the yoke pivots over the table

# ------------------------------------------------------------------ materials
def nodes(t, kind, **inp):
    n = t.nodes.new("ShaderNode" + kind)
    for k, v in inp.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n
def noise(t, scale, detail=3, rough=0.55, stretch=None, uv=None):
    n = nodes(t, "TexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
    c = nodes(t, "TexCoord"); src = c.outputs["Object"]
    if uv: src = nodes(t, "UVMap", uv_map="par").outputs[0]
    if stretch: m = nodes(t, "Mapping"); m.inputs["Scale"].default_value = stretch; t.links.new(src, m.inputs[0]); src = m.outputs[0]
    t.links.new(src, n.inputs["Vector"]); return n.outputs[0]
def ramp(t, src, a, b, x0=0.3, x1=0.7):
    r = nodes(t, "MapRange"); r.inputs["From Min"].default_value = x0; r.inputs["From Max"].default_value = x1; r.inputs["To Min"].default_value = a; r.inputs["To Max"].default_value = b; t.links.new(src, r.inputs[0]); return r.outputs[0]
def tint(t, b, src, c0, c1):
    m = nodes(t, "Mix", data_type="RGBA"); m.inputs[6].default_value = bl.srgb(c0); m.inputs[7].default_value = bl.srgb(c1); t.links.new(src, m.inputs[0]); t.links.new(m.outputs[2], b.inputs["Base Color"]); return m
def bump(t, b, src, dist, strength=1.0):
    u = nodes(t, "Bump"); u.inputs["Strength"].default_value = strength; u.inputs["Distance"].default_value = dist; t.links.new(src, u.inputs["Height"])
    if b.inputs["Normal"].is_linked: t.links.new(b.inputs["Normal"].links[0].from_socket, u.inputs["Normal"])
    t.links.new(u.outputs[0], b.inputs["Normal"])
def math_(t, op, a, b=0.0):
    n = nodes(t, "Math", operation=op)
    for i, v in enumerate((a, b)):
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: t.links.new(v, n.inputs[i])
    return n.outputs[0]
def par(t):
    s = nodes(t, "SeparateXYZ"); t.links.new(nodes(t, "UVMap", uv_map="par").outputs[0], s.inputs[0]); return s.outputs[0], s.outputs[1]

def leather(name, c0, c1, r0, r1, grain=0.03):
    m, t, b = bl.mat(name, c0, r0); v = nodes(t, "TexVoronoi", feature="SMOOTH_F1"); v.inputs["Scale"].default_value = 26
    t.links.new(nodes(t, "TexCoord").outputs["Object"], v.inputs["Vector"]); bump(t, b, v.outputs[0], -0.003); bump(t, b, noise(t, 2.5, 1), grain * 0.5)
    tint(t, b, noise(t, 1.3), c0, c1); t.links.new(ramp(t, noise(t, 2.4), r0, r1), b.inputs["Roughness"]); return m
def metal(name, c0, c1, r0, r1, stretch):
    m, t, b = bl.mat(name, c0, r0, 1.0); br = noise(t, 14, 4, 0.7, stretch, uv=True); tint(t, b, br, c0, c1); t.links.new(ramp(t, br, r0, r1), b.inputs["Roughness"]); return m
M = dict(
    band=leather("band", "#27405f", "#223a58", 0.46, 0.62), cushion=bl.mat("cushion", "#5f4435", 0.46)[0], pad=bl.mat("pad", "#7b8490", 0.92)[0],
    shell=bl.mat("shell", "#22364f", 0.3)[0], ring=metal("ring", "#c9d1da", "#bcc5cf", 0.27, 0.36, (5, 0.10, 1)), chan=metal("chan", "#c9d1da", "#bcc5cf", 0.27, 0.36, (5, 0.10, 1)), steel=metal("steel", "#c3cbd5", "#b4bdc8", 0.28, 0.38, (0.15, 3, 1)),
    scale=metal("scale", "#c3cbd5", "#b4bdc8", 0.28, 0.38, (0.15, 3, 1)), slat=metal("slat", "#c4ccd5", "#b6bfc9", 0.34, 0.42, (0.12, 3, 1)), dark=bl.mat("dark", "#1d232c", 0.8)[0], mesh=bl.mat("mesh", "#12161c", 0.75, 0.3)[0],
    copper=bl.mat("copper", "#4f443d", 0.55, 1.0)[0], orange=bl.mat("orange", "#e8730f", 0.34, 0.35)[0], thread=bl.mat("thread", "#d9b48a", 0.8)[0])
def _shell():  # satin paint: a trace of handling in the roughness only
    m = M["shell"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; t.links.new(ramp(t, noise(t, 2.2, 5), 0.25, 0.36), b.inputs["Roughness"])
def _pad():    # grey velour: matt, a trace of nap, puckers only where the cover is gathered into the seam
    m = M["pad"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; u, v = par(t); near = math_(t, "POWER", ramp(t, math_(t, "ABSOLUTE", math_(t, "SUBTRACT", u, SEAM)), 1, 0, 0.0, 0.24), 1.6)
    w = noise(t, 5.5, 1, 0.5, (0.12, 1, 1), uv=True); bump(t, b, math_(t, "MULTIPLY", w, near), 0.075); tint(t, b, noise(t, 2.2, 4), "#6e7783", "#7d8692")
def _cushion():  # par u counts the segments: a whole number is a fold
    m = M["cushion"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; u, v = par(t); f = math_(t, "FRACT", u); d = math_(t, "MINIMUM", f, math_(t, "SUBTRACT", 1.0, f)); near = math_(t, "POWER", ramp(t, d, 1, 0, 0.0, 0.26), 2.0)
    g = nodes(t, "TexVoronoi", feature="SMOOTH_F1"); g.inputs["Scale"].default_value = 26; t.links.new(nodes(t, "TexCoord").outputs["Object"], g.inputs["Vector"]); bump(t, b, g.outputs[0], -0.0035)
    bump(t, b, math_(t, "MULTIPLY", noise(t, 5, 1, 0.5, (0.5, 1, 1), uv=True), near), 0.05); bump(t, b, ramp(t, d, 0, 1, 0.0, 0.03), 0.02); tint(t, b, near, "#634737", "#51392c"); t.links.new(ramp(t, near, 0.44, 0.6, 0, 1), b.inputs["Roughness"])
def _mesh():   # woven screen behind the slats
    m = M["mesh"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; c = nodes(t, "TexCoord").outputs["Object"]; v = nodes(t, "TexVoronoi"); v.inputs["Scale"].default_value = 11; v.inputs["Randomness"].default_value = 0.0; t.links.new(c, v.inputs["Vector"])
    k = ramp(t, v.outputs[0], 1, 0, 0.30, 0.42); tint(t, b, k, "#262e39", "#050709"); bump(t, b, k, -0.03)
def _knurl():  # fine straight knurling on the rim of the machined ring
    m = M["ring"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; u, v = par(t); on = math_(t, "MULTIPLY", math_(t, "GREATER_THAN", u, 0.145), math_(t, "LESS_THAN", u, 0.285))
    k = math_(t, "MULTIPLY", math_(t, "ABSOLUTE", math_(t, "SINE", math_(t, "MULTIPLY", v, 110 * pi / 12.47))), on); bump(t, b, k, 0.03); tint(t, b, math_(t, "SUBTRACT", on, k), "#c9d1da", "#8f9aa7")
def _scale():  # size marks engraved across the slider
    m = M["scale"]; t = m.node_tree; b = t.nodes["Principled BSDF"]; u, v = par(t); k = math_(t, "LESS_THAN", math_(t, "FRACT", math_(t, "MULTIPLY", u, 1 / 0.105)), 0.28); tint(t, b, k, "#c3cbd5", "#2a323d")
SEAM = 0.94                  # par u of the pad's seam, set by its profile below
_shell(); _pad(); _cushion(); _mesh(); _knurl(); _scale()

# ------------------------------------------------------------------ geometry
COUNT = {}
def finish(verts, faces, uvs, pars, mat, hard):
    me = bpy.data.meshes.new("p"); me.from_pydata([tuple(map(float, v)) for v in verts], [], faces); o = bpy.data.objects.new("p", me); scene.collection.objects.link(o); me.materials.append(M[mat])
    for n, data in (("UVMap", uvs), ("par", pars)): me.uv_layers.new(name=n).data.foreach_set("uv", np.array([c for f in data for c in f], np.float32).ravel())
    me.uv_layers.active_index = 0; me.uv_layers["UVMap"].active_render = True; me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.update()
    me.calc_loop_triangles(); COUNT[mat] = COUNT.get(mat, 0) + len(me.loop_triangles)
    if hard:
        b = bmesh.new(); b.from_mesh(me)
        for e in b.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(62): e.smooth = False
        b.to_mesh(me); b.free(); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True
    return o
def surf(P, mat, cu=False, cv=False, w=1.0, cut=1, hard=True, caps=False, flip=False, pu=None):
    """Grid P[i][j]. Normal = d/dj x d/di. cu / cv: closed. w: share of the atlas. cut: pieces along j."""
    P = np.asarray(P, float); n, m = P.shape[:2]; I = n if cu else n - 1; J = m if cv else m - 1
    Pu = np.concatenate([P, P[:1]]) if cu else P; Pv = np.concatenate([P, P[:, :1]], 1) if cv else P
    U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pu, axis=0), axis=2).mean(1))]); V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pv, axis=1), axis=2).max(0))])
    F, T, Q = [], [], []; W = U if pu is None else pu
    for i in range(I):
        for j in range(J):
            f = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; k = 40 * (j * cut // J)
            if flip: f = f[::-1]
            F.append([(a % n) * m + b % m for a, b in f]); T.append([(U[a] * w, V[b] * w + k) for a, b in f]); Q.append([(W[a], V[b]) for a, b in f])
    if caps:
        for i, rev in ((0, True), (n - 1, False)):
            ids = list(range(m)); ids = ids[::-1] if rev != flip else ids; c = P[i].mean(0); e = P[i, 0] - c; e /= np.linalg.norm(e); nn = np.cross(P[i, 0] - c, P[i, m // 4] - c); nn /= np.linalg.norm(nn); g = np.cross(nn, e)
            q = [(float((P[i, a] - c) @ e), float((P[i, a] - c) @ g)) for a in ids]; F.append([i * m + a for a in ids]); T.append([(x * w, y * w + 400 + i) for x, y in q]); Q.append(q)
    return finish(P.reshape(-1, 3), F, T, Q, mat, hard)
def lathe(prof, mat, seg=S, **k):
    """Profile (r, z): up the outside, inwards over the top, down the inside."""
    a = np.linspace(0, 2 * pi, seg, endpoint=False); return surf([[(r * math.cos(x), r * math.sin(x), z) for x in a] for r, z in prof], mat, cv=True, **k)
def prism(outline, z0, z1, ch, mat, top=True, w=1.0, both=False):
    """Extruded outline (counter-clockwise) with chamfered rims."""
    O = np.asarray(outline, float); t = np.roll(O, -1, 0) - np.roll(O, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; nrm = np.stack([t[:, 1], -t[:, 0]], 1); ins = O - nrm * ch
    R = ([(ins, z0)] if both else []) + [(O, z0 + (ch if both else 0)), (O, z1 - ch), (ins, z1)]
    return surf([[(x, y, z) for x, y in o] for o, z in R], mat, cv=True, w=w, caps=top)
def circle(r, n, cx=0, cy=0): return [(cx + r * math.cos(2 * pi * i / n), cy + r * math.sin(2 * pi * i / n)) for i in range(n)]
def rrect(w, h, r, k=3): return [(sx * (w / 2 - r) + r * math.cos(q + pi / 2 * i / k), sy * (h / 2 - r) + r * math.sin(q + pi / 2 * i / k)) for sx, sy, q in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(k + 1)]
def put(o, M4): o.data.transform(M4); return o
def T(x, y, z): return Matrix.Translation((x, y, z))
def R(deg, ax): return Matrix.Rotation(math.radians(deg), 4, ax)

# ------------------------------------------------------------------ one cup, axis on z, pad on the table, yoke side towards +y
cup = []
rng = np.random.default_rng(4); ph = rng.uniform(0, 6.28, 6)
def soft(x): return sum(math.sin(k * x + ph[i]) for i, k in enumerate((2, 3, 5, 7, 11, 13))) / 6
a = np.linspace(0, 2 * pi, 88, endpoint=False)
prof = [(1.655 + 0.335 * math.cos(math.radians(q)), 0.355 + (0.355 if q < 0 else 0.41) * math.sin(math.radians(q))) for q in (-82, -62, -42, -21, 0, 22, 42, 58)] + [(1.785, 0.725), (1.835, 0.755), (1.855, 0.81), (1.825, 0.88), (1.68, 0.985)]
print("SEAM", sum(math.dist(prof[i], prof[i + 1]) for i in range(8)))
soften = [0, .5, 1, 1, 1, 1, .8, .5, .4, .3, .3, .2, 0]
cup.append(surf([[((r + 0.020 * k * soft(x)) * math.cos(x), (r + 0.020 * k * soft(x)) * math.sin(x), z + 0.010 * k * soft(x + 1)) for x in a] for (r, z), k in zip(prof, soften)], "pad", cv=True, w=0.8, cut=2, hard=False))
cup.append(lathe([(1.62, 0.96), (1.86, 1.08), (1.95, 1.22), (1.95, 1.66), (1.915, 1.70), (1.85, 1.755)], "shell", cut=2))
cup.append(lathe([(1.86, 1.745), (1.95, 1.745), (1.985, 1.78), (1.985, 1.93), (1.93, 1.985), (1.74, 2.01), (1.71, 1.98)], "ring", cut=2, w=1.1))
cup.append(lathe([(1.56, 1.60), (0.93, 1.555)], "mesh", w=0.75, cut=2))
cup.append(lathe([(0.93, 1.54), (0.92, 1.65), (0.80, 1.66), (0.77, 1.62)], "copper", seg=40, w=0.6))     # driver: basket ring, surround, dome
cup.append(lathe([(0.77, 1.60), (0.66, 1.64), (0.54, 1.60), (0.50, 1.61), (0.36, 1.68), (0.18, 1.72), (0.002, 1.73)], "dark", seg=24, w=0.6, hard=False))
# grille: straight slats that swell in the middle, like a wave passing under them
N, RG = 9, 1.465; pitch = 2 * RG / (N + 0.35); HW, DP, CH, RIN = 0.082, 0.20, 0.026, 1.515
def crown(x, y): return 1.955 + 0.11 * (1 - (x * x + y * y) / 1.6 ** 2)
def wave(x, y): return y + 0.24 * math.exp(-(x * x) / 0.75 - (y * y) / 2.2) * math.sin(2.9 * x + 0.35)
def slope(x, y): return (wave(x + .01, y) - wave(x - .01, y)) / .02
def edge(x, y0, o):          # a blade's edge: it flares softly where it meets the ring
    k = math.hypot(1, slope(x, y0)); r_ = math.hypot(x, wave(x, y0) + o * k); return wave(x, y0) + (o + math.copysign(0.045 * min(1, max(0, (r_ - 1.38) / 0.13)) ** 2, o)) * k
for i in range(N):
    y0 = (i - (N - 1) / 2) * pitch; X = np.linspace(-1.6, 1.6, 1281); X = X[[math.hypot(x, wave(x, y0)) < RIN for x in X]]; n = max(13, round((X[-1] - X[0]) * 7.2)); cols = []
    bend = np.abs(np.gradient(np.gradient([wave(x, y0) for x in X], X), X)) ** 0.5 + 0.22; bend = np.convolve(np.pad(bend, 60, mode="edge"), np.ones(121) / 121, "valid") + 1.1 * np.array([math.hypot(x, wave(x, y0)) > 1.36 for x in X])
    w = np.cumsum(bend); q = (np.interp(np.linspace(w[0], w[-1], n), w, X) - X[0]) / (X[-1] - X[0])              # more points where it bends and at the ends
    for o, h in ((-HW, -DP), (-HW, -CH), (-HW + CH, 0), (HW - CH, 0), (HW, -CH), (HW, -DP)):
        lo_, hi_ = (next(x for x in np.arange(0, 1.6, .002) * e if math.hypot(x, edge(x, y0, o)) >= RIN) for e in (-1, 1))
        cols.append([(x, edge(x, y0, o), crown(x, edge(x, y0, o)) + h) for x in lo_ + q * (hi_ - lo_)])
    cup.append(surf(np.array(cols).transpose(1, 0, 2), "slat", w=0.9, flip=True))
rim = crown(1.49, 0) + 0.003; cup.append(lathe([(1.62, rim), (1.512, rim), (1.488, rim - 0.024), (1.49, 1.58)], "slat", cut=2, w=0.9))   # the annulus they are milled from
for k in range(4): x = pi / 4 + k * pi / 2; cup.append(put(prism(circle(0.062, 14), 0, 0.03, 0.012, "steel", w=1.4), T(1.84 * math.cos(x), 1.84 * math.sin(x), 1.99)))
for s in (1, -1): cup.append(put(prism(circle(0.27, 24), 0, 0.09, 0.02, "dark", top=False), T(s * 1.93, 0, PIV) @ R(90 * s, "Y")))       # pivot boss

# ------------------------------------------------------------------ frame: rings + yokes + sliders + band. Modelled level at z = 0, then tilted until the band rests on the table
frame = []
def side(s):   # local: yoke with the cup axis at the origin, stem towards +y -> world
    return T(s * CX, CY, 0) @ Matrix.Rotation(-s * SPLAY, 4, "Z") @ Matrix.Diagonal((s * K, K, K, 1))
def place(o, s, keep=frame):
    o.data.transform(side(s))
    if s < 0: o.data.flip_normals()
    keep.append(o)
RY = 2.13; STEM = 3.33       # fork radius; where the band sleeve begins, from the cup axis
for s in (1, -1):
    X = np.linspace(-0.06, pi + 0.06, 34); rows = []
    for x in X:
        k = math.sin(max(0, min(pi, x))) ** 2; h = 0.17 + 0.05 * k; d = 0.075 + 0.035 * k; c = 0.03; r0 = RY + 0.05 * k
        rows.append([((r0 + o) * math.cos(x), (r0 + o) * math.sin(x), z) for o, z in ((-d, -h + c), (-d, h - c), (-d + c, h), (d - c, h), (d, h - c), (d, -h + c), (d - c, -h), (-d + c, -h))])
    place(surf(rows, "steel", cv=True, caps=True), s)
    for e in (1, -1):        # pivot: washer, eye, slotted screw
        A = T(e * (RY - 0.09), 0, 0) @ R(90 * e, "Y"); place(put(prism(circle(0.255, 32), 0, 0.165, 0.03, "steel", w=1.1), A), s); place(put(lathe([(0.15, 0.16), (0.15, 0.205), (0.13, 0.225), (0.075, 0.225), (0.06, 0.18), (0.004, 0.17)], "chan", seg=22, w=1.3), A), s)
    place(put(prism([(-0.36, -0.02), (0.36, -0.02), (0.36, 0.10), (0.25, 0.46), (0.17, 0.52), (-0.17, 0.52), (-0.25, 0.46), (-0.36, 0.10)], -0.17, 0.235, 0.035, "steel", w=1.2, both=True), T(0, RY + 0.02, 0)), s)   # hub plate, carries L / R
    B = R(-90, "X")
    place(put(lathe([(0.15, 2.60), (0.185, 2.63), (0.185, 2.68), (0.15, 2.70), (0.15, 2.76)], "steel", seg=20, w=0.8), B), s)                 # swivel
    place(put(prism(rrect(0.25, 0.86, 0.07, 2), 2.735, 2.89, 0.025, "steel", both=True), B), s)                                    # clamp that holds the blade
    place(put(prism(rrect(0.10, 0.74, 0.04, 2), 2.88, STEM + 0.3, 0.02, "scale", top=False), B), s)                               # graduated blade
    E = T(0.01, STEM - 0.018, 0) @ R(90, "X")                                                                                      # mouth of the sleeve: end plate, slot, collar, two screws
    place(put(prism(rrect(0.37, 1.22, 0.09, 2), 0, 0.035, 0.014, "steel"), E), s); place(put(prism(rrect(0.19, 0.86, 0.07, 2), 0.02, 0.038, 0.001, "dark"), E), s)
    ring = [(0.25, 0.92, 0.10, 0.03), (0.25, 0.92, 0.10, 0.07), (0.225, 0.895, 0.09, 0.085), (0.18, 0.85, 0.07, 0.085), (0.165, 0.835, 0.06, 0.07), (0.165, 0.835, 0.06, 0.03)]
    place(put(surf([[(x, y, z) for x, y in rrect(w_, h_, r_, 2)] for w_, h_, r_, z in ring], "chan", cv=True), E), s)
    for e in (1, -1): place(put(prism(circle(0.045, 12), 0.03, 0.055, 0.012, "dark", w=1.2), E @ T(0, e * 0.53, 0)), s)

# band: centre line in the plane, from one sleeve to the other
def end(s, d): v = side(s) @ Vector((0, d, 0)); return np.array([v.x, v.y])
p0 = end(1, STEM); td = np.array([math.sin(SPLAY), math.cos(SPLAY)]); TOP = np.array([0, 4.03])
def bez(t, a, b, c, d): return ((1 - t) ** 3)[:, None] * a + (3 * t * (1 - t) ** 2)[:, None] * b + (3 * t * t * (1 - t))[:, None] * c + (t ** 3)[:, None] * d
h = bez(np.linspace(0, 1, 400), p0, p0 + td * 1.65, TOP + np.array([2.35, 0]), TOP); line = np.concatenate([h, (h * [-1, 1])[::-1][1:]])
cum = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]); LEN = cum[-1]
def at(x):
    c = min(max(x, .03), LEN - .03); f = np.array([np.interp(c + .02, cum, line[:, k]) - np.interp(c - .02, cum, line[:, k]) for k in (0, 1)]); f /= np.linalg.norm(f); q = np.array([np.interp(c, cum, line[:, k]) for k in (0, 1)]) + f * (x - c); return q, np.array([f[1], -f[0]])   # point, outward normal
def half(x): u = max(0, min(x, LEN - x)) / (LEN / 2); return 0.60 + 0.14 * min(1, u * 1.6) ** 0.8          # half width: narrow at the sleeves
def along(xs, sect, mat, **k): return surf([[(*(at(x)[0] + at(x)[1] * n), z) for n, z in sect(x)] for x in xs], mat, **{**dict(cv=True, flip=True), **k})
SL = 0.72                    # sleeve length
def rr(n0, n1, hh, r, k=2):  # rounded section between n0 and n1
    return [(n, z) for n, z in [((n0 + n1) / 2 + a, b) for a, b in rrect(n1 - n0, 2 * hh, r, k)]]
frame.append(along(np.linspace(SL - 0.1, LEN - SL + 0.1, 40), lambda x: rr(-0.03, 0.19, half(x), 0.085), "band", w=0.95, cut=1, hard=False))
PU = 7; X0, X1 = SL + 0.12, LEN - SL - 0.12; us = [k + f for k in range(PU) for f in (0, .035, .11, .28, .5, .72, .89, .965)] + [PU]; xs = [X0 + (X1 - X0) * u / PU for u in us]
def puff(x):
    u = (x - X0) / (X1 - X0) * PU; f = abs(math.sin(pi * u)) ** 0.42; e = min(1, min(u, PU - u) * 2.2); g = 0.09 + 0.28 * f * (0.65 + 0.35 * min(1, e)); hh = half(x) - 0.13 - 0.03 * (1 - f)
    return [(-0.02, hh), (-0.02 - g * .45, hh * 0.985), (-0.02 - g * .82, hh * 0.84), (-0.02 - g, hh * 0.45), (-0.02 - g, -hh * 0.45), (-0.02 - g * .82, -hh * 0.84), (-0.02 - g * .45, -hh * 0.985), (-0.02, -hh)]
frame.append(along(xs, puff, "cushion", w=1.0, hard=False, cv=False, pu=us))
for a0, a1 in ((-0.02, SL), (LEN - SL, LEN + 0.02)):                                               # sleeves
    rows = [(a0, 0.045), (a0 + 0.045, 0), (a1 - 0.045, 0), (a1, 0.045)]; b_ = a1 if a0 < 1 else a0; k = -1 if a0 < 1 else 1; rows = sorted(rows + [(b_ + k * d, g) for d, g in ((0.13, 0), (0.145, 0.022), (0.175, 0.022), (0.19, 0))]); g = dict(rows)   # a groove near the leather
    frame.append(along([x for x, _ in rows], lambda x: rr(-0.21 + g[x], 0.24 - g[x], half(x) + 0.05 - g[x], 0.10), "shell", caps=True, hard=True))
# stitches: little ridges, all of them on one swatch of thread
SW = 60.0; st_v, st_f = [], []
def stitch(x, n, z, up):     # up: 'out' or 'in' face of the leather
    e = 0.064; w = 0.02; hgt = 0.022; sg = 1 if up == "out" else -1; b = len(st_v)
    for dx, dz, dn in ((-e, -w, 0), (e, -w, 0), (e, w, 0), (-e, w, 0), (-e * .55, 0, hgt), (e * .55, 0, hgt)): q, nn = at(x + dx); st_v.append((*(q + nn * (n + sg * dn)), z + dz))
    f = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)]; st_f.extend([tuple(b + i for i in (g if sg > 0 else g[::-1])) for g in f])
for x in np.arange(SL + 0.12, LEN - SL - 0.1, 0.19):
    stitch(x, -0.03, half(x) - 0.062, "in"); stitch(x, 0.19, half(x) - 0.13, "out"); stitch(x, 0.19, -half(x) + 0.13, "out")
thread = finish(st_v, st_f, [[(0, 0)] * len(f) for f in st_f], [[(0, 0)] * len(f) for f in st_f], "thread", False)

# tilt about the pivots until the band's lower edge touches the table
allz = lambda t: min((Vector((v.co.x, (v.co.y - CY) * math.cos(t) + v.co.z * math.sin(t), PIV * K - (v.co.y - CY) * math.sin(t) + v.co.z * math.cos(t)))).z for v in frame_band.data.vertices)
frame_band = next(o for o in frame if o.data.materials[0].name == "band"); lo, hi = 0.0, 0.5
for _ in range(40):
    mid = (lo + hi) / 2; lo, hi = (mid, hi) if allz(mid) > 0 else (lo, mid)
TILT = T(0, CY, PIV * K) @ Matrix.Rotation(-lo, 4, "X"); print("TILT", math.degrees(lo))
for o in frame + [thread]: o.data.transform(T(0, -CY, 0)); o.data.transform(TILT)
for s, m in ((1, "orange"), (-1, "chan")):                                                          # channel ring: orange = right
    place(lathe([(1.735, 1.99), (1.71, 2.045), (1.60, 2.04), (1.57, 2.012), (1.57, 1.95)], m, cut=2, w=0.8), s)
swatch = put(prism(rrect(0.5, 0.5, 0.1, 1), 0, 0.02, 0.01, "thread"), T(0, 0, SW)); frame += [thread, swatch]
# label plate for the L / R marks (drawn live): u 0..0.5 = L, 0.5..1 = R
lv, lf, lu = [], [], []
for s in (-1, 1):
    A = TILT @ T(s * CX, 0, 0) @ Matrix.Rotation(-s * SPLAY, 4, "Z") @ Matrix.Scale(K, 4); b = len(lv); u = 0.5 if s > 0 else 0
    for x, y, p, q in ((-0.2, 2.2, 0, 0), (0.2, 2.2, .5, 0), (0.2, 2.6, .5, 1), (-0.2, 2.6, 0, 1)): lv.append(A @ Vector((x, y, 0.2375))); lu.append((u + p, q))
    lf.append((b, b + 1, b + 2, b + 3))

cup = bl.join("cup", cup); frame = bl.join("frame", frame); cup.matrix_world = side(-1)
twin = bpy.data.objects.new("cup_r", cup.data); scene.collection.objects.link(twin); twin.matrix_world = side(1); cup.name = "cup_l"
bpy.context.view_layer.update()
bl.active(cup, frame); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.006, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
# every stitch takes its colour from the middle of the swatch
me = frame.data; uv = me.uv_layers["UVMap"].data; th = [i for i, m in enumerate(me.materials) if m.name == "thread"][0]; sw = [p for p in me.polygons if min(me.vertices[v].co.z for v in p.vertices) > SW - 1 and len(p.vertices) > 4]
c = np.mean([uv[l].uv[:] for l in sw[-1].loop_indices], 0)
for p in me.polygons:
    if p.material_index == th and me.vertices[p.vertices[0]].co.z < SW - 1:
        for l in p.loop_indices: uv[l].uv = c
if not CLAY:
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.001)); ground = bpy.context.object; bl.bake([cup, frame], os.path.join(D, "tex"), 1024, ao=0.9, ao_distance=1.2); bpy.data.objects.remove(ground)
else:
    m = bpy.data.materials.new("atlas"); m.use_nodes = True
    for o in (cup, frame): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
b = bmesh.new(); b.from_mesh(frame.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > SW - 1], context="VERTS"); b.to_mesh(frame.data); b.free()
for o in (cup, frame): o.data.uv_layers.remove(o.data.uv_layers["par"])
lm, lt, lb = bl.mat("mark", "#ffffff"); im = bpy.data.images.new("dot", 4, 4); im.pack(); lt.links.new(nodes(lt, "TexImage", image=im).outputs[0], lb.inputs["Base Color"])   # the tiny texture keeps the UVs through pack.mjs
mark = bl.obj("mark", lv, lf, lm); mark.data.uv_layers.new(name="UVMap").data.foreach_set("uv", np.array(lu, np.float32).ravel())
print("TRIS by material", COUNT); frame.data.materials[0].use_backface_culling = cup.data.materials[0].use_backface_culling = True
bl.export(os.path.join(D, "raw.glb"), [cup, twin, frame, mark])
