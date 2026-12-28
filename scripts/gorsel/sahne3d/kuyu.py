import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz()
gok('spruit_sunrise', donus=DON if (DON := float(os.environ.get('DON', -168))) else 0, guc=1.25, fon=0.85)
isik('SUN', (0, 0, 0), 3.2, (1, 0.66, 0.36), math.radians(1.2)).rotation_euler = (math.radians(74), 0, math.radians(148))
isik('AREA', (-3.2, -5.5, 3.4), 210, (1, .80, .60), 3.5, (0, 0, .8))
# --- zemin
yk = Yuk('brown_mud_dry' if os.path.exists(PH + 'brown_mud_dry') else 'brown_mud')
def zem(u, v):
    x, y = (u - .5) * 26, (v - .5) * 26 + 6; d = math.hypot(x, y); z = 0.10 * fbm(x * .35, y * .35) + 0.03 * fbm(x * 1.7, y * 1.7, 3); z *= min(1, max(0.12, (d - .9) / 2.2)); return x, y, z - (0.03 if d < 1.4 else 0)
def kat(nt, b, c, nrm):
    n, l = nt.nodes, nt.links; geo = n.new('ShaderNodeNewGeometry'); ln = n.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; l.new(geo.outputs['Position'], ln.inputs[0]); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.6; ns.inputs['Detail'].default_value = 6; l.new(geo.outputs['Position'], ns.inputs[0])
    ad = n.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; l.new(ns.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = 2.4; l.new(ln.outputs['Value'], ad.inputs[2]); mr = n.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; l.new(ad.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = 1.7; mr.inputs[2].default_value = 3.0
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(PH + 'brown_mud/Diffuse.jpg'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.6,) * 3; l.new(geo.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0])
    w = n.new('ShaderNodeMix'); w.data_type = 'RGBA'; w.blend_type = 'MULTIPLY'; w.inputs[0].default_value = 1; l.new(t.outputs[0], w.inputs[6]); w.inputs[7].default_value = (.95, .72, .5, 1)
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(mr.outputs[0], x.inputs[0]); l.new(w.outputs[2], x.inputs[6]); l.new(c, x.inputs[7]); l.new(x.outputs[2], b.inputs['Base Color'])
izgara(260, 260, zem, doku('sparse_grass', 9, kabart=1.2, ek=kat))
# --- bilezik: içi dışı gerçek yükseltili taş örgü
ts = doku('stone_wall_04', 1, renk=(1, .86, .68), kabart=0.8); h = Yuk('stone_wall_04'); H, RD, RI = .74, .80, .53
def dis(u, v): a = u * math.tau; r = RD + .05 * h(u * 4, v * .62) + .012 * math.sin(3 * a); return r * math.cos(a), r * math.sin(a), v * H
def ic(u, v): a = -u * math.tau; r = RI - .04 * h(u * 3, v * 1.2); return r * math.cos(a), r * math.sin(a), H - v * 2.6
izgara(700, 130, dis, ts, uv=lambda u, v: (u * 4, v * .62)); izgara(300, 120, ic, ts, uv=lambda u, v: (u * 3, v * 1.2))
bt = doku('rustic_stone_wall_02', 1.3, uv=False, renk=(1, .9, .74), kabart=.7)
i = 0; a = .1
while a < math.tau + .02:
    g = R.uniform(.40, .56)
    if a + g > math.tau + .1: g = math.tau + .1 - a
    if g < .15: break
    o = tas((.36, g * .67 - .015, R.uniform(.115, .145)), bt, i, .05); m = a + g / 2; o.location = (.665 * math.cos(m), .665 * math.sin(m), H + .05); o.rotation_euler = (R.uniform(-.03, .03), R.uniform(-.03, .03), m); a += g; i += 1
su = duz((.01, .015, .015), .03); ag('su', [(-1, -1, -1.2), (1, -1, -1.2), (1, 1, -1.2), (-1, 1, -1.2)], [(0, 1, 2, 3)], su)
# --- direkler, çıkrık
ah = doku('weathered_planks', .8, uv=False, renk=(1, .84, .66), karart=1.25, kabart=1)
def dal(p, q, r1, r2, t=0):
    p, q = Vector(p), Vector(q); e = (q - p); k = e.to_track_quat('Z', 'Y').to_matrix(); L = e.length
    def f(u, v): a = u * math.tau; r = (r1 + (r2 - r1) * v) * (1 + .10 * fbm(math.cos(a) * 1.2, math.sin(a) * 1.2, v * L * 2 + t, 3)); b = .018 * math.sin(v * 5 + t); return p + k @ Vector((r * math.cos(a) + b, r * math.sin(a), v * L))
    o = izgara(40, 60, f, ah); 
    ag('uc', [tuple(f(i / 40, 1)) for i in range(40)], [tuple(range(40))], ah, puruzsuz=False); return o
for yon in (-1, 1): dal((yon * .93, 0, -.1), (yon * .90, .02, 1.92), .068, .058, yon * 3)
for yon in (-1, 1): dal((yon * .93, -.55, -.1), (yon * .91, .0, 1.05), .042, .036, yon * 5)
dal((-1.16, .01, 1.72), (1.2, .02, 1.75), .062, .055, 9)
for k in (0, 1): c, z = math.cos(k * 1.57 + .5), math.sin(k * 1.57 + .5); dal((1.1, .02 - .3 * c, 1.75 - .3 * z), (1.1, .02 + .3 * c, 1.75 + .3 * z), .019, .017, k)
hl = halat(); N = 9
boru([(-.2 + i / 14 * .034 , .015 + .069 * math.cos(i / 14 * math.tau), 1.735 + .069 * math.sin(i / 14 * math.tau)) for i in range(14 * N)], .0135, hl)
kx = -.2 + N * .034
boru([(kx, -.055, 1.735), (kx, -.056, 1.6), (kx, -.06, 1.35), (kx - .01, -.075, 1.18), (kx - .02, -.09, 1.06)], .0135, halat(sar=26))
model('wooden_bucket_01', (kx - .02, -.09, .80), 1.0, (2, 4, 30))
# --- ot, taş, çalı
def yuk(x, y): return zem((x) / 26 + .5, (y - 6) / 26 + .5)[2]
for i in range(4200):
    x, y = R.uniform(-9, 9), R.uniform(-3.4, 15); d = math.hypot(x, y)
    if d < 1.25 or (d < 2.0 and R.random() < .75) or (abs(x + y * .25 + .3) < .55 and y < 0): continue
    if y < -2.2 and abs(x) < .8: continue
    model('grass_medium_01', (x, y, yuk(x, y) - .01), R.uniform(.7, 1.35), (0, 0, R.uniform(0, 360)), secim=R.randrange(11) if d > 1.9 else R.randrange(4))
for x, y, o in ((-1.35, -.65, .22), (1.5, .4, .3), (-2.6, 1.7, .5), (2.9, 2.6, .7), (1.15, -1.0, .12)): model('namaqualand_boulder_05', (x, y, yuk(x, y) - .05), o, (0, 0, x * 90))
model('namaqualand_stones_01', (.3, -1.6, 0), .5, (0, 0, 40))
kamera((.75, -4.9, 1.42), (.02, 0, .98), 46, (0, -.7, .9), 3.5)
bitir()
