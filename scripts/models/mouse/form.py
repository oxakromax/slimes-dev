"""The shape of the mouse as two smooth surfaces, and the tool that cuts moulded panels out of them.

TOP  (x, y)  a height field: palm hump, finger grooves, a slight lean to the right.
SIDE (a, b)  a skirt that hangs from the outline of the top (the crease) down to the base; on the left it opens into the thumb deck and its ledge.
panel() trims a region of a surface, leaves half of the shut line on each side, rounds the edge and folds it inwards. Normals come from the surface itself, so few triangles look smooth."""
import numpy as np
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector

def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smooth(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def spline(xs, ys, loop=False):
    """Cubic spline through the points (natural, or closed when `loop`: then ys[0] repeats at xs[-1])."""
    x = np.asarray(xs, float); y = np.asarray(ys, float); y = y.reshape(len(y), -1); n = len(x); h = np.diff(x); A = np.zeros((n, n)); B = np.zeros((n, y.shape[1])); d = np.diff(y, axis=0) / h[:, None]
    for i in range(1, n - 1): A[i, i - 1], A[i, i], A[i, i + 1] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]; B[i] = 6 * (d[i] - d[i - 1])
    if loop: A[0, 0] = 1; A[0, -1] = -1; A[-1, 0], A[-1, 1], A[-1, -2], A[-1, -1] = 2 * h[0], h[0], h[-1], 2 * h[-1]; B[-1] = 6 * (d[0] - d[-1])
    else: A[0, 0] = A[-1, -1] = 1
    M = np.linalg.solve(A, B)
    def f(q):
        q = np.asarray(q, float); q = np.mod(q - x[0], x[-1] - x[0]) + x[0] if loop else q; i = np.clip(np.searchsorted(x, q) - 1, 0, n - 2); u = (x[i + 1] - q)[..., None]; v = (q - x[i])[..., None]; H = h[i][..., None]
        return (M[i] * u ** 3 + M[i + 1] * v ** 3) / (6 * H) + (y[i] / H - M[i] * H / 6) * u + (y[i + 1] / H - M[i + 1] * H / 6) * v
    return f

# ---- top ------------------------------------------------------------------------------------------------------------
RIDGE = spline([-3.3, -2.6, -1.9, -1.0, 0, 1.0, 2.0, 2.7, 3.3], [0.78, 1.50, 1.95, 2.19, 2.13, 1.80, 1.37, 1.09, 0.84])
def height(x, y):
    z = RIDGE(y)[..., 0]; lean = 1 - smooth(-0.6, 2.2, y); u = x + 0.42 * lean * smooth(-3.3, -1.5, y); right = np.maximum(u, 0); left = np.minimum(u, 0)
    z = z - (0.13 + 0.075 * lean) * right ** 2 - (0.13 + 0.05 * lean) * left ** 2
    front = smooth(0.1, 1.7, y)  # two shallow grooves where the fingers lie
    return z - front * 0.075 * (np.exp(-((x + 0.72) / 0.30) ** 2) + np.exp(-((x - 0.78) / 0.32) ** 2))
def top(p): p = np.asarray(p, float); return np.stack([p[..., 0], p[..., 1], height(p[..., 0], p[..., 1])], -1)

# ---- side -----------------------------------------------------------------------------------------------------------
# outline of the top, counter-clockwise from the nose: x, y, how much thumb deck, how much ledge
RING = np.array([(0.05, 3.20, 0, 0), (-0.76, 3.00, 0, 0), (-1.15, 2.50, .42, .10), (-1.11, 1.65, .88, .45), (-1.02, 0.65, 1, .85), (-1.00, -0.35, 1, 1), (-1.08, -1.35, .85, .92), (-1.10, -2.15, .35, .42), (-0.72, -2.82, 0, .04),
    (0.12, -3.08, 0, 0), (1.00, -2.80, 0, 0), (1.50, -2.10, 0, 0), (1.62, -1.10, 0, 0), (1.52, 0.10, 0, 0), (1.38, 1.20, 0, 0), (1.35, 2.20, 0, 0), (0.96, 2.99, 0, 0)])
_c = np.vstack([RING, RING[:1]]); _s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_c[:, :2], axis=0), axis=1))]; _s /= _s[-1]; ring = spline(_s, _c, loop=True)
_q = np.linspace(0, 1, 2001); AROUND = np.linalg.norm(np.diff(ring(_q)[:, :2], axis=0), axis=1).sum()
def _rails(s):
    s = np.asarray(s, float); c = ring(s); e = 1e-4; t = unit(ring(s + e)[..., :2] - ring(s - e)[..., :2]); out = np.stack([t[..., 1], -t[..., 0]], -1); x, y = c[..., 0], c[..., 1]; z = height(x, y); w = np.clip(c[..., 2], 0, 1); l = np.clip(c[..., 3], 0, 1); g = w * 0.6 + l * 0.4
    plain = [(0 * z, z), (.06 + 0 * z, z * .82 + .01), (.10 + 0 * z, z * .64 + .02), (.10 + 0 * z, z * .47 + .03), (.07 + 0 * z, z * .31 + .04), (.01 + 0 * z, z * .15 + .07), (-.09 + 0 * z, .06 + 0 * z)]
    thumb = [(0 * z, z), (.56 + 0 * z, z * .73), (.70 + 0 * z, z * .50), (.80 + 0 * z, z * .32), (1.04 + 0 * z, z * .205), (1.13 + 0 * z, z * .125), (1.00 + 0 * z, .06 + 0 * z)]
    mix = [w, w, g, l, l, l, l]; r = []
    for (d0, z0), (d1, z1), m in zip(plain, thumb, mix): d = d0 + (d1 - d0) * m; r.append(np.stack([x + out[..., 0] * d, y + out[..., 1] * d, z0 + (z1 - z0) * m], -1))
    return np.stack(r, -2)
_N = 1200; _R = _rails(np.arange(_N) / _N)  # table of the rails: seven points down the side at each step around
_T = np.linspace(0, 1, 7); _I = np.stack([spline(_T, np.eye(7)[k])(np.linspace(0, 1, 401))[:, 0] for k in range(7)], -1)
_M = 240; _P = np.einsum("tk,skx->stx", _I, _R); _D = np.concatenate([np.zeros((_N, 1)), np.cumsum(np.linalg.norm(np.diff(_P, axis=1), axis=2), axis=1)], 1); _L = _D[:, -1]; _K = np.stack([np.interp(k / 6 * 400, np.arange(401), d) for d in _D for k in range(7)]).reshape(_N, 7) / _L[:, None]
_G = np.stack([np.stack([np.interp(np.linspace(0, l, _M + 1), d, p[:, k]) for k in range(3)], -1) for l, d, p in zip(_L, _D, _P)])  # evenly spaced down the side
def _w(f): f2, f3 = f * f, f * f * f; return [(-f3 + 2 * f2 - f) / 2, (3 * f3 - 5 * f2 + 2) / 2, (-3 * f3 + 4 * f2 + f) / 2, (f3 - f2) / 2]
def _loop(tab, s): i = np.asarray(s, float) * _N; j = np.floor(i).astype(int); return sum(tab[(j - 1 + k) % _N] * w.reshape(w.shape + (1,) * (tab.ndim - 1)) for k, w in enumerate(_w(i - j)))
def length(s): return _loop(_L, s)
def rail(s, k):
    """How far down the side (0..1) rail k runs; fractions of k are fine."""
    r = _loop(_K, s); j = int(min(k, 5.999)); return r[..., j] * (1 - k + j) + r[..., j + 1] * (k - j)
def side(p):
    p = np.asarray(p, float); s = p[..., 0] / AROUND; t = p[..., 1] / length(s) * _M; i = s * _N; j = np.floor(i).astype(int); m = np.clip(np.floor(t).astype(int), 0, _M - 1); ws, wt = _w(i - j), _w(np.clip(t - m, -3, 3)); out = 0
    for a in range(4):
        for b in range(4): out = out + _G[(j - 1 + a) % _N, np.clip(m - 1 + b, 0, _M)] * (ws[a] * wt[b])[..., None]
    return out
def st(s, t): s = np.asarray(s, float); return np.stack([s * AROUND, np.asarray(t, float) * length(s)], -1)
def at(y, right=False):
    """Position around the outline (0..1) where the crease crosses `y` on that side."""
    lo, hi = (0.5, 0.97) if right else (0.035, 0.47); q = np.linspace(lo, hi, 3000); v = ring(q)[:, 1]; i = np.argmin(abs(v - y)); return q[i]

# ---- panels ---------------------------------------------------------------------------------------------------------
def line(*pts, n=40):
    pts = np.asarray(pts, float); return np.vstack([np.linspace(a, b, n, endpoint=False) for a, b in zip(pts[:-1], pts[1:])] + [pts[-1:]])
def path(segs, fillet=0.12):
    """Join open polylines into a loop and round every corner between them. `fillet`: one value, or one per corner (corner i = end of segment i)."""
    n = len(segs); fl = [fillet] * n if np.isscalar(fillet) else fillet
    def cut(s, d, end):
        s = s[::-1] if end else s; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))]; d = min(d, L[-1] * 0.49); p = np.array([np.interp(d, L, s[:, k]) for k in (0, 1)]); r = np.vstack([p, s[L > d + 1e-6]]); return r[::-1] if end else r
    segs = [cut(cut(np.asarray(s, float), fl[i - 1], False), fl[i], True) for i, s in enumerate(segs)]; out = []
    for i, s in enumerate(segs):
        nx = segs[(i + 1) % n]; a, b = s[-1], nx[0]; da = s[-1] - s[-2]; db = nx[0] - nx[1]; M = np.stack([da, -db], 1); out.append(s)
        if abs(np.linalg.det(M)) > 1e-12: c = a + da * np.linalg.solve(M, b - a)[0]; t = np.linspace(0, 1, 14)[1:-1, None]; w = 0.8; out.append(((1 - t) ** 2 * a + 2 * w * t * (1 - t) * c + t ** 2 * b) / ((1 - t) ** 2 + 2 * w * t * (1 - t) + t ** 2))
    return np.vstack(out)
def thin(p, step, turn=13):
    """Few points on straights, more on bends."""
    p = p[np.r_[True, np.linalg.norm(np.diff(p, axis=0), axis=1) > 1e-5]]; p = p[:-1] if np.linalg.norm(p[0] - p[-1]) < 1e-5 else p; d = np.roll(p, -1, 0) - p; a = np.arctan2(d[:, 1], d[:, 0]); da = abs((np.diff(a, append=a[:1]) + np.pi) % (2 * np.pi) - np.pi); L = np.linalg.norm(d, axis=1); c = np.cumsum(L / step + np.degrees(da) / turn); n = max(8, int(np.ceil(c[-1])))
    i = np.unique(np.searchsorted(c, np.arange(n) * c[-1] / n)); return p[i]
def area(p): x, y = p.T; return 0.5 * np.sum(x * np.roll(y, -1) - y * np.roll(x, -1))
def inside(q, loop):
    x, y = loop.T; x2, y2 = np.roll(x, -1), np.roll(y, -1); r = np.zeros(len(q), bool)
    for a, b, c, d in zip(x, y, x2, y2):
        if b != d: r ^= ((b > q[:, 1]) != (d > q[:, 1])) & (q[:, 0] < (c - a) * (q[:, 1] - b) / (d - b) + a)
    return r
def frame(F, p, e=1e-3):
    u = (F(p + [e, 0]) - F(p - [e, 0])) / (2 * e); v = (F(p + [0, e]) - F(p - [0, e])) / (2 * e); return u, v, unit(np.cross(u, v))

class Part:
    """Loose geometry gathered by hand: positions, normals, uv islands, material per face, panel coordinates for the shaders."""
    def __init__(s): s.v, s.n, s.uv, s.p, s.edge, s.f, s.m, s.count = [], [], [], [], [], [], [], 0
    def add(s, v, n, uv, f, m, p=None, edge=None):
        k = s.count; s.v.append(np.asarray(v, float)); s.n.append(unit(np.asarray(n, float))); s.uv.append(np.asarray(uv, float)); s.p.append(np.asarray(uv if p is None else p, float)); s.edge.append(np.zeros(len(v)) if edge is None else np.asarray(edge, float)); f = np.asarray(f, int); s.f.append(f + k); s.m += [m] * len(f); s.count += len(v)

def panel(part, F, loops, m, gap=0.045, r=0.03, depth=0.13, step=0.22, edge=0.16, flip=1, lift=None, uv=1.0, extra=()):
    """`loops[0]` is the outline, the rest are holes, all in surface coordinates. `r`: edge radius, number or function(points). `lift(p)`: height over the surface.
    `flip`: -1 when u x v points into the body."""
    base = F; at0 = len(part.v)
    def S(p):
        q = base(p)
        if lift is None: return q
        return q + frame(base, p)[2] * flip * np.asarray(lift(p))[..., None]
    rows = []; inner = []; off = 0; V, N, U, P, E, faces = [], [], [], [], [], []
    for k, lp in enumerate(loops):
        lp = thin(np.asarray(lp, float), edge); lp = lp if (area(lp) > 0) == (k == 0) else lp[::-1]; tp = np.roll(lp, -1, 0) - np.roll(lp, 1, 0); u, v, n = frame(S, lp); t3 = u * tp[:, :1] + v * tp[:, 1:]; i3 = unit(np.cross(n, t3))
        a, b, c = (u * u).sum(1), (u * v).sum(1), (v * v).sum(1); x, y = (u * i3).sum(1), (v * i3).sum(1); det = a * c - b * b; dp = np.stack([(c * x - b * y) / det, (a * y - b * x) / det], 1); rr = (r(lp) if callable(r) else np.full(len(lp), r))[:, None]
        n = n * flip; q0 = lp + dp * gap / 2; qr = q0 + dp * rr
        for _ in range(6):  # a tight corner can fold the inner ring over itself: pull the folded points together
            j = np.arange(len(lp)); j2 = np.roll(j, -1); back = ((qr[j2] - qr[j]) * (lp[j2] - lp[j])).sum(1) < 0.15 * ((lp[j2] - lp[j]) ** 2).sum(1)
            for i in np.where(back)[0]: qr[i] = qr[j2[i]] = (qr[i] + qr[j2[i]]) / 2
        ln = lambda q: frame(S, q)[2] * flip; o = -i3; e0 = S(q0); L = len(lp)
        ring_v = [S(qr), S(q0 + dp * rr * 0.293) - n * rr * 0.293, e0 - n * rr, e0 - n * (depth(lp)[:, None] if callable(depth) else depth)]; ring_n = [ln(qr), n + o, o, o]; d2 = unit(dp); ring_u = [qr, qr - d2 * rr * 0.8, qr - d2 * rr * 1.6, qr - d2 * (rr * 1.6 + 0.05)]
        V += ring_v; N += ring_n; U += ring_u; P += [qr] * 4; E += [np.full(L, 0.06)] + [np.zeros(L)] * 3
        for j in range(3): i = np.arange(L); i2 = (i + 1) % L; A, B = off + j * L, off + (j + 1) * L; faces += [np.stack([A + i, B + i, B + i2], 1), np.stack([A + i, B + i2, A + i2], 1)]
        inner.append((qr, off)); off += 4 * L
    lo, hi = inner[0][0].min(0), inner[0][0].max(0); h = step * 0.866; ys = np.arange(lo[1] + h / 2, hi[1], h); g = np.array([(x, y) for j, y in enumerate(ys) for x in np.arange(lo[0] + (j % 2) * step / 2, hi[0], step)]).reshape(-1, 2)
    def dist(q):
        d = np.full(len(q), 1e9)
        for lp, _ in inner: a, b = lp, np.roll(lp, -1, 0); ab = b - a; t = np.clip(((q[:, None] - a) * ab).sum(2) / np.maximum((ab * ab).sum(1), 1e-12), 0, 1); d = np.minimum(d, np.linalg.norm(q[:, None] - a - ab * t[..., None], axis=2).min(1))
        return d
    def solid(q):
        ok = inside(q, inner[0][0])
        for lp, _ in inner[1:]: ok &= ~inside(q, lp)
        return ok
    if len(g): g = g[solid(g)]
    if len(g): dg = dist(g); g = g[dg > step * 0.42]
    for q in extra:  # rows of points where the surface bends hard
        q = np.asarray(q, float); q = q[solid(q)]; q = q[dist(q) > 0.05]
        if len(q): g = np.vstack([g[np.linalg.norm(g[:, None] - q[None], axis=2).min(1) > 0.085], q])
    pts = np.vstack([lp for lp, _ in inner] + [g]); ids = np.concatenate([np.arange(len(lp)) + o for lp, o in inner] + [np.arange(len(g)) + off]).astype(int); edges = []; k = 0
    for lp, _ in inner: L = len(lp); edges += [(k + i, k + (i + 1) % L) for i in range(L)]; k += L
    vo, _, fo, orig, _, _ = delaunay_2d_cdt([Vector(q) for q in pts], edges, [], 0, 1e-7, True); f = np.array(fo, int); c = np.array([tuple(q) for q in vo]); f = f[solid(c[f].mean(1))]; back = np.array([ids[o[0]] if o else -1 for o in orig]); f = back[f]; f = f[(f >= 0).all(1)]
    if len(g): V.append(S(g)); N.append(frame(S, g)[2] * flip); U.append(g); P.append(g); E.append(dist(g))
    V, N, U = np.vstack(V), np.vstack(N), np.vstack(U); f = np.vstack([f] + [q for q in faces])
    fn = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); bad = (fn * N[f].sum(1)).sum(1) < 0; f[bad] = f[bad][:, ::-1]
    part.add(V, N, U * uv, f, m, np.vstack(P), np.concatenate(E))
