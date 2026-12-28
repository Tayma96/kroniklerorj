import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz(); s.view_settings.look = 'AgX - Medium High Contrast'
gok('kloppenheim_07_puresky', donus=float(os.environ.get('DON', 200)), guc=1.7, fon=.62, renk=(.86, .92, 1.0), fon_renk=(1.0, .76, .58))
isik('SUN', (0, 0, 0), 13, (1, .60, .30), math.radians(1.2)).rotation_euler = (math.radians(78), 0, math.radians(152))
# --- bulanık, azgın su: akış yönünde uzayan dalga + engel ardında kabarma
ENG = [(-3.3, 9.0, .9), (1.1, 9.0, .9), (5.3, 9.0, .9), (-1.1, 3.2, .5), (1.9, 5.2, .35), (-2.6, 5.6, .4)]
def su(x, y):
    ak = y * .55; z = .16 * fbm(x * .55 + .3 * math.sin(y * .4), ak * .8, 3, 4) + .055 * abs(fbm(x * 1.9, y * 1.0, 8, 4)) + .016 * fbm(x * 6, y * 3.6, 5, 3)
    for ex, ey, g in ENG: d = ey - y; w = math.exp(-((x - ex) / (.35 + .16 * max(0, d))) ** 2); z += g * w * ((.20 * math.exp(-(d / .35) ** 2)) + (.10 * math.sin(d * 4.2) * math.exp(-d / 1.8) if d > 0 else 0))
    return z
def kopuk(x, y):
    k = max(0, fbm(x * 1.5, y * .8, 21, 5)) * .26 + max(0, (su(x, y) - .16) * 1.6)
    for ex, ey, g in ENG: d = ey - y; w = abs(abs(x - ex) - (.10 + .20 * max(0, d))) / (.10 + .10 * max(0, d)); k += 1.5 * g * math.exp(-w * w) * math.exp(-max(0, d) / 1.6) * (1 if d > -.3 else 0)
    return min(1, max(0, k * (.52 + 1.5 * fbm(x * 11, y * 7, 2, 4))))
m = bpy.data.materials.new('su'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; at = n.new('ShaderNodeVertexColor'); at.layer_name = 'k'; geo = n.new('ShaderNodeNewGeometry')
t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 26; t.inputs['Detail'].default_value = 8; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .55, 1); l.new(geo.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0])
sp = n.new('ShaderNodeSeparateColor'); l.new(at.outputs[0], sp.inputs[0]); mr = n.new('ShaderNodeMath'); mr.operation = 'MULTIPLY_ADD'; l.new(t.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = 1.9; mr.inputs[2].default_value = -1.02; ad = n.new('ShaderNodeMath'); ad.operation = 'ADD'; l.new(sp.outputs[0], ad.inputs[0]); l.new(mr.outputs[0], ad.inputs[1]); q = n.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; l.new(ad.outputs[0], q.inputs[0]); q.inputs[1].default_value = .30; q.inputs[2].default_value = .85
x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(q.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.15, .085, .040, 1); x.inputs[7].default_value = (.66, .54, .40, 1); l.new(x.outputs[2], b.inputs['Base Color']); r = n.new('ShaderNodeMapRange'); l.new(q.outputs[0], r.inputs[0]); r.inputs[3].default_value = .09; r.inputs[4].default_value = .7; l.new(r.outputs[0], b.inputs['Roughness']); bp = n.new('ShaderNodeBump'); bp.inputs[0].default_value = .35; bp.inputs[1].default_value = .02; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
def ortu(x0, x1, y0, y1, nx, ny):
    o = izgara(nx, ny, lambda u, v: (x0 + u * (x1 - x0), y0 + v * (y1 - y0), su(x0 + u * (x1 - x0), y0 + v * (y1 - y0))), m); c = o.data.color_attributes.new('k', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices): k = kopuk(v.co.x, v.co.y); c.data[i].color = (k, k, k, 1)
ortu(-6, 6, -1.6, 10.5, 620, 720); ortu(-22, 22, 10.5, 60, 200, 200); ortu(-22, -6, -1.6, 10.5, 90, 80); ortu(6, 22, -1.6, 10.5, 90, 80)
# --- taş köprü: üç sivri kemer, suyun içinde
Y0, DER = 9.0, 2.4; hb = Yuk('medieval_blocks_03'); kt = doku('medieval_blocks_03', 1, renk=(1, .88, .72), kabart=1.1, karart=.95)
KEM = [(-5.4, 1.35, 1.35), (-1.1, 1.8, 2.05), (3.2, 1.5, 1.55), (6.9, 1.15, 1.1)]
ust = lambda x: 2.75 + 1.0 * math.exp(-((x + 1.0) / 5.2) ** 2)
def sivri(t, w, h0, h1):
    H = h1 - h0; c = (H * H - w * w) / (2 * w); r = w + c; th = (1 - abs(t)) * math.acos(c / r); return math.copysign(r * math.cos(th) - c, t), h0 + r * math.sin(th)
SV = -.35
def kemer(x):
    for c, w, h in KEM:
        d = abs(x - c) / w
        if d < 1: H = h - SV; cc = (H * H - w * w) / (2 * w); r = w + cc; return SV + math.sqrt(max(0, r * r - (d * w + cc) ** 2))
    return -1.0
def yuz(yy, yon):
    def f(u, v): x = -14 + u * 28; a = kemer(x); z = a + (ust(x) - a) * v; return x, yy - yon * .07 * hb(x * .42, z * .42), z
    izgara(1500, 130, f, kt, uv=lambda u, v: ((-14 + u * 28) * .42, (kemer(-14 + u * 28) + (ust(-14 + u * 28) - kemer(-14 + u * 28)) * v) * .42))
yuz(Y0, 1); yuz(Y0 + DER, -1)
kt2 = doku('medieval_blocks_03', .8, uv=False, renk=(1, .84, .66), karart=1.0, kabart=.9)
for c, w, h in KEM:
    izgara(90, 20, lambda u, v: (c + sivri(-1 + 2 * u, w, SV, h)[0], Y0 + v * DER, sivri(-1 + 2 * u, w, SV, h)[1]), kt, uv=lambda u, v: (u * 1.9, v))
    N = 26
    for i in range(N):
        (x0, z0), (x1, z1) = sivri(-1 + 2 * i / N, w, SV, h), sivri(-1 + 2 * (i + 1) / N, w, SV, h); an = math.atan2(z1 - z0, x1 - x0); u = math.hypot(x1 - x0, z1 - z0); o = tas((u * .97, .22, .36 + .03 * (i % 2)), kt2, i, .02); o.location = (c + (x0 + x1) / 2 - math.sin(an) * .18, Y0 - .01, (z0 + z1) / 2 + math.cos(an) * .18); o.rotation_euler = (0, -an, 0)
izgara(300, 6, lambda u, v: (-14 + 28 * u, Y0 - .14 + v * (DER + .28), ust(-14 + 28 * u) + (.0 if 0 < v < 1 else -.12)), kt, uv=lambda u, v: (u * 12, v))
for i in range(46): x = -13.8 + i * .6; o = tas((.57, .30, .34), kt2, i + 50, .02); o.location = (x, Y0 + .05, ust(x) + .16); o.rotation_euler = (0, -math.atan((ust(x + .1) - ust(x - .1)) / .2), 0)
# --- sel: kütükler, dallar, su altında kalan ağaç ve çit
model('dead_tree_trunk', (-1.2, 3.1, .02), .95, (6, 5, 148)); model('dead_tree_trunk_02', (2.4, 7.4, .10), .9, (0, -8, 100))
for x, y, o, d in ((-2.6, 5.5, 1.1, 30), (1.9, 5.2, .9, 200), (.6, 1.9, .7, 120)): model('dry_branches_medium_01', (x, y, su(x, y) - .02), o, (14, 10, d))
if not os.environ.get('HIZLI'):
    for x, y, o, d in ((-7.6, 12.5, 1.0, 0), (7.8, 13.5, 1.15, 90), (-11.5, 17, 1.2, 40), (11.5, 18, 1.3, 200), (3.5, 24, 1.3, 20), (-4, 27, 1.4, 140)): model('tree_small_02', (x, y, -.5), o, (R.uniform(-5, 5), R.uniform(-5, 5), d))
ah = doku('weathered_planks', .8, uv=False, renk=(1, .84, .66), karart=1.0)
for i in range(7): x = -4.3 + i * .16; y = .9 + i * .85; p = boru([(x, y, -.5), (x + .02, y, .2), (x + R.uniform(-.08, .08), y + R.uniform(-.05, .05), R.uniform(.42, .62))], .045, ah)
for h0 in (.18, .36): boru([(-4.3 + i * .16, .9 + i * .85, h0 + .03 * math.sin(i * 2)) for i in range(7)], .024, ah)
# kıyıda suya batan kerpiç ev
kr = doku('clay_block_wall', .45, uv=False, renk=(1, .86, .68), kabart=1.2, karart=.75)
def kutu(c, b, mal): bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = b; o.data.materials.append(mal); return o
kutu((7.6, 5.6, .6), (4.4, 3.4, 3.2), kr); kutu((7.6, 5.6, 2.28), (4.8, 3.8, .2), kr); kutu((5.42, 5.0, .75), (.12, .85, 1.7), duz((.02, .014, .01), .9)); kutu((5.41, 6.4, 1.35), (.12, .42, .5), duz((.02, .014, .01), .9))
for j in range(6): boru([(5.0, 4.2 + j * .56, 2.12), (6, 4.2 + j * .56, 2.12)], .06, ah)
# uzak tepeler ve pus
tp = duz((.055, .060, .050), .95); izgara(160, 30, lambda u, v: ((u - .5) * 260, 70 + v * 90, -1 + v * (17 + 12 * fbm(u * 7, v * 2, 3, 5))), tp)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 60, 12)); p = bpy.context.object; p.scale = (300, 118, 40); pm = bpy.data.materials.new('pus'); pm.use_nodes = True; pn = pm.node_tree; pn.nodes.clear(); o = pn.nodes.new('ShaderNodeOutputMaterial'); v = pn.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = .0045; v.inputs['Color'].default_value = (.86, .88, .92, 1); pn.links.new(v.outputs[0], o.inputs['Volume']); p.data.materials.append(pm); s.cycles.volume_step_rate = 4; s.cycles.volume_max_steps = 64
kamera((-3.6, -2.2, 1.55), (.6, 9, 1.25), 32, (-1.2, 5.5, .4), 8)
bitir()
