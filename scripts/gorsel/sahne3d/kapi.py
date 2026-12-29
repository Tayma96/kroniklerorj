# Kapı eşiği: içeriden bakış. Kerpiç sıvalı duvar, taş söve, ahşap lento; kanat ayrı çıkar (oyunda menteşesinden döner). Işık: solda, aşağıda yanan ocak; dışarının soğuğu söveye vurur.
# blender -b --python kapi.py -- <Poly Haven> <çıktı kök> <ölçek%> <örnek> ; çıktı: <kök>-duvar.png (açıklık saydam), <kök>-kanat.png (kapalı kapı, aynı kamera)
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz(); s.render.resolution_x, s.render.resolution_y = 880, 1100; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
AW, AH, DW = .37, 1.93, .34    # açıklık yarı eni, üstü, duvar kalınlığı
sv = doku('clay_plaster', .75, uv=False, renk=(1, .84, .66), kabart=1.3); ts = doku('old_stone_wall', .9, uv=False, renk=(1, .90, .78), kabart=1.4); ah = doku('medieval_wood', .9, uv=False, renk=(.62, .45, .31), kabart=1.3); lt = doku('medieval_wood', 1.1, uv=False, renk=(.66, .48, .33), kabart=1.4)
for q in lt.node_tree.nodes:
    if q.type == 'MAPPING': q.inputs['Rotation'].default_value = (0, math.radians(90), 0)
import bmesh
def kutu(x0, x1, y0, y1, z0, z1, mal, pah=.006, egri=0, bol=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if pah: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=pah, segments=3, affect='EDGES')
    if bol > 1: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=bol, use_grid_fill=True)
    if egri:
        for v in bm.verts: q = noise.noise_vector(v.co * 7 + Vector((x0 * 13, z0 * 7, 1))); v.co += q * egri
    me = bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(mal); o = link(bpy.data.objects.new('k', me)); return o
D = []
# duvar: iki yan, üst; yüzü elle sıvanmış gibi dalgalı
def yuz(u, v):
    x, z = -1.2 + 2.4 * u, .3 + 2.3 * v; return x, -.02 - .012 * fbm(x * 2.2, z * 2.2, 3) - .004 * fbm(x * 9, z * 9, 5), z
def parca(x0, x1, z0, z1): 
    f = lambda u, v: yuz((x0 + (x1 - x0) * u + 1.2) / 2.4, (z0 + (z1 - z0) * v - .3) / 2.3); return izgara(90, 120, f, sv)
D += [parca(-1.2, -AW - .115, .3, 2.6), parca(AW + .115, 1.2, .3, 2.6), parca(-AW - .13, AW + .13, AH + .17, 2.6)]
# söve taşları: düzensiz boylar, içe doğru duvar kalınlığı
for sg in (-1, 1):
    z = .3
    while z < AH + .02:
        h = min(R.uniform(.19, .31), AH + .03 - z); 
        if AH + .03 - z - h < .1: h = AH + .03 - z
        e = R.uniform(.115, .165); x0, x1 = sorted((sg * AW, sg * (AW + e))); D.append(kutu(x0, x1, -.05 - R.uniform(0, .012), DW, z + .004, z + h - .004, ts, .012, .008, 5)); z += h
D.append(kutu(-AW - .24, AW + .24, -.075, DW, AH + .03, AH + .185, lt, .012, .006, 5))   # lento
D.append(kutu(-AW, AW, -.02, DW, AH - .03, AH + .03, lt, .004)); 
for sg in (-1, 1): D.append(kutu(min(sg * AW, sg * (AW - .028)), max(sg * AW, sg * (AW - .028)), .05, .13, .3, AH, ah, .004))
# --- kanat: dört kalas, üç demir kuşak, çiviler, halka
K = []; dm = duz((.075, .068, .062), .42, .85, puruz=.9, polcek=60); n = 4; kw = 2 * (AW - .03) / n
for i in range(n):
    x0 = -AW + .03 + i * kw; o = kutu(x0 + .0015, x0 + kw - .0015, .055, .100, .3, AH - .035, doku('medieval_wood', .8, uv=False, renk=(.74 - .07 * (i % 2), .50 - .05 * (i % 2), .32), kabart=1.5), .005, .0015, 3); o.data.transform(Matrix.Translation((0, 0, 0))); K.append(o)
def civi(x, z, r=.013): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, .047, z), segments=20, ring_count=12); o = bpy.context.object; o.scale = (1, .55, 1); o.data.shade_smooth(); o.data.materials.append(dm); K.append(o)
for z in (1.72, 1.38, 1.02):
    K.append(kutu(-AW + .03, AW - .09, .044, .056, z - .021, z + .021, dm, .004, .0015, 4))
    for i in range(6): civi(-AW + .075 + i * .108, z)
bpy.ops.mesh.primitive_torus_add(major_radius=.042, minor_radius=.0065, location=(AW - .105, .036, 1.215), rotation=(math.radians(82), 0, 0), major_segments=60, minor_segments=14); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(dm); K.append(o); civi(AW - .105, 1.262, .020)
K.append(kutu(AW - .15, AW - .06, .042, .056, 1.215, 1.31, dm, .006, .001, 3))
# --- ışık
isik('AREA', (-1.05, -1.5, .75), 25, (1, .64, .36), .30, (0, 0, 1.45)); isik('AREA', (.9, -1.7, 2.1), 4.5, (1, .82, .64), .9, (0, 0, 1.4))
dis = isik('AREA', (0, 1.6, 1.7), 13, (.55, .70, 1), 1.1, (0, 0, 1.5))
kamera((0, -1.90, 1.545), (0, 0, 1.545), 50); c = s.camera.data; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 12 / (.575 / 1.90)
for o in K: o.hide_render = True
s.render.filepath = OUT + '-duvar.png'; bpy.ops.render.render(write_still=True)
for o in K: o.hide_render = False
dis.hide_render = True; s.render.filepath = OUT + '-kanat.png'; bpy.ops.render.render(write_still=True)
print('KAPI TAMAM')
