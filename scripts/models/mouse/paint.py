"""Materials for the bake. `panel` = surface coordinates of each panel (x, y) and distance to its edge (z)."""
def _tools(t):
    N, K = t.nodes, t.links
    def put(sock, v): K.new(v, sock) if hasattr(v, "is_output") else setattr(sock, "default_value", v)
    def math(op, a, b=0.0, c=0.0):
        n = N.new("ShaderNodeMath"); n.operation = op; [put(n.inputs[i], v) for i, v in enumerate((a, b, c))]; return n.outputs[0]
    def ramp(x, a, b, lo=0.0, hi=1.0):
        n = N.new("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP"; [put(n.inputs[i], v) for i, v in enumerate((x, a, b, lo, hi))]; return n.outputs[0]
    def noise(vec, scale, detail=2.0, dist=0.0): n = N.new("ShaderNodeTexNoise"); K.new(vec, n.inputs["Vector"]); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Distortion"].default_value = dist; return n.outputs[0]
    def mapped(vec, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)): n = N.new("ShaderNodeMapping"); n.vector_type = "TEXTURE"; K.new(vec, n.inputs[0]); n.inputs[1].default_value, n.inputs[2].default_value, n.inputs[3].default_value = loc, rot, scale; return n.outputs[0]
    def attr(name): n = N.new("ShaderNodeAttribute"); n.attribute_name = name; return n.outputs["Vector"]
    def split(v): n = N.new("ShaderNodeSeparateXYZ"); K.new(v, n.inputs[0]); return n.outputs
    def obj(): return N.new("ShaderNodeTexCoord").outputs["Object"]
    def tint(fac, a, b): n = N.new("ShaderNodeMix"); n.data_type = "RGBA"; put(n.inputs[0], fac); n.inputs[6].default_value, n.inputs[7].default_value = bl.srgb(a), bl.srgb(b); return n.outputs[2]
    def bump(h, dist, strength=1.0): n = N.new("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist; K.new(h, n.inputs["Height"]); return n.outputs[0]
    return put, math, ramp, noise, mapped, attr, split, obj, tint, bump, N, K

def materials():
    import math as M
    out = []
    # satin shell: one even blue. Only the gloss tells where the hand rests: polished under the palm and the fingertips, with faint prints
    m, t, b = bl.mat("shell", "#274263", 0.42); put, op, ramp, noise, mapped, attr, split, obj, tint, bump, N, K = _tools(t); q = attr("panel"); r = 0.43
    def far(v): n = N.new("ShaderNodeVectorMath"); n.operation = "LENGTH"; K.new(v, n.inputs[0]); return n.outputs["Value"]
    for x, y, a, sx, sy, amount in ((0.35, -1.25, 0.2, 1.3, 1.6, 0.07), (-0.70, 1.75, 0.1, 0.36, 0.95, 0.055), (0.80, 1.80, -0.1, 0.40, 1.0, 0.055)): r = op("SUBTRACT", r, op("MULTIPLY", ramp(far(mapped(q, (x, y, 0), (0, 0, a), (sx, sy, 1e6))), 1.0, 0.1), amount))
    for x, y, a in ((-0.70, 1.80, 0.15), (0.82, 1.95, -0.2), (0.72, 1.35, -0.1)):
        v = mapped(q, (x, y, 0), (0, 0, a), (0.21, 0.29, 1e6)); w = N.new("ShaderNodeTexWave"); w.wave_type = "RINGS"; w.rings_direction = "Z"; K.new(mapped(v, (0.1, -0.25, 0)), w.inputs["Vector"]); w.inputs["Scale"].default_value = 1.7; w.inputs["Distortion"].default_value = 3.0; w.inputs["Detail"].default_value = 0.0
        r = op("ADD", r, op("MULTIPLY", ramp(far(v), 1.0, 0.6), op("MULTIPLY", w.outputs[1], 0.035)))
    put(b.inputs["Roughness"], r); out.append(m)
    # slate plastic, half gloss; its rounded edges are worn brighter, so that they catch the lamp
    m, t, b = bl.mat("dark", "#1d232c", 0.5); put, op, ramp, noise, mapped, attr, split, obj, tint, bump, N, K = _tools(t); e_ = ramp(split(attr("panel"))[2], 0.0, 0.05); put(b.inputs["Roughness"], op("ADD", 0.27, op("MULTIPLY", e_, 0.13))); put(b.inputs["Base Color"], tint(e_, "#5a6878", "#2f3945")); out.append(m)
    # rubber: dull and darker. The ribs are cut by parallel planes, so they stay straight on the curved rest
    m, t, b = bl.mat("rubber", "#1a1f26", 0.8); put, op, ramp, noise, mapped, attr, split, obj, tint, bump, N, K = _tools(t); x_, y_, z_ = split(obj()); e_ = split(attr("panel"))[2]; wave = op("SINE", op("MULTIPLY", op("ADD", op("MULTIPLY", y_, 0.975), op("MULTIPLY", z_, 0.22)), 2 * M.pi / 0.135)); rib = op("MULTIPLY", ramp(wave, -0.6, 0.6), ramp(e_, 0.08, 0.2))
    K.new(bump(rib, 0.035), b.inputs["Normal"]); put(b.inputs["Roughness"], op("SUBTRACT", 0.86, op("MULTIPLY", rib, 0.28))); put(b.inputs["Base Color"], tint(rib, "#171b21", "#37404b")); out.append(m)
    # orange keys, polished where the thumb presses
    m, t, b = bl.mat("orange", "#e8730f", 0.45); put, op, ramp, noise, mapped, attr, split, obj, tint, bump, N, K = _tools(t); e_ = split(attr("panel"))[2]; put(b.inputs["Roughness"], op("ADD", op("SUBTRACT", 0.54, op("MULTIPLY", ramp(e_, 0.02, 0.22), 0.06)), op("MULTIPLY", op("SUBTRACT", noise(obj(), 2.2, 2.0), 0.5), 0.07))); put(b.inputs["Base Color"], tint(ramp(noise(obj(), 1.2), 0.3, 0.7), "#d95f08", "#e0670a")); out.append(m)
    # turned steel
    m, t, b = bl.mat("steel", "#c9d1da", 0.3, 1.0); put, op, ramp, noise, mapped, attr, split, obj, tint, bump, N, K = _tools(t); e_ = split(attr("panel"))[2]; put(b.inputs["Roughness"], op("SUBTRACT", 0.46, op("MULTIPLY", ramp(e_, 0.1, 0.9), 0.2))); put(b.inputs["Base Color"], tint(ramp(e_, 0.1, 0.9), "#6f7782", "#ccd4dd")); out.append(m)
    return out + [bl.mat(n, c, r)[0] for n, c, r in (("core", "#050608", .95), ("feet", "#d8d8d2", .5), ("mark", "#c9d1da", .5), ("ink", "#1d232c", .55), ("web", "#20262e", .6))]
