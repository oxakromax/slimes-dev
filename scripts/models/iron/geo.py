"""Parametric parts with hand-made UVs in world units (1 UV unit = 1 table unit), so that every part gets an even texel density."""
import math, bpy, numpy as np
from mathutils import Vector
import bl
TAU = math.tau

def mesh(name, V, F, UV, mat, sharp=38, w=1.0):
    """V: points, F: faces, UV: one (u, v) per face corner. `w` makes this part's texels denser."""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(f) for f in F]); me.validate(clean_customdata=False)
    l = me.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", (np.array(UV, np.float32).reshape(-1, 2) * w).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(sharp)); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o

def round_profile(pts, n=2):
    """pts: (r, z) or (r, z, fillet). Replaces each filleted corner with a small arc."""
    out = []
    for i, p in enumerate(pts):
        if len(p) < 3 or i in (0, len(pts) - 1): out.append((p[0], p[1])); continue
        a, b, c = (np.array(q[:2], float) for q in (pts[i - 1], p, pts[i + 1])); la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b); f = min(p[2], la * 0.49, lc * 0.49)
        s, e = b + (a - b) / la * f, b + (c - b) / lc * f
        for k in range(n + 1): t = k / n; out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e))
    return out

def lathe(name, pts, seg, mat, shape=None, mode=None, w=1.0, n=2, sharp=52, start=0.0, vscale=1.0):
    """Revolve a profile around z. The profile runs up the outside, then inwards over the top, then down inside a hole.
    shape(r, z, a) -> r. Flat stretches get a disc island, steep ones a strip; mode='strip' forces one strip."""
    P = round_profile(pts, n); V = []; idx = []
    for r, z in P:
        if r < 1e-6: idx.append([len(V)] * seg); V.append((0, 0, z)); continue
        idx.append(list(range(len(V), len(V) + seg)))
        for j in range(seg): a = start + TAU * j / seg; R = shape(r, z, a) if shape else r; V.append((R * math.cos(a), R * math.sin(a), z))
    kind = lambda i: "s" if mode == "strip" else "d" if abs(P[i + 1][0] - P[i][0]) > 1.3 * abs(P[i + 1][1] - P[i][1]) else "s"
    F, UV, i, off = [], [], 0, 0.0
    while i < len(P) - 1:
        j = i; k = kind(i)
        while j < len(P) - 1 and kind(j) == k and (k == "s" or (P[j + 1][0] - P[j][0]) * (P[i + 1][0] - P[i][0]) > 0): j += 1
        rows = range(i, j); arc = [0.0]
        for q in rows: arc.append(arc[-1] + math.dist(P[q], P[q + 1]))
        rm = max(sum(P[q][0] for q in range(i, j + 1)) / (j - i + 1), 0.02); inward = P[j][0] < P[i][0]
        def uv(q, c):
            if k == "s": return (off + TAU * rm * c / seg, arc[q - i] * vscale)
            rr = (min(P[i][0], P[j][0]) + (arc[-1] - arc[q - i] if inward else arc[q - i])); a = TAU * c / seg * (1 if inward else -1); return (off + rr * math.cos(a), rr * math.sin(a))
        for q in rows:
            for c in range(seg):
                d = (c + 1) % seg; f = [(idx[q][c], uv(q, c)), (idx[q][d], uv(q, c + 1)), (idx[q + 1][d], uv(q + 1, c + 1)), (idx[q + 1][c], uv(q + 1, c))]
                if P[q][0] < 1e-6: f.pop(1)
                elif P[q + 1][0] < 1e-6: f.pop(2)
                F.append([x[0] for x in f]); UV += [x[1] for x in f]
        off += 50; i = j
    return mesh(name, V, F, UV, mat, sharp, w)

def spline(pts, per=12):
    """Centripetal-ish Catmull-Rom through pts."""
    p = [np.array(q, float) for q in pts]; p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(per): t = k / per; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array([*out, p[-2]])

def tube(name, C, r, sides, mat, N=None, arc=TAU, caps=True, lenscale=0.15, cut=6.0, w=1.0):
    """Wire along C. N: outward directions (else parallel transport). arc < tau leaves the hidden side open. UV strips are squeezed along the wire."""
    C = np.array(C, float); n = len(C); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; r = np.broadcast_to(r, n)
    if N is None:
        N = np.zeros((n, 3)); u = np.cross(T[0], (0, 0, 1.0)); u = u if np.linalg.norm(u) > 0.1 else np.cross(T[0], (1.0, 0, 0)); N[0] = u / np.linalg.norm(u)
        for i in range(1, n): v = N[i - 1] - T[i] * N[i - 1].dot(T[i]); N[i] = v / np.linalg.norm(v)
    else: N = np.array(N, float); N = N - T * (N * T).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]
    B = np.cross(T, N); full = arc >= TAU - 1e-6; cols = sides if full else sides + 1; A = [(-arc / 2 + arc * j / sides) for j in range(cols)]
    V = [C[i] + r[i] * (math.cos(a) * N[i] + math.sin(a) * B[i]) for i in range(n) for a in A]; F, UV = [], []; run = 0.0; off = 0.0
    for i in range(n - 1):
        L = np.linalg.norm(C[i + 1] - C[i]) * lenscale
        if run + L > cut * lenscale: run = 0.0; off += 50
        for j in range(sides):
            k = (j + 1) % cols; F.append((i * cols + j, i * cols + k, (i + 1) * cols + k, (i + 1) * cols + j)); u0, u1 = arc * r[i] * j / sides, arc * r[i] * (j + 1) / sides
            UV += [(off + u0, run), (off + u1, run), (off + u1, run + L), (off + u0, run + L)]
        run += L
    if caps and full:
        for i, s in ((0, -1), (n - 1, 1)):
            c = len(V); V.append(C[i] + T[i] * s * r[i] * 0.35); off += 50
            for j in range(sides):
                k = (j + 1) % sides; q = lambda a: (off + r[i] * math.cos(a), r[i] * math.sin(a)); f = [(i * cols + j, q(TAU * j / sides)), (i * cols + k, q(TAU * (j + 1) / sides)), (c, (off, 0))]
                if s < 0: f.reverse()
                F.append([x[0] for x in f]); UV += [x[1] for x in f]
    return mesh(name, V, F, UV, mat, 100, w)

def rrect(hx, hy, rc, n):
    """Rounded rectangle, counter-clockwise, 4 * (n + 1) points."""
    return [(sx * (hx - rc) + rc * math.cos(a), sy * (hy - rc) + rc * math.sin(a)) for q, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]) for a in [math.pi / 2 * (q + k / n) for k in range(n + 1)]]

def loft(name, rings, mat, n=6, cx=0, cy=0, bottom=False, top=True, w=1.0, sharp=50):
    """rings: (hx, hy, corner, z) from the outside bottom, over the rim, to the inside floor."""
    V, m = [], 4 * (n + 1); F = []
    for hx, hy, rc, z in rings: V += [(cx + x, cy + y, z) for x, y in rrect(hx, hy, rc, n)]
    for i in range(len(rings) - 1): F += [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for j in range(m)]
    if top: F.append(tuple(range((len(rings) - 1) * m, len(rings) * m)))
    if bottom: F.append(tuple(reversed(range(m))))
    return smart(mesh(name, V, F, [(0, 0)] * sum(map(len, F)), mat, sharp), w)

def smart(o, w=1.0, angle=60):
    """Automatic UVs for boxy parts, rescaled to world units."""
    bl.active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0.01, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); a3 = sum(p.area for p in me.polygons); a2 = 0.0
    for p in me.polygons: q = uv[p.loop_start:p.loop_start + p.loop_total]; a2 += abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])) / 2
    me.uv_layers.active.data.foreach_set("uv", (uv * math.sqrt(a3 / max(a2, 1e-9)) * w).ravel()); return o

def place(o, at=(0, 0, 0), axis=None, spin=0.0):
    """Move a part modelled around z. axis: where its z should point."""
    from mathutils import Matrix
    m = Matrix.Translation(Vector(at)); 
    if axis is not None: m = m @ Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4()
    o.data.transform(m @ Matrix.Rotation(spin, 4, "Z")); o.data.update(); return o

def union(name, objs):
    bl.active(*objs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    m = o.modifiers.new("wn", "WEIGHTED_NORMAL"); m.keep_sharp = True; m.weight = 60; bl.active(o); bpy.ops.object.modifier_apply(modifier="wn"); return o

def pack(objs, margin=0.008):
    bl.active(*objs); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="AXIS_ALIGNED", scale=True, margin_method="FRACTION", margin=margin, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
    a = 0.0
    for o in objs:
        uv = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
        for p in o.data.polygons: q = uv[p.loop_start:p.loop_start + p.loop_total]; a += abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])) / 2
    print("UV FILL", [o.name for o in objs], round(a, 3))
