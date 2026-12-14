# Video 20 modhera: procedural toon Modhera Sun Temple, stills and animation (EEVEE).
# usage: blender -b --factory-startup -P build.py --python-exit-code 1 -- --shots 0,1,t1 --res 720x1280 --out DIR [--samples 16] [--blend]
# log 2026-12-13: v2 per PLAN.md (backup build_v1_backup.py).
# timing: v1 baseline shot_3 1.6 s, t1 3.0 s. v2 scene build 3.3 s, lines 3.6-10.6 s, thumbs 7.8-11.2 s, full set about 2.5 min.
# characters: v1 construction and colours, composited over the AgX environment (char_pass); --checkonly skips rendering.
# East = +X. Axis y=0. Kund east, torana, sabha mandapa, gudha mandapa + sanctum west.
import tempfile
import numpy as np
import bpy, bmesh, sys, math, random, time, os, colorsys
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d):
    return argv[argv.index(k) + 1] if k in argv else d
SHOTS = arg('--shots', '0').split(',')
RES = [int(v) for v in arg('--res', '720x1280').split('x')]
OUT = arg('--out', os.path.join(os.path.dirname(__file__), '..', 'frames'))
SAMPLES = int(arg('--samples', '16'))
FAST = '--fast' in argv
if FAST:
    SAMPLES = 8
    if '--res' not in argv: RES = [360, 640]
STRICT, CHECKONLY = '--strict' in argv, '--checkonly' in argv
FAILS = []
os.makedirs(OUT, exist_ok=True)
R = random.Random(20)
D = math.radians

# ---------------------------------------------------------------- scene reset
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.eevee.taa_render_samples = SAMPLES
sc.eevee.use_raytracing = True
sc.eevee.use_shadows = True
sc.eevee.use_fast_gi = False
sc.eevee.ray_tracing_options.trace_max_roughness = 0.2
sc.eevee.ray_tracing_options.use_denoise = True
sc.render.resolution_x, sc.render.resolution_y = RES
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.eevee.use_fast_gi = True; sc.eevee.fast_gi_method = 'GLOBAL_ILLUMINATION'; sc.eevee.fast_gi_distance = 3.0
sc.eevee.fast_gi_ray_count = 2; sc.eevee.fast_gi_resolution = '4' if FAST else '2'
sc.eevee.shadow_ray_count = 2; sc.eevee.shadow_step_count = 8
sc.eevee.volumetric_tile_size = '8'; sc.eevee.volumetric_samples = 48; sc.eevee.volumetric_end = 500
sc.eevee.use_volumetric_shadows = True; sc.eevee.volumetric_shadow_samples = 16
sc.render.image_settings.file_format = 'PNG'
BASE = bpy.data.collections.new('BASE'); sc.collection.children.link(BASE)

# ---------------------------------------------------------------- materials
def _sock(n, ident, out=False):
    for s in (n.outputs if out else n.inputs):
        if s.identifier == ident: return s

OUTLINE = None
def outline_mat():
    global OUTLINE
    if OUTLINE: return OUTLINE
    m = bpy.data.materials.new('outline'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0.05, 0.025, 0.03, 1)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); lp = nt.nodes.new('ShaderNodeLightPath')
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); nt.links.new(e.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(mx.outputs[0], o.inputs[0])
    m.use_backface_culling = True
    try: m.use_transparent_shadow = True
    except Exception: pass
    OUTLINE = m; return m

TOON = {}
def mix(a, b, t): return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))
def mul(a, b): return tuple(a[i] * b[i] for i in range(3))
def srgb_to_linear(v): return ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
def hx(h): return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
def saturate(c, k=1.15):
    h, s_, v = colorsys.rgb_to_hsv(*c); return colorsys.hsv_to_rgb(h, min(1, s_ * k), v)

def toon(name, col, shade=None, hot=None, gain=0.40, hard=False, rim=0.0, tex=None):
    """cel ramp over (diffuse light * AO). tex: optional fn(nt, rgb_socket) -> rgb_socket for surface detail."""
    if name in TOON: return TOON[name]
    base = col
    col = saturate(col)
    shade = saturate(shade) if shade else mix(mul(col, (0.45, 0.42, 0.55)), (0.18, 0.20, 0.32), 0.25)
    mid = mix(shade, col, 0.55)
    hot = hot or mix(col, (1.0, 0.85, 0.45), 0.35)
    m = bpy.data.materials.new(name); m.use_nodes = True
    m['col'] = list(base)
    nt = m.node_tree; nt.nodes.clear()
    L = nt.links.new
    N = nt.nodes.new
    df = N('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (1, 1, 1, 1)
    s2r = N('ShaderNodeShaderToRGB'); bw = N('ShaderNodeRGBToBW')
    mt = N('ShaderNodeMath'); mt.operation = 'MULTIPLY'; mt.inputs[1].default_value = gain
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = 0.6
    aom = N('ShaderNodeMapRange'); aom.inputs['To Min'].default_value = 0.55; aom.inputs['To Max'].default_value = 1.0
    mul2 = N('ShaderNodeMath'); mul2.operation = 'MULTIPLY'
    rp = N('ShaderNodeValToRGB'); cr = rp.color_ramp; cr.interpolation = 'CONSTANT' if hard else 'LINEAR'
    cr.elements[0].position = 0.0; cr.elements[0].color = (*shade, 1)
    cr.elements[1].position = 0.18; cr.elements[1].color = (*shade, 1)
    for pos, cc in ((0.20, mid), (0.34, col), (0.80, col), (0.92, hot)):
        e = cr.elements.new(pos); e.color = (*cc, 1)
    em = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial')
    L(df.outputs[0], s2r.inputs[0]); L(s2r.outputs[0], bw.inputs[0]); L(bw.outputs[0], mt.inputs[0])
    L(ao.outputs['AO'], aom.inputs['Value']); L(mt.outputs[0], mul2.inputs[0]); L(aom.outputs[0], mul2.inputs[1])
    drive = mul2.outputs[0]
    if rim:
        lw = N('ShaderNodeLayerWeight')
        pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3
        L(lw.outputs['Facing'], pw.inputs[0])
        ml = N('ShaderNodeMath'); ml.operation = 'MULTIPLY_ADD'; ml.inputs[1].default_value = rim
        L(pw.outputs[0], ml.inputs[0]); L(drive, ml.inputs[2]); drive = ml.outputs[0]
    L(drive, rp.inputs[0])
    out = rp.outputs[0]
    if tex: out = tex(nt, out)
    L(out, em.inputs[0]); L(em.outputs[0], o.inputs[0])
    TOON[name] = m; return m

def emit(name, col, strength=1.0, alpha=None):
    if name in TOON: return TOON[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    if alpha is None:
        nt.links.new(em.outputs[0], o.inputs[0])
    else:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ad = nt.nodes.new('ShaderNodeAddShader')
        mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = alpha
        # additive glow: transparent + alpha*emission
        nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1])
        em.inputs[1].default_value = strength * alpha
        nt.links.new(ad.outputs[0], o.inputs[0])
        m.surface_render_method = 'BLENDED'
        m.use_transparency_overlap = True
    TOON[name] = m; return m

def nodes_math(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]

def nodes_map(nt, src, a, b, c, d):
    n = nt.nodes.new('ShaderNodeMapRange')
    for i, v in zip((1, 2, 3, 4), (a, b, c, d)): n.inputs[i].default_value = v
    nt.links.new(src, n.inputs[0]); return n.outputs[0]

def nodes_mix(nt, a, b, fac=1.0, blend='MIX'):
    n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend
    for sk, v in ((_sock(n, 'Factor_Float'), fac), (_sock(n, 'A_Color'), a), (_sock(n, 'B_Color'), b)):
        if isinstance(v, (int, float)): sk.default_value = v
        elif isinstance(v, tuple): sk.default_value = (*v, 1)
        else: nt.links.new(v, sk)
    return _sock(n, 'Result_Color', True)

def stone_tex(nt, rgb):
    """block joints, mottling and damp weathering near the ground."""
    geo = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], sp.inputs[0])
    cm = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(nodes_math(nt, 'ADD', sp.outputs['X'], sp.outputs['Y']), cm.inputs['X']); nt.links.new(sp.outputs['Z'], cm.inputs['Y'])
    flat = nt.nodes.new('ShaderNodeCombineXYZ')            # floors/ceilings need (x, y) joints
    nt.links.new(sp.outputs['X'], flat.inputs['X']); nt.links.new(sp.outputs['Y'], flat.inputs['Y'])
    nz = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'], nz.inputs[0])
    sel = nt.nodes.new('ShaderNodeMix'); sel.data_type = 'VECTOR'
    nt.links.new(nodes_math(nt, 'GREATER_THAN', nodes_math(nt, 'ABSOLUTE', nz.outputs['Z']), 0.7), _sock(sel, 'Factor_Float'))
    nt.links.new(cm.outputs[0], _sock(sel, 'A_Vector')); nt.links.new(flat.outputs[0], _sock(sel, 'B_Vector'))
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.016
    br.inputs['Brick Width'].default_value = 0.85; br.inputs['Row Height'].default_value = 0.34
    br.inputs['Color1'].default_value = (1.08, 1.06, 1.02, 1); br.inputs['Color2'].default_value = (0.90, 0.88, 0.87, 1)
    br.inputs['Mortar'].default_value = (0.55, 0.50, 0.52, 1)
    nt.links.new(_sock(sel, 'Result_Vector', True), br.inputs['Vector'])
    rgb = nodes_mix(nt, rgb, br.outputs['Color'], 1.0, 'MULTIPLY')
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 7
    nt.links.new(geo.outputs['Position'], no.inputs['Vector'])
    f = nodes_map(nt, no.outputs['Fac'], 0.35, 0.65, 0.91, 1.08)
    f = nodes_math(nt, 'MULTIPLY', f, nodes_map(nt, sp.outputs['Z'], 0.0, 2.5, 0.90, 1.0))
    return nodes_mix(nt, rgb, f, 1.0, 'MULTIPLY')

def mottle(scale, col_b, lo=0.45, hi=0.58):
    def fn(nt, rgb):
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 5
        nt.links.new(geo.outputs['Position'], no.inputs['Vector'])
        tint = nodes_mix(nt, (1, 1, 1), col_b, nodes_map(nt, no.outputs['Fac'], lo, hi, 0.0, 1.0))
        return nodes_mix(nt, rgb, tint, 1.0, 'MULTIPLY')
    return fn

# palette
STONE = toon('stone', (0.74, 0.40, 0.14), shade=(0.17, 0.13, 0.18), tex=lambda n, c: stone_tex(n, c))
STONE2 = toon('stone2', (0.48, 0.21, 0.07), shade=(0.11, 0.08, 0.13), tex=lambda n, c: stone_tex(n, c))
STONE3 = toon('stone3', (0.84, 0.54, 0.24), shade=(0.23, 0.18, 0.23), tex=lambda n, c: stone_tex(n, c))
DARK = emit('void', (0.035, 0.02, 0.03))
GRASS = toon('grass', hx('#2F6B3A'), shade=hx('#0F3B34'))
GRASS2 = toon('grass2', hx('#7FA83C'), shade=hx('#1F4A40'))
DIRT = toon('dirt', (0.55, 0.33, 0.16), shade=(0.10, 0.09, 0.14))
TRUNK = toon('trunk', (0.20, 0.11, 0.06), shade=(0.05, 0.035, 0.05))
LEAF = toon('leaf', hx('#2E8B57'), shade=hx('#0F3B34'))
LEAF2 = toon('leaf2', hx('#7A8B3A'), shade=hx('#2C3A33'))
GOLD = toon('gold', (0.90, 0.55, 0.08), shade=(0.30, 0.14, 0.04), hot=(1.0, 0.90, 0.5))

# ---------------------------------------------------------------- mesh builder
class B:
    def __init__(s): s.bm = bmesh.new()
    def _mark(s, n0, mi, smooth=False):
        s.bm.faces.ensure_lookup_table()
        for f in s.bm.faces[n0:]:
            f.material_index = mi; f.smooth = smooth
    def box(s, c, size, mi=0, rz=0.0, ry=0.0, rx=0.0):
        n0 = len(s.bm.faces)
        M = Matrix.Translation(c) @ Euler((rx, ry, rz)).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))
        bmesh.ops.create_cube(s.bm, size=1, matrix=M); s._mark(n0, mi)
    def cyl(s, c, r1, r2, h, seg=8, mi=0, rot=(0, 0, 0), smooth=False):
        n0 = len(s.bm.faces)
        M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
        bmesh.ops.create_cone(s.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=M)
        s._mark(n0, mi, smooth)
    def sph(s, c, r, sc=(1, 1, 1), mi=0, rot=(0, 0, 0), seg=(20, 12)):
        n0 = len(s.bm.faces)
        M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1))
        bmesh.ops.create_uvsphere(s.bm, u_segments=seg[0], v_segments=seg[1], radius=r, matrix=M)
        s._mark(n0, mi, True)
    def torus(s, c, R1, r, mi=0, rot=(0, 0, 0), seg=(24, 8), sc=(1, 1, 1)):
        bm = s.bm; n0 = len(bm.faces)
        M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1))
        vs = []
        for i in range(seg[0]):
            a = 2 * math.pi * i / seg[0]
            row = []
            for j in range(seg[1]):
                b2 = 2 * math.pi * j / seg[1]
                p = Vector(((R1 + r * math.cos(b2)) * math.cos(a), (R1 + r * math.cos(b2)) * math.sin(a), r * math.sin(b2)))
                row.append(bm.verts.new(M @ p))
            vs.append(row)
        for i in range(seg[0]):
            for j in range(seg[1]):
                bm.faces.new((vs[i][j], vs[(i + 1) % seg[0]][j], vs[(i + 1) % seg[0]][(j + 1) % seg[1]], vs[i][(j + 1) % seg[1]]))
        s._mark(n0, mi, True)
    def obj(s, name, mats, coll=None, outline=0.04, loc=(0, 0, 0), parent=None, bevel=False):
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for m in mats: me.materials.append(m)
        o = bpy.data.objects.new(name, me); o.location = loc
        (coll or BASE).objects.link(o)
        if parent: o.parent = parent
        if bevel:
            bv = o.modifiers.new('bv', 'BEVEL'); bv.width = 0.025; bv.segments = 1; bv.limit_method = 'ANGLE'
        if outline: add_outline(o, outline)
        return o

def add_outline(o, t):
    n = len(o.data.materials)
    for _ in range(n): o.data.materials.append(outline_mat())
    md = o.modifiers.new('ol', 'SOLIDIFY'); md.thickness = t; md.offset = 1
    md.use_flip_normals = True; md.material_offset = n; md.use_rim = False

def inst(src, loc, rz=0.0, coll=None, scale=1.0):
    o = src.copy(); o.location = loc; o.rotation_euler = (0, 0, rz); o.scale = (scale,) * 3
    (coll or BASE).objects.link(o); return o

# ---------------------------------------------------------------- temple parts
def spire_mesh(name, w, h, tiers=5, coll=None):
    """Nagara spire: tapered tiers with corner miniatures, amalaka + kalasha."""
    b = B()
    z = 0.0
    for i in range(tiers):
        f = 1 - i / (tiers + 1.2)
        th = h / tiers
        b.box((0, 0, z + th * 0.42), (w * f, w * f, th * 0.84), mi=0)
        b.box((0, 0, z + th * 0.9), (w * f * 1.08, w * f * 1.08, th * 0.2), mi=1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                b.cyl((sx * w * f * 0.5, sy * w * f * 0.5, z + th * 1.0), w * f * 0.11, w * f * 0.02, th * 0.5, seg=6, mi=0)
        for k in (-1, 1):  # vertical offsets, carved ribs
            b.box((k * w * f * 0.22, -w * f * 0.52, z + th * 0.42), (w * f * 0.12, w * 0.04, th * 0.7), mi=1)
            b.box((k * w * f * 0.22, w * f * 0.52, z + th * 0.42), (w * f * 0.12, w * 0.04, th * 0.7), mi=1)
            b.box((-w * f * 0.52, k * w * f * 0.22, z + th * 0.42), (w * 0.04, w * f * 0.12, th * 0.7), mi=1)
            b.box((w * f * 0.52, k * w * f * 0.22, z + th * 0.42), (w * 0.04, w * f * 0.12, th * 0.7), mi=1)
        z += th
    f = 1 - tiers / (tiers + 1.2)
    b.cyl((0, 0, z + w * 0.06), w * f * 0.62, w * f * 0.62, w * 0.12, seg=16, mi=1)  # amalaka
    b.cyl((0, 0, z + w * 0.06), w * f * 0.5, w * f * 0.5, w * 0.16, seg=16, mi=0)
    b.cyl((0, 0, z + w * 0.2), w * f * 0.18, w * f * 0.05, w * 0.22, seg=10, mi=2)  # kalasha
    return b.obj(name, [STONE, STONE2, GOLD], coll, outline=0.03 * w)

def pillar_mesh(name, h=4.0, coll=None):
    b = B()
    b.box((0, 0, 0.25), (0.75, 0.75, 0.5), 1)
    b.box((0, 0, 0.6), (0.62, 0.62, 0.2), 0)
    b.cyl((0, 0, 0.7 + (h - 1.5) / 2), 0.27, 0.25, h - 1.5, seg=8, mi=0)
    for t in (0.25, 0.5, 0.75):
        b.cyl((0, 0, 0.7 + (h - 1.5) * t), 0.32, 0.32, 0.12, seg=8, mi=1)
    for t in (0.37, 0.62):  # carved figure niches as little boxes all round
        for a in range(4):
            r = 0.27
            b.box((r * math.cos(a * math.pi / 2), r * math.sin(a * math.pi / 2), 0.7 + (h - 1.5) * t), (0.12, 0.12, 0.22), 2, rz=a * math.pi / 2)
    b.box((0, 0, h - 0.65), (0.6, 0.6, 0.3), 1)
    b.box((0, 0, h - 0.35), (0.9, 0.9, 0.18), 0)
    b.box((0, 0, h - 0.15), (1.2, 0.32, 0.3), 1)
    b.box((0, 0, h - 0.15), (0.32, 1.2, 0.3), 1)
    return b.obj(name, [STONE, STONE2, STONE3], coll, outline=0.025)

def shrine_mesh(name, coll=None):
    """Small kund shrine (devkulika): plinth, 4 posts, spire."""
    b = B()
    b.box((0, 0, 0.2), (1.4, 1.4, 0.4), 1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box((sx * 0.5, sy * 0.5, 0.95), (0.18, 0.18, 1.1), 0)
    b.box((0, 0, 0.8), (0.8, 0.8, 0.8), 3)
    b.box((0, 0, 1.55), (1.5, 1.5, 0.18), 1)
    for i in range(4):
        f = 1 - i * 0.2
        b.box((0, 0, 1.75 + i * 0.28), (1.2 * f, 1.2 * f, 0.26), 0)
    b.cyl((0, 0, 2.95), 0.28, 0.28, 0.12, seg=12, mi=1)
    b.cyl((0, 0, 3.12), 0.08, 0.02, 0.25, seg=8, mi=2)
    return b.obj(name, [STONE, STONE2, GOLD, DARK], coll, outline=0.03, bevel=True)

def frieze_ring(b, x0, x1, y0, y1, z, h, step, mi, depth=0.12, skip=None):
    """little carved panels along the 4 sides of a rectangle."""
    for side in range(4):
        if side < 2:
            y = y0 if side == 0 else y1; n = int((x1 - x0) / step)
            for i in range(n):
                x = x0 + (i + 0.5) * (x1 - x0) / n
                if skip and skip(x, y): continue
                b.box((x, y + (-depth if side == 0 else depth) * 0.5, z), (step * 0.55, depth, h), mi)
        else:
            x = x0 if side == 2 else x1; n = int((y1 - y0) / step)
            for i in range(n):
                y = y0 + (i + 0.5) * (y1 - y0) / n
                if skip and skip(x, y): continue
                b.box((x + (-depth if side == 2 else depth) * 0.5, y, z), (depth, step * 0.55, h), mi)

def moulded_platform(name, x0, x1, y0, y1, h, coll=None, stairs_east=False, stair_w=4):
    b = B()
    cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    b.box((cx, cy, h * 0.5), (w, d, h), 0)
    for i, t in enumerate((0.12, 0.35, 0.62, 0.9)):
        g = 0.25 if i % 2 == 0 else 0.12
        b.box((cx, cy, h * t), (w + g, d + g, h * 0.08), 1)
    frieze_ring(b, x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, h * 0.5, h * 0.18, 0.7, 2, 0.1,
                skip=(lambda x, y: stairs_east and abs(y) < stair_w / 2 + 0.3 and x > x1 - 0.5))
    if stairs_east:
        n = int(h / 0.25)
        for i in range(n):
            b.box((x1 + (n - i) * 0.35 - 0.15, cy, (i + 0.5) * 0.25), (0.35, stair_w, 0.25), 2)
        for s in (-1, 1):
            b.box((x1 + n * 0.17, cy + s * (stair_w / 2 + 0.2), h * 0.4), (n * 0.35, 0.4, h * 0.8), 1)
    return b.obj(name, [STONE, STONE2, STONE3], coll, outline=0.04, bevel=True)

WATER_M = []
# ---------------------------------------------------------------- build temple
KX0, KX1, KY = 24.0, 52.0, 16.0   # kund outer rect
KLEV, KSTEP = 7, 1.0
KIN = 1.45
WATER_Z = -(KLEV - 1) * KSTEP - 0.3

def build_kund():
    WATER = WATER_M[0]
    b = B()
    for k in range(KLEV):
        x0, x1, y0, y1 = KX0 + k * KIN, KX1 - k * KIN, -KY + k * KIN, KY - k * KIN
        z = -k * KSTEP
        wdt = KIN
        cx = (x0 + x1) / 2
        # frame of 4 slabs (top surface at z)
        b.box((cx, y0 + wdt / 2, z - 0.5), (x1 - x0, wdt, 1.0), k % 2)
        b.box((cx, y1 - wdt / 2, z - 0.5), (x1 - x0, wdt, 1.0), k % 2)
        b.box((x0 + wdt / 2, 0, z - 0.5), (wdt, y1 - y0 - 2 * wdt, 1.0), k % 2)
        b.box((x1 - wdt / 2, 0, z - 0.5), (wdt, y1 - y0 - 2 * wdt, 1.0), k % 2)
        # riser trim line
        b.box((cx, y0 + wdt, z - 0.06), (x1 - x0 - 2 * wdt, 0.08, 0.1), 2)
        b.box((cx, y1 - wdt, z - 0.06), (x1 - x0 - 2 * wdt, 0.08, 0.1), 2)
        # geometric flights: little step-pyramids on the long sides
        if k in (1, 3, 5):
            n = int((x1 - x0) / 4.2)
            for i in range(n):
                x = x0 + (i + 0.5) * (x1 - x0) / n
                for side in (y0 + wdt * 0.5, y1 - wdt * 0.5):
                    for j in range(3):
                        b.box((x, side, z + 0.12 + j * 0.2), (1.9 - j * 0.55, wdt * (0.95 - j * 0.25), 0.2), 2 - j % 2)
    # bottom basin
    k = KLEV - 1
    b.box(((KX0 + KX1) / 2, 0, WATER_Z - 1.2), (KX1 - KX0 - 2 * k * KIN, 2 * KY - 2 * k * KIN, 1.0), 1)
    o = b.obj('kund', [STONE, STONE3, STONE2], outline=0.035, bevel=True)
    # shrines on terraces
    sh = shrine_mesh('shrine_src')
    sh.location = (0, 0, -100)
    for k in (2, 4):
        x0, x1, y0, y1 = KX0 + k * KIN, KX1 - k * KIN, -KY + k * KIN, KY - k * KIN
        z = -k * KSTEP
        n = int((x1 - x0) / 3.3)
        for i in range(n):
            x = x0 + (i + 0.5) * (x1 - x0) / n
            inst(sh, (x, y0 + KIN * 0.5, z), scale=0.8 if k == 4 else 0.95)
            inst(sh, (x, y1 - KIN * 0.5, z), scale=0.8 if k == 4 else 0.95)
        m = int((y1 - y0) / 4.0)
        for i in range(1, m - 1):
            y = y0 + (i + 0.5) * (y1 - y0) / m
            if abs(y) < 2.5: continue
            inst(sh, (x1 - KIN * 0.5, y, z), scale=0.85)
            inst(sh, (x0 + KIN * 0.5, y, z), scale=0.85)
    # bigger corner + east shrines on the top rim
    big = shrine_mesh('shrine_big')
    big.location = (0, 0, -100)
    for p in ((KX0 + 1, -KY + 1), (KX0 + 1, KY - 1), (KX1 - 1, -KY + 1), (KX1 - 1, KY - 1), (KX1 - 1, 0)):
        inst(big, (p[0], p[1], 0), scale=1.5)
    # water
    wb = B(); wb.box(((KX0 + KX1) / 2, 0, WATER_Z), (KX1 - KX0 - 2 * (KLEV - 1) * KIN + 0.6, 2 * KY - 2 * (KLEV - 1) * KIN + 0.6, 0.02), 0)
    wb.obj('water', [WATER], outline=0)

def build_torana(x=20.5):
    b = B()
    for s in (-1, 1):
        y = s * 3.2
        b.box((x, y, 0.4), (1.3, 1.3, 0.8), 1)
        b.cyl((x, y, 4.0), 0.42, 0.38, 6.4, seg=8, mi=0)
        for t in (1.6, 3.0, 4.4, 5.8):
            b.cyl((x, y, t), 0.5, 0.5, 0.16, seg=8, mi=1)
            for a in range(8):
                b.box((x + 0.46 * math.cos(a * math.pi / 4), y + 0.46 * math.sin(a * math.pi / 4), t + 0.45), (0.12, 0.12, 0.5), 2, rz=a * math.pi / 4)
        b.box((x, y, 7.4), (1.1, 1.1, 0.5), 1)
    # makara arch: wavy series of boxes on a semicircle
    for i in range(23):
        a = math.pi * i / 22
        r = 3.0
        cy, cz = r * math.cos(a), 4.0 + 2.6 * math.sin(a)
        b.box((x, cy, cz), (0.45, 0.42, 0.42 + 0.12 * (i % 2)), 2 if i % 2 else 1, rx=a)
    b.box((x, 0, 7.9), (1.0, 8.4, 0.5), 0)
    b.box((x, 0, 8.3), (1.2, 8.8, 0.25), 1)
    for i in range(9):
        b.box((x, -3.6 + i * 0.9, 8.75), (0.6, 0.45, 0.7), 2)
        b.cyl((x, -3.6 + i * 0.9, 9.25), 0.18, 0.04, 0.35, seg=6, mi=0)
    return b.obj('torana', [STONE, STONE2, STONE3], outline=0.04, bevel=True)

HALL_X0, HALL_X1 = 5.0, 17.0
GUDHA_X0, GUDHA_X1 = -13.0, 1.5
def build_hall():
    moulded_platform('hall_plat', HALL_X0, HALL_X1, -6, 6, 1.6, stairs_east=True)
    pl = pillar_mesh('pillar_src', 4.6); pl.location = (0, 0, -100)
    xs = [6.0, 8.8, 11.6, 14.4, 16.3]
    ys = [-5.2, -2.6, 2.6, 5.2]
    pts = []
    for x in xs:
        for y in ys:
            if x in (8.8, 11.6, 14.4) and abs(y) < 3 : continue
            pts.append((x, y))
    for x in (8.8, 11.6, 14.4):
        pts += [(x, -1.6), (x, 1.6)]  # inner octagon pillars flank the axis
    for p in pts: inst(pl, (p[0], p[1], 1.6))
    # entablature + stepped roof
    b = B()
    top = 1.6 + 4.6
    b.box(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top + 0.2), (HALL_X1 - HALL_X0 + 1.2, 12.0, 0.4), 1)
    frieze_ring(b, HALL_X0 - 0.0, HALL_X1 + 1.2, -6.0, 6.0, top + 0.65, 0.5, 0.55, 2, 0.14)
    b.box(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top + 0.65), (HALL_X1 - HALL_X0 + 1.0, 11.8, 0.5), 0)
    for i in range(6):
        f = 1 - i * 0.14
        b.box(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top + 1.1 + i * 0.42), ((HALL_X1 - HALL_X0 + 1) * f, 11.8 * f, 0.36), i % 2)
        for k in range(-3, 4):
            b.cyl(((HALL_X0 + HALL_X1) / 2 + 0.6 + k * 1.6 * f, -5.9 * f, top + 1.38 + i * 0.42), 0.18, 0.05, 0.3, seg=6, mi=2)
            b.cyl(((HALL_X0 + HALL_X1) / 2 + 0.6 + k * 1.6 * f, 5.9 * f, top + 1.38 + i * 0.42), 0.18, 0.05, 0.3, seg=6, mi=2)
    b.cyl(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top + 3.8), 1.4, 1.4, 0.3, seg=16, mi=1)
    b.cyl(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top + 4.15), 0.4, 0.1, 0.5, seg=10, mi=3)
    # low parapet seats (kakshasana) between outer pillars
    for y in (-5.2, 5.2):
        b.box(((HALL_X0 + HALL_X1) / 2 + 0.6, y, 2.2), (HALL_X1 - HALL_X0, 0.35, 1.2), 2)
    b.obj('hall_roof', [STONE, STONE2, STONE3, GOLD], outline=0.04, bevel=True)
    # inner ceiling slab (so the inside reads as a hall)
    c = B(); c.box(((HALL_X0 + HALL_X1) / 2 + 0.6, 0, top - 0.05), (HALL_X1 - HALL_X0 + 1.0, 11.6, 0.1), 0)
    c.obj('hall_ceil', [STONE2], outline=0)

def build_gudha():
    moulded_platform('gudha_plat', GUDHA_X0 - 1.2, GUDHA_X1 + 3.5, -7.5, 7.5, 1.8)
    z0 = 1.8
    x0, x1, y0, y1 = GUDHA_X0, GUDHA_X1, -6.0, 6.0
    H = 7.5
    T = 0.9
    b = B()
    cx = (x0 + x1) / 2
    # walls with door on east
    b.box((cx, y0 + T / 2, z0 + H / 2), (x1 - x0, T, H), 0)
    b.box((cx, y1 - T / 2, z0 + H / 2), (x1 - x0, T, H), 0)
    b.box((x0 + T / 2, 0, z0 + H / 2), (T, y1 - y0, H), 0)
    dw, dh = 1.5, 4.2
    b.box((x1 - T / 2, (y0 - dw) / 2, z0 + H / 2), (T, -dw - y0, H), 0)
    b.box((x1 - T / 2, (y1 + dw) / 2, z0 + H / 2), (T, y1 - dw, H), 0)
    b.box((x1 - T / 2, 0, z0 + dh + (H - dh) / 2), (T, 2 * dw, H - dh), 0)
    # door frame carvings
    for s in (-1, 1):
        for j in range(3):
            b.box((x1 + 0.05 + j * 0.12, s * (dw + 0.15 + j * 0.25), z0 + dh / 2), (0.15, 0.22, dh + 0.3 + j * 0.3), 2)
    b.box((x1 + 0.2, 0, z0 + dh + 0.35), (0.35, 2 * dw + 1.6, 0.5), 1)
    # interior floor + ceiling
    b.box((cx, 0, z0 + 0.05), (x1 - x0 - 0.1, y1 - y0 - 0.1, 0.1), 1)
    b.box((cx, 0, z0 + H + 0.2), (x1 - x0 + 0.6, y1 - y0 + 0.6, 0.4), 1)
    # horizontal mouldings + niche figures on outer walls
    for t, g in ((0.08, 0.3), (0.22, 0.15), (0.5, 0.2), (0.88, 0.3), (0.97, 0.4)):
        for (c, sz) in (((cx, y0 - g / 2 + 0.01, z0 + H * t), (x1 - x0 + g, g, 0.22)),
                        ((cx, y1 + g / 2 - 0.01, z0 + H * t), (x1 - x0 + g, g, 0.22)),
                        ((x0 - g / 2 + 0.01, 0, z0 + H * t), (g, y1 - y0 + 2 * g, 0.22))):
            b.box(c, sz, 1)
        for s in (-1, 1):
            b.box((x1 + g / 2 - 0.01, s * (dw + 2.6), z0 + H * t), (g, 4.4, 0.22), 1)
    frieze_ring(b, x0, x1, y0, y1, z0 + H * 0.36, 1.2, 1.05, 2, 0.18, skip=lambda x, y: x > x1 - 0.2 and abs(y) < dw + 1.0)
    frieze_ring(b, x0, x1, y0, y1, z0 + H * 0.70, 1.0, 0.9, 2, 0.16, skip=lambda x, y: x > x1 - 0.2 and abs(y) < dw + 1.0)
    for s in (-1, 1):  # projecting buttress offsets (bhadra)
        b.box((cx, s * (6.0 + 0.3), z0 + H * 0.5), (3.2, 0.6, H * 0.96), 0)
        b.box((x0 - 0.3, s * 3.0, z0 + H * 0.5), (0.6, 1.6, H * 0.96), 0)
    b.obj('gudha', [STONE, STONE2, STONE3], outline=0.045, bevel=True)
    # spire over sanctum + porch roof
    sp = spire_mesh('shikhara', 10.0, 13.0, tiers=6)
    sp.location = ((x0 + x1) / 2 - 1.2, 0, z0 + H + 0.4)
    for s in (-1, 1):
        for t in (-1, 1):
            m = spire_mesh('urushringa', 4.0, 5.5, tiers=4)
            m.location = ((x0 + x1) / 2 - 1.2 + t * 4.2, s * 4.2, z0 + H + 0.4)
    m = spire_mesh('front_sringa', 5.0, 6.5, tiers=4); m.location = (x1 - 0.5, 0, z0 + H + 0.4)
    # porch linking hall and gudha
    p = B()
    for s in (-1, 1):
        p.box((x1 + 1.6, s * 2.0, 1.8 + 2.2), (0.6, 0.6, 4.4), 0)
        p.box((x1 + 3.4, s * 2.0, 1.8 + 2.2), (0.6, 0.6, 4.4), 0)
    p.box((x1 + 2.5, 0, 1.8 + 4.6), (3.6, 5.0, 0.5), 1)
    p.obj('porch', [STONE, STONE2], outline=0.04)

def build_interior():
    pl = bpy.data.objects['pillar_src']
    for x in (-10.5, -7.0, -3.5, -0.5):
        for y in (-4.6, 4.6):
            inst(pl, (x, y, 1.8), scale=1.0)
    b = B()
    for i in range(14):
        b.box((GUDHA_X0 + 1 + i * 0.95, 0, 1.8 + 7.0), (0.5, 9.8, 0.25), i % 2)
    b.obj('ceiling_beams', [STONE2, STONE], outline=0.03)

def build_sanctum_image():
    """Surya: a dignified golden standing figure with radiant halo, on a pedestal."""
    x = GUDHA_X0 + 2.4
    b = B()
    b.box((x, 0, 1.8 + 0.6), (1.4, 2.2, 1.2), 0)
    b.box((x, 0, 1.8 + 1.25), (1.6, 2.4, 0.15), 1)
    b.obj('pedestal', [STONE2, STONE], outline=0.03)
    g = B()
    z = 1.8 + 1.35
    g.cyl((x, 0, z + 0.55), 0.32, 0.22, 1.1, seg=12, mi=0)       # robe
    g.cyl((x, 0, z + 1.35), 0.22, 0.28, 0.7, seg=12, mi=0)       # chest
    g.sph((x, 0, z + 1.9), 0.22, (1, 1, 1.12), mi=0)             # head
    g.cyl((x, 0, z + 2.25), 0.2, 0.08, 0.35, seg=10, mi=0)       # crown
    for s in (-1, 1):                                             # arms holding lotuses at shoulders
        g.cyl((x, s * 0.32, z + 1.25), 0.07, 0.07, 0.6, seg=8, mi=0, rot=(s * 0.25, 0, 0))
        g.sph((x - 0.05, s * 0.36, z + 1.75), 0.14, (1, 1, 0.7), mi=0)
    g.obj('surya', [toon('surya_gold', (0.85, 0.46, 0.05), shade=(0.36, 0.15, 0.02), hot=(1.0, 0.78, 0.30), gain=0.3)], outline=0.02)
    # halo with rays
    h = B()
    h.cyl((x - 0.35, 0, z + 1.85), 0.75, 0.75, 0.05, seg=32, mi=0, rot=(0, D(90), 0))
    for i in range(24):
        a = 2 * math.pi * i / 24
        h.box((x - 0.4, 1.05 * math.cos(a), z + 1.85 + 1.05 * math.sin(a)), (0.03, 0.08, 0.45 + 0.2 * (i % 2)), 0, rx=a + math.pi / 2)
    h.obj('halo', [emit('halo_gold', (1.0, 0.56, 0.12), 0.9)], outline=0)
    glow = B(); glow.sph((x - 0.6, 0, z + 1.6), 1.0, (0.2, 1.5, 1.5), mi=0)
    glow.obj('surya_glow', [emit('surya_glow', (1.0, 0.45, 0.08), 1.0, alpha=0.08)], outline=0)

def build_ground():
    b = B()
    S = 260
    b.box(((KX0 - S) / 2, 0, -0.5), (S + KX0, 2 * S, 1), 0)
    b.box(((KX1 + S) / 2, 0, -0.5), (S - KX1, 2 * S, 1), 0)
    b.box(((KX0 + KX1) / 2, -(KY + S) / 2, -0.5), (KX1 - KX0, S - KY, 1), 0)
    b.box(((KX0 + KX1) / 2, (KY + S) / 2, -0.5), (KX1 - KX0, S - KY, 1), 0)
    b.obj('ground', [toon('ground', hx('#4E7F33'), shade=hx('#173F36'), tex=lambda nt, c: mottle(0.11, (1.55, 1.15, 0.7))(nt, mottle(0.9, (0.6, 0.72, 0.6))(nt, c)))], outline=0)
    # stone courtyard paving between kund and temple + paths
    p = B()
    p.box((8.0, 0, 0.03), (30.0, 22.0, 0.06), 0)
    for (cx, cy, sx, sy) in (((KX0 + KX1) / 2, -KY - 1.2, KX1 - KX0 + 4.8, 2.4), ((KX0 + KX1) / 2, KY + 1.2, KX1 - KX0 + 4.8, 2.4),
                             (KX0 - 1.2, 0, 2.4, 2 * KY), (KX1 + 1.2, 0, 2.4, 2 * KY)):
        p.box((cx, cy, 0.03), (sx, sy, 0.06), 0)
    p.obj('paving', [toon('grout', hx('#7A5A40'), shade=hx('#342A3C'))], outline=0)

# ---------------------------------------------------------------- sky, sun, beam
def world(mode):
    clouds(mode)
    w = bpy.data.worlds.get('W') or bpy.data.worlds.new('W'); sc.world = w
    w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB'); cr = rp.color_ramp
    # sky by elevation: horizon peach -> rose -> lilac -> deep blue
    if mode == 'day':
        stops = [(0.0, (0.98, 0.80, 0.55)), (0.10, (0.50, 0.68, 0.90)), (0.35, (0.20, 0.44, 0.84)), (0.7, (0.07, 0.19, 0.58))]
    else:
        stops = [(0.0, (1.0, 0.56, 0.22)), (0.04, (1.0, 0.40, 0.22)), (0.12, (0.72, 0.34, 0.40)), (0.26, (0.30, 0.30, 0.55)), (0.6, (0.06, 0.10, 0.30))]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*stops[0][1], 1)
    cr.elements[1].position, cr.elements[1].color = stops[1][0], (*stops[1][1], 1)
    for p, c in stops[2:]:
        e = cr.elements.new(p); e.color = (*c, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0.0; mr.inputs[2].default_value = 1.0
    nt.links.new(sep.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], rp.inputs[0])
    # warm east glow: add (x>0) * (1-z) orange
    ex = nt.nodes.new('ShaderNodeMath'); ex.operation = 'MAXIMUM'; ex.inputs[1].default_value = 0
    nt.links.new(sep.outputs['X'], ex.inputs[0])
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 6
    nt.links.new(ex.outputs[0], pw.inputs[0])
    mz = nt.nodes.new('ShaderNodeMapRange'); mz.inputs[1].default_value = 0.0; mz.inputs[2].default_value = 0.35; mz.inputs[3].default_value = 1; mz.inputs[4].default_value = 0
    nt.links.new(sep.outputs['Z'], mz.inputs[0])
    m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
    nt.links.new(pw.outputs[0], m2.inputs[0]); nt.links.new(mz.outputs[0], m2.inputs[1])
    mxc = nt.nodes.new('ShaderNodeMix'); mxc.data_type = 'RGBA'; mxc.blend_type = 'SCREEN'
    nt.links.new(m2.outputs[0], _sock(mxc, 'Factor_Float'))
    nt.links.new(rp.outputs[0], _sock(mxc, 'A_Color'))
    _sock(mxc, 'B_Color').default_value = (1.0, 0.6, 0.12, 1) if mode != 'day' else (1, 0.9, 0.7, 1)
    bg = nt.nodes.new('ShaderNodeBackground'); nt.links.new(_sock(mxc, 'Result_Color', True), bg.inputs[0])
    bg2 = nt.nodes.new('ShaderNodeBackground')
    bg2.inputs[0].default_value = (0.62, 0.55, 0.62, 1) if mode != 'day' else (0.55, 0.68, 0.95, 1)
    bg2.inputs[1].default_value = 0.95 if mode != 'day' else 0.75
    lp = nt.nodes.new('ShaderNodeLightPath'); ms = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], ms.inputs[0])
    nt.links.new(bg2.outputs[0], ms.inputs[1]); nt.links.new(bg.outputs[0], ms.inputs[2])
    o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(ms.outputs[0], o.inputs[0])

SUN = None
def make_sun_light():
    global SUN
    ld = bpy.data.lights.new('sun', 'SUN'); SUN = bpy.data.objects.new('sun', ld); BASE.objects.link(SUN)
    ld.angle = D(1.5)

def set_sun(elev, az=0.0, strength=3.2, col=(1.0, 0.78, 0.5)):
    """az=0 -> sun in the east (+X), light travels west."""
    SUN.data.energy = strength; SUN.data.color = col
    d = Vector((math.cos(D(elev)) * math.cos(D(az)), math.cos(D(elev)) * math.sin(D(az)), math.sin(D(elev))))
    SUN.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return d

SUNDISC = []
def sun_disc(d, cam_loc, size=1.0, dist=420.0):
    for o in SUNDISC: bpy.data.objects.remove(o, do_unlink=True)
    SUNDISC.clear()
    c = Vector(cam_loc) + (d + Vector((0, 0, 0.018))).normalized() * dist
    look = (Vector(cam_loc) - c).to_track_quat('Z', 'Y').to_euler()
    for r, mat in ((12 * size, emit('sun_core', (1.0, 0.95, 0.75), 6.0)),
                   (19 * size, emit('sun_h1', (1.0, 0.75, 0.35), 3.0, alpha=0.35)),
                   (34 * size, emit('sun_h2', (1.0, 0.62, 0.3), 2.0, alpha=0.16)),
                   (70 * size, emit('sun_h3', (1.0, 0.55, 0.35), 1.5, alpha=0.07))):
        b = B(); b.cyl((0, 0, 0), r, r, 0.1, seg=48, mi=0)
        o = b.obj('sundisc', [mat], outline=0); o.location = c; o.rotation_euler = look
        c = c + (Vector(cam_loc) - c).normalized() * 0.5
        SUNDISC.append(o)

BEAMS = []
def beam(on, d=None, x_end=None, width=2.6, strength=1.0):
    for o in BEAMS: bpy.data.objects.remove(o, do_unlink=True)
    BEAMS.clear()
    if not on: return
    x_end = GUDHA_X0 + 2.4 if x_end is None else x_end
    # ray from far east along -d through the door centre
    door = Vector((GUDHA_X1, 0, 1.8 + 2.0))
    start = door + d * 70
    end = Vector((x_end, 0, door.z - (GUDHA_X1 - x_end) * d.z / max(d.x, 1e-3)))
    L = (start - end).length
    mid = (start + end) / 2
    q = (start - end).to_track_quat('Z', 'Y').to_euler()
    # one soft cone (fades at edge + along length), dust motes, faint streaks
    hz = 0.5 if HAZE else 1.0
    am = ray_mat('ray_%.3f' % (0.10 * strength * hz), min(0.22, 0.09 * strength) * hz, L)
    sm = ray_mat('streak_%.3f' % (0.03 * strength), 0.035 * strength * hz, L)
    b = B(); b.cyl((0, 0, 0), width * 0.45, width * 1.1, L, seg=40, mi=0)
    rr = random.Random(7)
    for k in range(5):
        ox, oy = rr.uniform(-1, 1) * width * 0.6, rr.uniform(-1, 1) * width * 0.6
        b.cyl((ox, oy, 0), width * 0.04, width * rr.uniform(0.08, 0.18), L, seg=12, mi=1)
    o = b.obj('rays', [am, sm], outline=0); o.location = mid; o.rotation_euler = q; BEAMS.append(o)
    o.visible_shadow = False
    pts = []
    for i in range(220):
        t = rr.random() ** 1.6
        p = end.lerp(start, t * 0.45) + Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1))) * width * 0.55
        pts.append(p)
    BEAMS.append(motes(pts, BASE, seed=3))
    pl = bpy.data.lights.new('beamlight', 'POINT'); pl.energy = 220; pl.color = (1, 0.72, 0.4); pl.shadow_soft_size = 1.2
    po = bpy.data.objects.new('beamlight', pl); po.location = (x_end + 1.6, 0, 3.6); BASE.objects.link(po); BEAMS.append(po)

def ray_mat(name, alpha, length):
    if name in TOON: return TOON[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    tc = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sep.inputs[0])
    def mr(src, a, b, c, d):
        n = N('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for i, v in zip((1, 2, 3, 4), (a, b, c, d)): n.inputs[i].default_value = v
        L(src, n.inputs[0]); return n.outputs[0]
    def mt(a, b, op='MULTIPLY'):
        n = N('ShaderNodeMath'); n.operation = op; L(a, n.inputs[0])
        if isinstance(b, float): n.inputs[1].default_value = b
        else: L(b, n.inputs[1])
        return n.outputs[0]
    lw = N('ShaderNodeLayerWeight')
    face = mt(mt(lw.outputs['Facing'], -1.0), 1.0, 'ADD')   # 1 facing the camera, 0 at silhouette
    f = mt(mt(face, 2.0, 'POWER'), mr(sep.outputs['Z'], 0.0, 0.15, 0.0, 1.0))
    f = mt(mt(f, mr(sep.outputs['Z'], 0.6, 1.0, 1.0, 0.0)), alpha * 2.5)
    em = N('ShaderNodeEmission'); em.inputs[0].default_value = (1.0, 0.56, 0.24, 1); L(f, em.inputs[1])
    tr = N('ShaderNodeBsdfTransparent'); ad = N('ShaderNodeAddShader'); o = N('ShaderNodeOutputMaterial')
    L(tr.outputs[0], ad.inputs[0]); L(em.outputs[0], ad.inputs[1]); L(ad.outputs[0], o.inputs[0])
    m.surface_render_method = 'BLENDED'; m.use_transparency_overlap = True
    TOON[name] = m; return m

def motes(points, coll, seed=1, size=(0.008, 0.02)):
    """floating light motes (one mesh of tiny octahedra)."""
    rr = random.Random(seed); b = B()
    for p in points:
        r = rr.uniform(*size)
        n0 = len(b.bm.faces)
        bmesh.ops.create_icosphere(b.bm, subdivisions=1, radius=r, matrix=Matrix.Translation(p))
        b._mark(n0, 0)
    o = b.obj('motes', [emit('mote', (1.0, 0.74, 0.34), 4.0)], coll, outline=0)
    o.visible_shadow = False
    return o

HAZE = []
def haze(mode='dawn'):
    """aerial-perspective volume, only for wide shots."""
    m = bpy.data.materials.new('haze'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    pv = nt.nodes.new('ShaderNodeVolumePrincipled')
    pv.inputs['Color'].default_value = (1.0, 0.80, 0.58, 1) if mode == 'dawn' else (0.72, 0.84, 1.0, 1)
    pv.inputs['Density'].default_value = 0.0011 if mode == 'dawn' else 0.0008
    pv.inputs['Anisotropy'].default_value = 0.6
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], out.inputs['Volume'])
    b = B(); b.box((20, 0, 30), (700, 700, 80), 0)
    o = b.obj('hazebox', [m], outline=0); o.visible_shadow = False; HAZE.append(o)

# ---------------------------------------------------------------- characters
def toon1(name, col, shade=None, hot=None, gain=0.42):
    if name in TOON: return TOON[name]
    shade = shade or mul(col, (0.38, 0.34, 0.62))
    mid = mix(shade, col, 0.62)
    hot = hot or mix(col, (1.0, 0.85, 0.45), 0.45)
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    df = nt.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new('ShaderNodeShaderToRGB')
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    mt = nt.nodes.new('ShaderNodeMath'); mt.operation = 'MULTIPLY'; mt.inputs[1].default_value = gain
    rp = nt.nodes.new('ShaderNodeValToRGB'); cr = rp.color_ramp; cr.interpolation = 'LINEAR'
    cr.elements[0].position = 0.0; cr.elements[0].color = (*shade, 1)
    cr.elements[1].position = 0.10; cr.elements[1].color = (*shade, 1)
    for pos, cc in ((0.15, mid), (0.26, mid), (0.32, col), (0.74, col), (0.86, hot)):
        e = cr.elements.new(pos); e.color = (*cc, 1)
    em = nt.nodes.new('ShaderNodeEmission')
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    L = nt.links.new
    L(df.outputs[0], s2r.inputs[0]); L(s2r.outputs[0], bw.inputs[0]); L(bw.outputs[0], mt.inputs[0])
    L(mt.outputs[0], rp.inputs[0]); L(rp.outputs[0], em.inputs[0]); L(em.outputs[0], o.inputs[0])
    TOON[name] = m; return m

GOLD1 = toon1('c1_gold', (1.0, 0.72, 0.18), shade=(0.55, 0.30, 0.12), hot=(1.0, 0.95, 0.6))
SKIN = toon1('c1_skin', (0.80, 0.50, 0.32), shade=(0.40, 0.22, 0.26), hot=(1.0, 0.70, 0.36))
WHITE = toon1('c1_eyewhite', (0.98, 0.97, 0.94), shade=(0.7, 0.7, 0.8))
INK = emit('c1_ink', (0.03, 0.02, 0.02))
MOUTH = emit('c1_mouth', (0.30, 0.06, 0.07))
TONGUE = toon1('c1_tongue', (0.85, 0.35, 0.35))
HAIR = toon1('c1_hair', (0.08, 0.06, 0.06), shade=(0.03, 0.03, 0.05))
SWEAT = emit('c1_sweat', (0.55, 0.85, 1.0), 1.5)


V = Vector
OL = [0.010]

def capsule(b, p0, p1, r0, r1, mi=0, sy=1.0, seg=14, fold=0.0, nf=9):
    """tapered closed tube with round ends; sy flattens front-back; fold = radial pleats."""
    p0, p1 = V(p0), V(p1); d = p1 - p0
    q = d.to_track_quat('Z', 'Y').to_matrix() if d.length > 1e-5 else Matrix.Identity(3)
    rings = []
    L = d.length
    prof = [(-r0 * math.sin(a), r0 * math.cos(a)) for a in (1.35, 0.9, 0.45)]
    n = 8 if fold else 2
    prof += [(L * i / n, r0 + (r1 - r0) * i / n) for i in range(n + 1)]
    prof += [(L + r1 * math.sin(a), r1 * math.cos(a)) for a in (0.45, 0.9, 1.35)]
    seg = seg if not fold else nf * 6
    for z, r in prof:
        row = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            rr = r * (1 + fold * math.sin(nf * a + z * 9))
            v = q @ V((rr * math.cos(a), rr * math.sin(a), z))
            v.y *= sy
            row.append(b.bm.verts.new(p0 + v))
        rings.append(row)
    n0 = len(b.bm.faces)
    for j in range(len(rings) - 1):
        for i in range(seg):
            b.bm.faces.new((rings[j][i], rings[j][(i + 1) % seg], rings[j + 1][(i + 1) % seg], rings[j + 1][i]))
    b.bm.faces.new(list(reversed(rings[0]))); b.bm.faces.new(rings[-1])
    b._mark(n0, mi, True)

def tube(b, pts, radii, mi=0, seg=8, closed=False, flat=1.0):
    """sweep a ring along points (brows, lips, turban wraps, branches, garlands)."""
    pts = [V(p) for p in pts]
    if not isinstance(radii, (list, tuple)): radii = [radii] * len(pts)
    rows = []
    n = len(pts)
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if (closed or i > 0) else p
        c = pts[(i + 1) % n] if (closed or i < n - 1) else p
        t = (c - a).normalized()
        u = t.orthogonal().normalized() if not rows else (prev_u - t * prev_u.dot(t)).normalized()
        prev_u = u; w = t.cross(u)
        rows.append([b.bm.verts.new(p + (u * math.cos(2 * math.pi * k / seg) * flat + w * math.sin(2 * math.pi * k / seg)) * radii[i]) for k in range(seg)])
    n0 = len(b.bm.faces)
    for j in range(n if closed else n - 1):
        r0, r1 = rows[j], rows[(j + 1) % n]
        for k in range(seg):
            b.bm.faces.new((r0[k], r0[(k + 1) % seg], r1[(k + 1) % seg], r1[k]))
    if not closed:
        b.bm.faces.new(list(reversed(rows[0]))); b.bm.faces.new(rows[-1])
    b._mark(n0, mi, True)

EXPR = {
    #        eye sx,sz  pupil dz  brow rot(L,R)  brow dz  mouth (sx,sz,dz)  extra
    'neutral': dict(e=(1.0, 1.0), p=0.0, br=(0, 0), bz=0.0, m=(0.07, 0.016, 0)),
    'awe':     dict(e=(1.2, 1.45), p=0.01, br=(-12, 12), bz=0.035, m=(0.065, 0.085, -0.01)),
    'shock':   dict(e=(1.3, 1.6), p=0.0, br=(-20, 20), bz=0.045, m=(0.08, 0.11, -0.02)),
    'worry':   dict(e=(1.05, 1.15), p=-0.01, br=(24, -24), bz=0.03, m=(0.06, 0.02, 0), sweat=True),
    'squint':  dict(e=(1.1, 1.0), p=0.0, br=(-14, -10), bz=-0.01, m=(0.05, 0.018, 0), wink=True),
    'smile':   dict(e=(1.0, 0.55), p=0.0, br=(-8, 8), bz=0.03, m=(0.085, 0.04, 0), smile=True),
    'calm':    dict(e=(1.0, 0.45), p=0.0, br=(0, 0), bz=0.0, m=(0.05, 0.012, 0)),
    'proud':   dict(e=(1.0, 0.8), p=0.0, br=(-10, 10), bz=0.01, m=(0.08, 0.035, 0), smile=True),
}

POSES = {
    'rest':    dict(),
    'point':   dict(rsh=(-95, 0, -15), rel=(-10, 0, 0), lsh=(0, -12, 0), lel=(-20, 0, 0)),
    'cord':    dict(rsh=(-80, 0, -10), rel=(-15, 0, 0), lsh=(-75, 0, 15), lel=(-35, 0, 0), neck=(8, 0, 0)),
    'shade':   dict(rsh=(-140, 0, -25), rel=(-100, 0, 0), lsh=(0, -10, 0), lel=(-15, 0, 0)),
    'handsup': dict(rsh=(-25, 135, 0), rel=(-45, 0, 0), lsh=(-25, -135, 0), lel=(-45, 0, 0)),
    'cheeks':  dict(rsh=(-35, 25, 0), rel=(-130, 0, 0), lsh=(-35, -25, 0), lel=(-130, 0, 0)),
    'namaste': dict(rsh=(-35, 0, -30), rel=(-110, 0, 30), lsh=(-35, 0, 30), lel=(-110, 0, -30)),
    'open':    dict(rsh=(-40, 45, 0), rel=(-30, 0, 0), lsh=(-40, -45, 0), lel=(-30, 0, 0)),
    'scroll':  dict(rsh=(-50, 0, -20), rel=(-60, 0, 0), lsh=(-50, 0, 20), lel=(-60, 0, 0)),
    'hips':    dict(rsh=(0, 35, 0), rel=(-80, 0, 50), lsh=(0, -35, 0), lel=(-80, 0, -50)),
    'board':   dict(rsh=(-160, 10, 0), rel=(-10, 0, 0), lsh=(-160, -10, 0), lel=(-10, 0, 0)),
    'phone':   dict(rsh=(-70, 0, -25), rel=(-70, 0, 0), lsh=(0, -8, 0)),
}

def empty(name, loc, parent, coll):
    e = bpy.data.objects.new(name, None); e.empty_display_size = 0.08
    e.location = loc; coll.objects.link(e)
    if parent: e.parent = parent
    return e

def person(name, coll, loc, face_to=None, yaw=0.0, outfit=None, expr='neutral', pose='rest', height=1.0, head_turn=(0, 0, 0)):
    o = dict(skin=SKIN, top=None, sash=None, lower=toon1('c1_dhoti', (0.97, 0.94, 0.84), shade=(0.55, 0.52, 0.70)), head='turban',
             turban=toon1('c1_turban_saffron', (1.0, 0.58, 0.12), shade=(0.78, 0.32, 0.14)), crown=False, moustache=True, beard=False,
             pants=False, necklace=False)
    o.update(outfit or {})
    before = set(x.name for x in coll.objects)
    root = empty(name, loc, None, coll)
    if face_to is not None:
        d = Vector(face_to) - Vector(loc)
        root.rotation_euler = (0, 0, math.atan2(d.x, -d.y) + yaw)
    else:
        root.rotation_euler = (0, 0, yaw)
    root.scale = (height,) * 3
    pel = empty(name + '_pelvis', (0, 0, 0.92), root, coll)
    chest = empty(name + '_chest', (0, 0, 0.0), pel, coll)
    # torso
    b = B()
    tm = o['top'] or o['skin']
    b.cyl((0, 0, 0.28), 0.2, 0.23, 0.56, seg=16, mi=0, smooth=True)
    b.sph((0, 0, 0.56), 0.23, (1, 0.8, 0.45), mi=0)
    b.sph((0, 0, 0.02), 0.21, (1, 0.85, 0.5), mi=0)
    mats = [tm]
    if o['sash']:
        b.box((0, -0.005, 0.32), (0.09, 0.47, 0.62), 1, rx=0, ry=D(35)); mats.append(o['sash'])
    else:
        mats.append(tm)
    if o['necklace']:
        b.cyl((0, -0.02, 0.5), 0.2, 0.2, 0.045, seg=20, mi=2, rot=(D(18), 0, 0)); mats.append(GOLD1)
    # scale torso depth
    t = b.obj(name + '_torso', mats, coll, outline=0.018, parent=chest)
    t.scale = (1, 0.72, 1)
    # lower: dhoti skirt or pants
    lb = B()
    if not o['pants']:
        lb.cyl((0, 0, -0.27), 0.25, 0.27, 0.6, seg=16, mi=0, smooth=True)
        for fx in (-0.06, 0.0, 0.06):
            lb.box((fx, -0.25 - abs(fx) * 0.2, -0.33), (0.035, 0.05, 0.62), 0, rz=fx * 2)
        lb.box((0.1, -0.24, -0.52), (0.22, 0.04, 0.05), 0, ry=0.4)
        lb.cyl((0, 0, 0.01), 0.235, 0.235, 0.07, seg=16, mi=1, smooth=True)
    else:
        lb.cyl((0, 0, -0.06), 0.22, 0.21, 0.18, seg=16, mi=0, smooth=True)
    lw = lb.obj(name + '_lower', [o['lower'], o.get('band') or GOLD1], coll, outline=0.018, parent=pel); lw.scale = (1, 0.8, 1)
    # legs
    for s, k in ((1, 'l'), (-1, 'r')):
        hip = empty(name + '_' + k + 'hip', (s * 0.1, 0, -0.02), pel, coll)
        lg = B()
        legm = o['lower'] if o['pants'] else o['skin']
        lg.cyl((0, 0, -0.45), 0.085, 0.075, 0.9, seg=10, mi=0, smooth=True)
        lg.box((0, -0.07, -0.89), (0.12, 0.26, 0.07), 1)
        lg.obj(name + '_' + k + 'leg', [legm, toon1('c1_sandal', (0.35, 0.2, 0.12))], coll, outline=0.015, parent=hip)
    # arms
    P = POSES[pose]
    for s, k in ((1, 'l'), (-1, 'r')):
        sh = empty(name + '_' + k + 'sh', (s * 0.27, 0, 0.5), chest, coll)
        sh.rotation_euler = [D(v) for v in P.get(k + 'sh', (0, s * -8, 0))]
        ab = B(); ab.sph((0, 0, 0), 0.085, (1, 1, 1), 0); ab.cyl((0, 0, -0.17), 0.075, 0.07, 0.34, seg=10, mi=0, smooth=True); ab.cyl((0, 0, -0.1), 0.082, 0.082, 0.03, seg=12, mi=1)
        armm = o['top'] if (o['top'] and o.get('sleeves')) else o['skin']
        ab.obj(name + '_' + k + 'ua', [armm, GOLD1], coll, outline=0.014, parent=sh)
        el = empty(name + '_' + k + 'el', (0, 0, -0.34), sh, coll)
        el.rotation_euler = [D(v) for v in P.get(k + 'el', (-10, 0, 0))]
        fb = B(); fb.cyl((0, 0, -0.15), 0.068, 0.058, 0.3, seg=10, mi=0, smooth=True); fb.sph((0, 0, -0.33), 0.068, (1.0, 0.62, 1.05), 0)
        for fi in range(4):
            fb.cyl((-0.036 + fi * 0.024, 0, -0.405 + abs(fi - 1.5) * 0.008), 0.013, 0.011, 0.07, seg=6, mi=0, smooth=True)
        fb.cyl((s * 0.05, -0.03, -0.32), 0.015, 0.012, 0.075, seg=6, mi=0, rot=(0.3, s * 0.7, 0), smooth=True)
        fb.cyl((0, 0, -0.26), 0.072, 0.072, 0.035, seg=12, mi=1)  # bangle
        fb.obj(name + '_' + k + 'fa', [o['skin'], GOLD1], coll, outline=0.012, parent=el)
        hand = empty(name + '_' + k + 'hand', (0, 0, -0.36), el, coll)
    # head
    neck = empty(name + '_neck', (0, 0, 0.62), chest, coll)
    neck.rotation_euler = [D(v) for v in POSES[pose].get('neck', (0, 0, 0))]
    neck.rotation_euler.x += D(head_turn[0]); neck.rotation_euler.z += D(head_turn[2])
    hb = B()
    HR = 0.25
    hc = (0, 0, 0.3)
    hb.cyl((0, 0, 0.06), 0.07, 0.07, 0.14, seg=10, mi=0)
    hb.sph(hc, HR, (0.95, 0.95, 1.05), 0, seg=(28, 18))
    hb.sph((0, -HR * 0.97, hc[2] - 0.02), 0.045, (1, 1, 1.1), 0)               # nose
    for s in (-1, 1):
        hb.sph((s * HR * 0.95, 0, hc[2]), 0.05, (0.5, 0.8, 1.2), 0)          # ears
        hb.torus((s * HR * 0.99, -0.01, hc[2] - 0.07), 0.025, 0.007, mi=9, rot=(0, D(90), 0), seg=(12, 5))  # earrings
    E = EXPR[expr]
    for s, k in ((1, 'l'), (-1, 'r')):
        ex = s * 0.095
        esx, esz = E['e']
        if E.get('wink') and s == -1: esz = 0.22
        ez = hc[2] + 0.06
        hb.sph((ex, -HR * 0.86, ez), 0.062, (esx, 0.45, esz), 1, seg=(16, 10))
        if esz > 0.3:
            pr = 0.03 * (0.85 if expr in ('awe', 'shock') else 1)
            hb.sph((ex - s * 0.006, -HR * 0.86 - 0.035, ez + E['p']), pr, (1, 0.5, 1), 2, seg=(12, 8))
            hb.sph((ex - s * 0.006 + 0.01, -HR * 0.86 - 0.05, ez + E['p'] + 0.012), 0.008, (1, 0.5, 1), 1, seg=(8, 6))
        else:
            hb.box((ex, -HR * 0.86 - 0.03, ez), (0.12, 0.02, 0.018), 2, ry=s * D(-8) if E.get('smile') else 0)
        brot = E['br'][0 if s == 1 else 1]
        hb.box((ex, -HR * 0.82, hc[2] + 0.15 + E['bz']), (0.12, 0.05, 0.03), 2, ry=D(brot))
    msx, msz, mdz = E['m']
    mz = hc[2] - 0.12 + mdz
    if E.get('smile'):
        hb.sph((0, -HR * 0.82, mz + 0.02), 0.5, (msx * 2, 0.06, msz * 2), 3, seg=(16, 8))
        hb.box((0, -HR * 0.85, mz + 0.035 + msz * 0.5), (msx * 2.1, 0.1, msz * 1.0), 0)  # cut top: skin lip
    else:
        hb.sph((0, -HR * 0.84, mz), 0.5, (msx * 2, 0.08, msz * 2), 3, seg=(16, 10))
        if msz > 0.05:
            hb.sph((0, -HR * 0.86, mz - msz * 0.55), 0.5, (msx * 1.3, 0.06, msz * 0.6), 4, seg=(12, 8))
    if o['moustache']:
        for s in (-1, 1):
            hb.sph((s * 0.05, -HR * 0.92, hc[2] - 0.065), 0.05, (1.2, 0.45, 0.38), 2, rot=(0, s * D(12), 0))
    if o['beard']:
        hb.sph((0, -HR * 0.5, hc[2] - 0.2), 0.16, (1.0, 0.8, 0.75), 2)
    if E.get('sweat'):
        hb.sph((-0.17, -HR * 0.75, hc[2] + 0.15), 0.03, (1, 0.7, 1.5), 5)
        hb.sph((0.19, -HR * 0.7, hc[2] + 0.05), 0.022, (1, 0.7, 1.5), 5)
    hmats = [o['skin'], WHITE, INK, MOUTH, TONGUE, SWEAT]
    # headgear
    if o['head'] == 'turban':
        hb.sph((0, 0.04, hc[2] + 0.3), HR * 0.98, (1.06, 1.04, 0.5), 6)  # crown of cloth
        for i, (dz, tilt, rr) in enumerate(((0.215, 7, 0.95), (0.255, -8, 0.95), (0.3, 10, 0.88), (0.355, -8, 0.76), (0.405, 6, 0.58))):
            hb.torus((0, 0.02, hc[2] + dz), HR * rr, 0.045, mi=6 + (i % 2), rot=(D(tilt), D(tilt * 0.4), 0), seg=(28, 8))
        hb.torus((0, -HR * 0.8, hc[2] + 0.31), 0.06, 0.028, mi=7, rot=(D(80), 0, 0), seg=(14, 6))  # front fold
        hb.sph((0, HR * 0.95, hc[2] + 0.05), 0.07, (0.8, 0.5, 1.6), 6)  # tail at back
        hb.sph((0, -HR * 0.86, hc[2] + 0.34), 0.03, (1, 0.6, 1), 8)     # jewel pin
        hmats += [o['turban'], o.get('turban2') or toon1(o['turban'].name + '_d', tuple(c * 0.78 for c in o['turban'].node_tree.nodes['Color Ramp'].color_ramp.elements[4].color[:3])), emit('c1_pin', (0.2, 0.75, 0.6), 1.0)]
    elif o['head'] == 'crown':
        hb.sph((0, 0.02, hc[2] + 0.06), HR * 1.01, (1, 1, 0.9), 6)  # hair
        hb.cyl((0, 0.02, hc[2] + 0.2), HR * 0.9, HR * 0.95, 0.14, seg=20, mi=7)
        for i in range(8):
            a = 2 * math.pi * i / 8
            hb.cyl((HR * 0.9 * math.sin(a), 0.02 - HR * 0.9 * math.cos(a), hc[2] + 0.33), 0.05, 0.0, 0.16, seg=6, mi=7)
        hb.cyl((0, 0.02, hc[2] + 0.38), 0.06, 0.01, 0.3, seg=8, mi=7)
        hb.sph((0, -HR * 0.92, hc[2] + 0.2), 0.035, (1, 0.6, 1), 8)  # jewel
        hmats += [HAIR, GOLD1, emit('c1_ruby', (0.9, 0.1, 0.15), 1.2)]
    elif o['head'] == 'hair':
        hb.sph((0, 0.03, hc[2] + 0.05), HR * 1.03, (1, 1, 0.95), 6)
        hb.box((0, -HR * 0.55, hc[2] + 0.2), (HR * 1.6, 0.12, 0.12), 6)
        if o.get('bun'): hb.sph((0, 0.2, hc[2] + 0.05), 0.11, (1, 1, 1), 6)
        hmats.append(o.get('hairmat', HAIR))
    elif o['head'] == 'cap':
        hb.sph((0, 0.02, hc[2] + 0.1), HR * 1.04, (1, 1, 0.75), 6)
        hb.box((0, -HR * 0.95, hc[2] + 0.12), (0.3, 0.2, 0.02), 6)
        hmats.append(o['turban'])
    while len(hmats) < 9: hmats.append(o['skin'])
    hmats.append(GOLD1)
    hb.obj(name + '_head', hmats, coll, outline=0.014, parent=neck)
    top = {'turban': 0.75, 'crown': 0.83}.get(o['head'], 0.60)
    CHARS.append((name, empty(name + '_mtop', (0, 0, top), neck, coll), empty(name + '_mface', (0, -HR, 0.3), neck, coll),
                  empty(name + '_mfeet', (0, -0.05, 0.0), root, coll), [bpy.data.objects[name + '_' + k + 'hand'] for k in 'lr']))
    for ob in coll.objects:
        if ob.name not in before: ob['ch'] = 1
    return root

def prop_line(p1, p2, r, mat, coll, name='rope'):
    p1, p2 = Vector(p1), Vector(p2)
    b = B(); b.cyl((0, 0, 0), r, r, (p2 - p1).length, seg=6, mi=0)
    o = b.obj(name, [mat], coll, outline=0)
    o.location = (p1 + p2) / 2; o.rotation_euler = (p2 - p1).to_track_quat('Z', 'Y').to_euler()
    return o

def hand_pos(root_name, k):
    bpy.context.view_layer.update()
    return bpy.data.objects[root_name + '_' + k + 'hand'].matrix_world.translation.copy()

def stake(loc, coll, h=0.9):
    b = B(); b.cyl((0, 0, h / 2), 0.04, 0.03, h, seg=6, mi=0); b.box((0, 0, h + 0.05), (0.1, 0.02, 0.12), 1)
    b.obj('stake', [TRUNK, toon('flag', (0.9, 0.2, 0.15))], coll, outline=0.01, loc=loc)

def board(loc, rz, coll, text='PLEASE\nSUBSCRIBE', size=(2.6, 1.6)):
    b = B()
    b.box((0, 0, 0), (size[0], 0.1, size[1]), 0)
    b.box((0, 0, size[1] / 2 + 0.05), (size[0] + 0.2, 0.14, 0.12), 1)
    b.box((0, 0, -size[1] / 2 - 0.05), (size[0] + 0.2, 0.14, 0.12), 1)
    for s in (-1, 1):
        b.box((s * (size[0] / 2 + 0.05), 0, 0), (0.12, 0.14, size[1] + 0.2), 1)
        b.box((s * size[0] * 0.35, 0.06, -size[1] / 2 - 0.9), (0.1, 0.1, 1.8), 1)
    o = b.obj('board', [toon('boardface', (0.95, 0.86, 0.66)), TRUNK], coll, outline=0.03, loc=loc)
    o.rotation_euler = (0, 0, rz)
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = text; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.size = 0.48; cu.extrude = 0.01; cu.space_line = 0.95
    try:
        f = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Black.ttf'); cu.font = f
    except Exception:
        pass
    t = bpy.data.objects.new('txt', cu); coll.objects.link(t); t.parent = o
    t.location = (0, -0.07, 0); t.rotation_euler = (D(90), 0, 0)
    cu.materials.append(emit('boardtxt', (0.75, 0.08, 0.06), 1.0))
    return o

# ---------------------------------------------------------------- environment: stone detail, paving, grass, trees, water, sky, devotion
from mathutils import noise as mnoise

def build_paving():
    tones = [toon('pave%d' % i, hx(h), shade=hx(s), tex=mottle(1.3, (0.82, 0.80, 0.78))) for i, (h, s) in
             enumerate((('#D8AE76', '#62546A'), ('#C99A66', '#584A62'), ('#E3BF8A', '#6B5C70')))]
    b = B(); rr = random.Random(5)
    areas = [(-16.0, 22.8, -11, 11), (KX0 - 2.4, KX1 + 2.4, -KY - 2.4, -KY), (KX0 - 2.4, KX1 + 2.4, KY, KY + 2.4),
             (KX0 - 2.4, KX0, -KY, KY), (KX1, KX1 + 2.4, -KY, KY), (52.0, 72.0, -2.0, 2.0)]
    for x0, x1, y0, y1 in areas:
        ny = max(1, int((y1 - y0) / 0.75)); h = (y1 - y0) / ny
        for j in range(ny):
            x = x0 - (0.5 if j % 2 else 0)
            while x < x1:
                w = rr.uniform(0.8, 1.25)
                a, c = max(x, x0), min(x + w, x1)
                if c - a > 0.15:
                    b.box(((a + c) / 2, y0 + (j + 0.5) * h, 0.03 + rr.uniform(0, 0.014)), (c - a - 0.045, h - 0.045, 0.06), rr.randrange(3), rz=rr.uniform(-0.012, 0.012))
                x += w
    b.obj('paving_tiles', tones, outline=0)
    # pebbles along the paving edges
    pb = B()
    for i in range(500):
        x0, x1, y0, y1 = areas[rr.randrange(5)]
        x, y = rr.uniform(x0, x1), rr.choice((y0 - rr.uniform(0, 0.7), y1 + rr.uniform(0, 0.7)))
        if KX0 < x < KX1 and -KY < y < KY: continue
        bmesh.ops.create_icosphere(pb.bm, subdivisions=1, radius=rr.uniform(0.03, 0.10), matrix=Matrix.Translation((x, y, 0.02)) @ Matrix.Diagonal((1, 1, 0.55, 1)))
    pb.obj('pebbles', [tones[1]], outline=0)

def blade_clump(name, rr, coll, mat, flower=None):
    b = B()
    for i in range(16):
        a = rr.uniform(0, 6.283); r = rr.uniform(0, 0.17)
        x, y = r * math.cos(a), r * math.sin(a)
        h = rr.uniform(0.18, 0.46); w = rr.uniform(0.014, 0.022)
        d = rr.uniform(0, 6.283); side = V((math.cos(d), math.sin(d), 0))
        lean = V((0.55 + (x * 2), 0.35 + (y * 2), 0)) * h * h * 0.9
        rows = []
        for k in range(4):
            t = k / 3
            p = V((x, y, h * t * (1 - 0.15 * t))) + lean * t * t
            ww = w * (1 - t * 0.92)
            rows.append((b.bm.verts.new(p - side * ww), b.bm.verts.new(p + side * ww)))
        for k in range(3):
            b.bm.faces.new((rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]))
    mats = [mat]
    if flower:
        for i in range(3):
            p = V((rr.uniform(-0.12, 0.12), rr.uniform(-0.12, 0.12), rr.uniform(0.25, 0.38)))
            n0 = len(b.bm.faces)
            bmesh.ops.create_icosphere(b.bm, subdivisions=1, radius=0.045, matrix=Matrix.Translation(p) @ Matrix.Diagonal((1, 1, 0.45, 1)))
            b._mark(n0, 1)
        mats.append(flower)
    me = bpy.data.meshes.new(name); b.bm.to_mesh(me); b.bm.free()
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); coll.objects.link(o); return o

def grass_blade_tex(nt, rgb):
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_type = 'INSTANCER'; at.attribute_name = 'tint'
    rgb = nodes_mix(nt, rgb, hx('#A9A552'), nodes_map(nt, at.outputs['Fac'], 0.46, 0.62, 0.0, 0.8))
    f = nodes_map(nt, sp.outputs['Z'], 0.0, 0.36, 0.45, 1.35)
    return nodes_mix(nt, rgb, f, 1.0, 'MULTIPLY')

def grass_mask(x, y):
    d = 9.0
    for x0, x1, y0, y1 in ((-16.0, 24.0, -11, 11), (KX0 - 2.4, KX1 + 2.4, -KY - 2.4, KY + 2.4), (52, 72, -2.2, 2.2)):
        dx = max(x0 - x, 0, x - x1); dy = max(y0 - y, 0, y - y1)
        d = min(d, math.hypot(dx, dy))
    return 0.0 if d <= 0.01 else min(1.0, 0.35 + d / 2.0)

def build_grass():
    rr = random.Random(11)
    src = bpy.data.collections.new('GRASS_SRC')
    mat = toon('blade', hx('#6FA63C'), shade=hx('#1F4A3A'), tex=grass_blade_tex)
    for i in range(4):
        blade_clump('clump%d' % i, rr, src, mat)
    blade_clump('clump_fl', rr, src, mat, flower=emit('flower_w', (0.85, 0.70, 0.15), 0.9))
    g = bmesh.new()
    bmesh.ops.create_grid(g, x_segments=300, y_segments=260, size=1.0, matrix=Matrix.Translation((20, 0, 0)) @ Matrix.Diagonal((150, 130, 1, 1)))
    me = bpy.data.meshes.new('grassbed'); g.to_mesh(me); g.free()
    at = me.attributes.new('mask', 'FLOAT', 'POINT')
    at.data.foreach_set('value', [grass_mask(v.co.x, v.co.y) for v in me.vertices])
    bed = bpy.data.objects.new('grassbed', me); BASE.objects.link(bed)
    ng = bpy.data.node_groups.new('grassGN', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = ng.nodes.new; L = ng.links.new
    gi = N('NodeGroupInput'); go = N('NodeGroupOutput')
    na = N('GeometryNodeInputNamedAttribute'); na.data_type = 'FLOAT'; na.inputs['Name'].default_value = 'mask'
    pos = N('GeometryNodeInputPosition')
    oi = N('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value = CAM
    ds = N('ShaderNodeVectorMath'); ds.operation = 'DISTANCE'; L(pos.outputs[0], ds.inputs[0]); L(oi.outputs['Location'], ds.inputs[1])
    cull = nodes_map(ng, ds.outputs['Value'], 12.0, 65.0, 1.0, 0.12)
    dens = nodes_math(ng, 'MULTIPLY', nodes_math(ng, 'MULTIPLY', na.outputs['Attribute'], cull), 1.0 if FAST else 9.0)
    if FAST: dens = nodes_math(ng, 'MULTIPLY', dens, 3.0)
    dp = N('GeometryNodeDistributePointsOnFaces'); L(gi.outputs[0], dp.inputs['Mesh']); L(dens, dp.inputs['Density'])
    ci = N('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = src
    ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N('GeometryNodeInstanceOnPoints'); L(dp.outputs['Points'], ip.inputs['Points']); L(ci.outputs[0], ip.inputs['Instance'])
    ip.inputs['Pick Instance'].default_value = True
    def rand(kind, lo, hi, seed):
        n = N('FunctionNodeRandomValue'); n.data_type = kind
        ins = [s for s in n.inputs if s.enabled]
        out = [s for s in n.outputs if s.enabled][0]
        ins[0].default_value = lo; ins[1].default_value = hi; ins[-1].default_value = seed
        return out
    L(rand('INT', 0, 3, 1), ip.inputs['Instance Index'])
    # a few flower clumps
    pick = nodes_math(ng, 'GREATER_THAN', rand('FLOAT', 0.0, 1.0, 7), 0.975)
    idx = nodes_math(ng, 'MAXIMUM', rand('INT', 0, 3, 1), nodes_math(ng, 'MULTIPLY', pick, 4.0))
    L(idx, ip.inputs['Instance Index'])
    L(rand('FLOAT_VECTOR', (-0.14, -0.14, -0.5), (0.14, 0.14, 0.5), 2), ip.inputs['Rotation'])
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.09; L(pos.outputs[0], nz.inputs['Vector'])
    scl = nodes_math(ng, 'MULTIPLY', rand('FLOAT', 0.7, 1.35, 3), nodes_map(ng, nz.outputs['Fac'], 0.3, 0.7, 0.5, 1.35))
    cv = N('ShaderNodeCombineXYZ')
    for i in range(3): L(scl, cv.inputs[i])
    L(cv.outputs[0], ip.inputs['Scale'])
    st = N('GeometryNodeStoreNamedAttribute'); st.data_type = 'FLOAT'; st.domain = 'INSTANCE'; st.inputs['Name'].default_value = 'tint'
    n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 0.055; L(pos.outputs[0], n2.inputs['Vector'])
    L(ip.outputs[0], st.inputs['Geometry']); L(n2.outputs['Fac'], st.inputs['Value'])
    L(st.outputs[0], go.inputs[0])
    md = bed.modifiers.new('g', 'NODES'); md.node_group = ng

# ---- trees
def leaf_cluster(b, c, r, mi, rr, cards):
    n0 = len(b.bm.faces); nv = len(b.bm.verts)
    bmesh.ops.create_icosphere(b.bm, subdivisions=3, radius=r * 0.82, matrix=Matrix.Translation(c) @ Matrix.Diagonal((1, 1, 0.72, 1)))
    b.bm.verts.ensure_lookup_table()
    c = V(c)
    for v in b.bm.verts[nv:]:
        d = v.co - c
        v.co = c + d * (1 + 0.38 * mnoise.noise(v.co * 2.6))
    b._mark(n0, mi, False)
    n0 = len(b.bm.faces)
    for i in range(cards):
        d = V((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 0.8))).normalized()
        p = c + V((d.x, d.y, d.z * 0.72)) * r * rr.uniform(0.86, 1.12)
        u = d.orthogonal().normalized(); w = d.cross(u)
        s = rr.uniform(0.09, 0.16)
        u, w = u * s, w * s * 0.5
        q = [b.bm.verts.new(p + u), b.bm.verts.new(p + w), b.bm.verts.new(p - u), b.bm.verts.new(p - w)]
        b.bm.faces.new(q)
    b._mark(n0, mi, False)

def tree_mesh(name, kind, seed=0):
    rr = random.Random(seed + 40); b = B()
    mats = [TRUNK, LEAF, LEAF2, toon('leaf3', hx('#4F9A3E'), shade=hx('#123C30'))]
    if kind == 'palm':
        top = V((0.9, 0.1, 6.4))
        pts = [V((top.x * (i / 8) ** 2, 0.1 * i / 8, top.z * i / 8)) for i in range(9)]
        tube(b, pts, [0.24 - 0.012 * i for i in range(9)], 0, seg=9)
        for i in range(1, 9): b.torus(pts[i], 0.24 - 0.012 * i, 0.025, mi=0, seg=(10, 5))
        for i in range(11):
            a = 2 * math.pi * i / 11 + rr.uniform(-0.2, 0.2)
            d = V((math.cos(a), math.sin(a), 0)); side = V((-d.y, d.x, 0))
            rise = rr.uniform(0.4, 1.2)
            spine = [top + d * (2.8 * t) + V((0, 0, rise * t * 2 - 2.4 * t * t)) for t in [j / 10 for j in range(11)]]
            tube(b, spine, [0.04 - 0.0035 * j for j in range(11)], 1 + i % 2, seg=5)
            n0 = len(b.bm.faces)
            for j in range(1, 10):
                for sgn in (-1, 1):
                    p = spine[j]; ln = 0.75 * math.sin(math.pi * j / 11) + 0.15
                    tip = p + side * sgn * ln + d * 0.3 + V((0, 0, -ln * 0.45))
                    b.bm.faces.new([b.bm.verts.new(v) for v in (p - d * 0.11, p + d * 0.11, tip)])
            b._mark(n0, 1 + i % 2)
        for i in range(5): b.sph(top + V((rr.uniform(-.2, .2), rr.uniform(-.2, .2), -0.2)), 0.16, mi=0, seg=(8, 6))
    elif kind == 'bush':
        for i in range(4):
            leaf_cluster(b, (rr.uniform(-.6, .6), rr.uniform(-.6, .6), rr.uniform(0.2, 0.55)), rr.uniform(0.45, 0.65), 1 + i % 3, rr, 90)
    else:
        banyan = kind == 'banyan'
        H, spread = (3.0, 4.2) if banyan else (2.8, 2.3)
        tube(b, [(0, 0, -0.1), (0.05, 0, 0.6), (-0.05, 0.05, H * 0.65), (0.05, 0, H)], [0.62 if banyan else 0.36, 0.45 if banyan else 0.26, 0.34 if banyan else 0.2, 0.3 if banyan else 0.17], 0, seg=11)
        if banyan:
            for i in range(5):
                a = 2 * math.pi * i / 5
                tube(b, [(0.55 * math.cos(a), 0.55 * math.sin(a), -0.05), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.9), (0.2 * math.cos(a), 0.2 * math.sin(a), H * 0.8)], [0.12, 0.2, 0.14], 0, seg=7)
        nb = 9 if banyan else 6
        for i in range(nb):
            a = 2 * math.pi * i / nb + rr.uniform(-0.25, 0.25)
            reach = spread * rr.uniform(0.6, 1.0); hh = H + rr.uniform(0.9, 2.4)
            end = V((reach * math.cos(a), reach * math.sin(a), hh))
            tube(b, [(0, 0, H * 0.8), (end.x * 0.45, end.y * 0.45, H + (hh - H) * 0.7), end], [0.20 if banyan else 0.13, 0.11, 0.05], 0, seg=7)
            for j in range(3):
                p = end + V((rr.uniform(-.9, .9), rr.uniform(-.9, .9), rr.uniform(-.3, .7)))
                leaf_cluster(b, p, rr.uniform(0.75, 1.15) if banyan else rr.uniform(0.6, 0.9), 1 + (i + j) % 3, rr, 110)
            if banyan:
                for j in range(2):
                    t = rr.uniform(0.35, 0.95); p = V((end.x * t, end.y * t, H + (hh - H) * 0.7 * t + 0.1))
                    low = rr.choice((0.0, 0.0, 1.2, 1.8))
                    tube(b, [p, p + V((0.05, 0.02, (low - p.z) * 0.5)), V((p.x, p.y, low))], [0.035, 0.022, 0.028], 0, seg=5)
        for k in range(4):
            leaf_cluster(b, (rr.uniform(-1, 1), rr.uniform(-1, 1), H + 2.4 + rr.uniform(-.3, .5)), 1.3 if banyan else 0.95, 1 + k % 3, rr, 140)
    o = b.obj(name, mats, outline=0); o.location = (0, 0, -100); o['tree'] = 1; return o

def build_trees():
    neem = [tree_mesh('neem%d' % i, 'neem', i) for i in range(3)]
    palm = [tree_mesh('palm%d' % i, 'palm', 7 + i) for i in range(2)]
    bany = tree_mesh('banyan', 'banyan', 3); bush = tree_mesh('bush', 'bush', 5)
    spots = []
    for i in range(110):
        while True:
            x, y = R.uniform(-60, 100), R.uniform(-75, 75)
            if -22 < x < 60 and -24 < y < 24: continue
            break
        spots.append((x, y))
    spots += [(-20, 14), (-24, -15), (14, -20), (58, 22), (62, -20), (-30, 3), (35, 26), (-6, 19), (8, 23), (20, 22), (-4, -20), (6, -24), (70, 8), (74, -9), (68, 16)]
    for (x, y) in spots:
        src = R.choice(neem + neem + palm)
        inst(src, (x, y, 0), rz=R.random() * 6.28, scale=R.uniform(0.85, 1.35))
    for p, s in (((-12, 16), 1.5), ((24, -26), 1.45), ((3, 25), 1.3), ((66, -15), 1.4), ((-27, -20), 1.3)):
        inst(bany, (p[0], p[1], 0), rz=R.random() * 6.28, scale=s)
    for i in range(140):
        x, y = R.uniform(-35, 75), R.uniform(-32, 32)
        if grass_mask(x, y) < 0.99 or (20 < x < 45 and -30 < y < -16) or (48 < x < 75 and -14 < y < 6): continue
        inst(bush, (x, y, 0), rz=R.random() * 6.28, scale=R.uniform(0.6, 1.2))

# ---- hills, clouds, birds
def build_hills():
    rr = random.Random(9)
    horizon = V((0.78, 0.60, 0.45))
    for layer, (r0, col, haz, n, hh) in enumerate(((190, V((0.055, 0.13, 0.055)), 0.18, 18, 14), (265, V((0.05, 0.14, 0.15)), 0.36, 20, 24), (345, V((0.11, 0.13, 0.30)), 0.55, 22, 40))):
        c = col.lerp(horizon, haz)
        m = emit('hill%d' % layer, tuple(c), 1.0)
        for i in range(n):
            a = 2 * math.pi * (i + rr.random() * 0.6) / n
            pos = V((r0 * math.cos(a), r0 * math.sin(a), -3))
            b = B(); bmesh.ops.create_icosphere(b.bm, subdivisions=5, radius=1.0)
            sx, sy, sz = rr.uniform(48, 80), rr.uniform(48, 80), hh * rr.uniform(0.6, 1.25)
            east = abs(math.atan2(math.sin(a), math.cos(a)))
            if east < 0.55: sz *= 0.18 + 0.3 * east
            for v in b.bm.verts:
                k = 1 + 0.35 * mnoise.fractal(v.co * 2.4 + pos * 0.01, 1.0, 2.0, 4)
                v.co = V((v.co.x * sx, v.co.y * sy, v.co.z * sz)) * k
            b.obj('hill', [m], outline=0, loc=pos)

CLOUDS = {}
def clouds(mode):
    for o in CLOUDS.pop('obj', []): bpy.data.objects.remove(o, do_unlink=True)
    col, sh = ((0.95, 0.88, 0.80), (0.45, 0.52, 0.72)) if mode == 'day' else ((0.95, 0.52, 0.30), (0.33, 0.22, 0.38))
    m = emit('cloud_%s' % mode, col, 1.0); m2 = emit('cloudsh_%s' % mode, sh, 1.0)
    rr = random.Random(31); objs = []
    for i in range(15):
        a = 2 * math.pi * (i + rr.random() * 0.5) / 15
        if mode != 'day' and abs(math.atan2(math.sin(a), math.cos(a))) < 0.3: continue
        r = rr.uniform(330, 430)
        b = B()
        for k in range(12):
            u = rr.uniform(-1, 1)
            p = V((rr.uniform(-6, 6), u * 36, rr.uniform(0, 7) * (1 - abs(u))))
            bmesh.ops.create_icosphere(b.bm, subdivisions=3, radius=rr.uniform(5, 12) * (1.15 - abs(u) * 0.6), matrix=Matrix.Translation(p) @ Matrix.Diagonal((1, 1.25, 0.6, 1)))
        for f in b.bm.faces:
            f.normal_update(); f.material_index = 1 if f.normal.z < -0.05 else 0
        o = b.obj('cloud', [m, m2], outline=0, loc=(r * math.cos(a), r * math.sin(a), rr.uniform(75, 190)))
        o.rotation_euler.z = a; o.visible_shadow = False; objs.append(o)
    CLOUDS['obj'] = objs

def birds(center, n=7, spread=14, scale=1.0, coll=None):
    m = emit('bird', (0.035, 0.03, 0.045))
    for i in range(n):
        b = B(); s = scale * R.uniform(0.7, 1.2)
        tube(b, [(-0.9 * s, 0, 0.05 * s), (-0.45 * s, 0, 0.3 * s), (0, 0, 0), (0.45 * s, 0, 0.3 * s), (0.9 * s, 0, 0.05 * s)], [0.012 * s, 0.07 * s, 0.11 * s, 0.07 * s, 0.012 * s], 0, seg=5)
        o = b.obj('bird', [m], coll, outline=0)
        o.location = (center[0] + R.uniform(-spread, spread) * 0.3, center[1] + R.uniform(-spread, spread), center[2] + R.uniform(-spread, spread) * 0.4)
        o.rotation_euler = (0, 0, D(90))

# ---- water, lotus
def water_mat():
    m = bpy.data.materials.new('water'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*hx('#0E4A55'), 1)
    p.inputs['Roughness'].default_value = 0.05; p.inputs['IOR'].default_value = 1.45
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    last = None
    for scale, st in ((1.3, 0.10), (7.0, 0.03)):
        no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 3
        nt.links.new(geo.outputs['Position'], no.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = st
        nt.links.new(no.outputs['Fac'], bp.inputs['Height'])
        if last: nt.links.new(last, bp.inputs['Normal'])
        last = bp.outputs[0]
    nt.links.new(last, p.inputs['Normal'])
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
    return m

def build_lotus():
    rr = random.Random(17); k = (KLEV - 1) * KIN
    x0, x1, y1 = KX0 + k + 0.4, KX1 - k - 0.4, KY - k - 0.4
    pad = toon('lilypad', hx('#2E7D4F'), shade=hx('#0F3B34'))
    petal = toon('petal', hx('#F7A1B5'), shade=hx('#A85A88')); heart = emit('lotus_c', hx('#FFE08A'), 1.0)
    b = B()
    for i in range(70):
        c = V((rr.uniform(x0, x1), rr.uniform(-y1, y1), WATER_Z + 0.04)); r = rr.uniform(0.25, 0.55); a0 = rr.uniform(0, 6.28)
        ring = [b.bm.verts.new(c + V((r * math.cos(a0 + 0.35 + j * 5.6 / 18), r * math.sin(a0 + 0.35 + j * 5.6 / 18), 0))) for j in range(19)]
        b.bm.faces.new([b.bm.verts.new(c)] + ring)
    for i in range(24):
        c = V((rr.uniform(x0, x1), rr.uniform(-y1, y1), WATER_Z + 0.08))
        n0 = len(b.bm.faces)
        for n, rad, lift in ((8, 0.30, 0.10), (6, 0.18, 0.22)):
            for j in range(n):
                a = 2 * math.pi * j / n
                d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0))
                b.bm.faces.new([b.bm.verts.new(c + v) for v in (V((0, 0, 0)), d * rad * 0.6 + s * rad * 0.32 + V((0, 0, lift * 0.5)), d * rad + V((0, 0, lift)), d * rad * 0.6 - s * rad * 0.32 + V((0, 0, lift * 0.5)))])
        b._mark(n0, 1)
        n0 = len(b.bm.faces)
        bmesh.ops.create_icosphere(b.bm, subdivisions=2, radius=0.07, matrix=Matrix.Translation(c + V((0, 0, 0.09)))); b._mark(n0, 2)
    b.obj('lotus', [pad, petal, heart], outline=0)
    pr = bpy.data.lightprobes.new('kundprobe', 'PLANE')
    po = bpy.data.objects.new('kundprobe', pr); BASE.objects.link(po)
    po.location = ((KX0 + KX1) / 2, 0, WATER_Z + 0.02)
    po.scale = ((x1 - x0) / 2 + 0.6, y1 + 0.6, 1)

# ---- devotion: lamps, garlands, flags, sanctum glow
def diyas(pts, coll=None, light_every=3, energy=18):
    clay = toon('clay', hx('#8A4B2A'), shade=hx('#3A2028'))
    b = B()
    for p in pts:
        p = V(p)
        b.cyl(p + V((0, 0, 0.025)), 0.05, 0.085, 0.05, seg=10, mi=0)
        b.cyl(p + V((0, 0, 0.10)), 0.028, 0.002, 0.11, seg=8, mi=1, smooth=True)
        b.sph(p + V((0, 0, 0.06)), 0.028, mi=1, seg=(8, 6))
    b.obj('diyas', [clay, emit('flame', (1.0, 0.40, 0.05), 7.0)], coll, outline=0)
    for p in pts[::light_every]:
        l = bpy.data.lights.new('diya', 'POINT'); l.energy = energy; l.color = (1.0, 0.55, 0.20); l.shadow_soft_size = 0.1; l.use_shadow = False
        o = bpy.data.objects.new('diya', l); (coll or BASE).objects.link(o); o.location = V(p) + V((0, 0, 0.3))

def garland(b, p0, p1, sag, r=0.055):
    p0, p1 = V(p0), V(p1)
    n = int((p1 - p0).length / (r * 1.35)) + 4
    for i in range(n + 1):
        t = i / n
        p = p0.lerp(p1, t) - V((0, 0, sag * 4 * t * (1 - t)))
        mi = 2 if i % 9 == 0 else i % 2
        n0 = len(b.bm.faces)
        bmesh.ops.create_icosphere(b.bm, subdivisions=1, radius=r, matrix=Matrix.Translation(p)); b._mark(n0, mi)

def build_devotion():
    gm = [emit('marigold1', hx('#FFA41B'), 0.8), emit('marigold2', hx('#FF7F11'), 0.75), emit('rose', hx('#E34234'), 0.8)]
    b = B()
    for x in (21.25, 17.2):                                   # torana and hall entrance
        garland(b, (x, -2.8, 6.0), (x, 0, 6.4), 0.7); garland(b, (x, 0, 6.4), (x, 2.8, 6.0), 0.7)
        for y in (-2.8, 2.8): garland(b, (x, y, 6.0), (x, y * 0.97, 3.2), 0.02)
    for y in (-5.2, -2.6, 2.6):                               # hall front bay swags
        garland(b, (16.7, y, 5.3), (16.7, y + 2.6, 5.3), 0.55)
    xd = GUDHA_X1 + 0.6
    garland(b, (xd, -1.6, 6.1), (xd, 1.6, 6.1), 0.55)
    for s in (-1, 1): garland(b, (xd, s * 1.6, 6.1), (xd, s * 1.65, 2.6), 0.03)
    sx = GUDHA_X0 + 2.4
    garland(b, (sx + 0.85, -1.2, 3.05), (sx + 0.85, 1.2, 3.05), 0.42, r=0.065)
    b.obj('garlands', gm, outline=0)
    diyas([(17.0 + 0.25, y, 1.6) for y in (-5.6, -4.6, -3.6, 3.6, 4.6, 5.6)], energy=14)
    diyas([(GUDHA_X1 + 3.55, y, 1.8) for y in (-6.5, -5.3, -4.1, -2.9, 2.9, 4.1, 5.3, 6.5)], energy=14)
    diyas([(sx + 1.35, y, 1.9) for y in (-1.8, -1.2, -0.6, 0.6, 1.2, 1.8)], light_every=2, energy=30)
    diyas([(KX0 + 0.35, y, 0.0) for y in (-9, -7, -5, -3, 3, 5, 7, 9)], light_every=4, energy=10)
    # pennants on the spires
    fl = B()
    for p, h in (((-7.0, 0, 24.8), 2.6), ((-0.6, 0, 17.3), 1.8), ((20.5, 0, 9.4), 1.6), ((11.6, 0, 11.0), 1.6)):
        p = V(p)
        fl.cyl(p + V((0, 0, h / 2)), 0.05, 0.04, h, seg=6, mi=1)
        rows = []
        for i in range(9):
            t = i / 8
            y = -1.7 * t * h / 2; x = 0.14 * math.sin(t * 7)
            rows.append((fl.bm.verts.new(p + V((x, y, h - 0.8 * (1 - t) * 0.5 - 0.15))), fl.bm.verts.new(p + V((x, y, h - 0.8 + 0.4 * t - 0.0)))))
        for i in range(8): fl.bm.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
    fl.obj('flags', [emit('saffron', hx('#F28C28'), 0.9), GOLD], outline=0)
    # motes drifting in the sanctum
    rr = random.Random(23)
    motes([V((sx + rr.uniform(-1.0, 4.5), rr.uniform(-2.6, 2.6), rr.uniform(2.0, 6.0))) for i in range(160)], BASE, seed=9)
    # soft volumetric aura round Surya
    m = bpy.data.materials.new('aura'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    pv = nt.nodes.new('ShaderNodeVolumePrincipled')
    pv.inputs['Color'].default_value = (*hx('#FFC870'), 1); pv.inputs['Density'].default_value = 0.016
    pv.inputs['Emission Color'].default_value = (*hx('#FFB347'), 1); pv.inputs['Emission Strength'].default_value = 0.010
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(pv.outputs[0], out.inputs['Volume'])
    a = B(); a.sph((sx - 0.1, 0, 4.4), 1.9, mi=0, seg=(24, 16))
    o = a.obj('aura', [m], outline=0); o.visible_shadow = False
    l = bpy.data.lights.new('surya_l', 'POINT'); l.energy = 45; l.color = (1.0, 0.62, 0.22); l.shadow_soft_size = 0.5
    o = bpy.data.objects.new('surya_l', l); BASE.objects.link(o); o.location = (sx + 2.4, -0.8, 5.6)

def build_temple_detail():
    b = B()
    # second inner arch + carved crest on the torana
    for x, ry, rz, r in ((20.5, 2.55, 2.1, 0.12), (21.05, 3.05, 2.65, 0.14)):
        pts = [(x, ry * math.cos(math.pi * i / 60), 4.0 + rz * math.sin(math.pi * i / 60)) for i in range(61)]
        tube(b, pts, [r * (1 + 0.45 * abs(math.sin(i * math.pi / 4))) for i in range(61)], 0, seg=8)
        for i in range(2, 60, 4):
            p = V(pts[i]); b.sph(p + V((0.08, 0, -0.22)), 0.09, (1, 1, 1.5), 1, seg=(8, 6))
    # niches with standing figures along the plinths
    def niche(x, y, z, rz):
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z')
        def p(u, v, w): return M @ V((u, v, w))
        b.box(p(0, 0, 0), (0.5, 0.05, 0.86), 2, rz=rz)
        for s in (-1, 1): b.box(p(s * 0.27, -0.06, 0), (0.08, 0.14, 0.92), 0, rz=rz)
        b.box(p(0, -0.07, 0.5), (0.68, 0.18, 0.1), 0, rz=rz)
        b.box(p(0, -0.07, 0.6), (0.42, 0.14, 0.1), 1, rz=rz)
        capsule(b, p(0.02, -0.07, -0.30), p(-0.03, -0.07, 0.04), 0.08, 0.10, 1, sy=0.8, seg=8)
        b.sph(p(0.02, -0.08, 0.2), 0.085, mi=1, seg=(8, 6))
    for x in (-10.5, -8.5, -6.5, -4.5, -2.5, -0.5):
        niche(x, -6.22, 4.7, 0); niche(x, 6.22, 4.7, math.pi)
    for y in (-5.0, -3.4, 3.4, 5.0):
        niche(GUDHA_X1 + 0.2, y, 4.7, math.pi / 2)
    # dentil cornices
    frieze_ring(b, GUDHA_X0 - 0.3, GUDHA_X1 + 0.3, -6.3, 6.3, 9.15, 0.16, 0.34, 2, 0.14)
    frieze_ring(b, HALL_X0, HALL_X1 + 1.25, -6.05, 6.05, 6.32, 0.13, 0.26, 2, 0.12)
    b.obj('temple_detail', [STONE, STONE3, STONE2], outline=0.02)
    # carved rings and capitals on the pillars
    pm = bpy.data.objects['pillar_src']
    q = B()
    h = 4.6
    for t, R1 in ((0.10, 0.29), (0.43, 0.28), (0.57, 0.28), (0.90, 0.29)):
        q.torus((0, 0, 0.7 + (h - 1.5) * t), R1, 0.04, mi=1, seg=(16, 6))
    q.sph((0, 0, h - 0.86), 0.36, (1, 1, 0.45), mi=0, seg=(16, 8))
    for i in range(8):
        a = i * math.pi / 4
        q.sph((0.28 * math.cos(a), 0.28 * math.sin(a), 0.72), 0.09, (1, 1, 1.4), 1, seg=(8, 6))
    q.bm.from_mesh(pm.data)
    me = bpy.data.meshes.new('pillar_detail'); q.bm.to_mesh(me); q.bm.free()
    for m in pm.data.materials[:3]: me.materials.append(m)
    me.materials.append(pm.data.materials[3]); me.materials.append(pm.data.materials[4]); me.materials.append(pm.data.materials[5])
    old = pm.data
    for o in list(BASE.objects):
        if o.data == old: o.data = me

# ---------------------------------------------------------------- camera + render
CAM = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); BASE.objects.link(CAM); sc.camera = CAM
def camera(loc, target, lens=24, shift=(0, 0)):
    CAM.data.type = 'PERSP'
    CAM.location = loc
    CAM.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    CAM.data.lens = lens; CAM.data.sensor_width = 36; CAM.data.sensor_fit = 'VERTICAL'
    CAM.data.sensor_height = 36
    CAM.data.shift_x, CAM.data.shift_y = shift
    CAM.data.clip_start = 0.1; CAM.data.clip_end = 2000
    for o in BASE.objects:  # keep trees out of the lens
        if o.data and o.data.name.startswith(('neem', 'palm', 'banyan', 'bush')):
            o.hide_render = (o.location.xy - Vector(loc).xy).length < (3.0 if o.data.name.startswith('bush') else 10 * o.scale.x)

def compositor():
    try:
        tree = bpy.data.node_groups.new('comp', 'CompositorNodeTree')
        sc.compositing_node_group = tree
        tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = tree.nodes.new('CompositorNodeRLayers')
        gl = tree.nodes.new('CompositorNodeGlare')
        gl.inputs['Type'].default_value = 'Bloom'
        gl.inputs['Threshold'].default_value = 1.2
        gl.inputs['Strength'].default_value = 0.25
        gl.inputs['Size'].default_value = 0.7
        out = tree.nodes.new('NodeGroupOutput')
        tree.links.new(rl.outputs['Image'], gl.inputs['Image'])
        last = gl.outputs[0]
        print('bloom ok')
        try:
            em = tree.nodes.new('CompositorNodeEllipseMask')
            em.inputs['Size'].default_value = (1.15, 1.15)
            bl = tree.nodes.new('CompositorNodeBlur')
            bl.inputs['Size'].default_value = (RES[0] * 0.3, RES[0] * 0.3)
            tree.links.new(em.outputs[0], bl.inputs['Image'])
            mr = tree.nodes.new('ShaderNodeMapRange')
            mr.inputs['To Min'].default_value = 0.80; mr.inputs['To Max'].default_value = 1.0
            tree.links.new(bl.outputs[0], mr.inputs['Value'])
            mx = tree.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
            _sock(mx, 'Factor_Float').default_value = 1.0
            tree.links.new(last, _sock(mx, 'A_Color'))
            tree.links.new(mr.outputs[0], _sock(mx, 'B_Color'))
            last = _sock(mx, 'Result_Color', True)
            print('vignette ok')
        except Exception as e:
            print('vignette skipped:', e)
        try:
            cb = tree.nodes.new('CompositorNodeColorBalance')
            tree.links.new(last, cb.inputs['Image'])
            want = {'Color Lift': (0.98, 0.99, 1.03, 1), 'Color Gain': (1.03, 1.0, 0.96, 1)}
            hit = 0
            for sk in cb.inputs:
                for k, v in want.items():
                    if sk.type == 'RGBA' and sk.identifier.replace('_', ' ').startswith(k):
                        sk.default_value = v; hit += 1
            last = cb.outputs[0]
            print('grade ok', hit, [sk.identifier for sk in cb.inputs if sk.type == 'RGBA'])
        except Exception as e:
            print('grade skipped:', e)
        tree.links.new(last, out.inputs[0])
    except Exception as e:
        print('compositor skipped:', e)

def rig(target, cam_loc, coll, scale=1.0):
    """fill (camera side, cool) + rim (behind, warm) area lights. The sun is the key."""
    t = Vector(target); c = Vector(cam_loc)
    dv = c - t; dv.z = 0; dv.normalize()
    side = Vector((-dv.y, dv.x, 0))
    sd = SUN.rotation_euler.to_matrix() @ Vector((0, 0, 1))   # towards the sun
    if side.dot(sd) > 0: side = -side
    for loc, e, col, size in ((t + (dv + side * 0.9).normalized() * 6 * max(1, scale ** 0.5) + Vector((0, 0, 1.5)), 150 * scale, (0.65, 0.78, 1.0), 4.0),
                              (t - dv * 3 - side * 1.2 + Vector((0, 0, 2.5)), 400 * scale, (1.0, 0.72, 0.42), 1.5)):
        l = bpy.data.lights.new('rig', 'AREA'); l.energy = e; l.color = col; l.size = size; l.use_shadow = False
        o = bpy.data.objects.new('rig', l); coll.objects.link(o); o.location = loc
        o.rotation_euler = (t - loc).to_track_quat('-Z', 'Y').to_euler()

# ---------------------------------------------------------------- framing check
CHARS = []   # (root name, headtop, face, feet, [hands]) empties of the current shot
def frame_check(shot, thumb):
    bpy.context.view_layer.update()
    def proj(e):
        v = world_to_camera_view(sc, CAM, e.matrix_world.translation)
        return v.x, 1 - v.y, v.z
    for name, top, face, feet, hands in CHARS:
        tx, ty, tz = proj(top); fx, fy, fz = proj(face); bx, by, bz = proj(feet)
        hs = [proj(h) for h in hands]
        frac = max(0.0, min(1.0, max([by] + [h[1] for h in hs])) - max(0.0, ty))
        bad = []
        if fz <= 0: bad.append('behind_camera')
        if fy > 0.61: bad.append('face_below_61')
        if not (0.05 <= fx <= 0.95 and 0.05 <= tx <= 0.95 and 0.05 <= ty and fy <= 0.95): bad.append('head_out')
        if thumb:
            if ty < 0.04: bad.append('headroom')
            if any(not (0.03 <= h[0] <= 0.97 and 0.03 <= h[1] <= 0.97) for h in hs): bad.append('hand_out')
        elif shot not in ('2', '7', 'hold'):
            if not (by <= 0.92 and 0 <= bx <= 1): bad.append('feet_out')
        print('FRAME %-3s %-7s top=(%.2f,%.2f) face=(%.2f,%.2f) feet_y=%.2f height=%.2f' % (shot, name, tx, ty, fx, fy, by, frac))
        for r in bad:
            FAILS.append('%s %s %s' % (shot, name, r)); print('FRAME FAIL %s: %s %s' % (r, shot, name))

FILL = []
def fill_light(loc, energy, col=(1, 0.75, 0.45), size=0.15, kind='POINT', coll=None, target=None, spot=40):
    l = bpy.data.lights.new('fill', kind); l.energy = energy; l.color = col
    l.shadow_soft_size = min(size, 0.3)
    if kind == 'SPOT': l.spot_size = D(spot); l.spot_blend = 0.6
    o = bpy.data.objects.new('fill', l); (coll or BASE).objects.link(o); o.location = loc
    if target is not None:
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

def key_face(root_name, frm, energy=60, coll=None, col=(1.0, 0.72, 0.38)):
    bpy.context.view_layer.update()
    h = bpy.data.objects[root_name + '_head'].matrix_world.translation + Vector((0, 0, 0.3))
    return fill_light(frm, energy * 8, col=col, kind='SPOT', coll=coll, target=h, spot=22)

# ---------------------------------------------------------------- outfits
O_ARCH = dict(top=None, sash=toon1('c1_sash_blue', (0.25, 0.45, 0.75)), turban=toon1('c1_turban_saffron', (1.0, 0.58, 0.12), shade=(0.78, 0.32, 0.14)), moustache=True)
O_KING = dict(top=toon1('c1_king_top', (0.65, 0.08, 0.14), shade=(0.25, 0.03, 0.1)), sleeves=False, lower=toon1('c1_king_dhoti', (0.98, 0.78, 0.25)),
              head='crown', necklace=True, moustache=True, sash=toon1('c1_king_sash', (0.98, 0.78, 0.25)))
O_B1 = dict(turban=toon1('c1_t_red', (0.85, 0.18, 0.15)), lower=toon1('c1_dh2', (0.9, 0.85, 0.72)), moustache=False)
O_B2 = dict(turban=toon1('c1_t_white', (0.96, 0.95, 0.9)), lower=toon1('c1_dh3', (0.82, 0.7, 0.55)), moustache=True, beard=True)
O_B3 = dict(turban=toon1('c1_t_green', (0.25, 0.6, 0.35)), lower=toon1('c1_dh4', (0.95, 0.92, 0.85)), moustache=False,
            top=toon1('c1_vest', (0.55, 0.3, 0.6)))
O_PRIEST = dict(head='hair', bun=True, lower=toon1('c1_saff_dh', (0.98, 0.6, 0.2)), moustache=False, beard=False, sash=toon1('c1_thread', (0.98, 0.95, 0.9)))
def tourist(i):
    cols = [(0.2, 0.5, 0.85), (0.9, 0.3, 0.35), (0.95, 0.8, 0.2), (0.3, 0.7, 0.5), (0.95, 0.95, 0.95), (0.6, 0.35, 0.7)]
    c = cols[i % len(cols)]
    return dict(top=toon1('c1_tt%d' % i, c), sleeves=True, pants=True, lower=toon1('c1_tp%d' % i, (0.2, 0.25, 0.4) if i % 2 else (0.85, 0.75, 0.6)),
                head='hair', moustache=(i % 3 == 0), bun=(i % 2 == 1), sash=None)

# ---------------------------------------------------------------- shots
def S(name):
    c = bpy.data.collections.new('shot_' + name); sc.collection.children.link(c); return c

def dawn(elev=2.5, az=0.0, light_elev=16, light_az=-22):
    world('dawn'); set_sun(light_elev, light_az, strength=3.8, col=(1.0, 0.66, 0.38))
    return Vector((math.cos(D(elev)) * math.cos(D(az)), math.cos(D(elev)) * math.sin(D(az)), math.sin(D(elev))))
def day(elev=28, az=-35):
    world('day'); return set_sun(max(elev, 30), az, strength=4.0, col=(1.0, 0.89, 0.72))

def zoom_mid(cam, tgt, lens, foot, old_cam, old_foot, old_lens):
    """dolly so the character's on-screen size is the midpoint of v1 (old) and v2 (new) framing."""
    p = Vector(foot) + Vector((0, 0, 1.2))
    off = Vector(cam) - p
    old = old_lens / (Vector(old_cam) - Vector(old_foot) - Vector((0, 0, 1.2))).length
    new = lens / off.length
    k = lens / ((old + new) / 2) / off.length
    move = off * (k - 1)
    print('ZOOM size old %.2f new %.2f mid %.2f dist x%.2f' % (old, new, (old + new) / 2, k))
    camera(Vector(cam) + move, Vector(tgt) + move, lens=lens)

def shot_0(c, thumb=False):   # hook: beam already lighting the shrine, tiny awed architect
    d = dawn(3.0)
    haze()
    beam(True, d)
    person('arch', c, (22.8, -5.0, 0.07), face_to=(28, -10, 3), outfit=O_ARCH, expr='awe', pose='open', height=1.0)
    zoom_mid((28.5, -10.5, 4.2), (8, 1.5, 1.3), 20, (22.8, -5.0, 0.07), (28.5, -10.5, 4.2), (21.5, -3.2, 0.05), 20)
    sun_disc(d, CAM.location)
    birds((120, -10, 30), n=6, spread=20, scale=2.5, coll=c)

def shot_1(c, thumb=False):   # Modhera, 1000 yrs ago, King Bhima I
    d = day(20, -50)
    person('king', c, (21.5, -6.5, 0.05), face_to=(40, -18, 2), outfit=O_KING, expr='proud', pose='hips', height=1.05)
    for i, (p, o) in enumerate((((20.3, -8.2, 0.05), O_B1), ((22.6, -8.6, 0.05), O_B2), ((19.5, -5.0, 0.05), O_PRIEST))):
        person('court%d' % i, c, p, face_to=(21.5, -6.5, 1.5), outfit=o, expr='smile' if i else 'neutral', pose='namaste' if i == 2 else 'rest')
    # parasol for the king
    b = B(); b.cyl((0, 0, 1.4), 0.03, 0.03, 2.8, seg=6, mi=0); b.cyl((0, 0, 2.8), 1.2, 0.1, 0.5, seg=16, mi=1)
    b.obj('parasol', [GOLD, toon('para', (0.85, 0.15, 0.2))], c, outline=0.02, loc=(22.1, -7.3, 0.05))
    zoom_mid((30.5, -14.0, 4.8), (8, 0.0, 1.4), 22, (21.5, -6.5, 0.05), (40, -26, 7.5), (21.5, -6.5, 0.05), 22)
    birds((-10, 30, 30), n=5, spread=15, scale=1.4, coll=c)

def shot_2(c, thumb=False):   # builders want first sunlight on the Sun god
    d = dawn(1.5)
    beam(True, d, strength=0.6)
    person('arch', c, (-5.0, 2.3, 1.8), face_to=(0.3, -2.5, 3.4), outfit=O_ARCH, expr='awe', pose='point', yaw=D(-75))
    person('b1', c, (-5.6, -2.9, 1.8), face_to=(-10.6, 0, 4), outfit=O_B1, expr='awe', pose='namaste', yaw=D(-50))
    person('b2', c, (-7.4, 3.4, 1.8), face_to=(0.3, -2.5, 3.4), outfit=O_B2, expr='awe', pose='open')
    fill_light((-1.5, -1.0, 4.0), 40, col=(1, 0.8, 0.55), coll=c)
    camera((0.3, -3.4, 3.0), (-10.6, 1.4, 4.1), lens=17)

def shot_3(c, thumb=False):   # "One finger off..." worried architect sighting a cord, king watching
    d = day(18, -40)
    person('arch', c, (30.0, -0.6, 0.05), face_to=(39.5, -6.5, 1.6), outfit=O_ARCH, expr='worry', pose='cord', height=1.0)
    person('king', c, (32.6, -3.4, 0.05), face_to=(39.5, -6.5, 1.6), outfit=O_KING, expr='squint', pose='hips', height=1.05)
    person('b1', c, (32.0, 0.2, 0.07), face_to=(39.5, -6.5, 1.6), outfit=O_B1, expr='worry', pose='rest')
    hp = hand_pos('arch', 'r')
    prop_line(hp, (GUDHA_X1 + 0.5, 0, 2.6), 0.012, toon('rope', (0.95, 0.88, 0.6)), c)
    prop_line(hp, (52, 0, 0.8), 0.012, toon('rope', (0.95, 0.88, 0.6)), c)
    stake((52, 0, 0.0), c)
    camera((39.5, -6.5, 2.4), (24, 1, 3.0), lens=24)

def shot_4(c, thumb=False):   # line everything up toward the east: stakes and cord along the axis, wide high
    d = day(24, -40)
    for x in range(-14, 60, 5):
        stake((x, 0, 0.05 if not (-14 < x < 18) else 1.8), c)
    prop_line((-14, 0, 2.6), (60, 0, 0.9), 0.03, toon('rope', (0.95, 0.88, 0.6)), c)
    person('arch', c, (55.8, -3.0, 0.05), face_to=(63, -5.5, 1.5), outfit=O_ARCH, expr='squint', pose='point', yaw=D(-35))
    person('b1', c, (57.4, -5.6, 0.05), face_to=(63, -5.5, 1.5), outfit=O_B1, expr='worry', pose='cord', yaw=D(50))
    # east arrow made of stones on the ground
    b = B()
    for i in range(6): b.box((63 + i * 1.2, 0, 0.1), (0.8, 0.8, 0.2), 0)
    for s in (-1, 1):
        for i in range(3): b.box((69.6 - i * 0.9, s * (i + 1) * 0.9, 0.1), (0.8, 0.8, 0.2), 0)
    b.obj('arrow', [STONE3], c, outline=0.03)
    camera((63, -5.5, 3.2), (20, 0, -0.2), lens=22)

def shot_5(c, thumb=False):   # the giant stepped tank with shrines
    day(22, -60)
    person('b1', c, (45, -10.5, -2.0), face_to=(36, -30, 5), outfit=O_B1, expr='smile', pose='rest')
    person('b3', c, (33, 9.3, -4.0), face_to=(36, -30, 5), outfit=O_B3, expr='neutral', pose='rest')
    camera((60, -28, 22), (36, 0, -3), lens=22)
    birds((30, 10, 30), n=5, spread=12, scale=1.2, coll=c)

def shot_6(c, thumb=False):   # hall of carved pillars
    day(20, -45)
    person('arch', c, (19.4, -6.6, 0.07), face_to=(24, -9, 2), outfit=O_ARCH, expr='proud', pose='open')
    zoom_mid((25, -11, 4.0), (10, 0, 1.6), 20, (19.4, -6.6, 0.07), (25, -11, 4.0), (13.0, -1.0, 1.6), 20)

def shot_7(c, thumb=False):   # deep inside, the shrine
    world('dawn'); set_sun(10, -40, strength=2.0, col=(1, 0.8, 0.6))
    person('priest', c, (-6.0, 1.6, 1.8), face_to=(-10.6, 0, 3.8), outfit=O_PRIEST, expr='calm', pose='namaste')
    # oil lamps
    for y in (-1.4, 1.4):
        b = B(); b.cyl((0, 0, 0.5), 0.1, 0.06, 1.0, seg=8, mi=0); b.cyl((0, 0, 1.05), 0.16, 0.12, 0.1, seg=12, mi=0)
        b.obj('lamp', [GOLD], c, outline=0.01, loc=(-8.6, y, 1.8))
        fl = B(); fl.sph((0, 0, 1.2), 0.06, (1, 1, 2), 0); fl.obj('flame', [emit('flame', (1, 0.7, 0.2), 6)], c, outline=0, loc=(-8.6, y, 1.8))
        fill_light((-8.4, y, 3.2), 22, col=(1, 0.6, 0.25), size=0.2, coll=c)
    fill_light((-8.0, 0, 3.0), 25, col=(1, 0.7, 0.35), coll=c)
    camera((0.3, -1.6, 3.4), (-10.6, 0.3, 3.9), lens=20)

def shot_hold(c, thumb=False):
    shot_7(c)
    person('b1', c, (-4.3, -2.2, 1.8), face_to=(0.3, -1.6, 3.4), outfit=O_B1, expr='smile', pose='open')
    bd = board((-4.2, -0.7, 4.4), 0, c)
    bd.rotation_euler = (0, 0, math.atan2(0.3 + 4.2, -(-1.6 + 0.7)))
    fill_light((-1, -2, 5), 80, col=(1, 0.85, 0.6), size=1.5, coll=c)

def shot_8(c, thumb=False):   # equinox: sun rises right in line
    d = dawn(1.2)
    person('arch', c, (16.0, 1.3, 1.6), face_to=(10.5, 2.5, 1), yaw=D(-65), outfit=O_ARCH, expr='awe', pose='point', head_turn=(0, 0, 50))
    person('king', c, (16.4, -1.5, 1.6), face_to=(10.5, -2.5, 1), yaw=D(65), outfit=O_KING, expr='awe', pose='open', height=1.05, head_turn=(0, 0, -45))
    camera((10.5, 0.0, 4.6), (60, 0, 0.2), lens=24)
    sun_disc(d, CAM.location, size=1.2)
    birds((140, 8, 18), n=6, spread=20, scale=2.0, coll=c)
    rig((16.2, 0, 3), CAM.location, c, 2.0)

def shot_9(c, thumb=False):   # rays cross water, hall, light shrine; high side view
    d = dawn(2.2)
    haze()
    beam(True, d, strength=2.0, width=3.2)
    camera((40, -40, 28), (10, 0, 0), lens=22)
    sun_disc(d, CAM.location)
    birds((90, -20, 25), n=6, spread=18, scale=2.0, coll=c)

def shot_10(c, thumb=False):  # today: no worship, protected monument; sun still keeps its appointment
    d = dawn(3.5, 0)
    haze()
    beam(True, d, strength=0.7)
    # fence
    b = B()
    for i in range(40):
        x = -18 + i * 1.8
        b.cyl((x, -24, 0.5), 0.05, 0.05, 1.0, seg=6, mi=0)
    b.box((17.1, -24, 0.85), (70.2, 0.05, 0.05), 0); b.box((17.1, -24, 0.45), (70.2, 0.05, 0.05), 0)
    b.obj('fence', [toon('fence', (0.3, 0.45, 0.35))], c, outline=0.01)
    # plain blue info board (no readable text)
    b = B(); b.box((0, 0, 1.4), (1.8, 0.08, 1.1), 0); b.box((-0.7, 0, 0.5), (0.08, 0.08, 1.0), 1); b.box((0.7, 0, 0.5), (0.08, 0.08, 1.0), 1)
    for i in range(5): b.box((0, -0.05, 1.7 - i * 0.15), (1.4 - (i % 2) * 0.4, 0.02, 0.06), 2)
    o = b.obj('asi', [toon('asiblue', (0.15, 0.3, 0.6)), toon('pole', (0.5, 0.5, 0.5)), WHITE], c, outline=0.02, loc=(31.2, -20.3, 0)); o.rotation_euler = (0, 0, D(-15))
    for i, (p, ft) in enumerate((((28.4, -19.6, 0.07), (10, 0, 4)), ((30.2, -18.2, 0.07), (10, 0, 4)))):
        person('tour%d' % i, c, p, face_to=ft, outfit=tourist(i), expr='awe', pose='phone' if i == 0 else 'rest')
    zoom_mid((34, -27, 5.2), (10, 0, -1.2), 22, (29.3, -18.9, 0.07), (34, -30, 6), (27, -13.5, 0.05), 22)
    sun_disc(d, CAM.location)

def shot_11(c, thumb=False):  # would you wake before dawn? crowd at kund edge, sun rising
    d = dawn(0.8)
    for i in range(9):
        y = -2.0 + i * 0.5; x = (22.0 if i % 2 else 23.3) + R.uniform(-0.2, 0.2)
        person('cr%d' % i, c, (x, y, 0.07), face_to=(15.5, y * 1.1, 1), yaw=D(65 if y < 0 else -65), outfit=tourist(i), expr='awe' if i % 2 else 'smile',
               pose='phone' if i % 3 == 0 else ('point' if i % 3 == 1 else 'rest'), height=R.uniform(0.92, 1.05), head_turn=(0, 0, -25 if y < 0 else 25))
    zoom_mid((15.6, 0.0, 3.6), (60, 0, -1.4), 22, (22.6, 0.0, 0.07), (17.4, 0.0, 3.5), (21.5, 0.0, 0.05), 22)
    sun_disc(d, CAM.location, size=1.3)
    rig((22.6, 0, 1.5), CAM.location, c, 3.0)
    birds((140, 0, 20), n=8, spread=25, scale=2.2, coll=c)

# ---------------------------------------------------------------- thumbnails
def hero_thumb(c, name, outfit, expr, pose, foot, view_az, old_dist, old_lens, dist, lens, height=1.0, head_turn=(0, 0, 0), shift=0.05, key_side=1, cz=1.3, crop=0.35):
    """view_az = direction hero->camera. size = midpoint of v1 (old_lens/old_dist) and v2 (lens/dist)."""
    f = Vector(foot)
    dv = Vector((math.cos(D(view_az)), math.sin(D(view_az)), 0))
    d = lens / ((old_lens / old_dist + lens / dist) / 2)
    vis = 36 * d / lens                                   # visible height at the character
    cam = f + dv * d + Vector((0, 0, cz * height))
    person(name, c, foot, face_to=(cam.x, cam.y, f.z), outfit=outfit, expr=expr, pose=pose, height=height, head_turn=head_turn)
    camera(cam, f + Vector((0, 0, cz * height)), lens=lens, shift=(shift, (crop - cz) * height / vis + 0.5))
    print('ZOOM thumb size old %.2f new %.2f mid %.2f dist %.2f' % (old_lens / old_dist, lens / dist, lens / d, d))
    head = f + Vector((0, 0, 1.85 * height))
    rig(head, cam, c, 0.7)
    side = Vector((-dv.y, dv.x, 0)) * key_side
    fill_light(head + side * 1.4 + dv * 0.5 + Vector((0, 0, 0.25)), 3200, col=(1.0, 0.62, 0.25), kind='SPOT', coll=c, target=head, spot=20)
    fill_light(head - dv * 1.2 - side * 0.8 + Vector((0, 0, 0.6)), 900, col=(1.0, 0.75, 0.4), kind='SPOT', coll=c, target=head, spot=25)
    # soft front fill: the views towards the sunrise leave the hero backlit
    body = f + Vector((0, 0, 1.45 * height))
    fill_light(body + dv * 2.4 + side * 0.5 + Vector((0, 0, 0.5)), 160, col=(1.0, 0.86, 0.70), kind='SPOT', coll=c, target=body, spot=42)
    return cam

def sunrise(cam, view_az, off, elev=8.0, size=1.6):
    """sun disc low in the sky beside the hero (camera heading = view_az + 180; off > 0 = right of frame)."""
    az = view_az + 180 - off
    sun_disc(Vector((math.cos(D(elev)) * math.cos(D(az)), math.cos(D(elev)) * math.sin(D(az)), math.sin(D(elev)))), cam, size=size)

def thumb_1(c, thumb=True):   # architect awed, sunrise over the kund behind
    d = dawn(2.5, light_elev=10, light_az=-25)
    cam = hero_thumb(c, 'arch', O_ARCH, 'shock', 'cheeks', (23.6, 1.2, 0.07), 196, 1.75, 26, 4.45, 30)
    sun_disc(d, cam, size=1.7)
    beam(True, d, strength=0.8)
    birds((140, 10, 22), n=6, spread=20, scale=2.0, coll=c)

def thumb_2(c, thumb=True):   # king amazed, sunrise through the torana
    d = dawn(1.8)
    beam(True, d, strength=1.4)
    haze()
    cam = hero_thumb(c, 'king', O_KING, 'shock', 'handsup', (16.8, 0.6, 1.6), 184, 2.0, 24, 4.5, 30, height=1.05, shift=0.04)
    sunrise(cam, 184, 10)

def thumb_3(c, thumb=True):   # architect squinting along the cord, sunrise over the kund shrines
    d = dawn(2.0)
    cam = hero_thumb(c, 'arch', O_ARCH, 'squint', 'cord', (27.0, -2.4, 0.07), 170, 1.6, 26, 4.95, 32, shift=-0.05, key_side=-1)
    hp = hand_pos('arch', 'r')
    prop_line(hp, hp + Vector((0.3, 3.0, -0.05)), 0.012, toon('rope', (0.95, 0.88, 0.6)), c)   # cord runs out of frame
    sunrise(cam, 170, -9)

def thumb_4(c, thumb=True):   # worried architect ("one finger off"), sunrise in the torana arch behind
    d = dawn(1.6)
    cam = hero_thumb(c, 'arch', O_ARCH, 'worry', 'shade', (13.2, 0.1, 1.6), 182, 1.7, 24, 4.45, 30, key_side=-1)
    sunrise(cam, 182, 9)

def shot_cs(c, thumb=False):
    day(35, -20); set_sun(30, -60, strength=4.0, col=(1.0, 0.89, 0.72))
    names = list(EXPR)
    for i, ex in enumerate(names):
        person('h%d' % i, c, (200 + (i % 4) * 1.1, 0, 30 - (i // 4) * 1.25), outfit=[O_ARCH, O_KING, O_B1, O_PRIEST][i % 4], expr=ex)
    for i, (o, p) in enumerate(((O_ARCH, 'cheeks'), (O_KING, 'hips'), (tourist(0), 'point'), (O_PRIEST, 'namaste'))):
        person(['arch', 'king', 'tour', 'priest'][i], c, (200 + i * 1.1, 0, 24.8), outfit=o, pose=p, expr='smile')
    for i, p in enumerate(('open', 'handsup', 'shade', 'cord')):
        person('p%d' % i, c, (200 + i * 1.1, 0, 22.4), outfit=O_ARCH, pose=p, expr='neutral')
    camera((201.65, -12, 27.4), (201.65, 0, 27.4), lens=50)
    CAM.data.type = 'ORTHO'; CAM.data.ortho_scale = 10.2
    CHARS.clear()

SHOT_FN = {'c': shot_cs, '0': shot_0, '1': shot_1, '2': shot_2, '3': shot_3, '4': shot_4, '5': shot_5, '6': shot_6, '7': shot_7,
           'hold': shot_hold, '8': shot_8, '9': shot_9, '10': shot_10, '11': shot_11,
           't1': thumb_1, 't2': thumb_2, 't3': thumb_3, 't4': thumb_4}

def char_pass(path):
    """second render with only the characters visible, shaded exactly as in v1 (Standard view), laid over the still."""
    vs, r = sc.view_settings, sc.render
    keep = (vs.view_transform, vs.look, vs.exposure, r.film_transparent, r.use_compositing, r.image_settings.color_mode, r.filepath)
    held = [o for o in bpy.context.view_layer.objects if o.type != 'LIGHT' and not o.get('ch') and not o.is_holdout]
    for o in held: o.is_holdout = True
    rigs = [o for o in bpy.context.view_layer.objects if o.name.startswith('rig') and not o.hide_render]
    for o in rigs: o.hide_render = True
    vs.view_transform = 'Standard'
    for lk in ('Medium High Contrast', 'Standard - Medium High Contrast'):   # same fallback order as v1
        try:
            vs.look = lk; break
        except Exception: pass
    gi = sc.eevee.use_fast_gi; sc.eevee.use_fast_gi = False               # v1 had no bounce light off the sandstone
    # light the characters as in v1: v1 sky ambient and sun, no v2 lamps
    bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND' and not n.inputs[0].is_linked)
    amb = (tuple(bg.inputs[0].default_value), bg.inputs[1].default_value, SUN.data.energy, tuple(SUN.data.color))
    dawn_sky = amb[1] > 0.9
    bg.inputs[0].default_value = (0.30, 0.34, 0.80, 1) if dawn_sky else (0.45, 0.58, 0.95, 1)
    bg.inputs[1].default_value = 0.32
    if abs(amb[2] - 3.8) < 0.01: SUN.data.energy, SUN.data.color = 3.6, (1.0, 0.76, 0.5)
    elif abs(amb[2] - 4.0) < 0.01: SUN.data.energy, SUN.data.color = 3.0, (1.0, 0.93, 0.8)
    lamps = [o for o in BASE.objects if o.type == 'LIGHT' and o != SUN and not o.hide_render]
    for o in lamps: o.hide_render = True
    vs.exposure = 0.0; r.film_transparent = True; r.use_compositing = False; r.image_settings.color_mode = 'RGBA'
    tmp = os.path.join(tempfile.gettempdir(), 'modhera_chars.png'); r.filepath = tmp
    bpy.ops.render.render(write_still=True)
    for o in held + rigs: o.is_holdout = False
    for o in rigs: o.hide_render = False
    sc.eevee.use_fast_gi = gi
    bg.inputs[0].default_value, bg.inputs[1].default_value = amb[0], amb[1]
    SUN.data.energy, SUN.data.color = amb[2], amb[3]
    for o in lamps: o.hide_render = False
    vs.view_transform = keep[0]; vs.look, vs.exposure = keep[1], keep[2]
    r.film_transparent, r.use_compositing, r.image_settings.color_mode, r.filepath = keep[3:]
    def load(p):
        im = bpy.data.images.load(p, check_existing=False); im.colorspace_settings.name = 'Non-Color'
        a = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32); im.pixels.foreach_get(a)
        return im, a.reshape(-1, 4)
    bg_i, bg = load(path); fg_i, fg = load(tmp)
    al = fg[:, 3:]
    bg[:, :3] = fg[:, :3] * al + bg[:, :3] * (1 - al); bg[:, 3] = 1
    bg_i.pixels.foreach_set(bg.ravel()); bg_i.filepath_raw = path; bg_i.file_format = 'PNG'; bg_i.save()
    bpy.data.images.remove(bg_i); bpy.data.images.remove(fg_i); os.remove(tmp)

def animate_sequence():
    """Render a resumable 30 fps PNG sequence, reusing the approved still shot builds."""
    import json, wave, shutil
    work = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    words = json.load(open(os.path.join(work, 'voice', 'words.json'), encoding='utf-8'))
    script = open(os.path.join(work, 'voice', 'script.txt'), encoding='utf-8').read().strip().splitlines()
    flat = [w for line in script for w in line.split()]
    if len(words) != len(flat): raise RuntimeError('voice words/script mismatch; refusing animation')
    starts = []; offset = 0
    for line in script:
        starts.append(words[offset][0]); offset += len(line.split())
    cuts = [0] + [round(t * 30) - 2 for t in starts[1:]]
    with wave.open(os.path.join(work, 'voice', 'voice.wav')) as wv: voice_s = wv.getnframes() / wv.getframerate()
    total = math.ceil((voice_s + 0.8) * 30)
    hold_a = round(float(arg('--hold-at', '21.46')) * 30); hold_b = hold_a + 30
    frames_dir = OUT; os.makedirs(frames_dir, exist_ok=True)
    sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
    print('ANIMATION frames=%d duration=%.2fs lineCuts=%s hold=[%d,%d)' % (total, total / 30, cuts, hold_a, hold_b), flush=True)

    def build_shot(key):
        c = S(key)
        for o in SUNDISC + HAZE: bpy.data.objects.remove(o, do_unlink=True)
        SUNDISC.clear(); HAZE.clear(); CHARS.clear(); beam(False)
        OL[0] = 0.010; SHOT_FN[key](c)
        sc.render.resolution_x, sc.render.resolution_y = RES
        sc.view_settings.look = 'AgX - Medium High Contrast'
        sc.view_settings.exposure = 0.55 if key in ('0', '1', '8', '9', '10', '11') else (-0.3 if key in ('2', '7', 'hold') else 0.2)
        for o in c.objects:
            md = o.modifiers.get('ol')
            if md:
                if 'olt' not in o: o['olt'] = md.thickness
                md.thickness = o['olt'] * 0.75
        bpy.context.view_layer.update()
        roots = []
        for name, *_ in CHARS:
            root = bpy.data.objects.get(name)
            if root:
                rsh, lsh, neck = (bpy.data.objects.get(name + '_rsh'), bpy.data.objects.get(name + '_lsh'), bpy.data.objects.get(name + '_neck'))
                roots.append((root, root.location.copy(), root.rotation_euler.copy(), rsh, rsh.rotation_euler.copy() if rsh else None,
                              lsh, lsh.rotation_euler.copy() if lsh else None, neck, neck.rotation_euler.copy() if neck else None))
        birds0 = [(o, o.location.copy(), o.rotation_euler.copy()) for o in c.objects if o.name == 'bird']
        flags0 = [(o, o.rotation_euler.copy()) for o in c.objects if 'flag' in o.name.lower()]
        foliage0 = [(o, o.rotation_euler.copy()) for o in BASE.objects if o.name.startswith(('grass', 'bush', 'banyan', 'palm', 'neem'))]
        rays0 = [(o, o.location.copy()) for o in BEAMS if o.name == 'rays']
        disc0 = [(o, o.location.copy()) for o in SUNDISC]
        return c, CAM.location.copy(), CAM.rotation_euler.copy(), CAM.data.lens, SUN.rotation_euler.copy(), roots, birds0, flags0, foliage0, rays0, disc0

    def render_range(key, start, end):
        c, cp, cr, lens, sunrot, roots, birds0, flags0, foliage0, rays0, disc0 = build_shot(key)
        span = max(1, end - start)
        try:
            for frame in range(start, end):
                path = os.path.join(frames_dir, 'frame_%06d.png' % frame)
                if os.path.exists(path) and os.path.getsize(path) > 10000: continue
                # Render on twos when requested: each pose/camera state is held for two output frames.
                # Segment-relative pairing avoids copying a frame from the previous shot at a cut.
                if '--twos' in argv and (frame - start) % 2 == 1:
                    previous = os.path.join(frames_dir, 'frame_%06d.png' % (frame - 1))
                    if os.path.exists(previous) and os.path.getsize(previous) > 10000:
                        shutil.copyfile(previous, path)
                        continue
                u = (frame - start) / span; wv = math.sin(math.pi * u); phase = (frame // 2) / 15.0
                CAM.location = cp + (cr.to_matrix() @ Vector((0.025 * math.sin(phase * 0.72), 0, 0))) + Vector((0, 0, 0.025 * math.sin(phase)))
                CAM.rotation_euler = cr.copy(); CAM.rotation_euler.z += 0.003 * math.sin(phase * 0.6)
                CAM.data.lens = lens * (1.0 + 0.045 * wv + 0.01 * u)
                for ri, (root, loc, rot, rsh, rshrot, lsh, lshrot, neck, neckrot) in enumerate(roots):
                    root.location = loc + Vector((0.012 * math.sin(phase + ri), 0, 0.018 * math.sin(phase * 1.5 + ri)))
                    root.rotation_euler = rot.copy(); root.rotation_euler.z += 0.012 * math.sin(phase * 0.8 + ri)
                    if rsh:
                        rsh.rotation_euler = rshrot.copy()
                        rsh.rotation_euler.x += D(5.0) * math.sin(phase * 1.35 + ri)
                        if key in ('3', '4', '8', '11'): rsh.rotation_euler.x += D(5.0) * wv
                    if lsh:
                        lsh.rotation_euler = lshrot.copy()
                        lsh.rotation_euler.x += D(4.0) * math.sin(phase * 1.2 + ri + 1.4)
                    if neck:
                        neck.rotation_euler = neckrot.copy()
                        neck.rotation_euler.y += D(1.2) * math.sin(phase * 0.7 + ri)
                for i, (o, loc, rot) in enumerate(birds0):
                    o.location = loc + Vector((0.08 * math.sin(phase+i), 0, 0.07 * math.sin(phase*1.7+i)))
                    o.rotation_euler = rot.copy(); o.rotation_euler.y += 0.08 * math.sin(phase*3+i)
                for i, (o, rot) in enumerate(flags0):
                    o.rotation_euler = rot.copy(); o.rotation_euler.y += 0.025 * math.sin(phase*1.8+i)
                for i, (o, rot) in enumerate(foliage0):
                    o.rotation_euler = rot.copy(); o.rotation_euler.z += 0.006 * math.sin(phase*0.65+i)
                if key in ('8', '9', '10'):
                    rise = (0.4 + 0.8*u) * (0.4 if key == '10' else 1.0)
                    d = sunrot.to_matrix() @ Vector((0,0,1)); d = (d + Vector((0,0,0.018*rise))).normalized()
                    SUN.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler()
                    for o, p in disc0: o.location = p + Vector((0,0,5.5*rise))
                    for o, p in rays0: o.location = p + Vector((-2.5*rise,0,0))
                sc.render.filepath = path; bpy.context.view_layer.update()
                if frame % 2 == 0: sc.frame_set(frame)
                bpy.ops.render.render(write_still=True)
                if CHARS: char_pass(path)
                if frame % 30 == 0 or frame == end-1: print('ANIMATED %s frame %d/%d' % (key, frame+1, total), flush=True)
        finally:
            for o in list(c.all_objects): bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(c)

    if '--anim-test' in argv:
        render_range('3', cuts[3], cuts[3] + 1)
        return
    keys = ['0','1','2','3','4','5','6','7','8','9','10','11']
    for i, key in enumerate(keys):
        a = cuts[i]; b = cuts[i+1] if i+1 < len(cuts) else total
        if i == 7 and a < hold_a < b:
            render_range(key, a, hold_a); render_range('hold', hold_a, hold_b); render_range(key, hold_b, b)
        else: render_range(key, a, b)
    print('ANIMATION COMPLETE %s frames=%d' % (frames_dir, total), flush=True)

# ---------------------------------------------------------------- main
t0 = time.time()
WATER_M.append(water_mat())
build_ground(); build_kund(); build_torana(); build_hall(); build_gudha(); build_interior(); build_sanctum_image(); build_temple_detail()
build_paving(); build_grass(); build_trees(); build_hills(); build_lotus(); build_devotion()
make_sun_light()
if '--nobloom' not in argv: compositor()
print('scene built in %.1fs, objects %d' % (time.time() - t0, len(bpy.data.objects)))
if '--animate' in argv:
    animate_sequence()
    sys.exit(0)
for s in SHOTS:
    c = S(s)
    for o in SUNDISC + HAZE: bpy.data.objects.remove(o, do_unlink=True)
    SUNDISC.clear(); HAZE.clear(); CHARS.clear(); beam(False)
    th = s.startswith('t')
    OL[0] = 0.006 if th else 0.010
    SHOT_FN[s](c)
    sc.render.resolution_x, sc.render.resolution_y = (RES if not th or FAST or '--res' in argv else (1440, 2560))
    sc.view_settings.look = 'AgX - Punchy' if th else 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.55 if th else (-0.3 if s in ('2', '7', 'hold') else 0.2)
    for o in BASE.objects:               # thinner architectural outlines up close
        md = o.modifiers.get('ol')
        if md:
            if 'olt' not in o: o['olt'] = md.thickness
            base = o['olt']
            md.thickness = base * (0.4 if th else 0.75)
    name = ('thumb_%s.png' % s[1:]) if th else ('shot_%s.png' % s)
    sc.render.filepath = os.path.join(OUT, name)
    frame_check(s, th)
    t1 = time.time()
    if not CHECKONLY:
        bpy.ops.render.render(write_still=True)
        if CHARS: char_pass(sc.render.filepath)
        print('RENDERED %s %.1fs' % (name, time.time() - t1))
    if '--blend' in argv:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, '..', 'blender', 'modhera_%s.blend' % s))
    for o in list(c.all_objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)
print('FRAME CHECK fails: %d' % len(FAILS))
if STRICT and FAILS:
    for f in FAILS: print('  FAIL', f)
    sys.exit(1)
