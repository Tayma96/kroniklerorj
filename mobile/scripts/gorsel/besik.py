"""Beşik odası: asılı kandil, ceviz beşik, duvarda parmaklık gölgesi. Beşik ayak ucundan görünür, −1..1 arası sallanır.
Kullanım: blender -t 4 -b --python-exit-code 1 -P besik.py -- <cikti> <en> <ornek> <a,a,...>
Kandilin alevini Skia çizer; fitilin yeri yer.json'da."""
import json, math, os, sys
import numpy as np
YOL = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv[sys.argv.index("--") + 1:]
AL = [float(x) for x in arg[3].split(",")]; sys.argv = sys.argv[:sys.argv.index("--") + 1] + arg[:3]
exec(open(YOL + "/mumlar.py", encoding="utf8").read().split("# --- masa")[0])
G = np.random.default_rng(5)
ceviz = malzeme("ceviz", (.24, .115, .048), .40, kabart=.55, damar=True, leke=.5)
keten = malzeme("keten", (.62, .52, .38), .85, sss=.08, kabart=.5, olcek=220)
siva = malzeme("siva", (.24, .165, .10), .95, kabart=1.0, olcek=16, leke=.30)


def yay2(pts, delik, y, kal, mat, ad):               # xz düzleminde kesit, y boyunca kalınlık
    cu = bpy.data.curves.new(ad, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = kal / 2; cu.bevel_depth = .0012; cu.bevel_resolution = 2
    for P in [pts] + delik:
        s = cu.splines.new("POLY"); s.points.add(len(P) - 1); s.use_cyclic_u = True
        for i, (x, z) in enumerate(P): s.points[i].co = (x, z, 0, 1)
    o = bpy.data.objects.new(ad, cu); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0); S.collection.objects.link(o); cu.materials.append(mat); return o


def dokuma(ad, zemin_, renkler, sikl):               # yün dokuma: uv2.y boyunca çizgiler
    m = bpy.data.materials.new(ad); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = .9; b.inputs["Sheen Weight"].default_value = .35
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "uv2"; ay = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], ay.inputs[0])
    cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.interpolation = "CONSTANT"; e = cr.color_ramp.elements; e[0].color = (*zemin_, 1); e[1].position = .999; e[1].color = (*zemin_, 1)
    for p, r in renkler: x = e.new(p); x.color = (*r, 1)
    md = N.new("ShaderNodeMath"); md.operation = "FRACT"; ml = N.new("ShaderNodeMath"); ml.operation = "MULTIPLY"; ml.inputs[1].default_value = sikl
    dz = N.new("ShaderNodeMath"); dz.operation = "PINGPONG"; dz.inputs[1].default_value = .008; L.new(ay.outputs[0], dz.inputs[0]); ad_ = N.new("ShaderNodeMath"); ad_.operation = "ADD"; L.new(ay.outputs[1], ad_.inputs[0]); L.new(dz.outputs[0], ad_.inputs[1])
    L.new(ad_.outputs[0], ml.inputs[0]); L.new(ml.outputs[0], md.inputs[0]); L.new(md.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs["Base Color"])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 700; bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .6; bp.inputs["Distance"].default_value = .0008; L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return m


def yuzey(ad, X, Y, Z, mat):
    o = ag(ad, np.stack([X, Y, Z], -1), *X.shape, mat); a = o.data.attributes.new("uv2", "FLOAT_VECTOR", "POINT"); a.data.foreach_set("vector", np.stack([X, Y, Z * 0], -1).reshape(-1).astype("f")); return o


# oda: zemin, kilim, duvar
for i, y0 in enumerate(np.arange(-.60, .42, .11)):
    x = np.linspace(-.7, .7, 160); y = np.linspace(y0, y0 + .107, 20); X, Y = np.meshgrid(x, y, indexing="ij"); k = np.minimum(Y - y0, y0 + .107 - Y)
    ag("tahta", np.stack([X, Y, -.004 * np.exp(-k / .003)], -1), 160, 20, ceviz)
X, Y = np.meshgrid(np.linspace(-.23, .23, 160), np.linspace(-.27, .20, 160), indexing="ij")
Z = .003 + .0012 * np.array([[noise.noise(Vector((a * 14, b * 14, 2))) for b in Y[0]] for a in X[:, 0]])
yuzey("kilim", X, Y, Z, dokuma("kilim", (.17, .014, .010), [(.10, (.27, .16, .065)), (.14, (.035, .025, .040)), (.34, (.27, .16, .065)), (.38, (.17, .014, .010)), (.66, (.20, .075, .018)), (.74, (.17, .014, .010))], 13))
for x in np.linspace(-.225, .225, 90):                # saçak
    t = np.linspace(0, 1, 6); boru(np.stack([x + t * G.normal(0, .004), -.27 - t * .016, .003 - t * .0012], -1), .0009, keten, 6)
X, Z = np.meshgrid(np.linspace(-.8, .8, 200), np.linspace(-.01, .8, 120), indexing="ij")
ag("duvar", np.stack([X, .335 + .006 * np.array([[noise.noise(Vector((a * 7, b * 7, 1))) for b in Z[0]] for a in X[:, 0]]), Z], -1), 200, 120, siva)

# kandil: üç zincirle asılı pirinç çanak, burnunda fitil
KX, KY, KZ = .098, -.115, .262
torna([(0, -.030), (.006, -.029), (.004, -.024), (.010, -.019), (.024, -.010), (.0305, .001), (.0315, .009), (.029, .013), (.0275, .0125), (.028, .006), (.020, -.004), (0, -.010)], pirinc, (KX, KY, KZ), dil=96)
torna([(0, .0062), (.0275, .0062)], malzeme("yag", (.35, .17, .03), .08, sss=.4), (KX, KY, KZ), dil=64)
for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6):
    p0 = np.array([KX + .030 * math.cos(a), KY + .030 * math.sin(a), KZ + .011]); p1 = np.array([KX, KY, KZ + .175]); n = 34
    for i in range(n):                                # zincir halkaları
        c = p0 + (p1 - p0) * (i + .5) / n; yo = Vector(p1 - p0).normalized(); u = yo.orthogonal().normalized(); v = yo.cross(u); u = u if i % 2 else v; q = np.linspace(0, 2 * math.pi, 13)
        boru([tuple(Vector(c) + yo * (math.cos(b) * .0036) + u * (math.sin(b) * .0019)) for b in q], .00055, pirinc, 5)
boru([(KX, KY, KZ + .172), (KX, KY, KZ + .4)], .0011, pirinc, 6)
boru([(KX - .012, KY - .010, KZ + .004), (KX - .015, KY - .014, KZ + .010), (KX - .0165, KY - .017, KZ + .0175)], .0016, fitil, 8); UC = Vector((KX - .0165, KY - .017, KZ + .0175))
sabit = set(S.objects)

# beşik (0 açıda; sonra yuvarlanarak yatar)
L2, RY = .130, .235                                    # yarı boy, ayak yayının yarıçapı
def kapak(y, ust, acik):                                    # baş ve ayak tahtası: kemerli, ortasında hilal
    t = np.linspace(0, math.pi, 40); P = [(-.066, .030), (.066, .030)] + [(.080 * math.cos(a), .118 + ust * math.sin(a) ** .8) for a in t]
    q = np.linspace(.5, 2 * math.pi - .5, 26); r1, cz = .0165, .118
    hil = [(r1 * math.cos(a) , cz + r1 * math.sin(a)) for a in q] + [(.0058 + .0118 * math.cos(a), cz + .0118 * math.sin(a)) for a in q[::-1] if abs(math.cos(a)) <= 1]
    yay2(P, [hil], y, .0085, ceviz, "kapak")
    a = np.linspace(-acik, acik, 40); yay2([(RY * math.sin(b), RY - RY * math.cos(b)) for b in a] + [(RY * .93 * math.sin(b) * 1.02, RY - (RY - .020 - .010 * math.cos(b * 3)) * math.cos(b)) for b in a[::-1]], [], y, .013, ceviz, "ayak")
kapak(-L2, .040, .50); kapak(L2, .072, .33)
dir_ = [(0, .018), (.0062, .018), (.0062, .046), (.0048, .050), (.0068, .055), (.0048, .060), (.0058, .085), (.0048, .108), (.0068, .113), (.0048, .118), (.0052, .138), (.0034, .143), (.0072, .150), (.0076, .155), (.0055, .161), (0, .164)]
for sx in (-1, 1):
    for y in (-L2, L2): torna(dir_, ceviz, (sx * .079, y, 0), dil=28, ince=5)
    for z, r in ((.052, .0050), (.110, .0056)): boru([(sx * .079, y, z) for y in np.linspace(-L2, L2, 30)], r, ceviz, 12)
    for y in np.linspace(-L2 + .022, L2 - .022, 9): torna([(0, .052), (.0024, .054), (.0040, .074), (.0024, .084), (.0046, .089), (.0024, .093), (.0038, .102), (.0024, .109), (0, .111)], ceviz, (sx * .079, y, 0), dil=16, ince=4)
BX, BY = -.030, L2 - .012; boru([(BX, BY, z) for z in np.linspace(.150, .176, 6)], .0006, malzeme("ip", (.40, .02, .015), .8), 5)   # baş tahtasında nazar boncuğu
ma = malzeme("mavi", (.010, .060, .34), .08); bo = bpy.ops.mesh.primitive_uv_sphere_add(radius=.0068, location=(BX, BY, .146), segments=32, ring_count=20); o = bpy.context.object; o.scale = (1, .6, 1); o.data.materials.append(ma); o.data.shade_smooth()
for r, c in ((.0038, (.85, .85, .80)), (.0019, (.02, .16, .40))): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(BX, BY - .0034 - (.0008 if r < .003 else 0), .146), segments=24, ring_count=14); o = bpy.context.object; o.scale = (1, .3, 1); o.data.materials.append(malzeme("b", c, .1)); o.data.shade_smooth()
# yatak, yastık, sarılı bebek, yorgan
X, Y = np.meshgrid(np.linspace(-.073, .073, 60), np.linspace(-L2 + .006, L2 - .006, 90), indexing="ij"); ag("yatak", np.stack([X, Y, .078 + .010 * (1 - (X / .073) ** 4)], -1), 60, 90, keten)
def yumru(c, r, mat, us=2.6, dal=.05, ad="y"):
    a, b = np.meshgrid(np.linspace(-math.pi, math.pi, 90), np.linspace(-math.pi / 2, math.pi / 2, 46), indexing="ij"); f = lambda v: np.sign(v) * np.abs(v) ** (2 / us)
    P = np.stack([r[0] * f(np.cos(b)) * f(np.cos(a)), r[1] * f(np.cos(b)) * f(np.sin(a)), r[2] * f(np.sin(b))], -1); w = np.array([[noise.noise(Vector(p) * 60 + Vector(c) * 9) for p in s] for s in P]); return ag(ad, P * (1 + dal * w[..., None]) + np.array(c), 90, 46, mat)
yastik = malzeme("yastik", (.40, .27, .15), .9, kabart=.4, olcek=200); baslik = malzeme("baslik", (.66, .54, .36), .9, kabart=.9, olcek=420); cilt = malzeme("cilt", (.72, .40, .27), .5, sss=.6)
yumru((0, .092, .100), (.058, .030, .014), yastik, 3.4)
HX, HY, HZ = .002, .066, .124
yumru((HX + .0058, HY - .0050, HZ - .0010), (.0205, .0200, .0205), cilt, 2, .006, "yanak"); yumru((HX + .010, HY - .0225, HZ - .004), (.0036, .0030, .0052), cilt, 2, .02, "kulak")
yumru((HX - .0014, HY + .0022, HZ + .0030), (.0232, .0222, .0228), baslik, 2, .03, "baslik")
for i in range(2): boru([(HX - .0014 + (.0150 + i * .0024) + .0016 * math.sin(a * 9), HY + .0022 + (.0168 - i * .0026) * math.cos(a), HZ + .0030 + (.0172 - i * .0026) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 90)], .0019, baslik, 8)   # başlığın fırfırı
X, V = np.meshgrid(np.linspace(-1, 1, 120), np.linspace(0, 1, 140), indexing="ij"); Y = -L2 + .008 + V * .176
tum = .046 * np.exp(-(X * .074 / .036) ** 2) * np.clip(V / .22, 0, 1) ** .6 * (.80 + .35 * np.sin(np.clip(V, 0, 1) * 2.6)) * np.clip((1.02 - V) / .06, 0, 1) ** .5
kv = np.array([[noise.noise(Vector((x * 2.3, v * 5, 3))) * .6 + noise.noise(Vector((x * 6, v * 9, 8))) * .3 for v in V[0]] for x in X[:, 0]])
yuzey("yorgan", X * .0745, Y, .089 + tum + .0052 * kv + .006 * np.exp(-((V - 1) / .03) ** 2), dokuma("yorgan", (.30, .030, .020), [(.56, (.52, .36, .17)), (.62, (.30, .030, .020)), (.70, (.05, .035, .06)), (.78, (.30, .030, .020)), (.86, (.52, .36, .17)), (.92, (.30, .030, .020))], 15))
besik = [o for o in S.objects if o not in sabit]; A0 = {o: o.matrix_world.copy() for o in besik}

yer, hedef = Vector((-.085, -.80, .43)), Vector((.014, -.02, .134))
c = bpy.data.cameras.new("k"); c.lens = 84; c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.dof.use_dof = True; c.dof.aperture_fstop = 9; c.dof.focus_distance = (yer - Vector((0, -.06, .1))).length
k = bpy.data.objects.new("k", c); k.location = yer; k.rotation_euler = (hedef - yer).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(k); S.camera = k; c.clip_start = .02
S.render.resolution_x, S.render.resolution_y = W, W * 6 // 5
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = ORN; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.max_bounces = 5; S.cycles.sample_clamp_indirect = 3; S.cycles.seed = 4
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[1].default_value = 0
for z, e in ((.012, 4.0), (.024, 1.2)):
    l = bpy.data.lights.new("n", "POINT"); l.energy = e; l.color = (1.0, .55, .25); l.shadow_soft_size = .007; o = bpy.data.objects.new("n", l); o.location = UC + Vector((0, -.004, z)); S.collection.objects.link(o)
l = bpy.data.lights.new("a", "AREA"); l.energy = 2.0; l.color = (.62, .72, 1.0); l.size = .5; o = bpy.data.objects.new("a", l); o.location = (-.6, -.5, .6); o.rotation_euler = (Vector((0, 0, .08)) - o.location).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o)
for a in AL:
    th = math.radians(6.2) * a; M = Matrix.Translation((RY * th, 0, RY)) @ Matrix.Rotation(th, 4, "Y") @ Matrix.Translation((0, 0, -RY))
    for o in besik: o.matrix_world = M @ A0[o]
    bpy.context.view_layer.update(); S.render.image_settings.file_format = "PNG"; S.render.filepath = f"{yol}/b{a:+.3f}.png"; bpy.ops.render.render(write_still=True)
json.dump([round(q, 4) for q in (lambda v: (v.x, 1 - v.y))(world_to_camera_view(S, k, UC))], open(yol + "/yer.json", "w")); print("BESIK TAMAM")
