# Taht salonundaki halk: arkadan görünen, pelerinli insan ayaktan diz çöküşe geçer. Kumaş gövdeye çarparak düşer (benzetim).
# blender -b --python halk.py -- <varlık> <klasör/> <ölçek%> <örnek>   TIP=erkek|kadin  INSAN=insan.blend (MPFB, CC0)
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
TIP = os.environ.get('TIP', 'erkek'); KAD = TIP == 'kadin'
s = temiz(); s.render.resolution_x, s.render.resolution_y = 380, 600; s.render.film_transparent = True; s.view_settings.look = 'AgX - Medium High Contrast'
with bpy.data.libraries.load(os.environ['INSAN']) as (a, b): b.objects = ['yetiskin', 'yetiskin_rig']
body, rig = bpy.data.objects['yetiskin'], bpy.data.objects['yetiskin_rig']; link(body); link(rig); rig.animation_data_clear(); rig.matrix_world = Matrix.Identity(4)
for pb in rig.pose.bones: pb.matrix_basis = Matrix.Identity(4); [pb.constraints.remove(c) for c in list(pb.constraints)]
VL = bpy.context.view_layer; VL.update()
ten, giysi = duz((.36, .20, .13), .55, puruz=.3), duz((.10, .065, .045), .9)
body.data.materials.clear(); body.data.materials.append(giysi)
hd = {n: rig.data.bones[n].head_local.copy() for n in ('head', 'neck_01', 'spine_03', 'pelvis', 'thigh_l', 'calf_l', 'foot_l', 'upperarm_l', 'thigh_r')}; print('MODEL kemik', {k: tuple(round(x, 2) for x in v) for k, v in hd.items()})
ON = -1 if rig.data.bones['ball_l'].head_local.y < rig.data.bones['foot_l'].head_local.y else 1  # yüzün baktığı yön (y)
def dondur(ad, derece, eksen='X'):
    pb = rig.pose.bones[ad]; h = pb.head.copy(); pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(derece), 4, eksen) @ Matrix.Translation(-h) @ pb.matrix; VL.update()
UYLUK = (hd['thigh_l'] - hd['calf_l']).length; BALDIR = (hd['calf_l'] - hd['foot_l']).length; H0 = hd['thigh_l'].z
def poz(q, bas):  # q 0 ayakta, 1 sol ayak önde tek diz
    for pb in rig.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    VL.update(); f = -ON  # f*derece>0: öne eğilir
    dondur('upperarm_l', 47, 'Y'); dondur('upperarm_r', -47, 'Y'); dondur('upperarm_l', -f * 18); dondur('upperarm_r', -f * (12 + 22 * q)); dondur('lowerarm_l', -f * 42); dondur('lowerarm_r', -f * (42 + 58 * q)); dondur('lowerarm_r', -38 * q, 'Z' )
    pel = rig.pose.bones['pelvis']; diz = BALDIR * .30 + .05; inis = (H0 - (UYLUK * .97 + .06)) * q; pel.matrix = Matrix.Translation((0, ON * .10 * q, -inis)) @ pel.matrix; VL.update()
    dondur('spine_01', f * (3 + 9 * q)); dondur('spine_03', f * (2 + 9 * q)); dondur('neck_01', f * 10 * bas); dondur('head', f * 20 * bas)
    c = (H0 - inis - .09); a = math.degrees(math.acos(max(-1, min(1, (c - BALDIR) / UYLUK)))) if q > 0 else 0
    dondur('thigh_l', -f * a * min(1, q * 1.2)); dondur('calf_l', f * a * min(1, q * 1.2)); dondur('thigh_r', f * 6 * q); dondur('calf_r', f * 84 * q); dondur('foot_r', f * 40 * q)
    for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
def yaz(fr):
    for pb in rig.pose.bones: pb.keyframe_insert('rotation_quaternion', frame=fr); pb.keyframe_insert('location', frame=fr)
yum = lambda x: x * x * (3 - 2 * x)
K0, K1 = 34, 62
for fr in range(1, 104, 3):  # hazırlık (nefes, hafif öne), iniş, hafif aşma, oturma
    t = (fr - K0) / (K1 - K0); q = 0 if t < 0 else yum(t) if t < 1 else 1; q += .035 * math.sin(math.pi * min(1, max(0, (t - .85) / .6))) if t > .85 else 0
    poz(min(1.0, q), max(0, min(1, (t + .25) / 1.5)) ** 1.2 + .05); yaz(fr)
s.frame_start, s.frame_end = 1, 104
if body.data.shape_keys:
    k9 = body.shape_key_add(name='karma', from_mix=True); yer9 = [d.co.copy() for d in k9.data]; body.shape_key_clear()
    for v9, co in zip(body.data.vertices, yer9): v9.co = co
dc = body.modifiers.new('sade', 'DECIMATE'); dc.ratio = .3; bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_move_to_index(modifier='sade', index=0); bpy.ops.object.modifier_apply(modifier='sade'); print('MODEL kose', len(body.data.vertices))
body.modifiers.new('ç', 'COLLISION'); body.collision.thickness_outer = .012; body.collision.cloth_friction = 12
if os.environ.get('CIPLAK'):
    body.data.materials[0] = duz((.5, .4, .3), .8); isik('SUN', (0, 0, 3), 3); cam = kamera((3.4, ON * -1.2, 1.2), (0, 0, .8), 45); s.camera = cam
    for i, f in enumerate((30, 46, 54, 70)): s.frame_set(f); s.render.filepath = '%spoz%d.png' % (OUT, i); bpy.ops.render.render(write_still=True)
    sys.exit()
# --- pelerin: boyundan ayak bileğine, önü açık
Z0, Z1 = hd['neck_01'].z + .015, .025; OM = abs(hd['upperarm_l'].x)
def pel(u, v):
    a = (-.5 + u) * math.radians(318) + math.radians(90 if ON < 0 else -90); r0 = .085
    om = min(1, v / .13); en = r0 + (OM + .10 - r0) * om ** .75 + .10 * max(0, v - .13) + .036 * math.sin(a * 12 + 1.3 + .8 * math.sin(a * 3)) * min(1, v * 1.6); de = r0 + (.135 - r0) * om + .20 * max(0, v - .1) + .036 * math.sin(a * 12 + 1.3 + .8 * math.sin(a * 3)) * min(1, v * 1.6)
    z = Z0 - .10 * om ** 1.6 * abs(math.cos(a)) - .055 * om - (Z0 - .10 - Z1) * max(0, (v - .10) / .9)
    return en * math.cos(a), hd['spine_03'].y * .6 + de * math.sin(a), z
yun = doku('terlenka' if os.path.exists(PH + 'terlenka') else 'velour_velvet', 3.0, renk=(.34, .20, .15) if not KAD else (.20, .24, .33), kabart=1.4, kaba=.92, karart=1.1)
c = izgara(84, 96, pel, yun); g = c.vertex_groups.new(name='ig'); g.add([i for i in range(85 * 3)], 1, 'REPLACE'); g2 = c.vertex_groups.new(name='spine_03'); g2.add(list(range(len(c.data.vertices))), 1, 'REPLACE')
ar = c.modifiers.new('a', 'ARMATURE'); ar.object = rig
m = c.modifiers.new('k', 'CLOTH'); q = m.settings; q.vertex_group_mass = 'ig'; q.quality = 9; q.mass = .45; q.tension_stiffness = q.compression_stiffness = 25; q.shear_stiffness = 8; q.bending_stiffness = .7; q.air_damping = 1.6; q.bending_damping = .8; q.tension_damping = q.compression_damping = 8
m.collision_settings.distance_min = .012; m.collision_settings.collision_quality = 4; m.collision_settings.use_self_collision = False; m.point_cache.frame_start, m.point_cache.frame_end = 1, 104
bpy.ops.mesh.primitive_plane_add(size=8); yer = bpy.context.object; yer.modifiers.new('ç', 'COLLISION'); yer.hide_render = True
# çizme: ayağın kaba kabuğu; parmaklar kaybolur
import bmesh
for y in 'r':
    idx = {body.vertex_groups[n + y].index for n in ('foot_', 'ball_') if n + y in body.vertex_groups} | {body.vertex_groups['calf_' + y].index}
    sec = {v.index for v in body.data.vertices if v.co.z < .16 and any(g.group in idx and g.weight > .3 for g in v.groups)}
    bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in sec], context='VERTS')
    me = bpy.data.meshes.new('cizme' + y); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(duz((.045, .024, .014), .85, puruz=.4)); o = link(bpy.data.objects.new('cizme' + y, me)); VL.objects.active = o
    so2 = o.modifiers.new('k', 'SOLIDIFY'); so2.thickness = .010; so2.offset = 1; rm = o.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = .012; sm = o.modifiers.new('d', 'SMOOTH'); sm.iterations = 8
    dg = bpy.context.evaluated_depsgraph_get(); yeni = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.vertex_groups.clear(); o.data = yeni
    for p in yeni.polygons: p.use_smooth = True
    ga, gb = o.vertex_groups.new(name='foot_' + y), o.vertex_groups.new(name='calf_' + y)
    for v in yeni.vertices: q9 = max(0, min(1, (v.co.z - .07) / .09)); ga.add([v.index], 1 - q9, 'REPLACE'); gb.add([v.index], q9, 'REPLACE')
    x = o.modifiers.new('a', 'ARMATURE'); x.object = rig
sb = c.modifiers.new('s', 'SUBSURF'); sb.levels = sb.render_levels = 1; so = c.modifiers.new('t', 'SOLIDIFY'); so.thickness = .009
def basa(o):  # baş kemiğine bağla
    v = o.vertex_groups.new(name='head'); v.add(list(range(len(o.data.vertices))), 1, 'REPLACE'); x = o.modifiers.new('a', 'ARMATURE'); x.object = rig; return o
bz = [v.co for v in body.data.vertices if v.co.z > hd['head'].z + .02]; tz = max(v.z for v in bz); bx = max(abs(v.x) for v in bz if v.z > tz - .14); by0, by1 = min(v.y for v in bz if v.z > tz - .14), max(v.y for v in bz if v.z > tz - .14); cy = (by0 + by1) / 2; dy = (by1 - by0) / 2; print('MODEL bas', round(tz, 2), round(bx, 3), round(dy, 3))
bez = doku('velour_velvet', 5, renk=(.62, .54, .42) if not KAD else (.36, .29, .24), kabart=1.2, kaba=.9, karart=2.2, doygun=.4)
if not KAD:  # sarık: sarılmış bez halkaları, tepesi külah
    basa(izgara(48, 24, lambda u, v: ((bx + .022) * math.cos(u * math.tau) * math.sin(min(1, v + .02) * 1.62) , cy + (dy + .022) * math.sin(u * math.tau) * math.sin(min(1, v + .02) * 1.62), tz + .055 - .15 * v ** 1.6), duz((.30, .07, .05), .9, puruz=.4)))
    for k in range(7):
        eg = (k % 2 * 2 - 1) * .10 + .04 * k % .1; rr = 1.07 + .05 * math.sin(k * 2.2); basa(izgara(72, 10, lambda u, v: ((bx * rr + .024 + .024 * math.cos(v * math.tau)) * math.cos(u * math.tau), cy + (dy * rr + .024 + .024 * math.cos(v * math.tau)) * math.sin(u * math.tau), tz - .085 + .013 * k + eg * bx * math.cos(u * math.tau + k) + (.022 + .003 * math.sin(u * 40 + k)) * math.sin(v * math.tau)), bez))
else:  # başörtüsü: tepeden omuzların arkasına inen örtü, kendi benzetimi
    def ortu(u, v):  # tepeden sırta: başa oturur, boyunda toplanır, omuzlarda açılıp kıvrımlanır
        a = u * math.tau; ar = max(0, math.sin(a) * -ON); t = min(1, v / .34); w9 = max(0, (v - .34) / .66); r = math.sin(t * 1.5707) * (1 + .10 * t); kat = (.013 * math.sin(a * 17 + 2.4 * math.sin(a * 2)) + .007 * math.sin(a * 31 + 3 * math.sin(a * 3))) * min(1, w9 * 1.6)
        sar = .16 * math.exp(-((w9 - .16) / .13) ** 2); ge = r * (1 - sar) + kat * 6
        x = ((bx + .022) * ge + (.088 * min(1, w9 / .6) ** 1.3)) * math.cos(a); y = cy + ((dy + .022) * ge + (.045 + .10 * ar) * min(1, w9 / .5) ** 1.4) * math.sin(a) + .02 * w9
        return x, y, tz + .022 - .155 * (1 - math.cos(t * 1.5707)) - (.215 + .20 * ar + .022 * math.sin(a * 5 + 1)) * w9 ** .95 + kat * .4
    h = izgara(120, 70, ortu, bez); gh, gs = h.vertex_groups.new(name='head'), h.vertex_groups.new(name='spine_03')
    for v9 in h.data.vertices: q9 = max(0, min(1, (tz - .17 - v9.co.z) / .14)); gh.add([v9.index], 1 - q9, 'REPLACE'); gs.add([v9.index], q9, 'REPLACE')
    x = h.modifiers.new('a', 'ARMATURE'); x.object = rig; h.modifiers.new('t', 'SOLIDIFY').thickness = .006
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .36, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .10
ark = -ON  # kamera arkada: insan salona (ON yönüne) bakar
isik('AREA', (-1.9, ON * 1.2, 1.7), 260, (1, .58, .28), .5, (0, 0, 1.0)); isik('AREA', (1.8, ON * 1.5, 2.0), 190, (1, .60, .30), .5, (0, 0, 1.0)); isik('AREA', (0, ON * 5, 3.4), 220, (1, .66, .38), 1.6, (0, 0, .9)); isik('AREA', (-2.0, ark * 2.6, 2.4), 46, (1, .70, .46), 1.0, (0, 0, .8))
cam = kamera((0, ark * 3.4, 1.78), (0, 0, .80), 57); cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
KARE = [30, 37, 41, 44, 47, 50, 53, 56, 59, 62, 66, 71, 78, 88, 102]
if os.environ.get('KARE'): KARE = [int(x) for x in os.environ['KARE'].split(',')]
import time; t0 = time.time()
from bpy_extras.object_utils import world_to_camera_view as wv
VL.update()
for p in ((0, 0, 0), (0, 0, 1.0), (.5, 0, 0)): q3 = wv(s, cam, Vector(p)); print('MODEL yer', p, round(q3.x, 4), round(1 - q3.y, 4))
for f in range(1, KARE[-1] + 1):
    s.frame_set(f)
    if f in KARE: s.render.filepath = '%s%s%02d.png' % (OUT, TIP[0], KARE.index(f)); bpy.ops.render.render(write_still=True)
print('SURE', round(time.time() - t0))
