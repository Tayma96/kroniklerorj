import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz()
gok('belfast_sunset_puresky', donus=float(os.environ.get('DON', 205)), guc=1.15, fon=.40, renk=(1, .82, .64), fon_renk=(1, .74, .50))
isik('SUN', (0, 0, 0), 3.4, (1, .62, .34), math.radians(2.0)).rotation_euler = (math.radians(72), 0, math.radians(187))
isik('AREA', (-1.0, -1.3, 1.0), 22, (1, .82, .62), 1.0, (0, 0, 0))
# --- çamurlu sokak: gerçek yükselti, iki teker izi, çukurlarda su
Y, Y2 = Yuk('brown_mud_03'), Yuk('brown_mud_02'); SU = -.030
def yuk(x, y):
    iz = sum(-.030 * math.exp(-((x - c - .10 * math.sin(y * .5 + 1)) / .10) ** 2) + .016 * math.exp(-((abs(x - c - .10 * math.sin(y * .5 + 1)) - .19) / .07) ** 2) for c in (-.62, .72))
    return .085 * Y(x * .55, y * .55) + .02 * Y2(x * 1.4, y * 1.4) + iz + .035 * fbm(x * 1.3, y * 1.3, 2, 3) + .02 * math.exp(-(x * x + (y - .02) ** 2) / .05)
def islak(nt, b, c, nrm):
    n, l = nt.nodes, nt.links; g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], x.inputs[0]); m = n.new('ShaderNodeMapRange'); m.interpolation_type = 'SMOOTHSTEP'; l.new(x.outputs[2], m.inputs[0]); m.inputs[1].default_value = SU - .004; m.inputs[2].default_value = SU + .035
    a = n.new('ShaderNodeMix'); a.data_type = 'RGBA'; l.new(m.outputs[0], a.inputs[0]); k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'; k.inputs[0].default_value = 1; l.new(c, k.inputs[6]); k.inputs[7].default_value = (.42, .38, .34, 1); l.new(k.outputs[2], a.inputs[6]); l.new(c, a.inputs[7]); l.new(a.outputs[2], b.inputs['Base Color'])
    r = n.new('ShaderNodeMapRange'); l.new(m.outputs[0], r.inputs[0]); r.inputs[3].default_value = .22; r.inputs[4].default_value = .86; l.new(r.outputs[0], b.inputs['Roughness'])
cm = doku('brown_mud_03', .55, uv=False, renk=(1.0, .72, .48), karart=1.25, kabart=1.1, ek=islak)
def zem(u, v, w=2.6, y0=-1.7, L=5.2): x, y = (u - .5) * w * 2, y0 + v * L; return x, y, yuk(x, y)
izgara(620, 620, zem, cm); izgara(200, 200, lambda u, v: ((u - .5) * 14, 3.4 + v * 18, yuk((u - .5) * 14, 3.4 + v * 18)), cm)
su = duz((.10, .065, .038), .02); su.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .8; n, l = su.node_tree.nodes, su.node_tree.links; t, bp, tc = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'), n.new('ShaderNodeTexCoord'); t.inputs['Scale'].default_value = 9; bp.inputs[0].default_value = .06; bp.inputs[1].default_value = .01; l.new(tc.outputs['Object'], t.inputs[0]); l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], n['Principled BSDF'].inputs['Normal'])
ag('su', [(-7, -2, SU), (7, -2, SU), (7, 22, SU), (-7, 22, SU)], [(0, 1, 2, 3)], su)
# --- kese: deri, büzgülü ağız, içi dolu. BOS=1 keseyi, BOS=2 akçeleri de gizler ve dikey pencereyi (4:5) kırpar: düşen kese sahnesinin zemini
once = set(bpy.data.objects)
dr = doku('fabric_leather_02', 3.2, uv=False, renk=(.30, .22, .17), kabart=1.0, kaba=.62, doygun=.8)
P = [(0, .0), (.045, .001), (.066, .012), (.077, .034), (.074, .058), (.056, .080), (.030, .094), (.0165, .1005), (.0165, .1045), (.027, .113), (.037, .124), (.040, .130)]
def prof(v):
    f = v * (len(P) - 1); i = min(len(P) - 2, int(f)); t = f - i; p = [P[max(0, min(len(P) - 1, i + k))] for k in (-1, 0, 1, 2)]
    return [.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3) for k in (0, 1)]
def kf(u, v):
    a = u * math.tau; r, z = prof(v); bz = max(0, min(1, (v - .40) / .28)); ust = max(0, (v - .72) / .28)
    r *= 1 + .16 * bz * (math.sin(a * 11 + 1.4 * math.sin(a * 2)) * .7 + math.sin(a * 5 + 1) * .5) * (1 - .35 * ust); r += .012 * bz * (1 - ust) * math.sin(a * 3 + .5)
    para = max(0, 1 - abs(v - .27) / .26); r += .0035 * para * fbm(math.cos(a) * 5, math.sin(a) * 5, z * 70, 2); r *= 1 + .07 * (1 - bz) * math.sin(a * 2 + .9)
    z += .007 * ust * math.sin(a * 3 + .4) + .004 * ust * math.sin(a * 7)
    x, y = r * math.cos(a), r * math.sin(a); eg = .24 * max(0, z - .05); return x + eg + .1 * eg * eg, y - .25 * eg, z
k = izgara(420, 260, kf, dr); so = k.modifiers.new('s', 'SOLIDIFY'); so.thickness = .0016; so.offset = -1
T = Matrix.Translation((0, 0, yuk(0, 0) + .001)) @ Matrix.Rotation(math.radians(8), 4, 'Y') @ Matrix.Rotation(math.radians(-25), 4, 'Z') @ Matrix.Scale(1.25, 4); k.matrix_world = T
sm = duz((.10, .055, .03), .75, puruz=.6, polcek=200)
bz = [kf(i / 48, .682) for i in range(48)]; mx = [sum(p[k] for p in bz) / 48 for k in range(3)]
for dz in (0, .0042): boru([(mx[0] + (p[0] - mx[0]) * 1.10, mx[1] + (p[1] - mx[1]) * 1.10, p[2] + dz) for p in bz], .0024, sm, True).matrix_world = T
u0 = (mx[0] - .004, mx[1] - .021, mx[2] + .002)
boru([u0, (u0[0] - .012, u0[1] - .016, u0[2] + .004), (u0[0] - .030, u0[1] - .036, u0[2] - .025), (u0[0] - .036, u0[1] - .050, u0[2] - .060), (u0[0] - .052, u0[1] - .062, u0[2] - .090), (u0[0] - .085, u0[1] - .070, u0[2] - .098)], .0021, sm).matrix_world = T
boru([u0, (u0[0] + .014, u0[1] - .014, u0[2] + .002), (u0[0] + .026, u0[1] - .034, u0[2] - .030), (u0[0] + .030, u0[1] - .050, u0[2] - .066), (u0[0] + .036, u0[1] - .064, u0[2] - .094), (u0[0] + .058, u0[1] - .083, u0[2] - .099)], .0021, sm).matrix_world = T
KESE_ = [o for o in bpy.data.objects if o not in once]; once |= set(KESE_)
# --- gümüş akçeler
def akce(yer, rot, i=0):
    m = duz((.72, .69, .62), .33, 1.0, puruz=.9, polcek=260); r0 = .0125
    def f(u, v):
        a = u * math.tau; r = v * r0 * (1 + .035 * math.sin(3 * a + i) + .02 * math.sin(5 * a + 2 * i)); q = v * 10
        z = .0009 - (.0009 if v > .985 else 0) + .00035 * (abs(q - 8.4) < .35) + .00025 * (abs(q - 6.8) < .2) + (.0005 * max(0, noise.noise(Vector((r * math.cos(a) * 520, r * math.sin(a) * 520, i * 7)))) if q < 6.3 else 0); return r * math.cos(a), r * math.sin(a), z
    o = izgara(120, 60, f, m); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .0018; so.offset = -1; o.location = yer; o.rotation_euler = rot
for i, (x, y) in enumerate([(-.135, -.075), (-.175, -.03), (.155, -.085), (.06, -.175), (-.05, -.16), (.215, -.02)]): akce((x, y, yuk(x, y) + .0035 + .003 * (i % 2)), (R.uniform(-.28, .28), R.uniform(-.28, .28) + (.2 if i % 2 else 0), i), i)
PARA_ = [o for o in bpy.data.objects if o not in once]; BOS = int(os.environ.get('BOS', 0))
for o in (KESE_ if BOS else []) + (PARA_ if BOS > 1 else []): o.hide_render = True
if BOS: s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = .2333, .7667, 0, 1
# --- arka: kerpiç evler, bulanık
kr = doku('clay_block_wall', .45, uv=False, renk=(1, .86, .68), kabart=1.2); ks = doku('byzantine_stone_wall', .45, uv=False, renk=(1, .88, .72), kabart=1); od = doku('medieval_wood', .7, uv=False, renk=(.8, .6, .42)); ah = doku('weathered_planks', .5, uv=False, renk=(1, .8, .6))
def kutu(x0, x1, y0, y1, z0, z1, mal):
    import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new('k'); [setattr(v, 'co', Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))) for v in bm.verts]; bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.03, segments=2, affect='EDGES'); bm.to_mesh(me); me.materials.append(mal); return link(bpy.data.objects.new('k', me))
kr2 = duz((.05, .035, .025), .9); sc = duz((1, .55, .2), .5, isi=(1, .50, .16), guc=5)
for sg, x in ((-1, -2.0), (1, 2.15)):
    y = 1.6
    for i in range(6):
        L = R.uniform(2.6, 3.8); hgt = R.uniform(2.3, 3.3); dx = R.uniform(0, .5); X = x + sg * dx; kutu(min(X, X + sg * 4), max(X, X + sg * 4), y, y + L, -.3, hgt, kr if i % 2 else kr); kutu(min(X - sg * .04, X + sg * 4), max(X - sg * .04, X + sg * 4), y - .03, y + L + .03, -.3, .55, ks)
        ky = y + L * .35; kutu(X - .05, X + .05, ky, ky + .95, 0, 1.75, od); kutu(X - .09, X + .06, ky - .12, ky + 1.07, 1.75, 1.92, ah)
        py = y + L * .72; kutu(X - .03, X + .05, py, py + .42, 1.35, 1.85, sc if (i + (sg > 0)) % 2 else kr2)
        for j in range(5): boru([(X - sg * .32, y + .3 + j * L / 5, hgt - .22), (X + .5 * sg, y + .3 + j * L / 5, hgt - .22)], .05, ah)
        kutu(min(X - sg * .22, X + sg * 4), max(X - sg * .22, X + sg * 4), y - .05, y + L + .05, hgt, hgt + .16, kr); y += L + R.uniform(-.1, .5)
for x, y, o in ((-.42, .32, .4), (.5, .55, .6), (-.9, 1.1, 1.2), (1.2, .9, .9), (.3, -.32, .22)): model('namaqualand_stones_01', (x, y, yuk(x, y) - .005), o, (0, 0, x * 200), secim=int(abs(x * 10)) % 5)
for i in range(26): sg = R.choice((-1, 1)); x, y = sg * R.uniform(1.5, 2.0), R.uniform(.6, 7); model('grass_medium_01', (x, y, yuk(x, y)), R.uniform(.7, 1.3), (0, 0, R.uniform(0, 360)), secim=R.randrange(11))
if BOS == 3: # yalnız kese: ışık ve yansıma aynı kalır, geri kalanı kameraya görünmez
    s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
    for o in bpy.data.objects:
        if o in KESE_: o.hide_render = False
        elif o.type != 'LIGHT': o.visible_camera = False
kamera((.07, -.98, .245), (.0, .02, .150), 52, (-.0, -.06, .07), 4.0)
bitir()
