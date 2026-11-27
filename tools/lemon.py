# Blender 5.x: a lemon on flat magenta, two clips, for the keyed-subject pipeline demo.
#   blender -b -P tools/lemon.py -- <out_dir> [idle|roll|both] [size]
# idle: 72-frame loop (frame 1 == frame 73), slow spin + bob, lemon centred.
# roll: 48 frames, the lemon tumbles toward the camera until it fills the frame (for the zoom-through).
# The background is pure magenta (camera rays only); lights and reflections see a neutral grey world,
# so the lemon carries no magenta spill. Keying then works exactly as on an AI clip shot on magenta.
import bpy, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "//lemon"
WHICH = argv[1] if len(argv) > 1 else "both"
SIZE = int(argv[2]) if len(argv) > 2 else 720

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x = sc.render.resolution_y = SIZE
sc.render.fps = 24
sc.render.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "Standard"

# --- lemon mesh: a revolved profile with pointed nubs at both ends ---
import bmesh
me = bpy.data.meshes.new("lemon"); ob = bpy.data.objects.new("lemon", me); sc.collection.objects.link(ob)
bm = bmesh.new()
rings, segs, L, R = 64, 96, 1.0, 0.72
verts = []
for i in range(rings + 1):
    t = i / rings                     # 0..1 along the long axis
    z = (t * 2 - 1) * L
    body = max(0.0, 1 - (abs(z) / L) ** 2.2) ** 0.55
    nub = math.exp(-((abs(z) - L * 0.97) / 0.07) ** 2) * 0.10   # little teats at the ends
    r = R * body + nub * (1 - body)
    ring = []
    for j in range(segs):
        a = j / segs * math.tau
        ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z * 1.12)))
    verts.append(ring)
for i in range(rings):
    for j in range(segs):
        a, b = verts[i][j], verts[i][(j + 1) % segs]
        c, d = verts[i + 1][(j + 1) % segs], verts[i + 1][j]
        bm.faces.new((a, b, c, d))
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
ob.rotation_euler = (0, math.radians(90), 0)   # long axis horizontal

# --- peel material: yellow, slightly waxy, pitted with pores ---
mat = bpy.data.materials.new("peel"); mat.use_nodes = True; ob.data.materials.append(mat)
nt = mat.node_tree; N = nt.nodes; Lk = nt.links
bsdf = N["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.98, 0.72, 0.04, 1)
bsdf.inputs["Roughness"].default_value = 0.38
bsdf.inputs["Coat Weight"].default_value = 0.25
bsdf.inputs["Coat Roughness"].default_value = 0.2
bsdf.inputs["Subsurface Weight"].default_value = 0.15
bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.6, 0.2)
vor = N.new("ShaderNodeTexVoronoi"); vor.inputs["Scale"].default_value = 90
noi = N.new("ShaderNodeTexNoise"); noi.inputs["Scale"].default_value = 6
mix = N.new("ShaderNodeMath"); mix.operation = "ADD"
Lk.new(vor.outputs["Distance"], mix.inputs[0]); Lk.new(noi.outputs["Fac"], mix.inputs[1])
bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.35; bump.inputs["Distance"].default_value = 0.02
Lk.new(mix.outputs[0], bump.inputs["Height"]); Lk.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
# a touch of green toward one end, as real lemons have
grad = N.new("ShaderNodeTexGradient"); tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ")
ramp = N.new("ShaderNodeValToRGB")
Lk.new(tc.outputs["Object"], sep.inputs[0])
mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.6; mr.inputs["From Max"].default_value = 1.15
Lk.new(sep.outputs["Z"], mr.inputs["Value"])
ramp.color_ramp.elements[0].color = (0.98, 0.72, 0.04, 1)
ramp.color_ramp.elements[1].color = (0.62, 0.66, 0.06, 1)
Lk.new(mr.outputs["Result"], ramp.inputs["Fac"]); Lk.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

# --- a leaf on the stem end, so the spin reads ---
bpy.ops.mesh.primitive_plane_add(size=1)
leaf = bpy.context.object; leaf.name = "leaf"
leaf.scale = (0.55, 0.22, 1)
leaf.location = (1.12, 0, 0.18); leaf.rotation_euler = (math.radians(20), math.radians(-35), math.radians(10))
sub = leaf.modifiers.new("s", "SUBSURF"); sub.levels = 2
sw = leaf.modifiers.new("b", "SIMPLE_DEFORM"); sw.deform_method = "BEND"; sw.angle = math.radians(40)
lm = bpy.data.materials.new("leaf"); lm.use_nodes = True
lm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.05, 0.28, 0.06, 1)
lm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.45
leaf.data.materials.append(lm)
leaf.parent = ob; leaf.matrix_parent_inverse = ob.matrix_world.inverted()

# --- world: magenta to the camera, neutral grey to everything else ---
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
wn = w.node_tree.nodes; wl = w.node_tree.links
bg_cam = wn["Background"]; bg_cam.inputs["Color"].default_value = (1, 0, 1, 1); bg_cam.inputs["Strength"].default_value = 1
bg_env = wn.new("ShaderNodeBackground"); bg_env.inputs["Color"].default_value = (0.55, 0.55, 0.58, 1); bg_env.inputs["Strength"].default_value = 0.6
lp = wn.new("ShaderNodeLightPath"); mx = wn.new("ShaderNodeMixShader")
wl.new(lp.outputs["Is Camera Ray"], mx.inputs["Fac"])
wl.new(bg_env.outputs[0], mx.inputs[1]); wl.new(bg_cam.outputs[0], mx.inputs[2])
wl.new(mx.outputs[0], wn["World Output"].inputs["Surface"])

def light(name, kind, loc, energy, size=2.0, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == "AREA": d.size = size
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o
light("key", "AREA", (3, -4, 4), 900, 3, (1, 0.96, 0.9))
light("rim", "AREA", (-4, 3, 2), 700, 2, (0.9, 0.95, 1))
light("fill", "AREA", (-3, -5, -1), 150, 4)

cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 50
cam = bpy.data.objects.new("cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -7.2, 0.4); cam.rotation_euler = (math.radians(87), 0, 0)

def render(name, f0, f1):
    os.makedirs(os.path.join(OUT, name), exist_ok=True)
    sc.frame_start, sc.frame_end = f0, f1
    sc.render.filepath = os.path.join(OUT, name, "f")
    bpy.ops.render.render(animation=True)

def key(obj, f, **kw):
    for k, v in kw.items(): setattr(obj, k, v)
    for k in kw: obj.keyframe_insert(k if k != "location" else "location", frame=f)

if WHICH in ("idle", "both"):
    # 72-frame loop: one full turn about the vertical axis plus a gentle bob; frame 73 equals frame 1.
    ob.animation_data_clear()
    for f in range(1, 74):
        t = (f - 1) / 72
        ob.rotation_euler = (math.radians(12) * math.sin(t * math.tau), math.radians(90), t * math.tau)
        ob.location = (0, 0, 0.08 * math.sin(t * math.tau))
        ob.keyframe_insert("rotation_euler", frame=f); ob.keyframe_insert("location", frame=f)
    for fc in ob.animation_data.action.fcurves if hasattr(ob.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points: k.interpolation = "LINEAR"
    render("idle", 1, 72)

if WHICH in ("roll", "both"):
    # Tumbles from the idle pose straight at the lens; ease-in so it accelerates like a throw.
    ob.animation_data_clear()
    for f in range(1, 49):
        t = (f - 1) / 47
        e = t ** 2.2
        ob.rotation_euler = (e * math.tau * 1.4, math.radians(90), e * math.radians(160))
        ob.location = (0, -6.7 * e, 0.4 * e)
        ob.keyframe_insert("rotation_euler", frame=f); ob.keyframe_insert("location", frame=f)
    render("roll", 1, 48)
print("done", OUT)
