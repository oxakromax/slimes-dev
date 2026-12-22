"""Procedural materials of the set. They are baked, so nothing here reaches the site."""
import bpy, bl

class G:
    """Tiny shorthand over a node tree: every call returns an output socket."""
    def __init__(s, name, color, rough, metal=0.0): s.m, s.t, s.b = bl.mat(name, color, rough, metal); s.o = s.n("TexCoord").outputs["Object"]; s.xyz = s.n("SeparateXYZ"); s.t.links.new(s.o, s.xyz.inputs[0]); s.x, s.y, s.z = s.xyz.outputs
    def n(s, kind, **kw):
        x = s.t.nodes.new("ShaderNode" + kind)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def put(s, sock, v):
        if hasattr(v, "is_output"): s.t.links.new(v, sock)
        else: sock.default_value = v
    def math(s, op, a, b=0.0, c=0.0):
        x = s.n("Math", operation=op); s.put(x.inputs[0], a); s.put(x.inputs[1], b)
        if op in ("MULTIPLY_ADD", "SMOOTH_MIN", "WRAP"): s.put(x.inputs[2], c)
        return x.outputs[0]
    def step(s, v, a, b, lo=0.0, hi=1.0):
        x = s.n("MapRange", interpolation_type="SMOOTHSTEP"); s.put(x.inputs[0], v)
        flip = a > b
        for i, q in enumerate(((b, a, hi, lo) if flip else (a, b, lo, hi)), 1): s.put(x.inputs[i], q)
        return x.outputs[0]
    def noise(s, scale, detail=3, rough=0.55, vec=None, stretch=None, distort=0.0):
        x = s.n("TexNoise"); v = vec or s.o
        if stretch: m = s.n("Mapping"); s.t.links.new(v, m.inputs[0]); m.inputs["Scale"].default_value = stretch; v = m.outputs[0]
        s.t.links.new(v, x.inputs["Vector"]); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Roughness"].default_value = rough; x.inputs["Distortion"].default_value = distort; return x.outputs[0]
    def voro(s, scale, feature="F1", rand=1.0):
        x = s.n("TexVoronoi", feature=feature); s.t.links.new(s.o, x.inputs["Vector"]); x.inputs["Scale"].default_value = scale; x.inputs["Randomness"].default_value = rand; return x.outputs["Distance"]
    def col(s, c): return bl.srgb(c) if isinstance(c, str) else c
    def mix(s, f, a, b, mode="MIX"):
        x = s.n("Mix", data_type="RGBA", blend_type=mode); s.put(x.inputs[0], f); s.put(x.inputs[6], s.col(a)); s.put(x.inputs[7], s.col(b)); return x.outputs[2]
    def ramp(s, f, stops):
        x = s.n("ValToRGB"); s.put(x.inputs[0], f); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = s.col(c)
        return x.outputs[0]
    def edge(s, r=0.02, lo=0.02, hi=0.18):
        """1 on convex and concave edges."""
        b = s.n("Bevel", samples=16); b.inputs["Radius"].default_value = r; g = s.n("NewGeometry"); d = s.n("VectorMath", operation="DOT_PRODUCT"); s.t.links.new(b.outputs[0], d.inputs[0]); s.t.links.new(g.outputs["Normal"], d.inputs[1]); return s.step(s.math("SUBTRACT", 1.0, d.outputs["Value"]), lo, hi)
    def cavity(s, d=0.08, lo=0.35, hi=0.9):
        """1 where dust gathers."""
        a = s.n("AmbientOcclusion", samples=24, only_local=True); a.inputs["Distance"].default_value = d; return s.math("SUBTRACT", 1.0, s.step(a.outputs["AO"], lo, hi))
    def bump(s, *layers):
        """layers: (height, distance, strength)"""
        last = None
        for h, d, k in layers:
            x = s.n("Bump"); s.put(x.inputs["Height"], h); x.inputs["Distance"].default_value = d; x.inputs["Strength"].default_value = k
            if last: s.t.links.new(last, x.inputs["Normal"])
            last = x.outputs[0]
        s.t.links.new(last, s.b.inputs["Normal"])
    def out(s, color=None, rough=None, metal=None):
        for k, v in (("Base Color", color), ("Roughness", rough), ("Metallic", metal)):
            if v is not None: s.put(s.b.inputs[k], s.col(v) if isinstance(v, str) else v)
        return s.m

def tip():
    g = G("tip", "#c9d1da", 0.3, 1.0); wob = g.math("MULTIPLY_ADD", g.noise(9, 3), 0.16, -0.08); z = g.math("ADD", g.z, wob); streak = g.noise(6, 4, stretch=(6, 6, 0.8))
    # straw, bronze, violet, blue, grey: the oxide thickens with the heat
    tint = g.ramp(g.math("MULTIPLY", z, 0.9), [(0.30, "#b9ae98"), (0.40, "#c4a364"), (0.50, "#94684a"), (0.58, "#625468"), (0.67, "#56698a"), (0.80, "#8794a2")])
    tint = g.mix(g.step(streak, 0.35, 0.7, 0, 0.35), tint, "#9aa2aa")
    wet = g.step(z, 0.37, 0.33); flux = g.math("MULTIPLY", g.step(z, 0.33, 0.36), g.step(z, 0.47, 0.37)); core = g.step(g.z, 0.865, 0.872)
    c = g.mix(wet, tint, "#eef0f1"); c = g.mix(g.math("MULTIPLY", flux, g.step(g.noise(14, 3), 0.35, 0.6)), c, "#3b2416"); c = g.mix(core, c, g.mix(g.noise(12, 3), "#b8763c", "#7d4a2c"))
    r = g.mix(wet, g.math("MULTIPLY_ADD", streak, 0.3, 0.22), (0.27,) * 3 + (1,)); r = g.mix(flux, r, (0.42,) * 3 + (1,)); r = g.mix(core, r, (0.45,) * 3 + (1,))
    g.bump((wet, 0.02, 0.8), (g.math("MULTIPLY", g.noise(6, 1), wet), 0.07, 0.8), (streak, 0.006, 0.12)); return g.out(c, r, g.math("SUBTRACT", 1.0, g.math("MULTIPLY", flux, 0.5)))

def steel(name="steel", color="#c3cad2", heat=None, lines=(1, 1, 40), rough=0.24, wear=True):
    g = G(name, color, rough, 1.0); br = g.noise(5, 5, 0.7, stretch=lines); big = g.noise(1.7, 3)
    c = g.mix(g.step(br, 0.3, 0.75, 0, 0.28), color, "#8d96a0"); c = g.mix(g.step(big, 0.5, 0.75, 0, 0.3), c, "#a69f93")
    if heat: c = g.mix(g.step(g.z, heat[1], heat[0], 0, 0.75), c, g.ramp(g.step(g.math("ADD", g.z, g.math("MULTIPLY", big, 0.3)), heat[0], heat[1]), [(0.1, "#6d7890"), (0.35, "#8b6f73"), (0.6, "#bd9a62"), (0.95, "#c3cad2")]))
    c = g.mix(g.cavity(), c, "#2b2622"); r = g.math("ADD", g.math("MULTIPLY_ADD", br, 0.26, rough - 0.09), g.step(big, 0.45, 0.8, 0, 0.16)); return g.out(c, r, 1.0)

def dark_ceramic(): return G("ceramic", "#3a3634", 0.85).m

def polymer(name, color, rough=0.45, grain=0, depth=0.3, seam=None, worn=None, dust="#8b8378"):
    """Moulded plastic: fine spark texture, polished by the hand, a parting line where the halves meet."""
    g = G(name, color, rough); hand = g.noise(1.1, 3); mic = g.noise(3.5, 5, 0.65); blot = g.noise(0.9, 2)
    c = g.mix(g.step(blot, 0.35, 0.7, 0, 0.13), color, "#7d93ad" if color == "#27405f" else "#59616c"); e = g.edge(0.03)
    if worn: c = g.mix(g.math("MULTIPLY", e, g.step(mic, 0.42, 0.62, 0, 0.55)), c, worn)
    c = g.mix(g.math("MULTIPLY", g.cavity(0.07), 0.5), c, dust); r = g.math("ADD", g.math("MULTIPLY_ADD", mic, 0.2, rough - 0.1), g.step(hand, 0.62, 0.4, -0.1, 0.08)); L = [(g.noise(grain, 1), 0.02, depth)] if grain else []
    if seam: # on the plane y = 0
        s = g.math("ABSOLUTE", g.y); L.append((g.step(s, 0.004, 0.013), 0.02, 1.0)); c = g.mix(g.step(s, 0.012, 0.005, 0, 0.55), c, "#0b1119")
    if L: g.bump(*L)
    return g.out(c, r, 0.0)

def rubber(name, color, dust, rough=0.74, amount=0.55):
    g = G(name, color, rough); a = g.noise(2.2, 4, 0.6); c = g.mix(g.step(a, 0.35, 0.75, 0, 0.3), color, dust); c = g.mix(g.math("MULTIPLY", g.cavity(0.09, 0.45, 0.95), amount), c, "#4c2509" if color.startswith("#e") else "#77736c"); name == "orange" and g.bump((g.noise(34, 1), 0.02, 0.3)); return g.out(c, g.math("MULTIPLY_ADD", a, 0.25, rough - 0.12), 0.0)

def cast():
    """Black powder coat over cast iron. The grain is a tiled normal map made in the page; here only colour, and paint lost where things rub: front edge, corners, around the spare tips."""
    g = G("cast", "#1d232c", 0.6); d = g.noise(1.4, 4, 0.6); chips = g.step(g.noise(8, 5, 0.7), 0.545, 0.585); front = g.step(g.y, -1.45, -1.72); where = g.math("MAXIMUM", g.math("MULTIPLY", front, g.step(g.noise(0.9, 2), 0.42, 0.56)), g.step(g.noise(0.75, 1), 0.60, 0.68))
    rim = g.math("MULTIPLY", g.math("MAXIMUM", g.step(g.math("ABSOLUTE", g.y), 1.60, 1.68), g.step(g.math("ABSOLUTE", g.x), 2.10, 2.18)), g.step(g.z, 0.47, 0.53))
    e = g.math("MULTIPLY", g.math("MULTIPLY", g.math("MAXIMUM", rim, g.edge(0.035, 0.015, 0.14)), chips), where); c = g.mix(g.step(d, 0.45, 0.8, 0, 0.10), "#20252d", "#565a5f"); c = g.mix(e, c, "#767d84"); c = g.mix(g.math("MULTIPLY", g.cavity(0.1), 0.25), c, "#8b8378")
    return g.out(c, g.mix(e, g.math("MULTIPLY_ADD", d, 0.14, 0.5), (0.38,) * 3 + (1,)), g.math("MULTIPLY", e, 0.9))

def sponge(cx, cy):
    g = G("sponge", "#e2b53a", 0.95); v1 = g.voro(11); v2 = g.voro(24); v3 = g.voro(50); n = g.noise(3, 4)
    p = lambda v, a, b: g.step(v, b, a); pores = g.math("MAXIMUM", p(v1, 0.13, 0.26), g.math("MULTIPLY", p(v2, 0.16, 0.34), 0.85)); fine = p(v3, 0.2, 0.5)
    dx, dy = g.math("SUBTRACT", g.x, cx), g.math("SUBTRACT", g.y, cy); rad = g.math("ADD", g.math("SQRT", g.math("ADD", g.math("POWER", dx, 2.0), g.math("POWER", g.math("MULTIPLY", dy, 0.62), 2.0))), g.math("MULTIPLY_ADD", n, 0.7, -0.35)); wet = g.step(rad, 0.72, 0.5)
    c = g.mix(g.step(n, 0.3, 0.75), "#e8c04c", "#d19c2c"); c = g.mix(g.math("MULTIPLY", wet, 0.75), c, "#a8741c")
    # scorch: strokes along the wiping slot, and a few burns by the rim
    st = g.noise(2.6, 4, 0.6, stretch=(2.6, 0.7, 1)); near = g.step(g.math("ABSOLUTE", dx), 0.34, 0.04); burn = g.math("MULTIPLY", near, g.step(g.math("ABSOLUTE", dy), 1.0, 0.5)); burn = g.math("MULTIPLY", burn, g.step(st, 0.4, 0.58))
    spot = g.math("MULTIPLY", g.step(g.noise(1.5, 3, 0.6, stretch=(1.6, 1, 1)), 0.6, 0.7), 0.85); burn = g.math("MAXIMUM", burn, spot)
    c = g.mix(burn, c, g.mix(g.noise(8, 3), "#3a2010", "#6b431a")); c = g.mix(g.math("MULTIPLY", pores, 0.72), c, "#5a3a0c"); c = g.mix(g.math("MULTIPLY", fine, 0.3), c, "#7a5114")
    g.bump((g.math("SUBTRACT", 1.0, pores), 0.07, 0.9), (g.math("SUBTRACT", 1.0, fine), 0.03, 0.6)); return g.out(c, g.math("SUBTRACT", 0.96, g.math("MULTIPLY", wet, 0.5)), 0.0)

def solder(name="solder", dull=0.0):
    g = G(name, "#d5dade", 0.24, 1.0); n = g.noise(6, 4, 0.6); c = g.mix(g.step(n, 0.4, 0.75, 0, 0.5), "#dce0e3", "#a4a9ad"); c = g.mix(g.math("MULTIPLY", g.cavity(0.05, 0.4, 0.95), 0.75), c, "#3a3a3c"); return g.out(c, g.math("MULTIPLY_ADD", n, 0.3, 0.14 + dull), 1.0)
