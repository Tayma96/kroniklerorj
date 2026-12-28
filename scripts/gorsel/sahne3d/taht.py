import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz(); s.render.resolution_x, s.render.resolution_y = 640, 1280; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_layers[0].use_pass_normal = True; s.cycles.max_bounces = 8
GRUP = ['ay', 'l1', 'l2', 'l3', 'taht']; vl = s.view_layers[0]
for g in GRUP: vl.lightgroups.add(name=g)
def grup(o, g): o.lightgroup = g; return o
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .15, .30, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .02; w.lightgroup = 'ay'
tasd = doku('medieval_blocks_03', .30, uv=False, renk=(1, .86, .70), kabart=1.3, karart=.95); kes = doku('stone_wall_04', .55, uv=False, renk=(1, .84, .66), kabart=.8, karart=1.0); yer = doku('worn_tile_floor', 1.1, renk=(.95, .80, .62), kabart=.8, karart=.55, parlak=.7)
altin = duz((.80, .50, .16), .30, 1.0, puruz=.35, polcek=40); ahsap = doku('medieval_wood', .9, uv=False, renk=(.80, .52, .34), karart=.55, kabart=1.0); kadife = doku('velour_velvet', 2.0, uv=False, renk=(.50, .045, .035), karart=1.3, kaba=.85)
YR, BOY, YUK = 3.4, 15.0, 9.5
def kutu(x, y, z, a, b, c, m, pah=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (a, b, c); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); md = o.modifiers.new('b', 'BEVEL'); md.width = pah; md.segments = 3; o.data.materials.append(m); return o
# zemin, duvarlar, arka duvar
izgara(2, 2, lambda u, v: (-6 + 12 * u, -4 + 24 * v, 0), yer, uv=lambda u, v: (u * 5, v * 10))
for sx in (-1, 1): kutu(sx * (YR + 1.5), 6, 5, .4, 24, 12, tasd)
# sivri kemer dizileri: dilim halinde taş; kemer altı eğrisi
def sivri(t, w, h0, h1):  # t -1..1; iki merkezli sivri kemer: merkez karşı yana c kadar kaçık
    H = h1 - h0; c = (H * H - w * w) / (2 * w); r = w + c; tm = math.acos(c / r); th = (1 - abs(t)) * tm; return math.copysign(r * math.cos(th) - c, t), h0 + r * math.sin(th)
def resim(ad, sx, sy, kaba=.6, kabart=None, parlak=.5, metal=0):  # kendi desenimiz (desen.py)
    m = bpy.data.materials.new(ad); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; tc, mp, t = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexImage'); l.new(tc.outputs['UV'], mp.inputs[0]); mp.inputs['Scale'].default_value = (sx, sy, 1); l.new(mp.outputs[0], t.inputs[0]); t.image = bpy.data.images.load(os.path.dirname(os.path.abspath(__file__)) + '/doku/' + ad + '.png'); l.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = kaba; b.inputs['Specular IOR Level'].default_value = parlak
    if kabart: k = n.new('ShaderNodeTexImage'); k.image = bpy.data.images.load(os.path.dirname(os.path.abspath(__file__)) + '/doku/' + kabart + '.png'); k.image.colorspace_settings.name = 'Non-Color'; l.new(mp.outputs[0], k.inputs[0]); bp = n.new('ShaderNodeBump'); bp.inputs[0].default_value = .8; bp.inputs[1].default_value = .01; l.new(k.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    return m
def kemer(y, w, h0, h1, kal=.62, der=.8, m=kes, n=28):
    for i in range(n):
        t0, t1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n; (x0, z0), (x1, z1) = sivri(t0, w, h0, h1), sivri(t1, w, h0, h1); mx, mz = (x0 + x1) / 2, (z0 + z1) / 2; ang = math.atan2(z1 - z0, x1 - x0); u = math.hypot(x1 - x0, z1 - z0)
        o = tas((u * 1.03, der, kal), m, i + int(y * 7), .035); nx, nz = -math.sin(ang), math.cos(ang); o.location = (mx + nx * kal / 2, y, mz + nz * kal / 2); o.rotation_euler = (0, -ang, 0)
    ax, az = sivri(0, w, h0, h1); o = tas((kal * .62, der * 1.06, kal * 1.35), m, 99, .03); o.location = (0, y, az + kal * .70)
def sutun(x, y, h, r=.36):
    kutu(x, y, .16, r * 2.9, r * 2.9, .32, kes, .04); kutu(x, y, .42, r * 2.4, r * 2.4, .2, kes, .06)
    izgara(48, 60, lambda u, v: (x + (r + .012 * math.cos(u * math.tau * 8) + .006 * fbm(u * 9, v * 14, x)) * math.cos(u * math.tau), y + (r + .012 * math.cos(u * math.tau * 8)) * math.sin(u * math.tau), .5 + v * (h - .5)), kes)
    kutu(x, y, h + .10, r * 2.5, r * 2.5, .2, kes, .05); kutu(x, y, h + .32, r * 3.1, r * 3.1, .26, kes, .05)
KY = [2.6, 6.4, 10.2]
for y in KY:
    kemer(y, 2.55, 5.1, 8.35)
    for sx in (-1, 1): sutun(sx * 2.92, y, 4.65)
    # kemer üstü dolgu
    def ust(u, v, y=y):
        x = (-1 + 2 * u) * 4.9; w = 3.1; H = 8.95 - 5.1; c = (H * H - w * w) / (2 * w); r = w + c; a = 5.1 + math.sqrt(max(0, r * r - (abs(x) + c) ** 2)) if abs(x) < w else 5.1; return x, y + .05, a + (13 - a) * v
    izgara(160, 16, ust, tasd)
# taht eyvanı: arka duvarda derin sivri niş, içi firuze-lacivert sır altı
AY = 13.6
kemer(AY - .25, 1.75, 3.7, 6.35, .42, .5, kes, 24)
for sx in (-1, 1): kutu(sx * 1.96, AY - .25, 1.85, .42, .5, 3.7, kes, .03)
def arka(u, v):
    x = (-1 + 2 * u) * 4.9; ic = abs(x) < 1.75; z = v * 12; return x, AY, z
# arka duvar: niş boşluğu bırakılır
def dolgu(u, v):
    x = (-1 + 2 * u) * 4.9; w = 1.95; H = 2.9; c = (H * H - w * w) / (2 * w); r = w + c; a = 3.7 + math.sqrt(max(0, r * r - (abs(x) + c) ** 2)) if abs(x) < w else 0; return x, AY, a + (12 - a) * v
izgara(240, 30, dolgu, tasd)
sir = resim('cini', 1.4, 1.75, .16, 'cini_b', .8)
izgara(40, 60, lambda u, v: (-1.9 * math.cos(u * math.pi), AY + 1.1 * math.sin(u * math.pi) ** .6, v * 6.9), sir)
# yüksekte ay ışığı penceresi: kafes
grup(isik('AREA', (1.6, 7.0, 13), 900, (.45, .62, 1), 2.2, (-.3, 11.5, .4)), 'ay'); grup(isik('AREA', (0, -3.4, 6.5), 26, (.42, .58, 1), 4, (0, 6, 2)), 'ay')
# basamaklar, halı, taht
for i, (a, b, h) in enumerate(((4.6, 3.6, .2), (3.8, 2.9, .4), (3.1, 2.3, .6))): kutu(0, AY - b / 2 + .4, h - .1, a, b, .2, kes, .025)
hali = resim('hali', 1, 5.4, .96, 'hali', .15)
def hz(y): return .012 + (.6 if y > AY - 1.9 else .4 if y > AY - 2.5 else .2 if y > AY - 3.2 else 0)
izgara(30, 420, lambda u, v: ((-1 + 2 * u) * .95, -4 + v * (AY + 2.6), hz(-4 + v * (AY + 2.6)) + .006 * fbm(u * 3, v * 40)), hali)
TY = AY - .75; ESKI = set(o.name for o in bpy.data.objects); kutu(0, TY, .6 + .24, 1.9, 1.0, .48, ahsap, .02); kutu(0, TY, 1.12, 1.78, .92, .14, kadife, .06)
for sx in (-1, 1):
    kutu(sx * .95, TY - .5, 1.05, .10, .10, 1.0, ahsap, .02); kutu(sx * .95, TY + .45, 1.55, .12, .12, 2.0, ahsap, .02); kutu(sx * .95, TY, 1.50, .09, .95, .08, ahsap, .02)
    for z, yy in ((1.60, TY - .5), (2.62, TY + .45)): bpy.ops.mesh.primitive_uv_sphere_add(radius=.075, location=(sx * .95, yy, z), segments=32, ring_count=16); o = bpy.context.object; o.data.materials.append(altin); bpy.ops.object.shade_smooth()
    for k in range(7): boru([(sx * .95, TY - .42 + k * .14, 1.12), (sx * .95, TY - .42 + k * .14, 1.47)], .013, altin)
def sirt(u, v): x = (-1 + 2 * u) * .90; ust = 2.35 + .62 * (1 - abs(x) / .9) ** .75 * (1 if abs(x) < .9 else 0); return x, TY + .42 - .03 * math.sin(v * 9) * 0, 1.15 + (ust - 1.15) * v
izgara(80, 40, sirt, ahsap); izgara(60, 30, lambda u, v: ((-1 + 2 * u) * .74, TY + .36 - .035 * math.sin(u * math.pi) * math.sin(v * math.pi), 1.2 + v * (.98 + .50 * (1 - abs(-1 + 2 * u)) ** .8)), kadife)
boru([((-1 + 2 * i / 40) * .90, TY + .38, 2.36 + .62 * (1 - abs(-1 + 2 * i / 40)) ** .75) for i in range(41)], .028, altin); boru([(-.74, TY + .33, 1.2), (-.74, TY + .33, 2.18), (0, TY + .33, 2.70), (.74, TY + .33, 2.18), (.74, TY + .33, 1.2)], .012, altin)
import bmesh  # sekiz köşeli yıldız: sırtlığın alınlığında
for a in (0, math.pi / 4): boru([(.15 * math.cos(a + k * math.pi / 2 + math.pi / 4), TY + .30, 2.18 + .15 * math.sin(a + k * math.pi / 2 + math.pi / 4)) for k in range(4) for _ in range(3)], .010, altin, True)
for sx in (-1, 1): model('throw_pillows_01', (sx * .52, TY + .02, 1.18), .9, (0, 0, 180 - sx * 18), secim=0)
bpy.context.view_layer.update(); TAHT = set(o.name for o in bpy.data.objects) - ESKI
for o in list(bpy.data.objects):
    if o.name in TAHT: o.matrix_world = Matrix.Translation((0, TY, .6)) @ Matrix.Scale(1.28, 4) @ Matrix.Translation((0, -TY, -.6)) @ o.matrix_world
# şamdanlar: ayaklı pirinç; alevi oyun çizer, ışığı burada
def samdan(x, y, h, g, guc, z0=0):
    prof = [(.0, .17), (.02, .17), (.05, .10), (.09, .035), (.30, .022), (.34, .045), (.38, .022), (.62, .020), (.66, .042), (.70, .020), (.90, .024), (.95, .10), (1.0, .125), (1.0, .11), (.975, .02)]
    izgara(40, (len(prof) - 1) * 4, lambda u, v: (lambda i, f: (x + (prof[i][1] * (1 - f) + prof[min(i + 1, len(prof) - 1)][1] * f) * math.cos(u * math.tau), y + (prof[i][1] * (1 - f) + prof[min(i + 1, len(prof) - 1)][1] * f) * math.sin(u * math.tau), z0 + h * (prof[i][0] * (1 - f) + prof[min(i + 1, len(prof) - 1)][0] * f)))(min(len(prof) - 1, int(v * (len(prof) - 1))), v * (len(prof) - 1) % 1 if v < 1 else 0), altin)
    grup(isik('POINT', (x, y, z0 + h + .16), guc, (1, .56, .25), .07), g); NOK.append((g, (x, y, z0 + h + .02)))
NOK = []
for g, y, guc in (('l1', 1.6, 120), ('l2', 5.0, 170), ('l3', 8.8, 170)):
    for sx in (-1, 1): samdan(sx * (1.20 if g == 'l1' else 1.75), y, 1.45, g, guc)
for sx in (-1, 1): samdan(sx * 1.62, AY - 1.35, 1.15, 'taht', 80, .4)
grup(isik('AREA', (0, AY - 3.2, 7.4), 520, (1, .70, .40), .8, (0, TY, 1.6)), 'taht'); grup(isik('POINT', (0, AY + .2, 5.9), 60, (1, .62, .32), .3), 'taht')
# hafif is/tütsü pusu
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 6, 5)); p = bpy.context.object; p.scale = (9.4, 22, 11.8); pm = bpy.data.materials.new('pus'); pm.use_nodes = True; pn = pm.node_tree; pn.nodes.clear(); o = pn.nodes.new('ShaderNodeOutputMaterial'); v = pn.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = .016; v.inputs['Anisotropy'].default_value = .4; pn.links.new(v.outputs[0], o.inputs['Volume']); p.data.materials.append(pm); s.cycles.volume_step_rate = 5; s.cycles.volume_max_steps = 48
cam = kamera((0, -3.7, 1.78), (0, 13, 3.0), 40); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 24
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wv
for g, n in NOK: q = wv(s, cam, Vector(n)); q2 = wv(s, cam, Vector(n) + Vector((0, 0, .3))); print('MODEL alev', g, round(q.x, 4), round(1 - q.y, 4), 'boy', round(q2.y - q.y, 4))
for y in (3.3, 7.1, 10.9):
    for sx in (-1, 1): a = wv(s, cam, Vector((sx * 1.45, y, 6.3))); b = wv(s, cam, Vector((sx * 1.45 + .5, y, 6.3))); c = wv(s, cam, Vector((sx * 1.45, y, 3.3))); print('MODEL sancak', y, sx, round(a.x, 4), round(1 - a.y, 4), 'yarien', round(b.x - a.x, 4), 'alt', round(1 - c.y, 4))
# her ışık öbeği ayrı, gürültüsü ayrı alınır
s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); rl = nt.nodes.new('CompositorNodeRLayers'); s.cycles.use_denoising = False
vl.cycles.denoising_store_passes = True
fo = nt.nodes.new('CompositorNodeOutputFile'); fo.base_path = os.path.dirname(OUT) + '/taht'; fo.format.file_format = 'PNG'; fo.file_slots.clear()
for i, g in enumerate(GRUP):
    d = nt.nodes.new('CompositorNodeDenoise'); nt.links.new(rl.outputs['Combined_' + g], d.inputs[0]); nt.links.new(rl.outputs['Denoising Normal'], d.inputs[1]); nt.links.new(rl.outputs['Denoising Albedo'], d.inputs[2]); fo.file_slots.new(g); nt.links.new(d.outputs[0], fo.inputs[i])
co = nt.nodes.new('CompositorNodeComposite'); nt.links.new(rl.outputs[0], co.inputs[0])
bitir()
