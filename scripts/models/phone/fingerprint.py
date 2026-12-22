"""Draws the fingerprint of the screen: python3 fingerprint.py [seed [seed_far]] rewrites RIDGES (near) and FAR (few thick ridges, for small sizes)
in src/desk/models/phone.ts and shots/fingerprint.png. --look only draws. Orientation field of a double-loop whorl (two cores, two deltas), bent along the
fingertip near its edge; ridges are grown from noise with oriented filters, thinned and traced."""
import numpy as np, math, os, re, sys
from PIL import Image, ImageDraw
RX, RY = 180, 226                                    # half axes in canvas px
ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def rho(X, Y):
    """1 on the outline of the fingertip: a round tip and a squarer lower end. Y up."""
    n = np.where(Y > 0, 2.1, 2.7); ry = np.where(Y > 0, RY, RY - 8); return (np.abs(X / RX) ** n + np.abs(Y / ry) ** n) ** (1 / n)
def thin(b):
    b = b.astype(np.uint8)
    while True:
        n = 0
        for s in (0, 1):
            p = [np.roll(b, d, (0, 1)) for d in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]; B = sum(p); A = sum((p[i] == 0) & (p[(i + 1) % 8] == 1) for i in range(8))
            c = (p[0] * p[2] * p[4] == 0) & (p[2] * p[4] * p[6] == 0) if s == 0 else (p[0] * p[2] * p[6] == 0) & (p[0] * p[4] * p[6] == 0)
            d = (b == 1) & (B >= 2) & (B <= 6) & (A == 1) & c; b[d] = 0; n += d.sum()
        if not n: return b
def grow(seed, period, shortest, point):
    rng = np.random.default_rng(seed); step = period / 10.4; P = period / step; W, H = int(2 * RX / step) + 40, int(2 * RY / step) + 40
    y, x = np.mgrid[0:H, 0:W]; X, Y = (x - W / 2) * step + 1e-3, -(y - H / 2) * step + 1e-3
    ang = lambda cx, cy: np.arctan2(Y - cy, X - cx)
    def cont(cx, cy): a = ang(cx, cy); return np.where(a < -math.pi / 2, a + 2 * math.pi, a)     # cut downwards, below the deltas
    th = 0.5 * (ang(-20, 34) + ang(16, -34)) - 0.5 * (cont(-215, -200) + cont(200, -230)); R = np.hypot(X, Y); th -= 0.34 * np.exp(-(R / 95) ** 2)      # the turn makes a spiral of the rings
    rim = np.arctan2(X / RX ** 2, -Y / RY ** 2); w = ease((rho(X, Y) - 0.45) / 0.5) * ease(Y / RY / 0.35)
    th = 0.5 * np.arctan2((1 - w) * np.sin(2 * th) + w * np.sin(2 * rim), (1 - w) * np.cos(2 * th) + w * np.cos(2 * rim))
    def blur(a, s): f = np.exp(-2 * (math.pi * s) ** 2 * (np.fft.fftfreq(H)[:, None] ** 2 + np.fft.rfftfreq(W)[None] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * f, (H, W))
    wob = blur(rng.standard_normal((H, W)), 30 / step); th += 0.17 * wob / wob.std()
    N = 24; k = np.round((th % math.pi) / math.pi * N).astype(int) % N; r = 14; v, u = np.mgrid[-r:r + 1, -r:r + 1]; v = -v; F = []
    for i in range(N):
        a = math.pi * i / N; across = -u * math.sin(a) + v * math.cos(a); e = np.exp(-(u * u + v * v) / (2 * (P * 0.42) ** 2)); g = e * np.cos(2 * math.pi * across / P); g -= e * g.sum() / e.sum(); g /= np.abs(g).sum()
        pad = np.zeros((H, W)); pad[:2 * r + 1, :2 * r + 1] = g; F.append(np.fft.rfft2(np.roll(pad, (-r, -r), (0, 1))))
    im = rng.standard_normal((H, W)) * 0.3
    for _ in range(60):
        q = np.fft.rfft2(im); all_ = np.stack([np.fft.irfft2(q * f, (H, W)) for f in F]); im = np.tanh(np.take_along_axis(all_, k[None], 0)[0] * 7)
    b = im > 0.05; b[0] = b[-1] = False; b[:, 0] = b[:, -1] = False
    t = thin(b); on = {(i, j) for i, j in zip(*np.nonzero(t))}
    def near(p):
        i, j = p; o = [(i + a, j + c) for a, c in ((0, 1), (1, 0), (0, -1), (-1, 0)) if (i + a, j + c) in on]
        return o + [(i + a, j + c) for a, c in ((1, 1), (1, -1), (-1, 1), (-1, -1)) if (i + a, j + c) in on and (i + a, j) not in on and (i, j + c) not in on]
    deg = {p: len(near(p)) for p in on}; used, paths = set(), []
    def walk(p, q):
        path = [p, q]; used.add((p, q)); used.add((q, p))
        while deg[path[-1]] == 2:
            nx = [m for m in near(path[-1]) if (path[-1], m) not in used]
            if not nx: break
            used.add((path[-1], nx[0])); used.add((nx[0], path[-1])); path.append(nx[0])
        return path
    for first in (True, False):
        for p in sorted(on):
            if deg[p] == 2 and first: continue
            for q in near(p):
                if (p, q) not in used: paths.append(walk(p, q))
    out = []
    for path in paths:
        a = np.array([(X[p], Y[p]) for p in path], float)
        for _ in range(14): a[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4
        inside = rho(a[:, 0], a[:, 1]) < 0.955 + 0.045 * rng.random(); run = []
        for p, ok in [*zip(a, inside), (None, False)]:
            if ok: run.append(p); continue
            L = sum(np.hypot(*(m - n)) for m, n in zip(run, run[1:])) if len(run) > 1 else 0
            if L > shortest: n = max(1, round(L / point)); idx = np.linspace(0, len(run) - 1, n + 1).round().astype(int); out.append([(int(round(run[i][0])), int(round(-run[i][1]))) for i in idx])
            run = []
    return out
def draw(strokes, width, Z=2):
    pic = Image.new("RGB", (2 * RX * Z + 80, 2 * RY * Z + 80), "#0b1420"); d = ImageDraw.Draw(pic)
    for l in strokes: d.line([(RX * Z + 40 + a * Z, RY * Z + 40 + c * Z) for a, c in l], fill="#f07a14", width=int(width * Z), joint="curve")
    return pic
if __name__ == "__main__":
    look = "--look" in sys.argv; seeds = [int(a) for a in sys.argv[1:] if a.isdigit()]; here = os.path.dirname(os.path.abspath(__file__)); pics = []
    if look: pics = [draw(grow(s, 15.6, 30, 14), 7.6).resize((400, 492)) for s in seeds] + [draw(grow(s, 44, 40, 24), 19).resize((400, 492)) for s in seeds]
    else:
        ts = os.path.join(here, "../../../src/desk/models/phone.ts"); code = open(ts).read(); near_, far_ = (seeds + [4, 1][len(seeds):])[:2]
        for name, l, w in (("RIDGES", grow(near_, 15.6, 30, 14), 7.6), ("FAR", grow(far_, 44, 40, 24), 19)):
            s = ";".join(" ".join(f"{px},{py}" if i == 0 else f"{px - q[i - 1][0]},{py - q[i - 1][1]}" for i, (px, py) in enumerate(q)) for q in l)
            code, n = re.subn(rf'const {name} = "[^"]*"', f'const {name} = "{s}"', code); assert n == 1, name; print(name, len(l), "strokes", len(s), "chars"); pics.append(draw(l, w).resize((400, 492)))
        open(ts, "w").write(code)
    C = len(seeds) if look else 2; o = Image.new("RGB", (400 * C, 492 * (len(pics) // C)))
    for i, p in enumerate(pics): o.paste(p, (i % C * 400, i // C * 492))
    o.save(os.path.join(here, "shots", "fingerprint.png"))
