"""Shared Blender helpers. In build.py:  import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lib")); import bl

Blender is Z up; the exporter turns it into Y up: Blender (x, y, z) -> site (x, z, -y). The side that faces the reader is -Y.
Units: 1 = 1.9 cm. Everything rests on z = 0.
"""
import math, os, sys
import bpy, numpy as np
from mathutils import Vector

HERE = lambda f: os.path.dirname(os.path.abspath(f))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.use_denoising = False
    s.render.threads_mode = "FIXED"; s.render.threads = 6
    return s

def srgb(h):
    """'#rrggbb' -> linear RGBA for a shader socket."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1)

def mat(name, color, rough=0.5, metal=0.0, **sockets):
    """Principled material. Returns (material, node_tree, principled) so that you can wire noise, bump, wear... into it."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k, v in sockets.items(): b.inputs[k].default_value = v
    return m, t, b

def obj(name, verts, faces, material=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if material: me.materials.append(material)
    return o

def active(o, *others):
    bpy.ops.object.select_all(action="DESELECT")
    for x in (o, *others): x.select_set(True)
    bpy.context.view_layer.objects.active = o

def apply(o):
    """Bake modifiers, rotation and scale into the mesh."""
    active(o); bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return bpy.context.view_layer.objects.active

def bevel(o, w=0.03, seg=2, angle=35):
    """Real edges catch light. Call it on every hard-surface part. Adds weighted normals so that flat faces stay flat."""
    m = o.modifiers.new("bevel", "BEVEL"); m.width = w; m.segments = seg; m.limit_method = "ANGLE"; m.angle_limit = math.radians(angle); m.harden_normals = False
    active(o); bpy.ops.object.shade_smooth(); n = o.modifiers.new("wn", "WEIGHTED_NORMAL"); n.keep_sharp = True; return o

def join(name, objs):
    objs = [apply(o) for o in objs]; active(*objs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; return o

def tris(o):
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

def unwrap(objs, margin=0.012, angle=66):
    """One shared UV atlas for all of `objs`."""
    active(*objs); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=margin); bpy.ops.object.mode_set(mode="OBJECT")

def _image(name, size, data=True):
    i = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False); i.colorspace_settings.name = "Non-Color" if data else "sRGB"; return i

def _target(objs, img):
    for m in {s.material for o in objs for s in o.material_slots if s.material}:
        t = m.node_tree; n = t.nodes.get("BAKE") or t.nodes.new("ShaderNodeTexImage"); n.name = "BAKE"; n.image = img
        for x in t.nodes: x.select = False
        n.select = True; t.nodes.active = n

def _emit(mats, socket):
    """Route one Principled input to the output as light, so that metals bake their real colour too. Returns the undo."""
    undo = []
    for m in mats:
        t = m.node_tree; b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED"); out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); s = b.inputs[socket]
        e = t.nodes.new("ShaderNodeEmission")
        if s.is_linked: t.links.new(s.links[0].from_socket, e.inputs["Color"])
        else: v = s.default_value; e.inputs["Color"].default_value = tuple(v) if hasattr(v, "__len__") else (v, v, v, 1)
        t.links.new(e.outputs[0], out.inputs["Surface"]); undo.append((t, b, out, e))
    def back():
        for t, b, out, e in undo: t.links.new(b.outputs[0], out.inputs["Surface"]); t.nodes.remove(e)
    return back

def bake(objs, out, size=1024, high=None, cage=0.06, ao=0.85, ao_distance=1.6):
    """Bake materials of `objs` (or of the detailed meshes `high` onto them) into out/{base,orm,normal}.png, one atlas.
    Afterwards every object carries a single material called 'atlas'. Parts that must move or keep their own material: leave them out."""
    margin = max(2, round(size * 0.005))  # must stay under half of the gap that unwrap() leaves between islands
    s = bpy.context.scene; os.makedirs(out, exist_ok=True); src = list(high) if high else list(objs); mats = {x.material for o in src for x in o.material_slots if x.material}
    if high:
        for o in objs:
            if not o.data.materials: o.data.materials.append(bpy.data.materials.new("low")); o.data.materials[0].use_nodes = True
    s.render.bake.use_selected_to_active = bool(high); s.render.bake.cage_extrusion = cage; s.render.bake.max_ray_distance = cage * 2.5; s.render.bake.margin = margin
    def run(img, kind, samples):
        s.cycles.samples = samples
        for i, o in enumerate(objs):
            _target([o], img); s.render.bake.use_clear = i == 0; active(o)
            if high:
                for h in high: h.select_set(True)
            bpy.ops.object.bake(type=kind, use_clear=i == 0, margin=margin, use_selected_to_active=bool(high), cage_extrusion=cage)
        a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(size, size, 4)
    base = _image("base", size, data=False); b1 = _emit(mats, "Base Color"); run(base, "EMIT", 4); b1()
    b2 = _emit(mats, "Roughness"); ro = run(_image("ro", size), "EMIT", 4); b2(); b3 = _emit(mats, "Metallic"); me = run(_image("me", size), "EMIT", 4); b3()
    s.world = s.world or bpy.data.worlds.new("w"); s.world.light_settings.distance = ao_distance; oc = run(_image("oc", size), "AO", 64)
    nm = _image("normal", size); run(nm, "NORMAL", 8)
    orm = _image("orm", size); p = np.ones((size, size, 4), np.float32); p[..., 0] = 1 - ao * (1 - oc[..., 0]); p[..., 1] = ro[..., 0]; p[..., 2] = me[..., 0]; orm.pixels.foreach_set(p.ravel()); orm.update()
    for i, n in ((base, "base"), (orm, "orm"), (nm, "normal")): i.filepath_raw = os.path.join(out, n + ".png"); i.file_format = "PNG"; i.save()
    a = bpy.data.materials.new("atlas"); a.use_nodes = True
    for o in objs: o.data.materials.clear(); o.data.materials.append(a); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons)); o.data.update()

def export(path, objs):
    """Write raw.glb. Object names become node names: the site finds moving parts by name."""
    active(*objs); bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_animations=False, export_texcoords=True, export_normals=True, export_tangents=False)
    print("TRIS", {o.name: tris(o) for o in objs})
