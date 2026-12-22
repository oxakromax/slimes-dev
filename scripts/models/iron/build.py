import sys, os, math; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, "..", "lib")]
import bl, bpy, numpy as np, mats as M
from geo import *
s = bl.reset(); CLAY = "--clay" in sys.argv; SIZE = 1024; rng = np.random.default_rng(7)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
navy = M.polymer("navy", "#27405f", 0.42, seam=True, worn="#6d86a3"); black = M.polymer("black", "#1d232c", 0.5, worn="#59616c"); bake = M.polymer("bakelite", "#1b1f26", 0.4, worn="#59616c")
knob = M.polymer("knob", "#1d232c", 0.52, dust="#343a43"); steel = M.steel("steel"); hot = M.steel("hot", heat=(1.0, 1.9)); orange = M.rubber("orange", "#e8730f", "#c98148"); boot = M.rubber("boot", "#1d232c", "#4b5058", amount=0.35)

# ---------------------------------------------------------------- iron: the tip is the origin, the handle runs up +z
def chisel(name, mat, base=0.0, w=1.8):
    """Screwdriver tip: a cone whose two flats fade into the round shank."""
    Z = [0, 0.012, 0.035, 0.1, 0.18, 0.27, 0.36, 0.46, 0.58, 0.72, 0.8]; V, F, UV, m = [], [], [], 32
    for i, z in enumerate(Z):
        r = 0.066 + 0.086 * float(sm(0.0, 0.8, z)); r *= (0.86, 0.96, 1)[min(i, 2)]; t = (0.02 + 0.25 * z) * (0.45, 0.85, 1)[min(i, 2)]; k = min(t / r, 1); phi = max(min(math.asin(min(k, 1)), math.pi / 4), 0.05); full = float(sm(0.62, 1.0, k))
        for j in range(m):
            q, f = divmod(j, m // 4); f /= m // 4
            if q % 2 == 0: a = (-phi + 2 * phi * f) + math.pi * (q // 2); p = (r * math.cos(a), r * math.sin(a))
            else:
                a = phi + (math.pi - 2 * phi) * f + math.pi * (q // 2); sg = 1 - 2 * (q // 2); e = r * math.cos(phi); ch = (sg * (e - 2 * e * f), sg * r * math.sin(phi)); rd = (r * math.cos(a), r * math.sin(a)); p = tuple((1 - full) * c + full * d for c, d in zip(ch, rd))
            V.append((*p, z + base))
    for i in range(len(Z) - 1):
        for j in range(m): d = (j + 1) % m; F.append((i * m + j, i * m + d, (i + 1) * m + d, (i + 1) * m + j)); u = 0.95 / m; UV += [(u * j, Z[i]), (u * j + u, Z[i]), (u * j + u, Z[i + 1]), (u * j, Z[i + 1])]
    F.append(tuple(reversed(range(m)))); UV += [(20 + V[j][0], V[j][1]) for j in reversed(range(m))]
    return mesh(name, V, F, UV, mat, 32, w)

def barrel(name, mat, r=0.216, n=6, a=6, h=4):
    """Tube with two staggered rows of vent slots. Every slot is a clean ring of quads, so the cylinder keeps its curvature."""
    V, F, UV = [], [], []; seg = n * a; at = lambda ang, z, rr=r: (rr * math.cos(ang), rr * math.sin(ang), z)
    def quad(p, uv): F.append(tuple(range(len(V), len(V) + 4))); V.extend(p); UV.extend(uv)
    def plain(z0, z1, r0=r, r1=r):
        for j in range(seg): b, c = TAU * j / seg, TAU * (j + 1) / seg; quad([at(b, z0, r0), at(c, z0, r0), at(c, z1, r1), at(b, z1, r1)], [(b * r, z0), (c * r, z0), (c * r, z1), (b * r, z1)])
    def row(z0, z1, shift):
        W, HH = TAU * r / n, z1 - z0; sw, sh = 0.054, HH / 2 - 0.075
        for c in range(n):
            mid = TAU * (c + shift) / n; zc = (z0 + z1) / 2; P = [(-W / 2 + W * k / a, -HH / 2) for k in range(a)] + [(W / 2, -HH / 2 + HH * k / h) for k in range(h)] + [(W / 2 - W * k / a, HH / 2) for k in range(a)] + [(-W / 2, HH / 2 - HH * k / h) for k in range(h)]
            S = []
            for x, y in P: # slot = capsule; walk it with the direction of the outer point
                q = math.atan2(y / HH, x / W); dx, dy = math.cos(q), math.sin(q); L = sh - sw; S.append((sw * dx, sw * dy + L * max(-1, min(1, dy * 1.35))))
            to = lambda p, rr=r: at(mid + p[0] / r, zc + p[1], rr); uv = lambda p: ((mid * r) + p[0], zc + p[1])
            for k in range(len(P)):
                l = (k + 1) % len(P); quad([to(P[k]), to(P[l]), to(S[l]), to(S[k])], [uv(P[k]), uv(P[l]), uv(S[l]), uv(S[k])])
                quad([to(S[k]), to(S[l]), to(S[l], r - 0.045), to(S[k], r - 0.045)], [(k * 0.02 + 30, c * 0.1 + z0 * 9), (k * 0.02 + 30.02, c * 0.1 + z0 * 9), (k * 0.02 + 30.02, c * 0.1 + 0.045 + z0 * 9), (k * 0.02 + 30, c * 0.1 + 0.045 + z0 * 9)])
    plain(1.09, 1.3); row(1.3, 1.72, 0); row(1.72, 2.14, 0.5); plain(2.14, 2.5); o = mesh(name, V, F, UV, mat, 38, 1.35)
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(o.data); b.free(); o.data.set_sharp_from_angle(angle=math.radians(38)); return o

tipm = M.tip()
heat = [chisel("tip", tipm), lathe("shank", [(0.152, 0.8), (0.152, 0.86, 0.01), (0.139, 0.868, 0.006), (0.139, 0.935, 0.006), (0.15, 0.94, 0.01), (0.15, 1.12)], 28, tipm, mode="strip", w=1.6, n=1),
        lathe("collar", [(0.15, 1.02), (0.2, 1.005, 0.02), (0.236, 1.03, 0.02), (0.236, 1.075, 0.018), (0.216, 1.09)], 36, hot, mode="strip", w=1.35, n=1), lathe("heater", [(0.158, 1.1), (0.158, 2.4)], 20, M.dark_ceramic(), w=0.4), barrel("barrel", hot)]

def knurl(name, r, z0, z1, n, rows, depth, mat, w=1.2):
    """Diamond knurling as real pyramids: every other vertex stands out."""
    V, F, UV = [], [], []
    for i in range(rows + 1):
        for j in range(n): a = TAU * j / n; R = r - (depth if (i + j) % 2 else 0) ; V.append((R * math.cos(a), R * math.sin(a), z0 + (z1 - z0) * i / rows))
    for i in range(rows):
        for j in range(n):
            d = (j + 1) % n; a, b, c, e = i * n + j, i * n + d, (i + 1) * n + d, (i + 1) * n + j; q = lambda i, j: (TAU * r * j / n, (z1 - z0) * i / rows)
            if (i + j) % 2: F += [(a, b, c), (a, c, e)]; UV += [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i + 1, j)]
            else: F += [(a, b, e), (b, c, e)]; UV += [q(i, j), q(i, j + 1), q(i + 1, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)]
    return mesh(name, V, F, UV, mat, 12, w)

hexa = lambda r, z, a: r * (1 - 0.085 * (0.5 + 0.5 * math.cos(6 * a)) ** 1.6) if r > 0.4 else r
tri = lambda r, z, a: r * (1 + 0.028 * math.sin(3 * a) * float(sm(3.2, 3.6, z) * (1 - sm(5.3, 5.95, z))))
R0, R1, NR = 3.42, 4.68, 10; pitch = (R1 - R0) / NR
gr = lambda z: 0.40 - 0.058 * math.exp(-((z - 3.72) / 0.32) ** 2) + 0.012 * float(sm(4.2, 4.85, z))
def ribs(r, z, a):
    b = 1 - float(sm(0.90, 0.975, math.cos(3 * a + math.pi / 2)))  # three smooth channels between the banks
    t = (z - R0) / pitch; on = R0 <= z <= R1; f = t % 1.0; h = {0.14: 0.024, 0.36: 0.05, 0.64: 0.05, 0.86: 0.024}.get(round(f, 2), 0.0)
    return tri(r, z, a) + (h * b if on else 0)
gz = [(gr(z), z) for z in [R0 + pitch * (i + f) for i in range(NR) for f in (0.0, 0.14, 0.36, 0.64, 0.86)] + [R1]]
iron = [lathe("nutlow", [(0.21, 2.44), (0.262, 2.44, 0.015), (0.286, 2.475, 0.012), (0.286, 2.5)], 36, steel, mode="strip", n=1), knurl("nut", 0.292, 2.5, 2.76, 44, 6, 0.017, steel),
        lathe("nuttop", [(0.286, 2.76), (0.286, 2.785, 0.012), (0.262, 2.81, 0.015), (0.2, 2.81)], 36, steel, mode="strip", n=1), lathe("neck", [(0.215, 2.8), (0.215, 2.9)], 24, steel, w=0.7),
        lathe("flange", [(0.2, 2.885), (0.40, 2.86, 0.02), (0.475, 2.885, 0.03), (0.5, 2.96, 0.03), (0.5, 3.03, 0.03), (0.455, 3.075, 0.03), (0.33, 3.1)], 48, bake, shape=hexa, n=1),
        lathe("grip", [(0.3, 3.095), (0.405, 3.10, 0.03), (0.425, 3.17, 0.05), (0.392, 3.30, 0.05), *gz, (0.408, 4.74, 0.02), (0.412, 4.83, 0.03), (0.37, 4.852)], 42, orange, shape=ribs, mode="strip", sharp=62, n=1),
        lathe("handle", [(0.36, 4.80), (0.375, 4.88, 0.012), (0.412, 4.885, 0.02), (0.432, 5.05), (0.452, 5.3), (0.462, 5.55), (0.456, 5.8), (0.442, 6.0), (0.44, 6.05), (0.44, 6.225, 0.012), (0.425, 6.235)], 42, navy, shape=tri, mode="strip", n=1),
        lathe("band", [(0.42, 6.245), (0.452, 6.245, 0.01), (0.452, 6.462), (0.44, 6.464)], 42, black, mode="strip", n=1), lathe("ring", [(0.44, 6.466), (0.464, 6.466), (0.476, 6.485), (0.476, 6.635), (0.462, 6.655), (0.40, 6.655)], 96, knob, shape=lambda r, z, a: r - (0.02 if 6.48 < z < 6.65 and round(a / TAU * 96) % 2 == 0 else 0), mode="strip", sharp=30, n=1),
        lathe("tail", [(0.40, 6.665), (0.436, 6.67, 0.015), (0.43, 6.8), (0.405, 6.95), (0.355, 7.07), (0.30, 7.125, 0.02), (0.2, 7.13)], 42, navy, mode="strip", n=1)]
bz = [(0.21, 7.10), (0.262, 7.12, 0.02), (0.262, 7.19, 0.02), (0.225, 7.2, 0.01)]; NB = 5
for i in range(NB): z = 7.215 + i * 0.108; r = 0.222 - 0.062 * (i / NB); bz += [(r, z), (r, z + 0.058), (r - 0.001, z + 0.064), (r - 0.004, z + 0.102)]
def slots(r, z, a): # the slots alternate, a quarter turn each row, like a real cable boot
    k, f = divmod((z - 7.2149) / 0.108, 1.0)
    return r - (0.05 if 0.57 < f < 0.97 and abs(math.sin(a + (k % 2) * math.pi / 2)) < 0.86 and 0 <= k < NB else 0)
iron.append(lathe("boot", [*bz, (0.152, 7.765), (0.152, 7.8, 0.012), (0.114, 7.8, 0.008), (0.114, 7.74), (0, 7.74)], 24, boot, shape=lambda r, z, a: slots(r, z, a), mode="strip", n=1))

# ---------------------------------------------------------------- stand, in its own frame: the page turns it 0.5 rad. The coil runs from T along D.
c5, s5 = math.cos(0.5), math.sin(0.5); w2l = lambda x, y, z: np.array([x * c5 - z * s5, -(x * s5 + z * c5), y]); T = w2l(15.2 - 15.4, 1.05, -4.2 + 4.6); D = w2l(-0.42, 0.5, -0.76); D /= np.linalg.norm(D); on = lambda k: T + D * k; TX = float(T[0]); print("COIL", T, D)
castm, tray, wire, solder = M.cast(), M.steel("tray", "#aeb6be", lines=(30, 1, 1), rough=0.32), M.steel("spring", "#b9c1c9", lines=(3, 3, 3), rough=0.22), M.solder(); feet = M.rubber("feet", "#15181d", "#4b5058")
top = 0.56; SX, SY = 1.12, -0.05
stand = [loft("base", [(2.2, 1.7, 0.5, 0.1), (2.31, 1.81, 0.56, 0.115), (2.35, 1.85, 0.58, 0.16), (2.31, 1.81, 0.56, 0.44), (2.28, 1.78, 0.55, 0.51), (2.2, 1.7, 0.5, 0.55), (2.1, 1.6, 0.45, top), (2.06, 1.56, 0.43, top - 0.03), (2.0, 1.5, 0.4, top - 0.035)], castm, n=8, w=0.85), loft("under", [(2.2, 1.7, 0.5, 0.1)], castm, n=8, top=False, bottom=True, w=0.1)]
stand += [place(lathe("foot", [(0, 0), (0.2, 0, 0.03), (0.24, 0.12)], 16, feet, w=0.4, n=1), (x, y, 0)) for x in (-1.8, 1.8) for y in (-1.3, 1.3)]
F0 = top - 0.035
stand.append(loft("tray", [(0.98, 1.36, 0.16, F0 - 0.01), (1.0, 1.38, 0.17, F0 + 0.02), (1.02, 1.4, 0.18, F0 + 0.22), (1.06, 1.44, 0.21, F0 + 0.235), (1.065, 1.445, 0.215, F0 + 0.255), (1.05, 1.43, 0.2, F0 + 0.268), (1.0, 1.38, 0.17, F0 + 0.26), (0.97, 1.35, 0.15, F0 + 0.22), (0.95, 1.33, 0.13, F0 + 0.05), (0.92, 1.3, 0.11, F0 + 0.03), (0.78, 1.14, 0.1, F0 + 0.03)], tray, n=5, cx=SX, cy=SY, top=False))

def sponge_mesh():
    hx, hy, h = 0.86, 1.22, 0.34; wall = [(-1, 1.0), (-1.0, 0.35), (-0.985, 0.12), (-0.94, 0.02)]; X = [(a * hx, d) for a, d in wall] + [(x, 0.0) for x in (-0.66, -0.5, -0.36, -0.24, -0.14, -0.075, -0.04, 0.04, 0.075, 0.14, 0.24, 0.36, 0.5, 0.66)] + [(-a * hx, d) for a, d in reversed(wall)]
    Y = [(a * hy, d) for a, d in wall] + [(y, 0.0) for y in (-1.0, -0.86, -0.72, -0.62, -0.57, -0.42, -0.26, -0.1, 0.06, 0.22, 0.38, 0.52, 0.57, 0.62, 0.72, 0.86, 1.0)] + [(-a * hy, d) for a, d in reversed(wall)]; V, F, nx = [], [], len(X)
    for y, dy in Y:
        for x, dx in X:
            q = max(abs(x) / hx, abs(y) / hy); cx, cy = max(0, abs(x) - hx + 0.2), max(0, abs(y) - hy + 0.2); k = math.hypot(cx, cy); f = min(1, 0.2 / k) if k > 0.2 else 1; px = math.copysign(abs(x) - cx + cx * f, x) if cx else x; py = math.copysign(abs(y) - cy + cy * f, y) if cy else y
            sag = 0.025 * math.sin(2.3 * x + 1.1) * math.cos(1.9 * y + 0.4) - 0.035 * math.exp(-(x * x + (y * 0.7) ** 2) / 0.35) + 0.05 * max(0, (x / hx) * (y / hy)) ** 3; slot = -0.2 if abs(x) < 0.05 and abs(y) < 0.6 else -0.02 if abs(x) < 0.08 and abs(y) < 0.65 else 0
            z = h * (1 - min(1, max(dx, dy))) + (sag + slot + rng.normal(0, 0.004)) * (1 if max(dx, dy) < 0.5 else 0); w = 1 + 0.012 * math.sin(5 * y + x * 3); V.append((SX + px * w, SY + py * w, F0 + 0.03 + z))
    F = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(Y) - 1) for i in range(nx - 1)]
    return smart(mesh("sponge", V, F, [(0, 0)] * 4 * len(F), M.sponge(SX, SY), 75), 1.6, 70)
stand.append(sponge_mesh())
def bead(x, y, z, r, k=0.7, seg=9): return place(lathe("bead", [(r * 0.8, -r * 0.4 * k), (r, 0.0), (r * 0.72, r * 0.7 * k), (0, r * k)], seg, solder, w=1.2), (x, y, z))
for x, y, r in ((0.3, 0.75, 0.045), (0.42, -0.3, 0.032), (-0.3, -0.62, 0.05), (-0.42, 0.35, 0.036), (0.16, -0.95, 0.03), (0.6, 0.2, 0.028), (-0.18, 0.95, 0.034), (0.55, -0.85, 0.04)): stand.append(bead(SX + x, SY + y, F0 + 0.03 + 0.34 + 0.0, r))
for x, y, r in ((-0.52, -0.42, 0.075), (-0.34, -0.62, 0.04), (-0.62, -0.18, 0.03), (-0.2, -0.36, 0.028)): stand.append(bead(x, y, F0 + 0.004, r, 0.45, 14))

# spring: two closed turns at each end, open in the middle, a little narrower where the tip comes out
turns, A = 12.0, []; per = 28; S0, S1, RW = 0.58, 2.5, 0.043; k = np.linspace(0, 1, int(turns * per) + 1); rate = 0.40 + 1.0 * sm(0.10, 0.24, k) * (1 - sm(0.80, 0.92, k)); run = np.concatenate([[0], np.cumsum((rate[1:] + rate[:-1]) / 2)]); run /= run[-1]
U = np.cross(D, (1.0, 0, 0)); U /= np.linalg.norm(U); W = np.cross(D, U); ang = k * turns * TAU; rad = 0.345 + 0.062 * sm(0, 0.35, k)
N = np.cos(ang)[:, None] * U + np.sin(ang)[:, None] * W; C = T + D * (S0 + (S1 - S0) * run)[:, None] + N * rad[:, None]; stand.append(tube("spring", C, RW, 8, wire, N=N, lenscale=0.12, cut=9))
stand.append(place(lathe("funnel", [(0.45, 2.40), (0.452, 2.52, 0.03), (0.60, 2.86, 0.03), (0.632, 2.875, 0.012), (0.632, 2.905, 0.012), (0.6, 2.91, 0.012), (0.575, 2.88, 0.03), (0.425, 2.53, 0.03), (0.355, 2.50), (0.355, 2.42)], 56, M.steel("funnel", "#bcc4cc"), w=0.9, n=1), T, D))
# saddle: a bent strap screwed to the base, with two bands that hold the spring
Q = np.array([0, D[2], -D[1]]); off = 0.53; a, b = on(1.12) + Q * off, on(2.22) + Q * off; knee = float(a[1]) + 0.02
line = [(0.02, F0 + 0.045), (knee - 0.16, F0 + 0.045), (knee - 0.05, F0 + 0.09), (knee, F0 + 0.2), (knee, a[2] - 0.12), (knee + 0.03, a[2] - 0.02), (a[1] + 0.12, a[2] + 0.12 * D[2] / D[1]), (b[1], b[2])]
def strap():
    P = np.array(line); T2 = np.gradient(P, axis=0); T2 /= np.linalg.norm(T2, axis=1)[:, None]; nn = np.stack([-T2[:, 1], T2[:, 0]], 1); th = 0.045; hw = [0.36, 0.36, 0.33, 0.30, 0.27, 0.27, 0.27, 0.25]; V, F = [], []
    for p, q, w in zip(P, nn, hw):
        for sx, sn in ((-1, 1), (-1, -1), (1, -1), (1, 1)): V.append((TX + sx * w, p[0] + q[0] * sn * th, p[1] + q[1] * sn * th))
    m = len(P); F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(m - 1) for j in range(4)] + [(3, 2, 1, 0), tuple((m - 1) * 4 + j for j in range(4))]
    me = bpy.data.meshes.new("strap"); me.from_pydata([tuple(map(float, v)) for v in V], [], F); o = bpy.data.objects.new("strap", me); bpy.context.scene.collection.objects.link(o); me.materials.append(M.steel("strap", "#aab2ba", lines=(30, 1, 1), rough=0.3))
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    x = o.modifiers.new("b", "BEVEL"); x.width = 0.022; x.segments = 2; x.limit_method = "ANGLE"; x.angle_limit = math.radians(50); bl.active(o); bpy.ops.object.modifier_apply(modifier="b"); me = o.data; me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(50)); return smart(o)
stand.append(strap())
def clamp(k, wd=0.07, th=0.018):
    """Steel strap that goes round the spring and the plate together: the outline that hugs both circles, pulled tight."""
    R, rc, cx, cy = 0.470, 0.052, 0.240, 0.546; f = math.atan2(cy, cx) - math.acos((R - rc) / math.hypot(cx, cy)); P = [(R * math.cos(a), R * math.sin(a), a) for a in np.linspace(math.pi - f, TAU + f, 45)]
    P += [(cx + rc * math.cos(a), cy + rc * math.sin(a), a) for a in np.linspace(f, math.pi / 2, 6)] + [(-cx + rc * math.cos(a), cy + rc * math.sin(a), a) for a in np.linspace(math.pi / 2, math.pi - f, 6)]
    b = 0.009; S = [(th, -wd + b), (th, wd - b), (th - b, wd), (-th, wd), (-th, -wd), (th - b, -wd)]; m, c = len(P), len(S); L = np.cumsum([0] + [math.dist(S[q], S[(q + 1) % c]) for q in range(c)]); V, F, UV = [], [], []; run, off = 0.0, 0
    for x, y, a in P: V += [on(k) + np.array((1.0, 0, 0)) * (x + h * math.cos(a)) + Q * (y + h * math.sin(a)) + D * w for h, w in S]
    for i in range(m):
        l = (i + 1) % m; d = math.dist(P[i][:2], P[l][:2])
        if run + d > 0.8: run = 0.0; off += 50
        for q in range(c): r = (q + 1) % c; F.append((i * c + q, l * c + q, l * c + r, i * c + r)); UV += [(off + run, L[q]), (off + run + d, L[q]), (off + run + d, L[q + 1]), (off + run, L[q + 1])]
        run += d
    o = mesh("clamp", V, F, UV, tray, 38, 0.8); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.set_sharp_from_angle(angle=math.radians(38)); return o
CL = (1.36, 2.0); stand += [clamp(k) for k in CL]
def screw(x, y, z, r=0.105, axis=None): # socket head
    f = lambda R, zz, a: R / math.cos((a + math.pi / 6) % (math.pi / 3) - math.pi / 6) if R < r * 0.6 else R
    return place(lathe("screw", [(r, 0), (r, 0.075, 0.02), (r * 0.55, 0.085, 0.004), (r * 0.5, 0.03), (0, 0.03)], 18, steel, shape=f, n=1), (x, y, z), axis)
stand += [screw(*(on(k) + Q * 0.614), 0.085, Q) for k in CL]
stand += [screw(TX - 0.19, 0.28, F0 + 0.09), screw(TX + 0.19, 0.28, F0 + 0.09)]
# rack for spare tips: three holes, two tips. The third one is in the iron.
RX = -1.72; spare = M.steel("spare", "#d3d6d8", lines=(4, 4, 1), rough=0.24)
stand.append(loft("rack", [(0.27, 0.86, 0.14, F0 - 0.01), (0.27, 0.86, 0.14, F0 + 0.12), (0.255, 0.845, 0.13, F0 + 0.145), (0.23, 0.82, 0.11, F0 + 0.15)], castm, n=4, cx=RX, cy=-0.55))
for i, y in enumerate((-1.1, -0.55, 0.0)):
    stand.append(place(lathe("hole", [(0.175, 0.0), (0.175, 0.02, 0.008), (0.135, 0.022, 0.006), (0.13, -0.08), (0, -0.08)], 14, tray, n=1), (RX, y, F0 + 0.15)))
    if i == 1: continue
    p = [(0.12, 0), (0.12, 0.1, 0.01), (0.155, 0.105, 0.01), (0.155, 0.19, 0.01), (0.12, 0.2, 0.01), (0.12, 0.34)]; p += [(0.075, 0.62), (0.03, 0.82, 0.02), (0, 0.835)] if i else [(0.1, 0.42), (0.062, 0.56), (0.058, 0.8, 0.015), (0, 0.81)]
    stand.append(place(lathe("spare", p, 16, spare, mode="strip", n=1, w=1.3), (RX, y, F0 + 0.1)))

# ---------------------------------------------------------------- reel, in its own frame
spool, tin = M.polymer("spool", "#27405f", 0.4, worn="#6d86a3"), M.solder("tin", 0.06); B0, B1, RF = 0.11, 1.19, 1.42
notch = lambda r, z, a: min(r, 1.315) if r > 1.3 and round(a / TAU * 56) in (35, 7) else r
key = lambda r, z, a: r + (0.07 if r < 0.34 and round(a / TAU * 56) in (9, 28, 47) else 0)
sp = lambda r, z, a: key(notch(r, z, a), z, a)
reel = [lathe("low", [(1.38, 0), (RF, 0.03), (RF, B0, 0.025), (0.98, B0)], 56, spool, shape=sp, w=0.7, n=1), lathe("floor", [(0.31, 0.0), (1.38, 0)], 56, spool, shape=sp, w=0.1),
        lathe("up", [(0.98, B1), (1.33, B1, 0.02), (RF, B1, 0.025), (RF, B1 + 0.115, 0.03), (1.36, B1 + 0.13, 0.02), (1.30, B1 + 0.105), (0.5, B1 + 0.105), (0.47, B1 + 0.15, 0.02), (0.36, B1 + 0.15, 0.02), (0.31, B1 + 0.12), (0.31, 0.02)], 56, spool, shape=sp, w=0.9, n=1),
        lathe("hub", [(0.99, B0), (0.99, B1)], 14, spool, w=0.2)]
RS, P = 0.036, 0.0735
def coil(r, z0, z1, a0, n, jitter):
    k = np.linspace(0, 1, int(n * 36) + 1); a = a0 - k * n * TAU; z = z0 + (z1 - z0) * k + jitter * 0.8 * np.sin(a * 0.23); return r + jitter * np.sin(a * 0.37 + 1) * np.sin(a * 0.11), a, z
ring = lambda r, a, z: (np.stack([r * np.cos(a), r * np.sin(a), z], 1), np.stack([np.cos(a), np.sin(a), 0 * a], 1))
C1, N1 = ring(*coil(1.12, 0.77, B1 - RS, 0.4, (B1 - RS - 0.77) / P, 0.006)); reel.append(tube("wound1", C1, RS, 3, tin, N=N1, arc=math.pi * 1.05, lenscale=0.1, cut=14))
r2, a2, z2 = coil(1.186, B0 + RS, 0.80, math.radians(-96) + 8.5 * TAU, 8.5, 0.007); r2 = r2 - 0.13 * (1 - sm(0, 14, np.arange(len(r2)))); C2, N2 = ring(r2, a2, z2); BACK = 19 # starts against the hub, behind; the last half turn belongs to the loose end
reel.append(tube("wound2", C2[:-BACK + 1], RS, 3, tin, N=N2[:-BACK + 1], arc=math.pi * 1.05, lenscale=0.1, cut=14))
ds = 0.02; q = np.arange(0, 5.9, ds); G = RS + 0.004; t = C2[-1] - C2[-2]; bend = 0.843 * (1 - sm(0, 0.5, q)) - 0.24 * sm(0.3, 0.7, q) * (1 - sm(1.3, 1.8, q)) + (1.78 + 0.16 * (q - 2) + 0.12 * np.sin(2.1 * q)) * sm(1.6, 2.3, q); h = math.atan2(t[1], t[0]) - np.cumsum(bend) * ds
free = np.stack([C2[-1][0] + np.cumsum(np.cos(h)) * ds, C2[-1][1] + np.cumsum(np.sin(h)) * ds, G + (C2[-1][2] - G) * (1 - sm(-0.1, 2.1, q)) + 0.13 * sm(4.3, 5.9, q)], 1)[4::5]; print("COIL wire", free[:, 0].min(), free[:, 1].min(), free[:, 1].max(), free[-1])
reel.append(tube("end", np.concatenate([C2[-BACK:], free]), RS, 8, tin, lenscale=0.2, cut=14))

def tidy(d):
    """Lighter and cleaner atlases: fill the gaps between islands with their surroundings (no dark halo in the mipmaps) and flatten noise that nobody sees."""
    def load(f): i = bpy.data.images.load(os.path.join(d, f)); i.colorspace_settings.name = "Non-Color"; a = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(a); return i, a.reshape(i.size[1], i.size[0], 4)
    def save(i, a): i.pixels.foreach_set(a.astype(np.float32).ravel()); i.update(); i.filepath_raw = i.filepath; i.file_format = "PNG"; i.save(); bpy.data.images.remove(i)
    def fill(a, m):
        if a.shape[0] == 1: return a / np.maximum(m, 1e-6)
        h = a.shape[0] // 2; q = lambda x: x.reshape(h, 2, h, 2, -1).mean((1, 3)); low = fill(q(a), q(m)); return np.where(m > 0.999, a, a + (1 - np.minimum(m, 1)) * low.repeat(2, 0).repeat(2, 1)) if m.max() <= 1 else a
    ib, b = load("base.png"); m = b[..., :3].max(-1) > 0.004
    for _ in range(2): q = np.pad(m, 1, constant_values=True); m = q[1:-1, 1:-1] & q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:] # the outermost texels of the margin are half black
    m = m[..., None].astype(np.float32); f = fill(b[..., :3] * m, m); b[..., :3] = np.clip(np.where(m > 0, b[..., :3], f), 0, 1); save(ib, b)
    io, o = load("orm.png"); o[..., :3] = np.where(m > 0, o[..., :3], np.clip(fill(o[..., :3] * m, m), 0, 1)); save(io, o)
    iN, n = load("normal.png"); e = np.abs(n[..., :2] - 0.5).max(-1) < 0.0125; n[e, :3] = (0.5019608, 0.5019608, 1.0); save(iN, n)

# ---------------------------------------------------------------- atlas, bake, export
print("PARTS", {o.name: bl.tris(o) for g in (heat, iron, stand, reel) for o in g if bl.tris(o) > 250})
rough = [o for o in stand if o.data.materials[0] == castm]; stand = [o for o in stand if o not in rough]
glow, body, st, base, rl = union("glow", heat), union("iron", iron), union("stand", stand), union("base", rough), union("reel", reel) # base: the cast parts, whose grain is tiled in the page
allo = [glow, body, st, base, rl]
nm = [tuple(c.vector) for c in glow.data.corner_normals] # the wall between the vents is a true cylinder: give it radial normals
for p in glow.data.polygons:
    for l in p.loop_indices:
        x, y, z = glow.data.vertices[glow.data.loops[l].vertex_index].co; q = math.hypot(x, y)
        if abs(q - 0.216) < 1e-3 and 1.0895 < z < 2.501 and (p.normal.x * x + p.normal.y * y) / q > 0.9: nm[l] = (x / q, y / q, 0)
glow.data.normals_split_custom_set(nm)
if CLAY:
    for o in allo: o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get("atlas") or bpy.data.materials.new("atlas"))
print("TRIS", {o.name: bl.tris(o) for o in allo}, sum(map(bl.tris, allo)))
co = lambda o: np.array([v.co for v in o.data.vertices]); I = np.concatenate([co(glow), co(body)]); print("CONTRACT TRIS iron z", I[:, 2].min(), I[:, 2].max(), "radius", np.hypot(I[:, 0], I[:, 1]).max())
def ray_gap(P): # distance from points of the stand to the skin of the resting iron, measured by height along its axis
    v = P - T; k = v @ D; d = np.linalg.norm(v - k[:, None] * D, axis=1); R = np.hypot(I[:, 0], I[:, 1]); ok = (k > 0) & (k < 7.8); g = [d_ - R[np.abs(I[:, 2] - k_) < 0.05].max(initial=0) for d_, k_ in zip(d[ok], k[ok])]; return min(g)
print("CONTRACT TRIS least gap iron / stand", ray_gap(co(st)))
pack([st, base, rl]); pack([glow, body])
if not CLAY:
    show = lambda on: [setattr(o, "hide_render", o not in on) for o in allo]
    rl.location.x = 40; show([st, base, rl]); bl.bake([st, base, rl], os.path.join(H, "tex", "bench"), SIZE, ao_distance=0.9); bpy.data.materials["atlas"].name = "bench"; rl.location.x = 0
    show([glow, body]); bl.bake([glow, body], os.path.join(H, "tex"), SIZE, ao_distance=0.5)
    for d in ("tex", "tex/bench"): tidy(os.path.join(H, d))
bl.export(os.path.join(H, "raw.glb"), allo)
