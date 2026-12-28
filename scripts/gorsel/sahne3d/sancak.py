# Dürülü sancağın açılışı: kumaş benzetimi, saydam zeminli kareler. blender -b --python sancak.py -- <varlık> <klasör/> <ölçek%> <örnek>
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from ortak import *
s = temiz(); s.render.resolution_x, s.render.resolution_y = 260, 624; s.render.film_transparent = True; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.fps = 25
W, H, NX, NZ = 1.05, 2.62, 64, 520
K = 15; m = bpy.data.materials.new('s'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.dirname(os.path.abspath(__file__)) + '/doku/sancak.png'); t.extension = 'EXTEND'; l.new(t.outputs[0], b.inputs['Base Color']); l.new(t.outputs[1], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .82; b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .4; b.inputs['Sheen Tint'].default_value = (1, .55, .4, 1)
sp = n.new('ShaderNodeSeparateColor'); l.new(t.outputs[0], sp.inputs[0]); mr = n.new('ShaderNodeMapRange'); l.new(sp.outputs[1], mr.inputs[0]); mr.inputs[1].default_value = .12; mr.inputs[2].default_value = .28; l.new(mr.outputs[0], b.inputs['Metallic']); mr.inputs[4].default_value = .35
nt = n.new('ShaderNodeTexImage'); nt.image = bpy.data.images.load(PH + 'velour_velvet/nor_gl.jpg'); nt.image.colorspace_settings.name = 'Non-Color'; tc, mp, nm = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeNormalMap'); mp.inputs['Scale'].default_value = (2, 5, 1); l.new(tc.outputs['UV'], mp.inputs[0]); l.new(mp.outputs[0], nt.inputs[0]); l.new(nt.outputs[0], nm.inputs[1]); nm.inputs[0].default_value = .35; l.new(nm.outputs[0], b.inputs['Normal'])
# rulo hâlinde asılı kumaş kendi ağırlığıyla çözülür; sonra etek öne savrulup oturur, bir dalga yukarı yürür
o = izgara(NX, NZ, lambda u, v: ((u - .5) * W, 0, -v * H), m, uv=lambda u, v: (u, 1 - v)); me = o.data; UV = [(i % (NX + 1) / NX, i // (NX + 1) / NZ) for i in range(len(me.vertices))]
INIS, TH, R0 = .78, .022, .035
def kumas(t):
    q = min(1, max(0, t) / INIS); L = .13 + (H - .13) * (.18 * q + .82 * q ** 2.1); tau = max(0, t - INIS); son = math.exp(-tau / .52); esne = 1 + .016 * math.sin(tau * 15) * math.exp(-tau / .16)
    for i, (u, v) in enumerate(UV):
        sl = v * H; ac = min(1, sl / 1.1); x = (u - .5) * W; egim = .035 * (u - .5) * math.sin(q * 2.6) * (1 - q)
        r = min(sl, L) / H; kv = .040 * ac * (.35 + .65 * q); y = kv * math.sin(u * math.tau * 2.5 + .7 + .5 * r) + .4 * kv * math.sin(u * math.tau * 5 + 2.1 + 1.3 * r)
        y += -.30 * r * r * math.sin(tau * 7.2) * son - .035 * r * math.sin(tau * 11 - r * 6 + u * 1.6) * math.exp(-tau / .7) - .012 * r * math.sin(sl * 5 + t * 9 + u * 3) * q * son
        x *= 1 - .035 * r * (.4 + .6 * q); x += .012 * r * math.sin(tau * 5 + 1) * son
        if sl <= L or L >= H - 1e-4: z = -sl * esne
        else:
            ro = math.sqrt(R0 * R0 + (H - L) * TH / math.pi); th = (ro - math.sqrt(max(R0 * R0 * .2, ro * ro - TH * (sl - L) / math.pi))) * math.tau / TH; rr = max(.012, ro - TH * th / math.tau); y += -ro + rr * math.cos(th); z = -L - rr * math.sin(th)
        me.vertices[i].co = (x, y - .012, z + egim * r)
    me.update()
so = o.modifiers.new('k', 'SOLIDIFY'); so.thickness = .006
altin = duz((.80, .50, .16), .30, 1.0, puruz=.35, polcek=40); boru([(-W / 2 - .09, .0, .012), (0, 0, .012), (W / 2 + .09, 0, .012)], .026, altin)
for sx in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(radius=.048, location=(sx * (W / 2 + .10), 0, .012), segments=24, ring_count=12); x = bpy.context.object; x.data.materials.append(altin); bpy.ops.object.shade_smooth()
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.24, .20, .22, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .28
isik('AREA', (1.7, -1.1, -3.2), 150, (1, .58, .28), .35, (0, 0, -1.2)); isik('AREA', (-2.0, -1.4, .6), 30, (.62, .72, 1), .8, (0, 0, -1.0)); isik('AREA', (-1.2, 1.4, -.8), 40, (1, .62, .32), .6, (0, 0, -1.2))
cam = kamera((0, -9, -2.75), (0, 0, -1.42), 90); cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 28
MS = [0, 80, 160, 240, 320, 400, 480, 560, 640, 720, 840, 960, 1120, 1320, 1560, 1840, 2160, 2480]
SEC = [int(x) for x in os.environ['KARE'].split(',')] if os.environ.get('KARE') else range(len(MS))
import time; t0 = time.time()
for i in SEC: kumas(MS[i] / 1000); s.render.filepath = '%ss%02d.png' % (OUT, i); bpy.ops.render.render(write_still=True)
print('SURE', round(time.time() - t0))
