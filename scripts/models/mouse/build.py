"""Ergonomic mouse. The extra buttons are the subject: an orange thumb ribbon (key, steel thumb wheel, key) and an orange mode button behind the wheel.
form.py holds the surfaces and the panel cutter, paint.py the materials. Pack with: node models/lib/pack.mjs mouse --orm 640 --oq 60 --nq 76 --q 58"""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"), os.path.dirname(os.path.abspath(__file__))]
import bl, bpy, numpy as np, form as F
from form import AROUND, Part, at, height, length, line, panel, path, rail, ring, side, smooth, st, top, unit
CLAY = "--clay" in sys.argv; SIZE = 1024
bl.reset(); D = bl.HERE(__file__); B = Part(); SHELL, BODY, RUBBER, ORANGE, STEEL, CORE, FEET, MARK, INK, WEB = range(10)
lin = lambda a, b, n=60: np.linspace(a, b, n)
def S(s, t): return st(s, t)
def down(s0, s1, k0, k1, bow=0.0, n=40):
    """A cut that runs down (or up) the side from rail k0 to rail k1 while it slides from s0 to s1."""
    q = lin(0, 1, n); s = s0 + (s1 - s0) * q + bow * np.sin(np.pi * q); return S(s, [float(rail(a, k0 + (k1 - k0) * b)) for a, b in zip(s, q)])
def along(s0, s1, k): s = lin(s0, s1, max(8, int(abs(s1 - s0) * 240))); return S(s, rail(s, k))
def pill(cx, cy, hx, hy, r=None):
    r = min(hx, hy) if r is None else r; a = [(hx - r, hy - r, 0), (-hx + r, hy - r, 90), (-hx + r, -hy + r, 180), (hx - r, -hy + r, 270)]; return np.vstack([[(cx + x + r * np.cos(np.radians(d + q)), cy + y + r * np.sin(np.radians(d + q))) for q in np.linspace(0, 90, 12)] for x, y, d in a])

def glyph(txt, F_, c, h, flip, lift):
    """Pad-printed character: real geometry laid on the surface, so it stays sharp."""
    cu = bpy.data.curves.new("t", "FONT"); cu.body = txt; cu.size = h; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.resolution_u = 3
    o = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles(); q = np.array([v.co[:2] for v in me.vertices]); f = np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o)
    p = np.asarray(c) + q * [1, -1]; n = F.frame(F_, p)[2] * flip; B.add(F_(p) + n * lift(p)[:, None], n, p, f[:, ::-1], INK)

# ---- top: two button shells, the spine with the wheel, the palm ------------------------------------------------------
crease = lambda s0, s1: ring(lin(s0, s1, max(20, int(abs(s1 - s0) * 500))))[:, :2]
half = F.spline([-1.2, 0.2, 1.4, 2.5, 3.3], [0.20, 0.25, 0.31, 0.31, 0.27]); mid = F.spline([-1.2, 0.4, 1.9, 3.3], [-0.16, -0.03, 0.03, 0.05])
cut = lambda x: 0.36 - 0.115 * (np.asarray(x) - 0.1) ** 2  # shut line between the buttons and the palm
edge = lambda sg, y0, y1: np.stack([mid(lin(y0, y1))[:, 0] + sg * half(lin(y0, y1))[:, 0], lin(y0, y1)], 1)
def meet(f, lo, hi): q = np.linspace(lo, hi, 4000); return q[np.argmin(abs(f(ring(q))))]
sideof = lambda sg: (lambda c: c[:, 0] - mid(c[:, 1])[:, 0] - sg * half(c[:, 1])[:, 0])
nl, nr = meet(sideof(-1), 0.0, 0.04), meet(sideof(1), 0.955, 1.0); cl, cr = (meet(lambda c: c[:, 1] - cut(c[:, 0]), a, b) for a, b in ((0.12, 0.35), (0.7, 0.9)))
(xl, yl), (xr, yr) = ring(np.array([cl]))[0, :2], ring(np.array([cr]))[0, :2]; TIP = -0.95
def meety(sg): y = np.linspace(-0.4, 0.8, 2000); e = mid(y)[:, 0] + sg * half(y)[:, 0]; return y[np.argmin(abs(y - cut(e)))]
yel, yer = meety(-1), meety(1); el, er = (float(mid(np.array([y]))[0, 0] + g * half(np.array([y]))[0, 0]) for y, g in ((yel, -1), (yer, 1)))
across = lambda x0, x1: np.stack([lin(x0, x1), cut(lin(x0, x1))], 1)
near = lambda p: np.min(np.linalg.norm(np.asarray(p)[:, None] - crease(0, 1)[None], axis=2), axis=1)
soft = lambda p: 0.03 + 0.05 * (1 - smooth(0.0, 0.10, near(p)))  # the outer edge is rounder than the shut lines
panel(B, top, [path([crease(nl, cl), across(xl, el), edge(-1, yel, ring(np.array([nl]))[0, 1])], [0.24, 0.12, 0.24])], SHELL, r=soft)
panel(B, top, [path([crease(cr, nr), edge(1, ring(np.array([nr]))[0, 1], yer), across(er, xr)], [0.24, 0.12, 0.24])], SHELL, r=soft)
TR = float(half(np.array([TIP]))[0, 0])
tongue = np.stack([mid(np.full(60, TIP))[:, 0] + TR * np.cos(np.linspace(np.pi, 2 * np.pi, 60)), TIP + TR * np.sin(np.linspace(np.pi, 2 * np.pi, 60))], 1)
panel(B, top, [path([crease(cl, cr), across(xr, er), edge(1, yer, TIP), tongue[::-1], edge(-1, TIP, yel), across(el, xl)], [0.24, 0.12, 0.0, 0.0, 0.12, 0.24])], SHELL, r=soft)
WY = 1.95; WX = float(mid(np.array([WY]))[0, 0]); MY = 0.62; MX = float(mid(np.array([MY]))[0, 0])
slot = pill(WX, WY, 0.222, 0.64, 0.13); mode = pill(MX, MY, 0.125, 0.34)
panel(B, top, [path([crease(nr - 1, nl), edge(-1, ring(np.array([nl]))[0, 1], TIP), tongue, edge(1, TIP, ring(np.array([nr]))[0, 1])], [0.11, 0.0, 0.0, 0.11]), slot, mode], BODY, gap=0.03, r=lambda p: np.full(len(p), 0.028), depth=0.2, step=0.2)
panel(B, top, [pill(MX, MY, 0.112, 0.327)], ORANGE, gap=0.02, r=0.035, depth=0.2, step=0.09, edge=0.08, lift=lambda p: 0.075 - 0.05 * np.exp(-((p[..., 1] - MY) / 0.17) ** 2 - ((p[..., 0] - MX) / 0.12) ** 2), uv=1.3)

# ---- left: the thumb ribbon, the rubber rest under it ----------------------------------------------------------------
K1 = 1.0; a0, a1, a2, a3 = at(2.08), at(1.03), at(0.10), at(-1.17); LAST = 5.55; g0, g1 = at(1.80), at(-1.95)
lip = lambda s0, s1: along(s0, s1, LAST)
def key(name, s0, s1, l0, l1, fillet):
    lp = path([down(s0, s0 + l0, 0.03, K1), along(s0 + l0, s1 + l1, K1), down(s1 + l1, s1, K1, 0.03), along(s1, s0, 0.03)], fillet); c = lp.mean(0); ext = np.ptp(lp, axis=0) / 2
    dish = lambda p: 0.10 - 0.05 * np.exp(-(((p[..., 0] - c[0]) / (ext[0] * 0.75)) ** 2 + ((p[..., 1] - c[1]) / (ext[1] * 0.62)) ** 2) ** 2)
    panel(B, side, [lp], ORANGE, gap=0.045, r=0.045, depth=0.26, step=0.16, edge=0.12, flip=-1, lift=dish, uv=1.25); glyph(name, side, c + ext * [0.62, 0.42], 0.25, -1, lambda p: dish(p) + 0.006)
sl = 0.006; key("5", a0, a1, -sl * 0.3, sl, [0.30, 0.21, 0.21, 0.26]); key("4", a2, a3, -sl, sl * 2.2, 0.21)
am = (a1 + a2) / 2; bay = path([down(a1, a1 + sl, 0.03, K1), along(a1 + sl, a2 - sl, K1), down(a2 - sl, a2, K1, 0.03), along(a2, a1, 0.03)], 0.18); c0 = np.array([am * AROUND, float(rail(am, 0.51) * length(am))])
mg = 0.118 / AROUND; kt, kb = 0.215, 0.80  # the opening runs parallel to the frame: even walls all round
hole = path([down(a1 + mg, a1 + mg + sl * (kb - kt), kt, kb), along(a1 + mg + sl * (kb - kt), a2 - mg - sl * (kb - kt), kb), down(a2 - mg - sl * (kb - kt), a2 - mg, kb, kt), along(a2 - mg, a1 + mg, kt)], 0.09)
panel(B, side, [bay, hole], BODY, gap=0.055, r=0.035, depth=0.27, step=0.2, edge=0.12, flip=-1, lift=lambda p: np.full(p.shape[:-1], 0.045))
panel(B, side, [path([down(g0, g0 + 0.030, K1, LAST, 0.006), lip(g0 + 0.030, g1 - 0.012), down(g1 - 0.012, g1, LAST, K1, -0.004), along(g1, g0, K1)], [0.25, 0.3, 0.3, 0.3])], RUBBER, r=0.06, step=0.16, edge=0.17, flip=-1, extra=[S(q, rail(q, k)) for k, o in ((4.15, 0), (4.65, .5), (5.1, 0)) for q in [g0 + 0.024 + (np.arange(23) + o) * (g1 - g0 - 0.036) / 23]])
# ---- the skirts around the nose and the tail, a rubber pad on the right ---------------------------------------------
r0, r1 = at(-1.75, True), at(1.75, True)
crest = lambda s0, s1: along(s0, s1, 0.03)
panel(B, side, [path([down(r1 - 1, r1 - 1 - 0.012, 0.03, LAST), lip(r1 - 1 - 0.012, g0 + 0.030), down(g0 + 0.030, g0, LAST, K1, 0.006), along(g0, a0 - sl * 0.3, K1), down(a0 - sl * 0.3, a0, K1, 0.03), crest(a0, r1 - 1)], [0.12, 0.14, 0.25, 0.2, 0.3, 0.12])], BODY, r=0.05, step=0.24, edge=0.14, flip=-1, extra=[S(q, rail(q, k)) for k, o in ((0.9, 0), (2.1, .5), (3.4, 0), (4.7, .5)) for q in [r1 - 1 + 0.02 + (np.arange(23) + o) * (at(2.75) - r1 + 0.98) / 23]] + [S(q, rail(q, k)) for k, o in ((0.7, 0), (1.5, .5), (2.3, 0), (3.1, .5), (3.9, 0), (4.7, .5)) for q in [at(2.75) + (np.arange(10) + o) * (g0 + 0.03 - at(2.75)) / 10]])
panel(B, side, [path([down(a3, a3 + sl * 2.2, 0.03, K1), along(a3 + sl * 2.2, g1, K1), down(g1, g1 - 0.012, K1, LAST, -0.004), lip(g1 - 0.012, r0 + 0.02), down(r0 + 0.02, r0, LAST, 0.03), crest(r0, a3)], [0.2, 0.3, 0.14, 0.12, 0.12, 0.24])], BODY, r=0.05, step=0.24, edge=0.19, flip=-1)
panel(B, side, [path([down(r0, r0 + 0.02, 0.03, LAST), lip(r0 + 0.02, r1 - 0.012), down(r1 - 0.012, r1, LAST, 0.03), crest(r1, r0)], [0.12, 0.12, 0.1, 0.1])], RUBBER, r=0.04, step=0.26, edge=0.2, flip=-1)

# ---- the dark core that shows through the shut lines, the glide feet, three profile marks ---------------------------
def core():
    s = np.linspace(0, 1, 40, endpoint=False); n = len(s); deep = 0.125; rows = []; q = ring(s)[:, :2]; c = np.array([0.1, 0.0])
    for t in (0.18, 0.36, 0.55, 0.78, 0.97): p = S(s, np.full(n, t)); rows.append(side(p) + F.frame(side, p)[2] * (deep + 0.10 * smooth(0.0, 0.5, ring(s)[:, 2:3])))
    p = c + (q - c) * 0.955; rows.insert(0, top(p) - [0, 0, 0.13])
    V = np.vstack(rows + [[[c[0], c[1], 0.07]]]); V[5 * n:6 * n, 2] = 0.07; f = []; i = np.arange(n); j = (i + 1) % n
    for k in range(5): a, b = k * n, (k + 1) * n; f += [np.stack([a + i, b + i, b + j], 1), np.stack([a + i, b + j, a + j], 1)]
    f += [np.stack([np.full(n, 6 * n), 5 * n + j, 5 * n + i], 1)]; f = np.vstack(f); N = np.zeros_like(V); fn = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]])
    for k in range(3): np.add.at(N, f[:, k], fn)
    ang = np.arctan2(V[:, 1], V[:, 0]); rad = np.concatenate([np.full(n, r) for r in (0.955, 1.05, 1.15, 1.25, 1.35, 1.45)] + [[1.6]]); a = np.concatenate([s] * 6 + [[0]]) * 2 * np.pi; B.add(V, N, np.stack([rad * np.cos(a), rad * np.sin(a)], 1) * 0.35, f, CORE)
    # its lid, with a deep well for the wheel: the walls are the folded edge of the hole
    well = pill(WX, WY, 0.235, 0.655, 0.13); sunk = lambda p: top(p) - [0, 0, 0.13]; pit = lambda p: np.where(np.hypot(p[:, 0] - WX, p[:, 1] - WY) < 0.75, 0.78, 0.05)
    panel(B, sunk, [p[::1], well], CORE, gap=0.0, r=0.01, depth=pit, step=0.6, edge=0.3, uv=0.3)
    z = float(height(WX, WY)) - 0.86; q = F.thin(well, 0.4, 30) * 1.0; n = len(q); i = np.arange(n); B.add(np.vstack([np.c_[WX + (q[:, 0] - WX) * 1.2, WY + (q[:, 1] - WY) * 1.35, np.full(n, z)], [[WX, WY, z]]]), np.tile([0, 0, 1.0], (n + 1, 1)), np.vstack([q, [[WX, WY]]]) * 0.2, np.stack([np.full(n, n), i, (i + 1) % n], 1), CORE)
core()
def slab(loop, z0, z1, m, uv=0.4):
    n = len(loop); c = loop.mean(0); V = np.vstack([np.c_[loop, np.full(n, z1)], np.c_[loop, np.full(n, z0)], [[*c, z1], [*c, z0]]]); i = np.arange(n); j = (i + 1) % n; o = np.c_[unit(loop - c), np.zeros(n)]
    B.add(V, np.vstack([o, o, [[0, 0, 1], [0, 0, -1]]]), np.vstack([loop, c + (loop - c) * 1.1, c, c]) * uv, np.vstack([np.stack([i, n + i, n + j], 1), np.stack([i, n + j, j], 1), np.stack([np.full(n, 2 * n), i, j], 1), np.stack([np.full(n, 2 * n + 1), n + j, n + i], 1)]), m)
slab(F.thin(pill(0.1, 2.45, 0.62, 0.22), 0.3, 24), 0.0, 0.075, FEET); slab(F.thin(pill(-0.15, -2.2, 0.85, 0.25), 0.3, 24), 0.0, 0.075, FEET)
for k in range(3):
    y = 0.02 - k * 0.19; x = float(mid(np.array([y]))[0, 0]); q = F.thin(pill(x, y, 0.032, 0.032), 0.1, 40); n = len(q); V = top(np.vstack([q, [[x, y]]])) + [0, 0, 0.004]; i = np.arange(n); B.add(V, np.tile(F.frame(top, np.array([[x, y]]))[2], (n + 1, 1)), np.vstack([q, [[x, y]]]) * 1.5, np.stack([np.full(n, n), i, (i + 1) % n], 1), ORANGE if k == 0 else MARK)

# ---- wheels ---------------------------------------------------------------------------------------------------------
def wheel(R, W, teeth, M=np.eye(3), at=(0, 0, 0), part=None, groove=True, sunk=None):
    """Knurled steel tyre on a dark hub, axle on x. Every tooth: valley, flank, crown, flank. `sunk`: leave out what lies deeper than this below the axle (nobody sees it)."""
    h = W / 2; d = 0.05; M = np.asarray(M, float); pt = 2 * np.pi / teeth; 
    def put(V, N, U, f, m, e):
        if sunk is not None:
            f = f[V[f][..., 2].max(1) > -sunk]
            if not len(f): return
            k, g = np.unique(f, return_inverse=True); V, N, U, e, f = V[k], N[k], U[k], e[k], g.reshape(-1, 3)
        part.add(V @ M.T + at, N @ M.T, U, f, m, U, e)
    prof = [(-h, R - 0.055, -1, .3, 0), (-h + 0.05, R, -.35, 1, 1)] + ([(-0.04, R, 0.15, 1, 1), (-0.022, R - 0.05, .3, .8, 0), (0.022, R - 0.05, -.3, .8, 0), (0.04, R, -.15, 1, 1)] if groove else []) + [(h - 0.05, R, .35, 1, 1), (h, R - 0.055, 1, .3, 0)]
    an = np.concatenate([(k + np.array([0.0, 0.17, 0.5, 0.67])) * pt for k in range(teeth)] + [[2 * np.pi]]); hi = np.r_[np.tile([0, 1, 1, 0], teeth), 0]; sg = np.r_[np.tile([-1, -.5, .5, 1], teeth), -1.0]; n = len(an) - 1; V, N, U, E = [], [], [], []; L = 0
    for i, (x, r, nx, nr, g) in enumerate(prof):
        rr = r - d * g * (1 - hi); m = an + sg * g * 1.0; L += 0 if i == 0 else np.hypot(x - prof[i - 1][0], r - prof[i - 1][1]); V.append(np.stack([np.full(n + 1, x), rr * np.cos(an), rr * np.sin(an)], 1)); N.append(np.stack([np.full(n + 1, nx), nr * np.cos(m), nr * np.sin(m)], 1)); U.append(np.stack([an * R, np.full(n + 1, L)], 1)); E.append(g * hi + (1 - g) * 0.35)
    i = np.arange(n); f = np.vstack([q for k in range(len(prof) - 1) for a, b in [(k * (n + 1), (k + 1) * (n + 1))] for q in (np.stack([a + i, b + i + 1, b + i], 1), np.stack([a + i, a + i + 1, b + i + 1], 1))]); put(np.vstack(V), np.vstack(N), np.vstack(U), f, STEEL, np.concatenate(E))
    # both faces: steel lip, dark dished web, spokes, steel boss with a dimple on the axle
    m = 32 if groove else 24; c = np.linspace(0, 2 * np.pi, m, endpoint=False); i = np.arange(m); j = (i + 1) % m; lip_, boss = R - 0.12, R * 0.56
    for sx in (-1, 1):
        circ = lambda x, r: np.stack([np.full(m, x * sx), r * np.cos(c), r * np.sin(c)], 1); flat = lambda r: np.stack([r * np.cos(c), r * np.sin(c)], 1) * 0.8
        def disc(rows, mat, tip=None):
            V = np.vstack([circ(x, r) for x, r, _, _ in rows] + ([[[tip * sx, 0, 0]]] if tip is not None else [])); N = np.vstack([circ(a, b) for _, _, a, b in rows] + ([[[sx, 0, 0]]] if tip is not None else [])); U = np.vstack([flat(r) for _, r, _, _ in rows] + ([[[0, 0]]] if tip is not None else []))
            f = [q for k in range(len(rows) - 1) for q in (np.stack([k * m + i, k * m + j, k * m + m + j], 1), np.stack([k * m + i, k * m + m + j, k * m + m + i], 1))] + ([np.stack([(len(rows) - 1) * m + i, (len(rows) - 1) * m + j, np.full(m, len(rows) * m)], 1)] if tip is not None else [])
            f = np.vstack(f); put(V, N, U, f if sx > 0 else f[:, ::-1], mat, np.full(len(V), 1.0))
        disc([(h, R - 0.054, 1, .1), (h, R - 0.10, 1, 0), (h - 0.012, lip_, .7, -.7)], STEEL); disc([(h - 0.012, lip_, .2, -1), (h - 0.075, lip_ - 0.01, .8, -.5), (h - 0.075, boss, 1, 0)], WEB); disc([(h - 0.075, boss, .1, 1), (h - 0.012, boss, .5, .9), (h, boss - 0.02, 1, .1), (h, 0.09, 1, 0)], STEEL, h - 0.04)
        if not groove: continue
        VV, NN, UU, FF = [], [], [], []
        for k in range(9):
            t = k * 2 * np.pi / 9; e, g = np.array([0, np.cos(t), np.sin(t)]), np.array([0, -np.sin(t), np.cos(t)]); X = np.array([sx, 0, 0.0]); wi = 0.026; hi_, lo_ = h - 0.022, h - 0.08
            V = [X * x + e * r + g * y for x, y in ((lo_, -wi - .012), (hi_, -wi), (hi_, wi), (lo_, wi + .012)) for r in (boss - 0.01, lip_ + 0.005)]; N = [n for n in (X * .3 - g, X - g * .35, X + g * .35, X * .3 + g) for _ in (0, 1)]; q = np.array([[a, a + 1, a + 3] for a in (0, 2, 4)] + [[a, a + 3, a + 2] for a in (0, 2, 4)]); V = np.array(V); fn = np.cross(V[q[:, 1]] - V[q[:, 0]], V[q[:, 2]] - V[q[:, 0]]); bad = (fn * np.array(N)[q].sum(1)).sum(1) < 0; q[bad] = q[bad][:, ::-1]
            FF.append(q + 8 * k); VV.append(V); NN.append(np.array(N)); UU.append(np.array([[y * 1.5, r] for y in (-.05, -.03, .03, .05) for r in (0, lip_ - boss)]))
        put(np.vstack(VV), np.vstack(NN), np.vstack(UU), np.vstack(FF), STEEL, np.full(72, 1.0))
W = Part(); wheel(0.57, 0.33, 32, part=W); AXLE = (WX, WY, float(height(WX, WY)) - 0.235)
u, v, n = F.frame(side, c0[None]); out = -n[0]; ax = unit(v[0]); fw = np.cross(out, ax); wheel(0.37, 0.355, 22, np.stack([ax, fw, out], 1), side(c0[None])[0] - out * 0.155, B, False, 0.12)

# ---- materials ------------------------------------------------------------------------------------------------------
exec(open(os.path.join(D, "paint.py")).read()); MATS = materials()
def calm(path):
    """The occlusion comes out grainy and grain weighs a lot: average it over 5 x 5 texels, inside the islands only."""
    i = bpy.data.images.load(path); i.colorspace_settings.name = "Non-Color"; a = np.empty(SIZE * SIZE * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4); r = a[..., 0]; ok = a[..., 1] > 0.05; s = w = 0
    for dx in range(-2, 3):
        for dy in range(-2, 3): q = np.roll(r, (dy, dx), (0, 1)); m = np.roll(ok, (dy, dx), (0, 1)) & (abs(q - r) < 0.12); s = s + q * m; w = w + m
    a[..., 0] = np.where(ok, s / np.maximum(w, 1), 0.7); a[..., 1] = np.where(ok, a[..., 1], 0.5); i.pixels.foreach_set(a.ravel()); i.filepath_raw = path; i.file_format = "PNG"; i.save()
def make(name, P):
    V, N, U, Q, E, f = np.vstack(P.v), np.vstack(P.n), np.vstack(P.uv), np.vstack(P.p), np.concatenate(P.edge), np.vstack(P.f); o = bl.obj(name, V.tolist(), f.tolist()); me = o.data
    for m in MATS: me.materials.append(m)
    me.polygons.foreach_set("material_index", P.m); me.polygons.foreach_set("use_smooth", [True] * len(f)); lv = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", lv)
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", (U[lv] * 0.05).ravel()); at_ = me.attributes.new("panel", "FLOAT_VECTOR", "POINT"); at_.data.foreach_set("vector", np.c_[Q, E].ravel()); me.normals_split_custom_set_from_vertices(N.tolist()); return o
def islands(objs, parts):
    """Spread the islands before packing: each one already is a flat, evenly scaled piece."""
    k = 0
    for o, P in zip(objs, parts):
        uv = o.data.uv_layers["UVMap"].data; a = np.empty(len(uv) * 2); uv.foreach_get("uv", a); a = a.reshape(-1, 2); lv = np.empty(len(o.data.loops), int); o.data.loops.foreach_get("vertex_index", lv); s = 0
        for q in P.v: i = (lv >= s) & (lv < s + len(q)); a[i] -= a[i].min(0); a[i] += [k * 1.5, 0]; k += 1; s += len(q)
        uv.foreach_set("uv", a.ravel())
    bl.active(*objs); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, rotate_method="ANY", scale=True, margin_method="FRACTION", margin=0.012, merge_overlap=True, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
body = make("body", B); w = make("wheel", W); print("TRIS", bl.tris(body), bl.tris(w)); a = np.vstack(B.v); print("BOX", a.min(0).round(3), a.max(0).round(3))
if not CLAY: islands([body, w], [B, W]); w.location = (9, 0, 5); bl.bake([body, w], os.path.join(D, "tex"), SIZE, ao=0.9, ao_distance=1.1); calm(os.path.join(D, "tex", "orm.png"))
MID = 0.217; body.location = (MID, 0, 0); w.location = (AXLE[0] + MID, *AXLE[1:])  # the ledge makes it lopsided: centre it on the table
for o in (body, w): o.data.attributes.remove(o.data.attributes["panel"])
bl.export(os.path.join(D, "raw.glb"), [body, w])
