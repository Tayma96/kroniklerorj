import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
import bmesh
s = temiz()
gok('fireplace', donus=float(os.environ.get('DON', 90)), guc=.10, fon=.02)
# --- masa: eski kalaslar
ms = doku('wood_table_worn', 1.1, uv=False, renk=(.95, .78, .62), kabart=1.1)
def kalas(x0, x1, i):
    def f(u, v): x = x0 + .0012 + u * (x1 - x0 - .0024); y = -1 + v * 2.6; kn = min(u, 1 - u) * (x1 - x0); return x, y, .0022 * fbm(x * 6 + i * 5, y * 1.6, i) - (.006 * max(0, 1 - kn / .006) ** 2) + R2[i]
    izgara(60, 260, f, ms)
R2 = [R.uniform(-.0015, .0015) for _ in range(20)]
x = -1.35
for i in range(14): g = R.uniform(.17, .23); kalas(x, x + g, i); x += g
ag('alt', [(-3, -2, -.02), (3, -2, -.02), (3, 2, -.02), (-3, 2, -.02)], [(0, 1, 2, 3)], duz((.01, .006, .004), .9))
# --- kemik zarlar: karşılıklı yüzler 7
km = duz((.80, .70, .52), .34, puruz=.25, polcek=90, sss=.25); kr = duz((.025, .016, .012), .6)
NK = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
YZ = [((0, 0, 1), 'u'), ((0, 0, -1), '7u'), ((1, 0, 0), 'x'), ((-1, 0, 0), '7x'), ((0, 1, 0), 'y'), ((0, -1, 0), '7y')]
def zar(yer, rz, ust, sag, on, egim=(0, 0)):
    a = .016; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=a); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.0021, segments=5, affect='EDGES', profile=.5); me = bpy.data.meshes.new('z'); bm.to_mesh(me); me.materials.append(km); me.shade_smooth(); o = link(bpy.data.objects.new('zar', me))
    say = {(0, 0, 1): ust, (0, 0, -1): 7 - ust, (1, 0, 0): sag, (-1, 0, 0): 7 - sag, (0, -1, 0): on, (0, 1, 0): 7 - on}
    b2 = bmesh.new()
    for n, k in say.items():
        N = Vector(n); q = N.to_track_quat('Z', 'Y')
        for px, py in NK[k]:
            c = q @ Vector((px * .0042, py * .0042, a / 2 + .0005)); bmesh.ops.create_uvsphere(b2, u_segments=20, v_segments=12, radius=.0017, matrix=Matrix.Translation(c))
    m2 = bpy.data.meshes.new('n'); b2.to_mesh(m2); m2.materials.append(kr); k = link(bpy.data.objects.new('nk', m2)); k.hide_render = True
    md = o.modifiers.new('b', 'BOOLEAN'); md.object = k; md.solver = 'EXACT'; md.material_mode = 'TRANSFER'
    dg = bpy.context.evaluated_depsgraph_get(); yeni = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = yeni; yeni.shade_smooth(); yeni.set_sharp_from_angle(angle=math.radians(38)); bpy.data.objects.remove(k); k = bpy.data.objects.new('bos', None)
    T = Matrix.Translation(yer) @ Matrix.Rotation(egim[0], 4, 'X') @ Matrix.Rotation(egim[1], 4, 'Y') @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Scale(1.18, 4); o.matrix_world = T; k.matrix_world = T
H = .0094 + .001
zar((-.021, -.012, H), 24, 5, 3, 1); zar((.024, .010, H), -37, 6, 5, 4)
zar((.004, .060, H), 65, 2, 1, 3)
# --- akçeler: iki yığın ve saçılmış
def akce(yer, rot, i=0, renk=(.72, .69, .62)):
    m = duz(renk, .32, 1.0, puruz=.9, polcek=260); r0 = .0115
    def f(u, v):
        a = u * math.tau; r = v * r0 * (1 + .03 * math.sin(3 * a + i) + .02 * math.sin(5 * a + 2 * i)); q = v * 10
        z = .0009 - (.0009 if v > .985 else 0) + .00035 * (abs(q - 8.4) < .35) + .00025 * (abs(q - 6.8) < .2) + (.0005 * max(0, noise.noise(Vector((r * math.cos(a) * 520, r * math.sin(a) * 520, i * 7)))) if q < 6.3 else 0); return r * math.cos(a), r * math.sin(a), z
    o = izgara(90, 50, f, m); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .0017; so.offset = -1; o.location = yer; o.rotation_euler = rot
for i in range(9): akce((.098 + R.uniform(-.0012, .0012), .030 + R.uniform(-.0012, .0012), .0022 + i * .0021), (R.uniform(-.03, .03), R.uniform(-.03, .03), i * 2), i)
for i in range(5): akce((-.108 + R.uniform(-.0014, .0014), .050 + R.uniform(-.0012, .0012), .0022 + i * .0021), (R.uniform(-.03, .03), R.uniform(-.03, .03), i * 2), i + 20)
for i, (x, y) in enumerate([(.070, -.020), (.125, -.006), (-.076, .012), (-.125, .010), (-.058, -.048), (.054, .046), (.094, -.052)]): akce((x, y, .0024), (R.uniform(-.05, .05), R.uniform(-.05, .05), i), i + 40)
# --- kandil, tas, kadeh, testi
model('brass_diya_lantern', (-.085, .27, 0), 1.0, (0, 0, 20)); model('wooden_bowl_01', (.22, .33, 0), .9); model('brass_goblets', (.05, .52, 0), .8, (0, 0, 30))
isik('AREA', (-.42, .30, .42), 5.5, (1, .60, .28), .10, (0, 0, 0)); isik('AREA', (.5, -.5, .6), 1.6, (1, .74, .5), .5, (0, 0, 0)); isik('AREA', (.45, .75, .5), 3.0, (1, .50, .22), .25, (0, .1, 0))
def alev(yer, b=1.0):
    m = duz((0, 0, 0), isi=(1, .52, .16), guc=38)
    izgara(24, 24, lambda u, v: (yer[0] + b * .0075 * math.sin(math.pi * v ** .62) * math.cos(u * math.tau), yer[1] + b * .0075 * math.sin(math.pi * v ** .62) * math.sin(u * math.tau), yer[2] + b * .034 * v), m); isik('POINT', (yer[0], yer[1], yer[2] + b * .018), 1.1 * b, (1, .56, .22), .012)
izgara(24, 6, lambda u, v: (-.085 + .017 * math.cos(u * math.tau) * (1 if v < .99 else 0), .27 + .017 * math.sin(u * math.tau) * (1 if v < .99 else 0), .006 + .034 * min(1, v * 1.2)), duz((.75, .60, .36), .5, sss=.3)); alev((-.085, .27, .043), 1.0)
# arka: bulanık sıva duvar, sıcak ışık
dv = doku('clay_plaster', .8, uv=False, renk=(1, .8, .6)); ag('dv', [(-3, 1.7, -1), (3, 1.7, -1), (3, 1.7, 2.4), (-3, 1.7, 2.4)], [(0, 1, 2, 3)], dv)
isik('POINT', (-.7, 1.35, .35), 5, (1, .48, .17), .03); isik('POINT', (.9, 1.45, .55), 3, (1, .48, .17), .03)
for x, z in ((-.62, .20), (.52, .27), (.80, .20)): o = isik('POINT', (x, 1.3, z), .2, (1, .5, .2)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.008, location=(x, 1.3, z)); bpy.context.object.data.materials.append(duz((1, .6, .3), isi=(1, .5, .18), guc=60))
kamera((.0, -.37, .150), (0, .07, .034), 56, (0, -.004, .012), 5.6)
bitir()
