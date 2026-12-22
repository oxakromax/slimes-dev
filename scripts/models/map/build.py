"""Folded city map: one sheet of 5 x 2 panels whose left column is folded over (cover and street index face up), a ticket under it, five pins.
The prints are drawn by carta.ts; here go the shape, the paper's normals and the pins. Sheet coordinates: s along the width (0..8 map, -2..0 the folded column), v downwards (0..5.8)."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
scene = bl.reset(); D = bl.HERE(__file__); TEX = os.path.join(D, "tex"); CLAY = "--clay" in sys.argv
W, H, FY, TH = 8.0, 5.8, 2.9, 0.025
PINS = [(4.56, 3.2), (6.42, 2.5), (5.42, 4.62), (7.3, 3.72), (5.02, 1.06)]  # same numbers as carta.ts
PULL = [(u, v, r) for (u, v), r in zip(PINS, (0.5, 0.6, 0.72, 0.72, 0.72))]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- Relief of the sheet ---------------------------------------------------------------------------------------------------------
def soft(x, r=0.05): return np.sqrt(x * x + r * r) - r   # |x| with a rounded crease
def height(u, v):
    u, v = np.asarray(u, float), np.asarray(v, float); y = v / H
    knots = [0.07 + 0 * y, 0.05 + 0 * y, 0.46 + 0.17 * y, 0.05 + 0 * y, 0.13 + 0 * y]  # valley, ridge, valley; higher towards the front
    z = knots[0] + (knots[1] - knots[0]) / 2 * u
    for i in (1, 2, 3): a, b = (knots[i] - knots[i - 1]) / 2, (knots[i + 1] - knots[i]) / 2; z = z + (b - a) * (soft(u - 2 * i) + (u - 2 * i) + 0.0) / 2
    # Panels are not flat: each one bows its own way between creases.
    c = np.clip(np.floor(u / 2), 0, 3).astype(int); r = (v > FY).astype(int); tu, tv = u / 2 - c, np.where(r, (v - FY) / 2.9, v / 2.9)
    bow = np.array([[0.02, 0.075, -0.14, -0.03], [0.02, 0.10, -0.17, -0.03]])[r, c]; z = z + bow * np.sin(np.pi * tu) * (0.55 + 0.45 * np.sin(np.pi * tv))
    # Horizontal crease: valley or ridge in turns, as in a map folded like an accordion and then in half.
    sgn = 0.03 + 0 * u
    for at, val in ((2.0, 0.2), (4.0, -0.15), (6.0, 0.15)): sgn = np.where(u > at - 0.12, sgn + (val - sgn) * ss(at - 0.12, at + 0.12, u), sgn)
    z = z + sgn * (1 - soft(v - FY, 0.045) / 2.9 * 1.15) + np.maximum(0, -sgn) * 0.9
    for i, k in ((1, -1), (2, 1), (3, -1)): z = z + k * 0.028 * np.exp(-np.abs(u - 2 * i) / 0.09)
    z = z + np.sign(sgn) * 0.04 * np.exp(-np.abs(v - FY) / 0.09)
    d = np.maximum(0, ((u - 8) + (v - 5.8)) * 0.7071 + 1.35); z = z + 0.52 * d ** 1.9                       # lifted front corner
    d = np.maximum(0, ((u - 8) - v) * 0.7071 + 0.8); z = z + 0.16 * d ** 2
    z = z + 0.016 * np.sin(u * 2.3 + v * 1.1) * np.sin(v * 1.9 - u * 0.7 + 1)
    for a, b, r in PULL: g = np.exp(-(((u - a) / r) ** 2 + ((v - b) / (r * 1.15)) ** 2) ** 1.3); z = z + (0.034 - z) * g   # a pin holds the paper down on the table
    return np.maximum(z, 0.018)

FINE = np.linspace(0, 8, 3201)
def across(v):
    """x of every s in 0..8 at row v: paper does not stretch, so slopes pull the edges in."""
    z = height(FINE, np.full_like(FINE, v)); dz = np.gradient(z, FINE); x = np.concatenate([[0], np.cumsum(np.sqrt(np.maximum(0.2, 1 - dz[1:] ** 2)) * np.diff(FINE))]); return x - x[1600]
ROLL, FLAP = 0.34, 2.0
def folded(v, sig):
    """Column folded over at s = 0. sig: distance from the fold."""
    y = v / H; x0, z0 = across(v)[0], float(height(0, v)); open_ = math.radians(5.5 + 4.5 * y); n = 400; t = np.linspace(0, FLAP, n); th = (math.pi - open_) * ss(0, 1, np.clip(t / ROLL, 0, 1)) + 0.05 * np.clip((t - ROLL) / 1.6, 0, 1)
    x = x0 - np.concatenate([[0], np.cumsum(np.cos(th[1:]) * np.diff(t))]); z = z0 + np.concatenate([[0], np.cumsum(np.sin(th[1:]) * np.diff(t))])
    k = -0.09 * (1 - soft(v - FY, 0.04) / 0.9) if abs(v - FY) < 0.9 else 0; z = z + k * np.clip((t - 0.2) / 0.5, 0, 1) + 0.045 * np.sin(np.pi * np.clip((t - ROLL) / 1.66, 0, 1)) * (0.6 + 0.4 * math.sin(math.pi * (v % 2.9) / 2.9))
    return np.interp(sig, t, x), np.interp(sig, t, z)
def surface(S, V):
    P = np.zeros((len(S), len(V), 3)); S = np.array(S)
    for j, v in enumerate(V):
        m = S >= 0; X = np.interp(S, FINE, across(v)); Z = height(np.maximum(S, 0), np.full(len(S), v)); fx, fz = folded(v, np.maximum(-S, 0)); P[:, j, 0] = np.where(m, X, fx); P[:, j, 2] = np.where(m, Z, fz); P[:, j, 1] = FY - v
    return P
def lifted(S, V, off):
    e = 0.004; a, b = surface(np.array(S) + e, V), surface(np.array(S) - e, V); c, d = surface(S, np.array(V) + e), surface(S, np.array(V) - e); n = np.cross(a - b, d - c); n /= np.linalg.norm(n, axis=2, keepdims=True); return surface(S, V) + n * off

def merge(*p): return sorted({round(x, 4) for q in p for x in q})
fold = [0.025, 0.06, 0.13, 0.29]; side = lambda c, *k: [c + d * f for f in fold for d in k]
SF = merge([0, 0.5, 1.1, 1.45], side(2, -1, 1), side(4, -1, 1), side(6, -1, 1), [2, 2.6, 2.95, 3.4, 4, 4.5, 4.75, 5, 5.25, 5.5, 6, 6.5, 6.75, 7, 7.25, 7.5, 7.75, 8]); SK = merge([-ROLL * t for t in np.linspace(0, 1, 9)], [-0.5, -0.85, -1.25, -1.6, -2])
VV = merge([0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.36], side(2.9, -1, 1), [2.9, 3.45, 3.72, 4.0, 4.3, 4.62, 4.95, 5.3, 5.55, 5.8]); SB = SF  # the back shares the grid of the front, or its longer facets come through the print
BK, BW, BH = 1400 / 5.8, 1024, 1400; PLAIN = lambda s, v: ((536 + s * 58) / BW, 1 - (1190 + v * 34) / BH)  # the back of the sheet, small, on the second canvas
verts, faces, uvs, mats = [], [], [], []
def patch(S, V, off, uv, flip, m):
    base = len(verts); P = lifted(S, V, off); nv = len(V)
    for i, s in enumerate(S):
        for j, v in enumerate(V): verts.append(tuple(P[i, j]))
    U = [uv(s, v) for s in S for v in V]
    for i in range(len(S) - 1):
        for j in range(nv - 1):
            a, b, c, d = i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j; q = [a, b, c, d]; q = [c, b, a, d] if flip else q; faces.append([base + k for k in q]); uvs.append([U[k] for k in q]); mats.append(m)
patch(SF, VV, TH / 2, lambda s, v: (s / W, 1 - v / H), False, 0)
patch(SK, VV, TH / 2, lambda s, v: PLAIN(-s, v), False, 1); patch(SK, VV, -TH / 2, lambda s, v: (-s * BK / BW, 1 - v / H), True, 1); patch(SB, VV, -TH / 2, PLAIN, True, 1)
def rim(S, V, flip):
    base = len(verts); pts = [(s, v) for s in S for v in V]
    for off in (TH / 2, -TH / 2):
        for s, v in pts: verts.append(tuple(lifted([s], [v], off)[0, 0]))
    n = len(pts)
    for i in range(n - 1): q = [i, n + i, n + i + 1, i + 1]; r = [PLAIN(abs(pts[k % n][0]), pts[k % n][1]) for k in q]; r = [(a, b + (0.002 if k >= n else 0)) if len(S) > 1 else (a + (0.002 if k >= n else 0), b) for (a, b), k in zip(r, q)]; q = [base + k for k in q]; faces.append(q[::-1] if flip else q); uvs.append(r[::-1] if flip else r); mats.append(1)
ALL = merge(SK, SF); rim(ALL, [0.0], True); rim(ALL, [H], False); rim([-2.0], VV, False); rim([8.0], VV, True)
def plain(n): m = bpy.data.materials.new(n); m.use_nodes = True; return m
front, back = plain("frente"), plain("reverso")
sheet = bl.obj("hoja", verts, faces); sheet.data.materials.append(front); sheet.data.materials.append(back); sheet.data.polygons.foreach_set("material_index", mats); L = sheet.data.uv_layers.new(name="UVMap"); L.data.foreach_set("uv", [c for q in uvs for p in q for c in p]); bl.active(sheet); bpy.ops.object.shade_smooth()

# ---- Ticket: torn off along a perforation; it bends with what lies under it ---------------------------------------------------------
TL, TW, TT, AT, ANG, PERF, TK = 3.2, 1.3, 0.05, (1.5, 3.86), math.radians(8.5), 2.36, 360
def outline():
    p = [(0.07, 0.0)]; notch = lambda x, y, r, s: [(x - s * r * math.cos(a), y + s * r * math.sin(a)) for a in np.linspace(0, math.pi, 13)]
    p += notch(PERF, 0, 0.13, 1) + [(TL - 0.05, 0)]; n, r = 11, 0.042; pitch = TW / n
    for i in range(n): c = pitch * (i + 0.5); p += [(TL - r * math.sin(a), c - r * math.cos(a)) for a in np.linspace(0, math.pi, 6)] + ([(TL + 0.012 * ((i * 7) % 3 - 1), pitch * (i + 1))] if i < n - 1 else [])
    p += [(TL - 0.05, TW)] + notch(PERF, TW, 0.13, -1) + [(0.07, TW), (0.02, TW - 0.02), (0, TW - 0.07), (0, 0.07), (0.02, 0.02)]; return p
b = bmesh.new(); b.faces.new([b.verts.new((x, y, 0)) for x, y in outline()])
for x in np.arange(0.25, TL - 0.1, 0.27): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
for y in (0.65,): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0))
bmesh.ops.triangulate(b, faces=b.faces[:]); me = bpy.data.meshes.new("t"); b.to_mesh(me); co = np.array([v.co[:2] for v in me.vertices]); tri = [tuple(p.vertices) for p in me.polygons]
if me.polygons[0].normal.z < 0: tri = [t[::-1] for t in tri]
# y runs downwards on the print, so it is mirrored in Blender and the winding turns.
def on_map(x, y): return AT[0] + x * math.cos(ANG) - y * math.sin(ANG), AT[1] + x * math.sin(ANG) + y * math.cos(ANG)
def plank():
    """Stiff card: it spans from the fold to the ridge and sticks out over it, so a shadow opens under its torn end."""
    q = np.linspace(0, TL, 81); h = np.max([height(np.minimum(on_map(q, y)[0], 8), np.minimum(on_map(q, y)[1], 5.8)) for y in np.linspace(0, TW, 7)], axis=0); h[-1] = h.max() - 0.03; hull = []
    for a in zip(q, h):
        while len(hull) > 1 and (hull[-1][1] - hull[-2][1]) * (a[0] - hull[-2][0]) <= (a[1] - hull[-2][1]) * (hull[-1][0] - hull[-2][0]): hull.pop()
        hull.append(a)
    z = np.interp(q, *zip(*hull)); e = np.pad(z, 8, mode="reflect", reflect_type="odd"); s = np.convolve(e, np.ones(17) / 17, "valid"); return q, s + np.max(z - s) + TT / 2 + 0.012
Q, QZ = plank(); (u, v), z, nT = on_map(co[:, 0], co[:, 1]), np.interp(co[:, 0], Q, QZ), len(co)
pos = [(a - 4, FY - c, h) for a, c, h in zip(u, v, z)]; tv = [(x, y, h + TT / 2) for x, y, h in pos] + [(x, y, h - TT / 2) for x, y, h in pos]
tuv = lambda i: ((530 + (TW - co[i % nT, 1]) * TK) / BW, 1 - (14 + co[i % nT, 0] * TK) / BH); tf = [t[::-1] for t in tri] + [tuple(i + nT for i in t) for t in tri]; tu = [[tuv(i) for i in t] for t in tf[:len(tri)]] + [[PLAIN(co[i, 0], co[i, 1]) for i in t] for t in tri]
cnt = {}; [cnt.__setitem__(frozenset(e), e) if frozenset(e) not in cnt else cnt.__setitem__(frozenset(e), None) for t in tf[:len(tri)] for e in zip(t, t[1:] + t[:1])]
off = len(tv); tv += tv[:]  # own vertices for the edge: it keeps a crisp corner
for e in [e for e in cnt.values() if e]: a, c = e; tf.append((off + c, off + a, off + a + nT, off + c + nT)); tu.append([(p[0], p[1] + d) for p, d in ((PLAIN(*co[c]), 0), (PLAIN(*co[a]), 0), (PLAIN(*co[a]), 0.002), (PLAIN(*co[c]), 0.002))])
ticket = bl.obj("boleto", tv, tf, back); L = ticket.data.uv_layers.new(name="UVMap"); L.data.foreach_set("uv", [c for q in tu for p in q for c in p]); bl.active(ticket); bpy.ops.object.shade_smooth()

# ---- Pins ------------------------------------------------------------------------------------------------------------------------
steel, st, sb = bl.mat("steel", "#dfe5ea", 0.24, 1.0); n = st.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 9; rm = st.nodes.new("ShaderNodeMapRange"); rm.inputs["To Min"].default_value = 0.16; rm.inputs["To Max"].default_value = 0.4; st.links.new(n.outputs[0], rm.inputs[0]); st.links.new(rm.outputs[0], sb.inputs["Roughness"])
def enamel(name, c, dark):
    m, t, p = bl.mat(name, c, 0.14); n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5; n.inputs["Detail"].default_value = 6; r = t.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = 0.45; r.inputs["From Max"].default_value = 0.8; r.inputs["To Min"].default_value = 0.11; r.inputs["To Max"].default_value = 0.34; t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs["Roughness"])
    g = t.nodes.new("ShaderNodeNewGeometry"); cr = t.nodes.new("ShaderNodeMapRange"); cr.inputs["From Min"].default_value = 0.44; cr.inputs["From Max"].default_value = 0.52; t.links.new(g.outputs["Pointiness"], cr.inputs[0]); mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs["A"].default_value = bl.srgb(dark); mx.inputs["B"].default_value = bl.srgb(c); t.links.new(cr.outputs[0], mx.inputs["Factor"]); t.links.new(mx.outputs["Result"], p.inputs["Base Color"]); return m
orange, navy, blue = enamel("orange", "#e8730f", "#b34f05"), enamel("navy", "#27405f", "#16273c"), enamel("blue", "#3f6892", "#27405f")
def arc(cx, cz, r, a0, a1, n): return [(cx + r * math.cos(math.radians(a)), cz + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)]
def lathe(name, prof, seg, m, hard=40):
    vs, fs = [], []; n = len(prof)
    rings = []
    for r, z in prof:
        if r < 1e-5: rings.append([len(vs)]); vs.append((0, 0, z))
        else: rings.append(list(range(len(vs), len(vs) + seg))); vs += [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    for a, c in zip(rings, rings[1:]):
        for i in range(seg):
            q = [a[i % len(a)], a[(i + 1) % len(a)], c[(i + 1) % len(c)], c[i % len(c)]]; q = list(dict.fromkeys(q)); len(q) > 2 and fs.append(q)
    o = bl.obj(name, vs, fs, m); bl.active(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(hard)); return bl.apply(o)
NEEDLE = [(0, 0), (0.012, 0.05), (0.03, 0.24), (0.032, 0.66)]
COLLAR = [(0.032, 0.62), (0.082, 0.625), (0.094, 0.64), (0.094, 0.675), (0.076, 0.692), (0.122, 0.72), (0.128, 0.785)]
HEAD = [(0.1, 0.772), (0.285, 0.778)] + arc(0.285, 0.812, 0.034, -90, 60, 5) + [(0.225, 0.905), (0.172, 0.985), (0.146, 1.08), (0.15, 1.18), (0.19, 1.27), (0.262, 1.33)] + arc(0.305, 1.385, 0.05, -55, 70, 6) + [(0.27, 1.452), (0.19, 1.475)]
CAP = [(0.198, 1.462), (0.198, 1.486), (0.184, 1.5), (0, 1.513)]  # steel rivet that holds the head on the needle
def pushpin(name, m): return bl.join(name, [lathe("a", NEEDLE, 10, steel), lathe("b", COLLAR, 20, steel), lathe("c", HEAD, 34, m, 50), lathe("d", CAP, 40, steel)])
p0 = pushpin("pin0", orange); p3 = pushpin("pin3", navy)
def flag():
    rod = lathe("a", [(0, 0), (0.012, 0.05), (0.028, 0.24), (0.028, 1.5)], 10, steel); base = lathe("b", [(0.028, 0.8), (0.07, 0.805), (0.08, 0.82), (0.08, 0.86), (0.062, 0.875), (0.062, 0.89), (0.08, 0.905), (0.08, 0.94), (0.045, 0.955)], 18, steel)
    ball = lathe("c", [(0.028, 1.46), (0.06, 1.465), (0.06, 1.49), (0.04, 1.505)] + arc(0, 1.585, 0.092, -58, 90, 9)[:-1] + [(0, 1.677)], 20, steel, 55)
    nx, vs, fs = 12, [], []; T = 0.022  # enamelled plate with a soft wave and a swallow tail; its edge wraps the rod
    for side in (T, -T):
        for i in range(nx + 1):
            t = i / nx; x = 0.02 + 0.74 * t; y = 0.055 * math.sin(t * 5.2) * t ** 0.6
            for j in range(5): k = j / 4; vs.append((x - (0.17 * (1 - abs(2 * k - 1)) * t ** 2), y + side, 0.985 + 0.045 * t + (0.45 - 0.09 * t) * k))
    N = (nx + 1) * 5
    for i in range(nx):
        for j in range(4): a = i * 5 + j; fs += [(a, a + 1, a + 6, a + 5), (N + a, N + a + 5, N + a + 6, N + a + 1)]
    for i in range(nx): a, c = i * 5, i * 5 + 4; fs += [(a, a + 5, N + a + 5, N + a), (c + 5, c, N + c, N + c + 5)]
    for j in range(4): a, c = j, nx * 5 + j; fs += [(a + 1, a, N + a, N + a + 1), (c, c + 1, N + c + 1, N + c)]
    pl = bl.obj("p", vs, fs, blue); bm = bmesh.new(); bm.from_mesh(pl.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(pl.data); m = pl.modifiers.new("b", "BEVEL"); m.width = 0.008; m.segments = 1; m.limit_method = "ANGLE"; m.angle_limit = math.radians(50); bl.active(pl); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50))
    sleeve = lathe("s", [(0.028, 0.975), (0.046, 0.978), (0.046, 1.442), (0.028, 1.445)], 12, blue); return bl.join("pin4", [rod, base, ball, pl, sleeve])
p4 = flag(); pins = [p0, p3, p4]
if not CLAY:
    bl.unwrap(pins, 0.01, 60); bl.bake(pins, TEX, 512, ao=0.8, ao_distance=0.5)

# ---- Paper: normals, roughness and occlusion ----------------------------------------------------------------------------------------
def save(name, a):
    h, w = a.shape[:2]; p = np.ones((h, w, 4), np.float32); p[..., :3] = np.clip(a, 0, 1)[::-1]; os.makedirs(os.path.dirname(name), exist_ok=True); i = bpy.data.images.new(os.path.basename(name), w, h, alpha=False); i.colorspace_settings.name = "Non-Color"; i.pixels.foreach_set(p.ravel()); i.filepath_raw = name; i.file_format = "PNG"; i.save()
flat = lambda r, g, b: np.full((4, 4, 3), (r, g, b), np.float32)
save(f"{TEX}/reverso/base.png", flat(1, 1, 1)); save(f"{TEX}/reverso/orm.png", flat(1, 0.6, 0)); save(f"{TEX}/reverso/normal.png", flat(0.5, 0.5, 1)); save(f"{TEX}/frente/base.png", flat(1, 1, 1))
rs = np.random.RandomState(4); NW, NH = 1024, 742; X, Y = np.meshgrid((np.arange(NW) + 0.5) / NW * W, (np.arange(NH) + 0.5) / NH * H)
def noise(lo, hi):
    f = np.fft.fft2(rs.randn(NH, NW)); k = np.hypot(np.fft.fftfreq(NW, W / NW)[None], np.fft.fftfreq(NH, H / NH)[:, None]); n = np.real(np.fft.ifft2(f * np.exp(-(k / hi) ** 2) * (1 - np.exp(-(k / lo) ** 2)))); return n / n.std()
hm = 0.0007 * noise(6, 16) + 0.0035 * noise(1.2, 3.5) + 0.006 * noise(0.3, 1.0); worn = np.zeros_like(X)
for i, k in ((2, -1), (4, 1), (6, -1)): q = X - i + 0.006 * noise(1, 4); hm += k * 0.017 * np.exp(-np.abs(q) / 0.03); worn = np.maximum(worn, np.exp(-(q / 0.05) ** 2))
q = Y - FY + 0.006 * noise(1, 4); hm += np.interp(X, [0, 1.95, 2.05, 3.95, 4.05, 5.95, 6.05, 8], [1, 1, 1, 1, -1, -1, 1, 1]) * 0.017 * np.exp(-np.abs(q) / 0.03); worn = np.maximum(worn, np.exp(-(q / 0.05) ** 2))
def kink(x0, y0, x1, y1, d, w=0.028):  # soft dents left by hands
    global hm
    L = math.hypot(x1 - x0, y1 - y0); t = ((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / L / L; e = ((X - x0) * (y1 - y0) - (Y - y0) * (x1 - x0)) / L + 0.03 * np.sin(t * 5 + x0); hm += d * np.exp(-np.abs(e) / w) * np.clip(1.2 - np.abs(t - 0.5) * 2.4, 0, 1)
for i in range(3): kink(6.75 + 0.27 * i, 5.8, 8.0, 4.62 + 0.3 * i, 0.012 * (-1) ** i)
for (x, y) in ((2, FY), (4, FY), (6, FY)):
    for a in (0.7, 2.2, 3.9, 5.5): a += rs.uniform(-0.35, 0.35); r = rs.uniform(0.3, 0.75); kink(x, y, x + r * math.cos(a), y + r * math.sin(a), 0.01 * rs.choice([-1, 1]))
for i in range(9): x, y, a, r = rs.uniform(2.4, 7.6), rs.uniform(0.3, 5.5), rs.uniform(0, 3.1), rs.uniform(0.3, 0.8); kink(x, y, x + r * math.cos(a), y + r * math.sin(a), 0.007 * rs.choice([-1, 1]))
for x, y in PINS: r = np.hypot(X - x, Y - y); hm += 0.02 * np.exp(-((r - 0.055) / 0.03) ** 2) - 0.03 * np.exp(-(r / 0.03) ** 2)
gx, gy = np.gradient(hm, W / NW, axis=1), np.gradient(hm, H / NH, axis=0); nn = np.dstack([-gx, gy, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); save(f"{TEX}/frente/normal.png", nn * 0.5 + 0.5)
ao = np.ones((371, 512), np.float32)
if not CLAY:
    im = bpy.data.images.new("ao", 512, 371); im.colorspace_settings.name = "Non-Color"; dummy = bpy.data.images.new("dummy", 8, 8)
    for m, i in ((front, im), (back, dummy)): t = m.node_tree; n = t.nodes.new("ShaderNodeTexImage"); n.image = i; t.nodes.active = n; n.select = True
    for o in pins: o.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=30); table = bpy.context.object; scene.world = scene.world or bpy.data.worlds.new("w"); scene.world.light_settings.distance = 1.3; scene.cycles.samples = 96; bl.active(sheet); bpy.ops.object.bake(type="AO", margin=4); a = np.empty(512 * 371 * 4, np.float32); im.pixels.foreach_get(a); ao = a.reshape(371, 512, 4)[::-1, :, 0]
    for _ in range(2): ao = (ao + np.roll(ao, 1, 0) + np.roll(ao, -1, 0) + np.roll(ao, 1, 1) + np.roll(ao, -1, 1)) / 5
    bpy.data.objects.remove(table)
i, j = np.linspace(0, NH - 1, 371).astype(int), np.linspace(0, NW - 1, 512).astype(int); rough = np.clip(0.58 + 0.3 * worn + 0.045 * noise(0.4, 1.5), 0.4, 0.95)[np.ix_(i, j)]; save(f"{TEX}/frente/orm.png", np.dstack([1 - 0.8 * (1 - ao), rough, np.zeros_like(rough)]))

# ---- Place the pins: the origin is the tip, a little under the paper --------------------------------------------------------------------
def copy(o, name): c = bpy.data.objects.new(name, o.data); scene.collection.objects.link(c); return c
allp = {"pin0": p0, "pin1": copy(p0, "pin1"), "pin2": copy(p0, "pin2"), "pin3": p3, "pin4": p4}
for (name, o), (u, v), (lean, to, k, turn) in zip(allp.items(), PINS, ((9, 205, 1.0, 0), (7, 80, 1.0, 1), (10, 150, 1.0, 2), (8, 20, 0.92, 0), (5, 100, 1.02, 0.3))):
    a = math.radians(to); axis = Vector((-math.sin(a), math.cos(a), 0)); x = float(np.interp(u, FINE, across(v))); o.matrix_world = Matrix.Translation((x, FY - v, float(height(u, v)) - 0.03)) @ Matrix.Rotation(math.radians(lean), 4, axis) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(k, 4)
sheet = bl.join("hoja", [sheet, ticket])
bl.export(os.path.join(D, "raw.glb"), [sheet, *allp.values()])
