# Kronikler insansız sahne takımı: Poly Haven (CC0) taramalarıyla Cycles sahnesi. Kullanım: blender -b --python kuyu.py -- <varlık klasörü> <çıktı.png> <ölçek%> <örnek>
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
A = sys.argv[sys.argv.index('--') + 1:]
PH, OUT, OLCEK, ORNEK = A[0].rstrip('/') + '/', A[1], int(A[2]), int(A[3])
R = random.Random(7)
def temiz():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = ORNEK
    s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.adaptive_threshold = 0.02
    s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 24; s.cycles.sample_clamp_indirect = 6; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1344, 896, OLCEK
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.filepath = OUT; s.render.use_persistent_data = False
    return s
def link(o): bpy.context.scene.collection.objects.link(o); return o
def gok(hdr, donus=0, guc=1.0, fon=None, renk=None, fon_renk=None):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear()
    tc, mp, im, bg, out = (n.new('ShaderNode' + x) for x in ('TexCoord', 'Mapping', 'TexEnvironment', 'Background', 'OutputWorld'))
    im.image = bpy.data.images.load(PH + hdr + '.hdr'); mp.inputs['Rotation'].default_value[2] = math.radians(donus); bg.inputs[1].default_value = guc
    l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], im.inputs[0])
    def boya(r):
        if not r: return im.outputs[0]
        m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1; l.new(im.outputs[0], m.inputs[6]); m.inputs[7].default_value = (*r, 1); return m.outputs[2]
    l.new(boya(renk), bg.inputs[0])
    if fon is None: l.new(bg.outputs[0], out.inputs[0])
    else:
        b2, lp, mx = n.new('ShaderNodeBackground'), n.new('ShaderNodeLightPath'), n.new('ShaderNodeMixShader'); b2.inputs[1].default_value = fon
        l.new(boya(fon_renk or renk), b2.inputs[0]); l.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); l.new(bg.outputs[0], mx.inputs[1]); l.new(b2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
def kamera(yer, bak, mm=50, odak=None, f=2.8):
    c = bpy.data.cameras.new('c'); o = link(bpy.data.objects.new('c', c)); o.location = yer; o.rotation_euler = (Vector(bak) - Vector(yer)).to_track_quat('-Z', 'Y').to_euler(); c.lens = mm; c.clip_end = 5000
    if odak is not None: c.dof.use_dof = True; c.dof.focus_distance = (Vector(odak) - Vector(yer)).length; c.dof.aperture_fstop = f
    bpy.context.scene.camera = o; return o
def isik(tur, yer, guc, renk=(1, 1, 1), boy=0.2, bak=None):
    d = bpy.data.lights.new('l', tur); o = link(bpy.data.objects.new('l', d)); o.location = yer; d.energy = guc; d.color = renk
    if tur == 'AREA': d.size = boy
    elif tur == 'SUN': d.angle = boy
    else: d.shadow_soft_size = boy
    if bak is not None: o.rotation_euler = (Vector(bak) - Vector(yer)).to_track_quat('-Z', 'Y').to_euler()
    return o
def doku(ad, olcek=1.0, renk=None, kaba=None, kabart=1.0, uv=True, parlak=None, karart=1.0, donus=0, doygun=1.0, ek=None):
    """Poly Haven dokusundan Principled malzeme; `ek(nt, bsdf, renk_soketi)` ile üstüne katman eklenir."""
    m = bpy.data.materials.new(ad); m.use_nodes = True; nt = m.node_tree; n, l = nt.nodes, nt.links; b = n['Principled BSDF']
    tc, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'); l.new(tc.outputs['UV' if uv else 'Object'], mp.inputs[0]); mp.inputs['Scale'].default_value = (olcek,) * 3; mp.inputs['Rotation'].default_value[2] = donus
    def im(f, veri=True):
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(PH + ad + '/' + f + '.jpg', check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if veri else 'sRGB'
        if not uv: t.projection = 'BOX'; t.projection_blend = 0.25
        l.new(mp.outputs[0], t.inputs[0]); return t.outputs[0]
    c = im('Diffuse', False); h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = doygun; h.inputs['Value'].default_value = karart; l.new(c, h.inputs['Color']); c = h.outputs[0]
    if renk: x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(c, x.inputs[6]); x.inputs[7].default_value = (*renk, 1); c = x.outputs[2]
    l.new(c, b.inputs['Base Color'])
    if kaba is None: l.new(im('Rough'), b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = kaba
    if parlak is not None: b.inputs['Specular IOR Level'].default_value = parlak
    nm = n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = kabart; l.new(im('nor_gl'), nm.inputs[1]); l.new(nm.outputs[0], b.inputs['Normal'])
    if ek: ek(nt, b, c, nm.outputs[0])
    return m
def duz(renk, kaba=0.5, metal=0.0, puruz=0, polcek=30, isi=None, guc=0, sss=0):
    m = bpy.data.materials.new('d'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*renk, 1); b.inputs['Roughness'].default_value = kaba; b.inputs['Metallic'].default_value = metal
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.004, 0.0025, 0.0015); b.inputs['Subsurface Scale'].default_value = 1
    if puruz:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = polcek; t.inputs['Detail'].default_value = 8; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], t.inputs[0]); bp = n.new('ShaderNodeBump'); bp.inputs[0].default_value = puruz; bp.inputs[1].default_value = 0.002; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
        r = n.new('ShaderNodeMix'); r.data_type = 'RGBA'; l.new(t.outputs[0], r.inputs[0]); r.inputs[6].default_value = (*[x * 0.55 for x in renk], 1); r.inputs[7].default_value = (*[min(1, x * 1.25) for x in renk], 1); l.new(r.outputs[2], b.inputs['Base Color'])
    if isi: b.inputs['Emission Color'].default_value = (*isi, 1); b.inputs['Emission Strength'].default_value = guc
    return m
_c = {}
def model(ad, yer=(0, 0, 0), olcek=1.0, donus=(0, 0, 0), secim=None):
    """glTF tarama; aynı model ikinci kez yüklenmez, bağlı kopya konur. Boyu ve tabanı yazdırır."""
    if ad not in _c:
        once = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=PH + ad + '/' + ad + '.gltf'); yeni = [o for o in bpy.data.objects if o not in once and o.type == 'MESH']
        _c[ad] = [(o.data, o.matrix_world.copy(), o.name) for o in yeni]
        for o in list(set(bpy.data.objects) - once): bpy.data.objects.remove(o)
        for i, (d, mw, nm) in enumerate(_c[ad]):
            k = [mw @ v.co for v in list(d.vertices)[::max(1, len(d.vertices) // 200)]]
            print('MODEL', ad, i, nm, len(d.polygons), 'x%.2f y%.2f z%.2f..%.2f' % (max(p.x for p in k) - min(p.x for p in k), max(p.y for p in k) - min(p.y for p in k), min(p.z for p in k), max(p.z for p in k)), 'merkez %.2f %.2f' % (sum(p.x for p in k) / len(k), sum(p.y for p in k) / len(k)))
    from mathutils import Euler
    T = Matrix.Translation(yer) @ Euler([math.radians(a) for a in donus]).to_matrix().to_4x4() @ Matrix.Scale(olcek, 4); out = []
    for i, (d, mw, nm) in enumerate(_c[ad]):
        if secim is not None and i not in ([secim] if isinstance(secim, int) else secim): continue
        o = link(bpy.data.objects.new(ad, d)); 
        if isinstance(secim, int): mw = Matrix.Translation((-mw.translation.x, -mw.translation.y, 0)) @ mw
        o.matrix_world = T @ mw; out.append(o)
    return out
def ag(ad, verts, faces, mal, uvs=None, puruzsuz=True):
    me = bpy.data.meshes.new(ad); me.from_pydata(verts, [], faces); 
    if uvs:
        u = me.uv_layers.new()
        for lp in me.loops: u.data[lp.index].uv = uvs[lp.vertex_index]
    if puruzsuz: me.shade_smooth()
    me.materials.append(mal); return link(bpy.data.objects.new(ad, me))
def izgara(nx, ny, f, mal, kapali=False, uv=None):
    """f(u,v)->(x,y,z), u,v 0..1. kapali: u yönünde birleşir."""
    V, U = [], []
    for j in range(ny + 1):
        for i in range(nx + 1): u, v = i / nx, j / ny; V.append(f(u, v)); U.append(uv(u, v) if uv else (u, v))
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return ag('izgara', V, F, mal, U)
class Yuk:
    """Kabartma dokusunu CPU'da okur: gerçek yükselti."""
    def __init__(s, ad):
        im = bpy.data.images.load(PH + ad + '/Displacement.jpg'); im.colorspace_settings.name = 'Non-Color'; s.w, s.h = im.size; import numpy as np; a = np.empty(s.w * s.h * 4, dtype='f'); im.pixels.foreach_get(a); s.a = a.reshape(s.h, s.w, 4)[:, :, 0]; k = 4; s.a = s.a[:s.h // k * k, :s.w // k * k].reshape(s.h // k, k, s.w // k, k).mean(axis=(1, 3)); s.h, s.w = s.a.shape; s.a = (s.a - s.a.mean())
    def __call__(s, u, v):
        x, y = (u % 1) * s.w, (v % 1) * s.h; i, j = int(x), int(y); fx, fy = x - i, y - j; a = s.a; i1, j1 = (i + 1) % s.w, (j + 1) % s.h; i %= s.w; j %= s.h
        return float((a[j, i] * (1 - fx) + a[j, i1] * fx) * (1 - fy) + (a[j1, i] * (1 - fx) + a[j1, i1] * fx) * fy)
def fbm(x, y, z=0, o=4): return noise.fractal(Vector((x, y, z)), 1.0, 2.0, o)
def boru(nok, r, mal, kapali=False, coz=8):
    c = bpy.data.curves.new('b', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = coz; s = c.splines.new('NURBS'); s.points.add(len(nok) - 1); s.use_endpoint_u = not kapali; s.use_cyclic_u = kapali; s.order_u = 4
    for p, q in zip(s.points, nok): p.co = (*q[:3], 1); p.radius = q[3] if len(q) > 3 else 1
    c.materials.append(mal); return link(bpy.data.objects.new('b', c))
def halat(renk=(0.42, 0.31, 0.18), sar=90):
    m = duz(renk, 0.9); n, l = m.node_tree.nodes, m.node_tree.links; tc, w, bp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexWave'), n.new('ShaderNodeBump'); mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['UV'], mp.inputs[0]); mp.inputs['Scale'].default_value = (sar, 3, 1); l.new(mp.outputs[0], w.inputs[0]); w.bands_direction = 'DIAGONAL'; w.inputs['Scale'].default_value = 1; bp.inputs[0].default_value = 1; bp.inputs[1].default_value = 0.004; l.new(w.outputs[1], bp.inputs['Height']); b = n['Principled BSDF']; l.new(bp.outputs[0], b.inputs['Normal'])
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(w.outputs[1], x.inputs[0]); x.inputs[6].default_value = (*[c * 0.35 for c in renk], 1); x.inputs[7].default_value = (*renk, 1); l.new(x.outputs[2], b.inputs['Base Color']); return m
def tas(boy, mal, tohum=0, puruz=0.06):
    """Elle yontulmuş taş: pahlı küp + gürültü. Merkez başlangıçta."""
    import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=boy, verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(boy) * 0.16, segments=2, affect='EDGES', profile=0.6)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=5, use_grid_fill=True)
    for v in bm.verts: p = v.co * (3.2 / max(boy)) + Vector((tohum * 9.1, tohum * 3.7, 0)); v.co += v.co.normalized() * (noise.fractal(p, 1, 2, 4) * puruz * min(boy) * 1.8)
    me = bpy.data.meshes.new('tas'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(mal); return link(bpy.data.objects.new('tas', me))
def bitir():
    import time; t = time.time(); bpy.ops.render.render(write_still=True); print('SURE', round(time.time() - t))
