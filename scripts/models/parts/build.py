"""Kit of electronic parts: ONE lead, ONE drum, ONE capacitor... componentes.ts repeats them into the nine components.
 blender -b --factory-startup -P models/componentes/build.py [-- --clay]     then: pack.mjs componentes
Everything is written in SITE axes (x right, y up, z towards the reader) and turned into Blender's at the very end."""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
scene = bl.reset(); D = bl.HERE(__file__); CLAY = "--clay" in sys.argv; tau = math.tau
B = lambda p: (p[0], -p[2], p[1])

# ---------- materials ----------
def graph(t):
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
    def noise(scale, detail=3, rough=0.55):
        x = n("TexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough; L(n("TexCoord").outputs["Object"], x.inputs["Vector"]); return x.outputs[0]
    def edge(radius=0.02):  # 0 on flat faces, 1 on worn edges
        b = n("Bevel", samples=8); b.inputs["Radius"].default_value = radius; g = n("NewGeometry"); d = n("VectorMath", operation="DOT_PRODUCT"); L(b.outputs[0], d.inputs[0]); L(g.outputs["True Normal"], d.inputs[1]); return R(d.outputs["Value"], 0.985, 0.86)
    def xyz():
        s = n("SeparateXYZ"); L(n("TexCoord").outputs["Object"], s.inputs[0]); return s.outputs
    def bump(b, h, dist, strength=1.0):
        x = n("Bump"); x.inputs["Distance"].default_value = dist; x.inputs["Strength"].default_value = strength; L(h, x.inputs["Height"]); L(x.outputs[0], b.inputs["Normal"])
    return L, n, M, R, X, noise, edge, xyz, bump

def epoxy():
    m, t, b = bl.mat("epoxy", "#262c35", 0.6); L, n, M, R, X, noise, edge, xyz, bump = graph(t); big = noise(1.7, 4); rub = M("MULTIPLY", edge(0.018), R(noise(5, 4), 0.35, 0.7))
    c = X(R(big, 0.35, 0.7), "#252b34", "#282f38"); L(X(M("MULTIPLY", rub, 0.5), c, "#5a6470"), b.inputs["Base Color"])
    L(M("SUBTRACT", R(noise(9, 4), 0.3, 0.7, 0.6, 0.67), M("MULTIPLY", rub, 0.12)), b.inputs["Roughness"]); return m
def metal(name, color, rough, spread=0.1, spot=None, amount=0.5, scale=9, edges=None, shine=1.0):
    m, t, b = bl.mat(name, color, rough, shine); L, n, M, R, X, noise, edge, xyz, bump = graph(t); f = noise(scale, 4)
    c = X(M("MULTIPLY", R(f, 0.42, 0.72), amount), color, spot or color)
    if edges: c = X(M("MULTIPLY", edge(0.012), 0.8), c, edges)
    L(c, b.inputs["Base Color"]); L(R(noise(scale * 1.7, 3), 0.3, 0.72, rough - spread / 2, rough + spread / 2), b.inputs["Roughness"]); return m
def plain(name, color, rough, metallic=0.0): return bl.mat(name, color, rough, metallic)[0]
EPOXY, TIN, SOLDER, PAD = epoxy(), metal("tin", "#d3d8dd", 0.32, 0.05, "#c6ccd3", 0.3, 9), metal("solder", "#dfe3e6", 0.27, 0.1, "#c2c8ce", 0.5, 20), metal("pad", "#d9c39a", 0.42, 0.12, "#c9a56f", 0.6, 12)
DRUM, RIM, STEEL, CAN = metal("drum", "#cdd5dd", 0.36, 0.12, "#bcc6d0", 0.5, 3, None, 0.88), metal("rim", "#dde3e9", 0.2, 0.06), metal("steel", "#dfe5eb", 0.42, 0.12, "#cfd7df", 0.5, 5, "#ffffff", 0.45), metal("can", "#c3cad2", 0.42, 0.06, "#b9c1ca", 0.5, 4, "#f2f5f7", 0.72)
SHELL, DARK = metal("shell", "#d5dae0", 0.4, 0.1), plain("dark", "#0a0d12", 0.8)
SHELL.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.12

# ---------- building blocks ----------
def mesh(name, verts, faces, mats, fm=None, smooth=40, uvs=None):
    o = bl.obj(name, [B(v) for v in verts], faces); [o.data.materials.append(m) for m in mats]
    if fm: o.data.polygons.foreach_set("material_index", fm)
    if uvs: l = o.data.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", [c for f in uvs for p in f for c in p])
    bl.active(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); return o
def clean(o, weighted=True, merge=0.0005, recalc=True):
    bm = bmesh.new(); bm.from_mesh(o.data)
    if merge: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    if weighted: w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; w.weight = 80; bl.active(o); bpy.ops.object.modifier_apply(modifier="wn")
    return o
def merge(name, objs):
    bl.active(*objs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
def plate(w, d, r, seg=2, cut=None):
    """Rounded rectangle seen from above, counter-clockwise from +x. cut: size of the bevelled corner at pin 1 (-x, -z). Returns f(inset) -> points."""
    def f(inset=0.0):
        a, c, out = w / 2 - inset, d / 2 - inset, []
        for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            if cut and sx < 0 and sz < 0: k = cut - inset * 0.42; out += [(-a, -c + k), (-a + k * 0.5, -c + k * 0.5), (-a + k, -c)] if seg == 2 else [(-a, -c + k), (-a + k, -c)]; continue
            q = max(0.004, r - inset * 0.4)
            for i in range(seg + 1): t = (a0 + i / seg) * tau / 4; out.append((sx * (a - q) + q * math.cos(t), sz * (c - q) + q * math.sin(t)))
        return out
    return f
def stack(name, outline, rings, mats, top_hole=None, floor=None, ring_mat=None, top_mat=0, bottom=False):
    """Loft of one outline through (inset, y); the top is filled, with an optional hole [(x, z)...] that goes down to `floor`: [(inset factor, y)...]."""
    V, F, fm = [], [], []; n = len(outline(0))
    for ins, y in rings: V += [(x, y, z) for x, z in outline(ins)]
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; F.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j)); fm.append(ring_mat[k] if ring_mat else 0)
    last = [(len(rings) - 1) * n + i for i in range(n)]
    if bottom: F.append(tuple(range(n))); fm.append(0)
    if not top_hole: F.append(tuple(reversed(last))); fm.append(top_mat)
    else:
        y = rings[-1][1]; s = len(V); h = len(top_hole); V += [(x, y, z) for x, z in top_hole]
        bm = bmesh.new(); vs = [bm.verts.new((V[i][0], V[i][2], 0)) for i in last + list(range(s, s + h))]; ix = {v: i for v, i in zip(vs, last + list(range(s, s + h)))}
        es = [bm.edges.new((vs[i], vs[(i + 1) % n])) for i in range(n)] + [bm.edges.new((vs[n + i], vs[n + (i + 1) % h])) for i in range(h)]
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=es)
        for f in bm.faces:
            p = [ix[v] for v in f.verts]; a, b_, c = (V[i] for i in p); up = (b_[2] - a[2]) * (c[0] - a[0]) - (b_[0] - a[0]) * (c[2] - a[2]); F.append(tuple(p if up > 0 else p[::-1])); fm.append(top_mat)
        bm.free(); cx = sum(p[0] for p in top_hole) / h; cz = sum(p[1] for p in top_hole) / h; prev = s
        for k, (q, yy, mi) in enumerate(floor):
            if q == 0: V.append((cx, yy, cz)); F += [(prev + i, len(V) - 1, prev + (i + 1) % h) for i in range(h)]; fm += [mi] * h; break
            cur = len(V); V += [(cx + (x - cx) * q, yy, cz + (z - cz) * q) for x, z in top_hole]; F += [(prev + i, cur + i, cur + (i + 1) % h, prev + (i + 1) % h) for i in range(h)]; fm += [mi] * h; prev = cur
        else: F.append(tuple(prev + i for i in reversed(range(h)))); fm.append(floor[-1][2])
    return clean(mesh(name, V, F, mats, fm), recalc=False)
def circle(cx, cz, r, n): return [(cx + r * math.cos(i / n * tau), cz + r * math.sin(i / n * tau)) for i in range(n)]
def lathe(name, prof, seg, mats, fm=None, cap=False):
    """prof: (r, y) from outside-bottom to the axis. Carries its own unrolled UV: walls as strips, flats as discs."""
    V = [(r * math.cos(i / seg * tau), y, r * math.sin(i / seg * tau)) for r, y in prof for i in range(seg)]; F, uv, m = [], [], []; s = 0
    for k in range(len(prof) - 1):
        (r0, y0), (r1, y1) = prof[k], prof[k + 1]; l = math.hypot(r1 - r0, y1 - y0); flat = abs(r1 - r0) > abs(y1 - y0) * 1.5; rm = max(r0, r1)
        for i in range(seg):
            j = (i + 1) % seg; F.append((k * seg + i, (k + 1) * seg + i, (k + 1) * seg + j, k * seg + j)); m.append(fm[k] if fm else 0); a, b = i / seg * tau, (i + 1) / seg * tau
            uv.append([(r * math.cos(t) + 10 * k, r * math.sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))] if flat else [(a * rm + 10 * k, s), (a * rm + 10 * k, s + l), (b * rm + 10 * k, s + l), (b * rm + 10 * k, s)])
    if cap: k = len(prof) - 1; F.append(tuple(k * seg + i for i in reversed(range(seg)))); m.append(fm[k] if fm else 0); uv.append([(prof[-1][0] * math.cos(i / seg * tau) + 10 * k, prof[-1][0] * math.sin(i / seg * tau)) for i in reversed(range(seg))])
    o = mesh(name, V, F, mats, m, 30, uv); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True; bl.active(o); bpy.ops.object.modifier_apply(modifier="wn"); return o
def strip(name, path, width, th, mats, ch=0.012, under=99, toe=True):
    """Stamped metal: a chamfered section swept along path [(z, y)] (centre line). `under`: how many segments keep their belly."""
    V, F, n = [], [], len(path)
    for i, (z, y) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]; tz, ty = b[0] - a[0], b[1] - a[1]; l = math.hypot(tz, ty); nz, ny = -ty / l, tz / l
        k = 1.0
        if 0 < i < n - 1: p, q = path[i - 1], path[i + 1]; u = Vector((z - p[0], y - p[1])).normalized(); v = Vector((q[0] - z, q[1] - y)).normalized(); k = 1 / max(0.6, math.sqrt(max(0.01, (1 + u.dot(v)) / 2)))
        w = (width(i) if callable(width) else width) / 2
        for x, h in ((-w, -th / 2), (-w, th / 2 - ch), (-w + ch, th / 2), (w - ch, th / 2), (w, th / 2 - ch), (w, -th / 2)): V.append((x, y + ny * h * k, z + nz * h * k))
    for i in range(n - 1):
        for s in range(6 if i < under else 5): t = (s + 1) % 6; F.append((i * 6 + s, i * 6 + 6 + s, i * 6 + 6 + t, i * 6 + t))
    if toe: F.append(tuple((n - 1) * 6 + s for s in reversed(range(6))))
    return clean(mesh(name, V, F, mats, smooth=50), merge=0, recalc=False)
def solder(name, outer, inner, base):
    """Meniscus between a contour on the pad (y = base) and a contour on the metal."""
    n = len(outer); mid = [(o[0] + (i[0] - o[0]) * 0.52, base + (i[1] - base) * 0.3, o[1] + (i[2] - o[1]) * 0.52) for o, i in zip(outer, inner)]
    V = [(x, base, z) for x, z in outer] + mid + list(inner); F = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in (0, 1) for i in range(n)]
    return mesh(name, V, F, [SOLDER], smooth=80)
def pad(name, x0, x1, z0, z1, top=0.078, low=0.052, c=0.014):
    s = lambda e, y: [(x1 - e, y, z1 - c - e), (x1 - c - e, y, z1 - e), (x0 + c + e, y, z1 - e), (x0 + e, y, z1 - c - e), (x0 + e, y, z0 + e), (x1 - e, y, z0 + e)]
    V = s(0, low) + s(0.007, top); F = [(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)] + [tuple(reversed(range(6, 12)))]
    return mesh(name, V, F, [PAD], smooth=50)

# ---------- one lead of a QFP: root at z = 0 (face of the body), outwards +z ----------
Y_ROOT, Y_FOOT, TH = 0.228, 0.0985, 0.044
def lead_path(flat, r, ang, foot, end, na, nb):
    a = math.radians(ang); P = [(-0.03, Y_ROOT), (flat, Y_ROOT)]; P += [(flat + r * math.sin(a * i / na), Y_ROOT - r * (1 - math.cos(a * i / na))) for i in range(1, na + 1)]
    drop = (P[-1][1] - Y_FOOT) - r * (1 - math.cos(a)); z = P[-1][0] + drop / math.tan(a); z0 = z + r * math.sin(a)
    P += [(z0 - r * math.sin(a * (1 - i / nb)), Y_FOOT + r * (1 - math.cos(a * (1 - i / nb)))) for i in range(nb + 1)]; return P + [(end, Y_FOOT)], z0
def lead(name, end=0.402, v=0):
    P, heel = lead_path(0.205, 0.048, 82, 0.15, end, 3, 2); n = len(P); W = lambda i: 0.106 if i < 2 else 0.106 - 0.018 * min(1, (i - 1) / 4)
    s = strip(name + "s", P, W, TH, [TIN], 0.011, under=6); hw = 0.044; top = Y_FOOT + TH / 2; j = [0, 0.006, -0.004][v]
    # walk round the foot: toe right -> toe left -> up the left side -> heel -> down the right side
    q = [(0.6, 1.0), (-0.6, 1.0), (-1, 0.93), (-1, 0.5), (-1, 0.02), (-0.55, -0.12), (0.55, -0.12), (1, 0.02), (1, 0.5), (1, 0.93)]
    zf = lambda t: heel + (end - heel) * t if t > 0.1 else heel - (0.036 if t > 0 else 0.05); hy = [top - 0.012 + j, top - 0.012, top - 0.014, top - 0.017 - j, top + 0.006 + j, top - 0.016, top - 0.016, top + 0.006 - j, top - 0.017 + j, top - 0.014]
    inner = [(x * (hw + 0.001), y, zf(t) + (0.001 if t == 1 else 0)) for (x, t), y in zip(q, hy)]
    outer = [(x * 0.06 / (0.75 if abs(x) < 1 else 1), zf(t) + d) for (x, t), d in zip(q, (0.037 + j, 0.037, 0.026, 0, -0.026, -0.042, -0.042, -0.026, 0, 0.03))]
    return merge(name, [s, solder(name + "f", outer, inner, 0.0775), pad(name + "p", -0.068, 0.068, heel - 0.104, end + 0.05)])
lead_a, lead_b = lead("lead_a"), lead("lead_b", 0.398, 1)
# short lead of a memory
P, h2 = lead_path(0.05, 0.03, 74, 0, 0.17, 2, 1); s = strip("ms", P, 0.06, 0.036, [TIN], 0.008, under=3)
lead_m = merge("lead_m", [s, solder("mf", [(0.036, 0.195), (-0.036, 0.195), (-0.04, h2 - 0.036), (0.04, h2 - 0.036)], [(0.029, 0.108, 0.171), (-0.029, 0.108, 0.171), (-0.0305, 0.12, h2 - 0.022), (0.0305, 0.12, h2 - 0.022)], 0.0775), pad("mp", -0.045, 0.045, h2 - 0.05, 0.205, c=0.01)])

# ---------- moulded bodies ----------
def body(name, w, d, y1, r=0.035, cut=0.13, dot=None, y0=0.128, ym=Y_ROOT, mats=None, draft=0.03):
    dots = circle(*dot, 12) if dot else None
    rings = [(0.075, y0), (0.05, y0 + 0.004), (0.028, y0 + 0.02), (0.004, ym - 0.007), (-0.008, ym - 0.003), (-0.008, ym + 0.003), (0.004, ym + 0.007), (draft, y1 - 0.03), (draft + 0.01, y1 - 0.009), (draft + 0.032, y1)]
    return stack(name, plate(w, d, r, 2, cut), rings, mats or [EPOXY], dots, [(0.86, y1 - 0.011, 0), (0, y1 - 0.018, 0)] if dot else None)
body_l = body("body_l", 1.9, 1.9, 0.43, dot=(-0.7, -0.7, 0.075)); body_m = body("body_m", 1.5, 1.5, 0.42, dot=(-0.53, -0.53, 0.062)); body_s = body("body_s", 1.1, 1.1, 0.405, cut=0.1, dot=(-0.37, -0.37, 0.05))
body_mem = body("body_mem", 0.42, 1.18, 0.33, r=0.02, cut=None, dot=(-0.12, -0.49, 0.03), y0=0.12, ym=Y_ROOT, draft=0.018)

# ---------- shield of AUTH: stamped can, clipped over the chip, with a keyhole punched through ----------
kx, kz, kr = 0, -0.175, 0.082; a0 = math.radians(62)
key = [(kx + kr * math.sin(-math.pi + a0 / 2 * 0 + t), kz - kr * math.cos(-math.pi + t)) for t in np.linspace(math.radians(32), math.radians(328), 15)]
key = [(kx + kr * math.sin(t), kz + kr * math.cos(t)) for t in np.linspace(math.radians(30), math.radians(330), 15)] + [(-0.062, kz + 0.215), (0.062, kz + 0.215)][::1]; key.reverse()
sh = plate(0.92, 0.92, 0.075, 4)
shield = stack("shield", sh, [(-0.022, 0.392), (-0.022, 0.41), (0, 0.418), (0, 0.462), (0.008, 0.48), (0.03, 0.488), (0.055, 0.488), (0.066, 0.482)], [CAN, DARK], key, [(0.94, 0.478, 0), (0.94, 0.42, 0), (0.5, 0.419, 1)])

# ---------- crystal: oval steel can on its plinth ----------
ov = lambda w, d: plate(w, d, d / 2 - 0.001, 5)
cr = [stack("xb", plate(0.66, 0.33, 0.03, 1), [(0, 0.085), (0, 0.118), (0.01, 0.126)], [EPOXY]), stack("xc", ov(0.62, 0.29), [(0, 0.126), (0, 0.146), (0.006, 0.15), (0.022, 0.152), (0.024, 0.33), (0.032, 0.352), (0.052, 0.362)], [CAN])]
for s in (-1, 1):
    t = strip("xt", [(0.28, 0.1), (0.42, 0.095)], 0.13, 0.03, [TIN], 0.008); f = solder("xf", [(0.075, 0.45), (-0.075, 0.45), (-0.08, 0.34), (0.08, 0.34)], [(0.06, 0.107, 0.42), (-0.06, 0.107, 0.42), (-0.064, 0.107, 0.345), (0.064, 0.107, 0.345)], 0.0775); p = pad("xp", -0.09, 0.09, 0.3, 0.47)
    o = merge("xl", [t, f, p]); o.data.transform(Matrix.Rotation(s * tau / 4, 4, "Z")); cr.append(o)
crystal = merge("crystal", cr)

# ---------- tantalum capacitor (body takes its colour in componentes.ts) ----------
cb = stack("cb", plate(0.28, 0.47, 0.014, 1), [(0.02, 0.1), (0.002, 0.108), (0, 0.222), (0, 0.23), (0.014, 0.335), (0.03, 0.35)], [SHELL]); cb.name = cb.data.name = "cap"
ce = []
for s in (0, 1):
    t = strip("ct", [(0.2, 0.226), (0.236, 0.226), (0.248, 0.214), (0.25, 0.09)], 0.18, 0.024, [TIN], 0.007, under=0, toe=False)
    f = solder("cf", [(0.085, 0.332), (0, 0.336), (-0.085, 0.332), (-0.112, 0.308), (-0.114, 0.236), (0.114, 0.236), (0.112, 0.308)], [(0.06, 0.168, 0.2635), (0, 0.176, 0.2635), (-0.06, 0.17, 0.2635), (-0.0905, 0.155, 0.2605), (-0.0915, 0.13, 0.24), (0.0915, 0.13, 0.24), (0.0905, 0.158, 0.2605)], 0.0775); p = pad("cp", -0.122, 0.122, 0.17, 0.35)
    o = merge("cl", [t, f, p]); o.data.transform(Matrix.Rotation(s * tau / 2, 4, "Z")); ce.append(o)
cap_ends = merge("cap_ends", ce)

# ---------- database: three drums on a moulded base, lid on top ----------
SEG = 56
drum_o = lathe("drum", [(0.735, -0.026), (0.735, 0.0), (0.782, 0.0), (0.8, 0.014), (0.8, 0.206), (0.782, 0.224), (0.735, 0.224)], SEG, [DRUM, RIM, DARK], [2, 1, 1, 0, 1, 1])
lid = lathe("lid", [(0.735, 0.0), (0.735, 0.022), (0.722, 0.034), (0.655, 0.034), (0.64, 0.02), (0.622, 0.02), (0.612, 0.028)], SEG, [STEEL, RIM, DARK], [1, 1, 0, 1, 2, 1, 0], cap=True)
def base():
    f = plate(1.7, 1.7, 0.05, 1); H = 0.85
    def g(e=0.0): h = H - e; c = 0.24 - e * 0.4; k = 0.03; return [(h, h - k), (h - k, h), (-h + c, h), (-h, h - c), (-h, -h + c), (-h + c, -h), (h - k, -h), (h, -h + k)]
    return stack("bb", g, [(0.03, 0.09), (0.0, 0.1), (0.0, 0.165), (0.02, 0.18)], [EPOXY])
bs = [base()]
for s in (-1, 1):
    for x in (-0.36, 0.36):
        t = strip("bt", [(0.8, 0.105), (0.96, 0.1)], 0.26, 0.036, [TIN], 0.01); f = solder("bf", [(0.15, 1.0), (-0.15, 1.0), (-0.155, 0.86), (0.155, 0.86)], [(0.125, 0.112, 0.961), (-0.125, 0.112, 0.961), (-0.131, 0.112, 0.862), (0.131, 0.112, 0.862)], 0.0775); p = pad("bp", -0.17, 0.17, 0.83, 1.03)
        o = merge("bl", [t, f, p]); o.data.transform(Matrix.Translation((x, 0, 0))); o.data.transform(Matrix.Rotation(s * tau / 4, 4, "Z")); bs.append(o)
db_base = merge("db_base", bs)

KIT = [lead_a, lead_b, lead_m, body_l, body_m, body_s, body_mem, shield, crystal, cb, cap_ends, drum_o, lid, db_base]
print("KIT", {o.name: bl.tris(o) for o in KIT})
if CLAY:
    a = bpy.data.materials.new("atlas"); a.use_nodes = True; a.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = bl.srgb("#aab0b8"); a.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    for o in KIT: o.data.materials.clear(); o.data.materials.append(a); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
    for o in KIT:
        if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
    bl.export(os.path.join(D, "raw.glb"), KIT); sys.exit()

# ---------- one atlas; small parts seen from close get more of it ----------
OWN = {"drum", "lid"}; WEIGHT = {"lead_a": 2.6, "lead_b": 2.2, "lead_m": 1.7, "cap": 1.1, "cap_ends": 1.3, "shield": 1.5, "crystal": 1.3, "drum": 1.0, "lid": 0.8, "body_l": 0.8, "body_m": 0.72, "body_s": 0.85, "db_base": 0.6}
def uvs(o): l = o.data.uv_layers.active.data; a = np.empty(len(l) * 2, np.float32); l.foreach_get("uv", a); return l, a.reshape(-1, 2)
for o in KIT:
    if o.name in OWN: continue
    bl.active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
# same number of texels per unit everywhere, then the weights
for o in KIT:
    l, a = uvs(o); m = o.data; at = au = 0.0
    for p in m.polygons:
        q = a[p.loop_start:p.loop_start + p.loop_total]; au += abs(0.5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])); at += p.area
    a *= math.sqrt(at / max(au, 1e-9)) * WEIGHT.get(o.name, 1) * 0.1; l.foreach_set("uv", a.ravel())
bl.active(*KIT); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin=0.008); bpy.ops.object.mode_set(mode="OBJECT")

# ---------- stage for the occlusion: every part among its neighbours, on the sheet ----------
ghosts = []
def put(o, x, y, z, rot=0.0, real=False):
    g = o if real else bpy.data.objects.new("ghost", o.data)
    if not real: scene.collection.objects.link(g); ghosts.append(g)
    g.location = B((x, y, z)); g.rotation_euler = (0, 0, rot); return g
def quad(cx, cz, w, n, pitch=0.2, reals=(), sz=1.0):
    for side in range(4):
        for i in range(n):
            t = (i - (n - 1) / 2) * pitch; a = side * tau / 4; x, z = t * math.cos(a) + w / 2 * math.sin(a), -t * math.sin(a) + w / 2 * math.cos(a)
            r = {(0, n // 2): lead_a, (0, n // 2 - 1): lead_b}.get((side, i)) if reals else None
            g = put(r or lead_a, cx + x, 0, cz + z, a, real=bool(r)); g.scale = (1, sz, 1)
put(body_l, 0, 0, 0, real=True); quad(0, 0, 1.9, 9, reals=True); put(body_m, 5, 0, 0, real=True); quad(5, 0, 1.5, 7, sz=0.86); put(body_s, 10, 0, 0, real=True); quad(10, 0, 1.1, 5, sz=0.76)
g = put(body_s, 10, 0, 5); put(shield, 10, 0, 5, real=True)
put(body_mem, 0, 0, 5, real=True); [put(body_mem, x, 0, 5) for x in (-0.53, 0.53)]
for k, x in enumerate((-0.15, -0.05, 0.05, 0.15)): put(lead_m, x, 0, 5.59, 0, real=k == 1); put(lead_m, x, 0, 4.41, tau / 2)
put(crystal, 5, 0, 5, real=True); put(cb, 5, 0, 10, real=True); put(cap_ends, 5, 0, 10, real=True); [(put(cb, 5 + x, 0, 10), put(cap_ends, 5 + x, 0, 10)) for x in (-0.36, 0.36)]
put(db_base, 0, 0, 10, real=True); put(drum_o, 0, 0.206, 10); put(drum_o, 0, 0.456, 10, real=True); put(drum_o, 0, 0.706, 10); put(lid, 0, 0.93, 10, real=True)
bpy.ops.mesh.primitive_plane_add(size=60, location=(5, -5, 0.05)); paper = bpy.context.object; paper.data.materials.append(plain("paper", "#0f2744", 0.9))
bl.bake(KIT, os.path.join(D, "tex"), 1024, ao=0.9, ao_distance=0.5)
for g in ghosts + [paper]: bpy.data.objects.remove(g)
for o in KIT: o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 1)
bl.export(os.path.join(D, "raw.glb"), KIT)
