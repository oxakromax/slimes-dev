"""Prospecta: a cascade of letters and the stamp that lets them out.
From below: two approved envelopes in an orange paper band, one that waits, and the open one, whose letter slides towards the reader.
The hand stamp rests on its ink pad. Blender axes: x right, y away from the reader, z up.
Pack: see go.sh.  CLAY=1 skips the bake."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")); import bl, bpy, bmesh, math
import numpy as np
from mathutils import Matrix, Vector
scene = bl.reset(); D = bl.HERE(__file__); CLAY = os.environ.get("CLAY"); pi = math.pi

# ------------------------------------------------------------------ materials
def nodes(t, kind, **inp):
    n = t.nodes.new("ShaderNode" + kind)
    for k, v in inp.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n
def noise(t, scale, detail=3, rough=0.55, stretch=None, uv=False):
    n = nodes(t, "TexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
    src = nodes(t, "UVMap", uv_map="par").outputs[0] if uv else nodes(t, "TexCoord").outputs["Object"]
    if stretch: m = nodes(t, "Mapping"); m.inputs["Scale"].default_value = stretch; t.links.new(src, m.inputs[0]); src = m.outputs[0]
    t.links.new(src, n.inputs["Vector"]); return n.outputs[0]
def ramp(t, src, a, b, x0=0.3, x1=0.7):
    r = nodes(t, "MapRange"); r.inputs["From Min"].default_value = x0; r.inputs["From Max"].default_value = x1; r.inputs["To Min"].default_value = a; r.inputs["To Max"].default_value = b; t.links.new(src, r.inputs[0]); return r.outputs[0]
def mix(t, k, c0, c1):
    m = nodes(t, "Mix", data_type="RGBA"); t.links.new(k, m.inputs[0])
    for i, c in ((6, c0), (7, c1)):
        if isinstance(c, str): m.inputs[i].default_value = bl.srgb(c)
        else: t.links.new(c, m.inputs[i])
    return m.outputs[2]
def bump(t, b, src, dist, strength=1.0):
    u = nodes(t, "Bump"); u.inputs["Strength"].default_value = strength; u.inputs["Distance"].default_value = dist; t.links.new(src, u.inputs["Height"])
    if b.inputs["Normal"].is_linked: t.links.new(b.inputs["Normal"].links[0].from_socket, u.inputs["Normal"])
    t.links.new(u.outputs[0], b.inputs["Normal"])
def M_(t, op, a, b=0.0):
    n = nodes(t, "Math", operation=op)
    for i, v in enumerate((a, b)):
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: t.links.new(v, n.inputs[i])
    return n.outputs[0]
def par(t):
    s = nodes(t, "SeparateXYZ"); t.links.new(nodes(t, "UVMap", uv_map="par").outputs[0], s.inputs[0]); return s.outputs[0], s.outputs[1]

def paper(name, c0, c1, rough=0.86, fibre=0.012, wave=0.05):
    m, t, b = bl.mat(name, c0, rough); f = noise(t, 26, 4, 0.7, (1, 2.6, 1)); base = mix(t, ramp(t, noise(t, 1.1, 3), 0, 1), c0, c1)
    speck = ramp(t, noise(t, 34, 1, 0.5, (1, 3, 1)), 0, 0.35, 0.70, 0.78); base = mix(t, speck, base, "#a89a80"); t.links.new(base, b.inputs["Base Color"])
    bump(t, b, f, fibre); bump(t, b, noise(t, 1.5, 2), wave); t.links.new(ramp(t, f, rough - .06, rough + .06), b.inputs["Roughness"]); return m
M = dict(cream=paper("cream", "#efe8d8", "#e9e0cd"), cream2=paper("cream2", "#eee7d8", "#e6dcc8"), blue=paper("blue", "#b3c2d2", "#a8b8ca", fibre=0.009), letter=paper("letter", "#faf8f2", "#f6f2e8", fibre=0.008, wave=0.03),
    band=paper("band", "#e8730f", "#df6b0b", 0.7), edge=paper("edge", "#f1f4f7", "#e9eef3", 0.8, 0.0, 0.0), pocket=paper("pocket", "#b3c2d2", "#a8b8ca", fibre=0.009), gum=paper("gum", "#c3cfdb", "#b7c5d3", 0.42, 0.004))
def _fold():
    t = M["letter"].node_tree; b = t.nodes["Principled BSDF"]; u, v = par(t); d = M_(t, "ABSOLUTE", M_(t, "SUBTRACT", v, -0.55)); c = b.inputs["Base Color"].links[0].from_socket
    t.links.new(mix(t, M_(t, "MULTIPLY", ramp(t, d, 1, 0, 0.0, 0.03), 0.5), c, "#cfc8b8"), b.inputs["Base Color"]); bump(t, b, ramp(t, d, 1, 0, 0.0, 0.05), 0.03)
_fold()
def _liner():   # printed lining: a lattice of fine lines with a dot in every cell
    m, t, b = bl.mat("liner", "#27405f", 0.72); u, v = par(t); p = 0.30
    a = M_(t, "MULTIPLY", M_(t, "ADD", u, v), 0.7071 / p); c = M_(t, "MULTIPLY", M_(t, "SUBTRACT", u, v), 0.7071 / p)
    tri = lambda x: M_(t, "ABSOLUTE", M_(t, "SUBTRACT", M_(t, "FRACT", x), 0.5)); ta, tc = tri(a), tri(c)      # 0 at the middle of a cell, .5 on a line
    line = ramp(t, M_(t, "MAXIMUM", ta, tc), 0, 1, 0.445, 0.475); dot = ramp(t, M_(t, "SQRT", M_(t, "ADD", M_(t, "MULTIPLY", ta, ta), M_(t, "MULTIPLY", tc, tc))), 1, 0, 0.12, 0.16)
    k = M_(t, "MULTIPLY", M_(t, "MAXIMUM", line, dot), 0.62); base = mix(t, ramp(t, noise(t, 2, 3), 0, 1), "#26405f", "#213852"); t.links.new(mix(t, k, base, "#c9d1da"), b.inputs["Base Color"])
    bump(t, b, noise(t, 26, 3), 0.008); bump(t, b, noise(t, 1.5, 2), 0.05); return m
M["liner"] = _liner()
def _wood():
    m, t, b = bl.mat("wood", "#6d4428", 0.5); g = noise(t, 2.2, 5, 0.6, (0.55, 7, 7)); t.links.new(mix(t, ramp(t, g, 0, 1, 0.3, 0.72), "#7d4e2e", "#4a2a14"), b.inputs["Base Color"]); long = b.inputs["Base Color"].links[0].from_socket
    # the short faces are sawn across: growth rings around a heart under the block, and open pores
    c = nodes(t, "SeparateXYZ"); t.links.new(nodes(t, "TexCoord").outputs["Object"], c.inputs[0]); n = nodes(t, "SeparateXYZ"); t.links.new(nodes(t, "NewGeometry").outputs["Normal"], n.inputs[0]); end = ramp(t, M_(t, "ABSOLUTE", n.outputs[0]), 0, 1, 0.62, 0.78)
    y, z = M_(t, "SUBTRACT", c.outputs[1], 0.22), M_(t, "ADD", c.outputs[2], 0.75); rad = M_(t, "SQRT", M_(t, "ADD", M_(t, "MULTIPLY", y, y), M_(t, "MULTIPLY", z, z)))
    ring = M_(t, "FRACT", M_(t, "ADD", M_(t, "MULTIPLY", rad, 10.5), M_(t, "MULTIPLY", noise(t, 1.7, 2), 1.6))); late = M_(t, "MULTIPLY", ramp(t, ring, 0, 1, 0.25, 0.86), ramp(t, ring, 1, 0, 0.90, 1.0))
    pore = nodes(t, "TexVoronoi"); pore.inputs["Scale"].default_value = 26; mp = nodes(t, "Mapping"); mp.inputs["Scale"].default_value = (0.05, 1, 1); t.links.new(nodes(t, "TexCoord").outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], pore.inputs["Vector"]); hole = ramp(t, pore.outputs[0], 1, 0, 0.12, 0.26)
    cut = mix(t, M_(t, "MULTIPLY", hole, 0.55), mix(t, late, "#74472a", "#3c210f"), "#2a170b"); t.links.new(mix(t, end, long, cut), b.inputs["Base Color"])
    inv = M_(t, "SUBTRACT", 1.0, end); bump(t, b, M_(t, "MULTIPLY", g, inv), 0.010); t.links.new(M_(t, "ADD", ramp(t, g, 0.36, 0.56), M_(t, "MULTIPLY", end, 0.14)), b.inputs["Roughness"]); return m
M["wood"] = _wood()
def _lacquer():  # glossy, with a rubbed crown where the palm sits
    m, t, b = bl.mat("lacquer", "#1f3a5c", 0.2); u, v = par(t); n = noise(t, 2.6, 5, 0.65); t.links.new(mix(t, ramp(t, noise(t, 1.4, 2), 0, 1), "#1e3a5e", "#1a3352"), b.inputs["Base Color"])
    t.links.new(ramp(t, n, 0.15, 0.36, 0.35, 0.72), b.inputs["Roughness"]); bump(t, b, noise(t, 3, 2), 0.01); return m
M["lacquer"] = _lacquer()
def _brass():
    m, t, b = bl.mat("brass", "#c99a4e", 0.28, 1.0); n = noise(t, 14, 4, 0.7, (5, 0.1, 1), uv=True); t.links.new(mix(t, n, "#d3a457", "#b98540"), b.inputs["Base Color"]); t.links.new(ramp(t, n, 0.22, 0.36), b.inputs["Roughness"]); return m
M["brass"] = _brass()
def _tin():
    m, t, b = bl.mat("tin", "#27405f", 0.38); n = noise(t, 2.2, 5); t.links.new(ramp(t, n, 0.30, 0.48), b.inputs["Roughness"]); return m
M["tin"] = _tin(); M["steel"] = bl.mat("steel", "#c3cbd5", 0.3, 1.0)[0]; M["rubber"] = bl.mat("rubber", "#1f5a45", 0.55)[0]; M["foam"] = bl.mat("foam", "#2a2f37", 0.9)[0]
def _felt():
    m, t, b = bl.mat("felt", "#1c6b4c", 0.6); n = noise(t, 30, 3, 0.7); t.links.new(mix(t, ramp(t, noise(t, 1.6, 3), 0, 1), "#1b6448", "#0f4532"), b.inputs["Base Color"]); bump(t, b, n, 0.018); t.links.new(ramp(t, noise(t, 1.6, 3), 0.72, 0.5), b.inputs["Roughness"]); return m
M["felt"] = _felt()

# ------------------------------------------------------------------ geometry
COUNT = {}
def finish(verts, faces, uvs, pars, mat, hard=False, X=None):
    me = bpy.data.meshes.new("p"); me.from_pydata([tuple(map(float, v)) for v in verts], [], faces); o = bpy.data.objects.new("p", me); scene.collection.objects.link(o); me.materials.append(M[mat])
    for n, data in (("UVMap", uvs), ("par", pars)): me.uv_layers.new(name=n).data.foreach_set("uv", np.array([c for f in data for c in f], np.float32).ravel())
    me.uv_layers.active_index = 0; me.uv_layers["UVMap"].active_render = True; me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.update()
    if X is not None: me.transform(X)
    me.calc_loop_triangles(); COUNT[mat] = COUNT.get(mat, 0) + len(me.loop_triangles)
    if hard:
        b = bmesh.new(); b.from_mesh(me)
        for e in b.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(50): e.smooth = False
        b.to_mesh(me); b.free(); w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True
    return o
def surf(P, mat, cv=False, w=1.0, caps=False, hard=True, X=None):
    """Grid P[i][j], normal = d/dj x d/di; cv: closed along j; caps: close the last row."""
    P = np.asarray(P, float); n, m = P.shape[:2]; J = m if cv else m - 1; Pv = np.concatenate([P, P[:, :1]], 1) if cv else P
    U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]); V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pv, axis=1), axis=2).max(0))]); F, T, Q = [], [], []
    for i in range(n - 1):
        for j in range(J): f = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; F.append([a * m + b % m for a, b in f]); T.append([(U[a] * w, V[b] * w) for a, b in f]); Q.append([(U[a], V[b]) for a, b in f])
    if caps: ids = list(range(m)); F.append([(n - 1) * m + a for a in ids]); T.append([(P[-1, a, 0] * w + 90, P[-1, a, 1] * w) for a in ids]); Q.append([(P[-1, a, 0], P[-1, a, 1]) for a in ids])
    return finish(P.reshape(-1, 3), F, T, Q, mat, hard, X)
def sheet(xy, mat, z, th=0.022, X=None, w=1.0, rim=True, uv=None, lean=0.8, edge=None):
    """A piece of paper: xy[i][j] = plan (rows away from the reader, columns to the right), z(x, y) = its upper face, th = visible thickness of its cut edge."""
    xy = np.asarray(xy, float); n, m = xy.shape[:2]; V = [(x, y, z(x, y)) for r in xy for x, y in r]; F, T, Q = [], [], []
    for i in range(n - 1):
        for j in range(m - 1): f = [i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j]; F.append(f); q = [V[a][:2] for a in f]; Q.append(q); T.append([uv(*p) for p in q] if uv else [(x * w, y * w) for x, y in q])
    if rim:
        loop = [j for j in range(m)] + [i * m + m - 1 for i in range(1, n)] + [(n - 1) * m + j for j in range(m - 2, -1, -1)] + [i * m for i in range(n - 2, 0, -1)]
        b = len(V); L = 0.0; k = len(loop); V += [V[a] for a in loop]
        if edge: b = 0; V0, F0, T0, Q0, V, F, T, Q = V[:-k], F, T, Q, V[-k:], [], [], []
        for s in range(k):    # the cut edge leans out a little: worn, it catches the light
            p, q = (V0 if edge else V)[loop[s - 1]], (V0 if edge else V)[loop[(s + 1) % k]]; tx, ty = q[0] - p[0], q[1] - p[1]; l = math.hypot(tx, ty) or 1; c = V[b + s]; e = th * lean * (1 + (0.30 * math.sin(3.1 * c[0] + 2.0 * c[1]) + 0.2 * math.sin(7.3 * c[0] - 4.1 * c[1]) if edge else 0)); V.append((c[0] + ty / l * e, c[1] - tx / l * e, c[2] - th))
        for s in range(k):
            t = (s + 1) % k; l = math.dist(V[b + s], V[b + t]); F.append([b + s, b + k + s, b + k + t, b + t]); q = [(L, 0), (L, -th), (L + l, -th), (L + l, 0)]; Q.append(q); T.append([(x * w * .7 + 60, y * w) for x, y in q]); L += l
        if edge: body.append(finish(V, F, T, Q, edge, False, X)); V, F, T, Q = V0, F0, T0, Q0
    return finish(V, F, T, Q, mat, False, X)
def lathe(prof, mat, seg=40, **k): a = np.linspace(0, 2 * pi, seg, endpoint=False); return surf([[(r * math.cos(x), r * math.sin(x), z) for x in a] for r, z in prof], mat, cv=True, **k)
def rrect(w, h, r, k=4): return [(sx * (w / 2 - r) + r * math.cos(q + pi / 2 * i / k), sy * (h / 2 - r) + r * math.sin(q + pi / 2 * i / k)) for sx, sy, q in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(k + 1)]
def tray(sx, sy, r, prof, mat, **k): return surf([[(x, y, z) for x, y in rrect(sx - 2 * i, sy - 2 * i, max(r - i, 0.02))] for i, z in prof], mat, cv=True, **k)     # prof: (inset, z)
def at(x, y, deg, z=0.0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(deg), 4, "Z")
def steps(a, b, n, r=0.10): return [a, a + r * .35, a + r] + list(np.linspace(a + r, b - r, n + 1)[1:-1]) + [b - r, b - r * .35, b]
def corner(x, y, hw, hh, r):  # softened corners
    dx, dy = abs(x) - (hw - r), abs(y) - (hh - r)
    if dx > 0 and dy > 0 and (d := math.hypot(dx, dy)) > r: x = math.copysign(hw - r + dx * r / d, x); y = math.copysign(hh - r + dy * r / d, y)
    return x, y

W, H = 5.5, 3.7
TIP, HD = 1.10, 3.28
def _contact():   # soft shade on the side flaps where the lower flap lies over them: the flap reads by it, not by its edge
    t = M["pocket"].node_tree; b = t.nodes["Principled BSDF"]; x, y = par(t); x = M_(t, "ABSOLUTE", x); dy = M_(t, "SUBTRACT", y, TIP); k = M_(t, "MAXIMUM", M_(t, "DIVIDE", dy, HD - 0.06 - TIP), 0.0)
    v = M_(t, "ADD", M_(t, "MULTIPLY", M_(t, "SQRT", M_(t, "ADD", M_(t, "MULTIPLY", k, k), M_(t, "MULTIPLY", k, 0.05))), (W / 2 - 0.10) / 1.05 ** 0.5), 0.02)
    side = M_(t, "MULTIPLY", M_(t, "MAXIMUM", M_(t, "SUBTRACT", x, v), 0.0), 0.62); under = M_(t, "MINIMUM", dy, 0.0)
    d = M_(t, "ADD", M_(t, "SQRT", M_(t, "ADD", M_(t, "MULTIPLY", side, side), M_(t, "MULTIPLY", under, under))), M_(t, "MULTIPLY", M_(t, "SUBTRACT", noise(t, 1.8, 2), 0.5), 0.06))
    f = ramp(t, d, 1, 0, 0.0, 0.17); f = M_(t, "MULTIPLY", M_(t, "MULTIPLY", f, f), 0.62); t.links.new(mix(t, f, b.inputs["Base Color"].links[0].from_socket, "#53667c"), b.inputs["Base Color"])
_contact()
def full(x, y, hw, hh): return max(0, (1 - abs(x / hw) ** 5) * (1 - abs(y / hh) ** 5)) ** 0.55     # how much the contents fill an envelope
body = []
def closed(mat, zm, T, X, ph=0.0, bow=0.03, lift=0.0):
    hw, hh, r = W / 2, H / 2, 0.09; g = [[corner(x, y, hw, hh, r) for x in steps(-hw, hw, 11)] for y in steps(-hh, hh, 7)]
    mid = lambda x, y: zm + bow * (x / hw) ** 2 + 0.012 * math.sin(2.1 * x + ph) * (y / hh) + lift * max(0, x / hw) ** 3 * max(0, -y / hh) ** 2
    body.append(sheet(g, mat, lambda x, y: mid(x, y) + 0.017 + (T / 2 - 0.017) * full(x, y, hw, hh), 0.034, X))
    body.append(sheet([r_[::-1] for r_ in g], mat, lambda x, y: mid(x, y) - 0.017 - (T / 2 - 0.017) * full(x, y, hw, hh), X=X, w=0.12, rim=False)); return mid
CX = -0.93
XA, XB, XC = at(CX + 0.05, -1.14, -1.4), at(CX - 0.02, -1.10, 1.3), at(CX + 0.03, 0.30, -2.2)
closed("cream2", 0.09, 0.17, XA, 0.4); closed("cream", 0.265, 0.17, XB, 2.0, 0.035); closed("cream2", 0.445, 0.16, XC, 4.0, 0.03, 0.05)
ztop = lambda x, y: 0.265 + 0.035 * (x / W * 2) ** 2 + 0.012 * math.sin(2.1 * x + 2.0) * (y / H * 2) + 0.017 + 0.068 * full(x, y, W / 2, H / 2)
# paper band around the two approved ones
BX, BW = -1.85, 0.36; path = []
hh = H / 2; ys = np.linspace(-hh, hh - 0.2, 12); path = [(-hh + 0.3, 0.0), (-hh - 0.03, 0.03), (-hh - 0.055, 0.08), (-hh - 0.055, 0.23), (-hh - 0.04, 0.295)] + [(y, None) for y in np.linspace(-hh + 0.03, hh - 0.05, 12)] + [(hh + 0.03, 0.27), (hh + 0.05, 0.08), (hh, 0.01)]
rows = [[(BX + s, y, (z if z is not None else ztop(BX + s, y) + 0.022)) for s in (-BW, -BW * .33, BW * .33, BW)] for y, z in path]
body.append(surf(rows, "band", X=XB, hard=False))

# ------------------------------------------------------------------ the open envelope: mouth towards the reader (y = 0 is the fold of the flap), back up
XD = at(CX, -0.18, 1.8); hw, Z0 = W / 2, 0.55
bow = lambda x, y: Z0 + 0.03 * (x / hw) ** 2 + 0.01 * math.sin(1.7 * x + 1)
def pocket(x, y): f = max(0, 1 - abs(x / hw) ** 6) ** 0.5 * max(0, 1 - max(0, (y - 0.4) / (HD - 0.4)) ** 6) ** 0.5; return bow(x, y) + 0.018 + f * (0.095 + 0.03 * math.exp(-(y / 1.2) ** 2))
g = [[corner(x, y - HD / 2, hw, HD / 2, 0.08) for x in steps(-hw, hw, 9)] for y in steps(0, HD, 3)]; body.append(sheet([[(x, y + HD / 2) for x, y in r] for r in g], "blue", bow, 0.02, XD, w=0.25, lean=0.9, edge="edge"))
mouth = lambda x: 0.10 + 0.72 * (0.5 + 0.5 * math.cos(pi * min(1, abs(x) / 2.55))) ** 0.8
xs = steps(-hw, hw, 20)
def pk(x, k): y = mouth(x) + (HD - mouth(x)) * k; a, b = corner(x, y - HD / 2, hw, HD / 2, 0.08) if y > HD / 2 else (x, y - HD / 2); return a, b + HD / 2
body.append(sheet([[pk(x, k) for x in xs] for k in (0, .03, .1, .2, .32, .44, .56, .68, .8, .9, .96, .985, 1)], "pocket", pocket, 0.012, XD, lean=1.5, edge="edge"))
body.append(sheet([[(x, y) for x in np.linspace(-hw + .1, hw - .1, 9)] for y in (0.02, 0.3, 0.7, 1.3)], "liner", lambda x, y: bow(x, y) + 0.006, X=XD, w=0.6, rim=False))
# lower flap: a wide V glued over the side flaps, its rounded tip just behind the mouth
def vee(y): k = (y - TIP) / (HD - 0.06 - TIP); return 0.02 + (hw - 0.10) * (k * k + 0.05 * k) ** 0.5 * (1 + 0.0) * 1 / (1.05 ** 0.5)
vk = [0, .004, .015, .04, .09, .17, .28, .42, .58, .75, .9, 1]
body.append(sheet([[(u * vee(TIP + k * (HD - 0.06 - TIP)), TIP + k * (HD - 0.06 - TIP)) for u in np.linspace(-1, 1, 15)] for k in vk], "blue", lambda x, y: pocket(x, y) + 0.026, 0.012, XD, lean=1.5, edge="edge"))
# flap, thrown open: trapezoid with round corners, lined
FL = 1.55
def flap(y, ins=0.0): k = -y / FL; e = (hw - 0.03 - 0.52 * k) - ins; r = 0.34 - ins * .4; d = max(0, r - (y + FL - ins)); return e - (r - math.sqrt(max(0, r * r - d * d)))
zf = lambda x, y: bow(x, 0) + 0.028 * math.exp(-(y / 0.07) ** 2) - 0.018 * min(1, -y) + 0.05 * max(0, -y / FL) ** 3 + 0.05 * max(0, -y / FL) ** 2 * (x / hw) ** 2
fy = lambda ins: [-FL + ins + d for d in (0, .012, .05, .12, .22, .36)] + [-.85, -.6, -.35, -.15, -.07, -.03, 0.0]
body.append(sheet([[(u * flap(y), y) for u in np.linspace(-1, 1, 13)] for y in fy(0)], "gum", zf, 0.014, XD, lean=1.3, edge="edge"))
body.append(sheet([[(u * flap(y, .17), y) for u in np.linspace(-1, 1, 13)] for y in fy(0.17)], "liner", lambda x, y: zf(x, y) + 0.008, X=XD, rim=False))

# ------------------------------------------------------------------ the letter
LW, LY0, LY1, CREASE = 4.25, -2.25, 1.35, -0.55
XL = XD @ at(-0.12, 0, 2.0)
def zl(x, y):
    q = zf(x, 0) + 0.045; q += 0.055 * max(0, 1 - abs(y - CREASE) / 0.5) * 0.7                     # the old fold wants to stand up
    return q + 0.02 * max(0, -y - 1.2) + 0.17 * max(0, (-x - 1.0) / 1.1) ** 2 * max(0, (-y - 1.3) / 0.95) ** 1.6 - 0.02 * max(0, y) + 0.012 * math.sin(2.4 * x)
ly = [LY0, LY0 + .03, LY0 + .1, -2.0, -1.85, -1.7, -1.52, -1.35, -1.15, -.95, -.75, -.62, CREASE, -.48, -.35, -.1, .1, .35, .7, LY1]; lx = steps(-LW / 2, LW / 2, 16, 0.05)
def lgrid(xs, ys): return [[(lambda a: (a[0], a[1] + (LY0 + LY1) / 2))(corner(x, y - (LY0 + LY1) / 2, LW / 2, (LY1 - LY0) / 2, 0.045)) for x in xs] for y in ys]
body.append(sheet(lgrid(lx, ly), "letter", zl, 0.02, XL, w=1.15))
body.append(sheet([[(x + 0.05, y - 0.045) for x, y in r] for r in lgrid(lx, ly)], "letter", lambda x, y: zl(min(x, LW / 2), y) - 0.022 - 0.08 * max(0, (-x - 1.0) / 1.1) ** 2 * max(0, (-y - 1.3) / 0.95) ** 1.6, 0.016, XL, w=0.35))      # second page

# ------------------------------------------------------------------ ink pad: a tin that stands in its own lid
TX, TY, TR, PAD = 2.98, -0.62, -5.0, 0.27; XT = at(TX, TY, TR); TWx, TWy = 1.50, 3.0
body.append(tray(TWx, TWy, 0.24, [(0.05, 0.0), (0.0, 0.03), (0.0, 0.115), (0.02, 0.135), (0.05, 0.135)], "tin", X=XT))
body.append(tray(TWx, TWy, 0.24, [(0.05, 0.13), (0.05, 0.25), (0.035, 0.262), (0.028, 0.285), (0.04, 0.31), (0.065, 0.318), (0.09, 0.305), (0.10, 0.28), (0.10, 0.2)], "steel", X=XT))
body.append(tray(TWx, TWy, 0.24, [(0.10, PAD - 0.05), (0.14, PAD - 0.012), (0.20, PAD - 0.003), (0.40, PAD)], "felt", X=XT, caps=True, hard=False))

# ------------------------------------------------------------------ the stamp, modelled around the centre of its rubber face, writing along x
SX, SY = 2.62, 1.02; st = []
st.append(tray(SX - .10, SY - .10, 0.10, [(0.03, 0.0), (0.0, 0.0), (0.0, 0.07)], "rubber")); st.append(tray(SX - .06, SY - .06, 0.10, [(0.0, 0.065), (0.0, 0.16)], "foam"))
block = [(0.03, 0.15), (0.0, 0.18), (0.0, 0.27), (0.02, 0.31), (0.062, 0.37), (0.075, 0.42), (0.062, 0.47), (0.02, 0.53), (0.006, 0.57), (0.012, 0.62), (0.04, 0.665), (0.09, 0.685)]
st.append(tray(SX, SY, 0.13, block, "wood", caps=True, w=1.5))
B0 = 0.68
st.append(lathe([(0.40, B0), (0.40, B0 + .035), (0.375, B0 + .06), (0.31, B0 + .065), (0.285, B0 + .09), (0.262, B0 + .30), (0.285, B0 + .32), (0.295, B0 + .35), (0.285, B0 + .38), (0.25, B0 + .395), (0.21, B0 + .40)], "brass", 48, w=1.3))
def turned(P, n):   # smooth curve through the key points (Catmull-Rom), n steps between two of them
    P = [np.array(p, float) for p in P]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; out += [tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)) for t in np.arange(n) / n]
    return out + [tuple(P[-2])]
hp = [(0.20, .39), (0.232, .402), (0.245, .425)] + turned([(0.247, .45), (0.232, .56), (0.222, .70), (0.234, .88), (0.278, 1.06), (0.352, 1.24), (0.440, 1.42), (0.518, 1.58), (0.552, 1.69)], 3) + [(0.540, 1.705)] + turned([(0.557, 1.72), (0.572, 1.85), (0.558, 2.0), (0.508, 2.14), (0.42, 2.265), (0.30, 2.355), (0.16, 2.408), (0.004, 2.425)], 2)
hp = [(q, B0 + z) for q, z in hp]
st.append(lathe(hp, "lacquer", 56, hard=False))
stamp = bl.join("stamp", st); REST = at(TX, TY, TR + 90, PAD); body = bl.join("cartas", [o for o in body if o])

# ------------------------------------------------------------------ atlas
bl.active(body, stamp); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.005, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
if not CLAY:
    stamp.matrix_world = Matrix.Translation((40, 0, 0)); bpy.context.view_layer.update()   # away: its shade must not stay on the pad
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.002)); ground = bpy.context.object
    bl.bake([body, stamp], os.path.join(D, "tex"), 1024, ao=0.9, ao_distance=0.9); bpy.data.objects.remove(ground)
else:
    m = bpy.data.materials.new("atlas"); m.use_nodes = True
    for o in (body, stamp): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
stamp.matrix_world = REST
for o in (body, stamp): o.data.uv_layers.remove(o.data.uv_layers["par"])

# ------------------------------------------------------------------ printed matter and ink mark: thin skins with their own canvas
def skin(name):
    m, t, b = bl.mat(name, "#ffffff"); im = bpy.data.images.new("dot_" + name, 4, 4); im.pack(); t.links.new(nodes(t, "TexImage", image=im).outputs[0], b.inputs["Base Color"]); M[name] = m
skin("print"); skin("mark"); PX = 1024
SL_, YT = 1024 / LW, 0.95            # letter: canvas px per unit, highest printed y
luv = lambda x, y: ((x + LW / 2) * SL_ / PX, 1 - (YT - y) * SL_ / PX)
p1 = sheet([[(x, y) for x in lx] for y in [y for y in ly if y < 0.9]], "print", lambda x, y: zl(x, y) + 0.004, X=XL, rim=False, uv=luv)
SE = 1024 / W; YE = (YT - LY0) * SL_ + 8        # strip of the uppermost approved envelope
p2 = sheet([[(x, y) for x in np.linspace(-W / 2 + .02, W / 2 - .02, 12)] for y in np.linspace(-H / 2 + .02, -H / 2 + 1.25, 8)], "print", lambda x, y: ztop(x, y) + 0.004, X=XB, rim=False, uv=lambda x, y: ((x + W / 2) * SE / PX, 1 - (YE + (-H / 2 + 1.28 - y) * SE) / PX))
prt = bl.join("print", [p1, p2])
MX, MY, MR = 0.70, -1.50, 5.0; MW, MH = SX - .10, SY - .10; XM = XL @ at(MX, MY, MR); inv = at(MX, MY, MR)
def zm(x, y): q = inv @ Vector((x, y, 0)); return zl(q.x, q.y) + 0.008
mark = sheet([[(x, y) for x in np.linspace(-MW / 2, MW / 2, 15)] for y in np.linspace(-MH / 2, MH / 2, 7)], "mark", zm, X=XM, rim=False, uv=lambda x, y: (x / MW + .5, y / MH + .5)); mark = bl.join("mark", [mark])
q = XM @ Vector((0, 0, zm(0, 0))); yaw = math.degrees(math.atan2(XM[1][0], XM[0][0]))
print("TS const REST = [%.3f, %.3f, %.3f, %.2f], MARK = [%.3f, %.3f, %.3f, %.2f]; YE %.1f SL %.2f SE %.2f" % (TX, PAD, -TY, TR + 90, q.x, q.z, -q.y, yaw, YE, SL_, SE)); print("TRIS by material", COUNT)
bl.export(os.path.join(D, "raw.glb"), [body, stamp, prt, mark])
