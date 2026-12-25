"""Düğün masası: iki mum, etraflarında kırmızı kuşak. q=0 gevşek, q=1 düğüm sıkışmış; kuşak mumları birbirine yaslar, iki alev tek olur.
Kullanım: blender -t 4 -b --python-exit-code 1 -P kusak.py -- <cikti> <en> <ornek> <q,q,...> [sol,sag,dolgu]
Kat verilirse o ışık tek başına çizilir (açılışta mumlar sırayla yanar); verilmezse üç ışık birlikte. Alevleri Skia çizer; fitil uçları yer.json'da."""
import json, math, os, sys
import numpy as np
YOL = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv[sys.argv.index("--") + 1:]
QL = [float(x) for x in arg[3].split(",")]; KAT = arg[4].split(",") if len(arg) > 4 else [""]
sys.argv = sys.argv[:sys.argv.index("--") + 1] + arg[:3]
exec(open(YOL + "/mumlar.py", encoding="utf8").read().split("ESKI, YENI =")[0])   # yardımcılar, malzemeler ve masa

A0, Z0, BY, RM = .050, .050, .142, .0165       # şamdan aralığı, mumun oturduğu yer, boyu, yarıçapı
KES = [(0, .001), (.043, .001), (.046, .004), (.0452, .008), (.034, .0105), (.021, .014), (.0125, .021), (.0165, .027), (.0125, .033), (.0165, .040), (.029, .046), (.0315, .049), (.0295, .051), (.0225, .0485), (.0205, .049), (.0205, .046), (0, .046)]
for x in (-A0, A0):
    torna(KES, pirinc, (x, 0, 0), dil=128)

# kuşak: ipek, kenarı sırma işlemeli (v: enine −1..1, renk özniteliğinde)
ipek = bpy.data.materials.new("ipek"); ipek.use_nodes = True; nt = ipek.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
b.inputs["Roughness"].default_value = .42; b.inputs["Sheen Weight"].default_value = .55; b.inputs["Sheen Tint"].default_value = (1, .35, .25, 1); b.inputs["Anisotropic"].default_value = .5
at = N.new("ShaderNodeAttribute"); at.attribute_name = "uv2"; ay = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], ay.inputs[0])
def mat(op, a, b_=None, c=None):
    m = N.new("ShaderNodeMath"); m.operation = op
    for i, x in enumerate((a, b_, c)):
        if x is None: continue
        if isinstance(x, (int, float)): m.inputs[i].default_value = x
        else: L.new(x, m.inputs[i])
    return m.outputs[0]
u_, v_ = ay.outputs[0], mat("ABSOLUTE", ay.outputs[1])
serit = mat("MULTIPLY", mat("GREATER_THAN", v_, .74), mat("LESS_THAN", v_, .93))
dis = mat("ADD", mat("MULTIPLY", mat("SINE", mat("MULTIPLY", u_, 1150)), .5), .5)                      # sırma: baklava dişli kenar
disv = mat("LESS_THAN", mat("ABSOLUTE", mat("SUBTRACT", v_, .60)), mat("MULTIPLY", dis, .085))
altin = mat("MINIMUM", mat("ADD", serit, disv), 1)
rk = N.new("ShaderNodeMix"); rk.data_type = "RGBA"; rk.inputs["A"].default_value = (.52, .010, .012, 1); rk.inputs["B"].default_value = (.70, .40, .10, 1); L.new(altin, rk.inputs["Factor"]); L.new(rk.outputs["Result"], b.inputs["Base Color"])
L.new(mat("MULTIPLY", altin, .85), b.inputs["Metallic"])
dk = mat("ADD", mat("SINE", mat("MULTIPLY", u_, 5200)), mat("SINE", mat("MULTIPLY", ay.outputs[1], 210)))
bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .22; bp.inputs["Distance"].default_value = .0004; L.new(mat("ADD", dk, mat("MULTIPLY", altin, 2.5)), bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
b.inputs["Transmission Weight"].default_value = 0
sirma = malzeme("sirma", (.80, .48, .15), .45, metal=.45, kabart=.3, olcek=300)


def yum(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)


def spline(K, n):                                    # merkezcil Catmull-Rom; K: denetim noktaları
    K = np.array(K, float); K = np.vstack([2 * K[0] - K[1], K, 2 * K[-1] - K[-2]]); d = np.linalg.norm(np.diff(K[:, :3], axis=0), axis=1) ** .5 + 1e-6; t = np.concatenate([[0], np.cumsum(d)])
    P = []
    for i in range(1, len(K) - 2):
        m = max(2, int(n * (t[i + 1] - t[i]) / (t[-2] - t[1]))); x = np.linspace(t[i], t[i + 1], m, endpoint=False)[:, None]
        a1 = (t[i] - x) / (t[i] - t[i - 1]) * K[i - 1] + (x - t[i - 1]) / (t[i] - t[i - 1]) * K[i]; a2 = (t[i + 1] - x) / (t[i + 1] - t[i]) * K[i] + (x - t[i]) / (t[i + 1] - t[i]) * K[i + 1]; a3 = (t[i + 2] - x) / (t[i + 2] - t[i + 1]) * K[i + 1] + (x - t[i + 1]) / (t[i + 2] - t[i + 1]) * K[i + 2]
        b1 = (t[i + 1] - x) / (t[i + 1] - t[i - 1]) * a1 + (x - t[i - 1]) / (t[i + 1] - t[i - 1]) * a2; b2 = (t[i + 2] - x) / (t[i + 2] - t[i]) * a2 + (x - t[i]) / (t[i + 2] - t[i]) * a3
        P.append((t[i + 1] - x) / (t[i + 1] - t[i]) * b1 + (x - t[i]) / (t[i + 1] - t[i]) * b2)
    P.append(K[-2][None]); return np.vstack(P)


def egim(q): return .012 - .252 * yum(.10, 1, q)      # mumun yatıklığı (radyan; + dışa)
def govde_yeri(q, z): return A0 + math.sin(egim(q)) * (z - Z0)


def mumlar(q):
    uc = {}
    for ad, s in (("sol", -1), ("sag", 1)):
        ku = 7.0 if s < 0 else 31.0
        def oy(rr, zz, aa):
            n = np.array([[noise.noise(Vector((math.cos(b) * 1.3 + ku, math.sin(b) * 1.3, c * 24))) for b, c in zip(x, y)] for x, y in zip(aa, zz)]); return rr * (1 + .02 * n), zz
        o = torna([(RM * .99, 0), (RM, BY * .1), (RM, BY * .6), (RM * .985, BY * .93), (RM * .90, BY), (RM * .74, BY * 1.002), (RM * .55, BY - .003), (RM * .25, BY - .004), (0, BY - .0042)], mum, (0, 0, 0), dil=110, oynat=oy, ad="mum")
        n = 14; t = np.linspace(0, 1, n); p = np.stack([s * -.0015 * t ** 2, 0 * t, BY - .004 + .0125 * t], -1); f = boru(p, np.linspace(.00115, .0009, n), fitil, 10)
        M = Matrix.Translation((s * A0, 0, Z0)) @ Matrix.Rotation(s * egim(q), 4, "Y")
        o.matrix_world = M; f.matrix_world = M; uc[ad] = M @ Vector(p[-1])
        for a, u, k in ((4.3, .05, 1.0), (5.2, .032, .8), (0.8, .04, .9)):
            m = 22; t = np.linspace(0, 1, m); da = a + ku + .05 * np.sin(t * 4); r = .0021 * k * (.75 + .35 * t + .8 * np.exp(-((t - .94) / .07) ** 2)); r[0] *= .4; r[-1] *= .25
            boru(np.stack([RM * 1.0 * np.cos(da), RM * np.sin(da), BY - .003 - t * u], -1), r, mum).matrix_world = M
    return uc


def kusak(q):
    g = .74 * (1 - yum(0, .94, q))                              # gevşeklik
    zb = .118 - .034 * g                                # sargı yüksekliği: gevşekken aşağı sarkar
    a = govde_yeri(q, zb); r = RM + .0022 + .024 * g; ro = .015 + .036 * g; h = .0066 + .017 * g; on = -(RM + .0085 + .034 * g)
    ku = lambda i: noise.noise(Vector((i * 3.7, 2.2, 0)))
    top = lambda x, y, z, w, wx=0, wy=0, wz=1: (x, y, z, w, wx, wy, wz)
    W = .034 - .006 * (1 - g); wd = W * (.42 + .25 * g)   # sargıda ve düğümde en
    zk = zb - .002 - .010 * g
    burgu = []                                          # iki kol birbirinin çevresinde bir buçuk tur döner
    for i, x in enumerate(np.linspace(-1, 1, 9)):
        f = -math.pi / 2 + math.pi * 3 * (x + 1) / 2; burgu.append((x * ro, on - .004 + math.cos(f) * h * .9, zk + math.sin(f) * h, wd, 0, -math.cos(f) * .8, .75))
    uz = .118 + .062 * yum(0, 1, q); K = []
    # sol uç → düğüm → sağ mumun ardından → sol mum → düğüm → sağ uç
    kol = lambda s: [top(s * uz, -.158 + .012 * g, .0045, W, 0, 1, 0), top(s * (uz - .030), -.150, .0048, W, 0, 1, .06), top(s * (uz * .52), -.118 + .010 * g, .0068, W, 0, 1, .35), top(s * (.020 + ro * .8), on - .034, .026 + .010 * g, W * .92, .15 * s, .6, .8), top(s * (ro * 1.02 + .003), on - .012, zk - h - .008, wd * 1.1, .2 * s, .2, 1)]
    K += kol(-1); K += [p for p in burgu]
    K += [top(ro + (a + r - ro) * .55, on * .80, zb + .002, W * .8), top(a + r * .86, -r * .62, zb + .001, W), top(a + r * 1.03, r * .15, zb, W), top(a + r * .5, r * .98, zb - .003 * g, W), top(0, r * 1.02, zb - .006 * g, W), top(-a - r * .5, r * .98, zb - .003 * g, W), top(-a - r * 1.03, r * .15, zb, W), top(-a - r * .86, -r * .62, zb + .001, W), top(-ro - (a + r - ro) * .55, on * .80, zb + .002, W * .8)]
    K += [(x, 2 * (on - .004) - y, 2 * zk - z, w, wx, -wy, wz) for x, y, z, w, wx, wy, wz in burgu]
    K += kol(1)[::-1]
    P = spline(K, 900); C, wn, wv = P[:, :3], P[:, 3], P[:, 4:7]
    ds = np.linalg.norm(np.diff(C, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(ds)]); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    wv = wv - T * (wv * T).sum(1, keepdims=True); wv /= np.linalg.norm(wv, axis=1, keepdims=True) + 1e-9
    Nn = np.cross(T, wv); m = 42; v = np.linspace(-1, 1, m); dar = np.clip((W - wn) / (W * .6), 0, 1); O = s[-1]
    PP = np.zeros((len(C), m, 3)); UV = np.zeros((len(C), m, 3))
    for j, vv in enumerate(v):
        kat = np.array([noise.noise(Vector((x * 26, vv * 1.6, 5 + q * .15))) for x in s])
        fold = (.0011 + .0044 * dar) * np.sin(vv * (5.5 + 5 * dar) + 1.6 * np.sin(s * 46) + 3 * kat) + .0030 * kat * (.4 + g)
        yan = C[:, 2] < .012; fold = np.where(C[:, 2] < .02, np.maximum(fold * .55, -C[:, 2] + .0012 + .0012 * (1 + np.sin(vv * 6 + s * 90))), fold)
        kv = -.0032 * (1 - vv * vv) * (1 - dar)            # hafif tümsek
        PP[:, j] = C + wv * (vv * wn[:, None] / 2) + Nn * (fold + kv)[:, None]; UV[:, j, 0] = np.minimum(s, O - s); UV[:, j, 1] = vv
    PP[..., 2] = np.maximum(PP[..., 2], .0012)
    # mumların içine girmesin
    for sg in (-1, 1):
        ax = sg * np.array([[govde_yeri(q, z) for z in row] for row in PP[..., 2]]); dx, dy = PP[..., 0] - ax, PP[..., 1]; rr = np.hypot(dx, dy); it = np.where((PP[..., 2] > Z0) & (rr < RM + .0012), (RM + .0012) / np.maximum(rr, 1e-5), 1)
        PP[..., 0] = ax + dx * it; PP[..., 1] = dy * it
    o = ag("kusak", PP, len(C), m, ipek); me = o.data; atr = me.attributes.new("uv2", "FLOAT_VECTOR", "POINT"); atr.data.foreach_set("vector", UV.reshape(-1)); md = o.modifiers.new("k", "SOLIDIFY"); md.thickness = .0009
    # püskül: uçlardan sırma saçak
    G = np.random.default_rng(3)
    for uc, yon in ((0, -T[0]), (-1, T[-1])):
        for x in np.linspace(-.97, .97, 46):
            j = (x + 1) / 2 * (m - 1); p0 = PP[uc, int(j)] ; bo = .017 * G.uniform(.85, 1.1); t = np.linspace(0, 1, 8)[:, None]
            yo = yon * bo + wv[uc] * G.normal(0, .0016); q_ = p0 + yo * t; q_[:, 2] = np.maximum(.0010, p0[2] * (1 - t[:, 0]) ** 2 + .0010 + G.uniform(0, .001)); q_ += wv[uc] * (np.sin(t * 5 + G.uniform(0, 6)) * .0005)
            boru(q_, np.linspace(.0007, .0005, 8), sirma, 6)


yer, hedef = Vector((0, -.80, .33)), Vector((0, -.022, .082))
c = bpy.data.cameras.new("k"); c.lens = 80; c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.dof.use_dof = True; c.dof.aperture_fstop = 7; c.dof.focus_distance = (yer - Vector((0, -.03, .1))).length
k = bpy.data.objects.new("k", c); k.location = yer; k.rotation_euler = (hedef - yer).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(k); S.camera = k; c.clip_start = .02; c.shift_y = -.02
S.render.resolution_x, S.render.resolution_y = W, W * 6 // 5
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = ORN; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.max_bounces = 5; S.cycles.sample_clamp_indirect = 3; S.cycles.seed = 4
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[1].default_value = 0


def nokta(p, guc, renk, r):
    l = bpy.data.lights.new("n", "POINT"); l.energy = guc; l.color = renk; l.shadow_soft_size = r
    o = bpy.data.objects.new("n", l); o.location = p; S.collection.objects.link(o)


sabit = set(S.objects); yerler = {}
for q in QL:
    for o in [o for o in S.objects if o not in sabit]:
        bpy.data.objects.remove(o)
    uc = mumlar(q); kusak(q); bpy.context.view_layer.update()
    yerler[f"{q:.3f}"] = {a: [round(x, 4) for x in ((lambda v: (v.x, 1 - v.y))(world_to_camera_view(S, k, p)))] for a, p in uc.items()}
    for kat in KAT:
        for o in [o for o in S.objects if o.type == "LIGHT"]:
            bpy.data.objects.remove(o)
        for ad in ("sol", "sag"):
            if kat in ("", ad):
                u = uc[ad]; nokta((u[0], u[1] - .002, u[2] + .013), .50, (1.0, .56, .26), .008)
                for kk in range(2):
                    nokta((u[0], u[1] - .002, u[2] + .005 + kk * .018), .12, (1.0, .50, .20), .005)
        if kat in ("", "dolgu"):
            l = bpy.data.lights.new("a", "AREA"); l.energy = 2.4; l.color = (.70, .74, 1.0); l.size = .5; o = bpy.data.objects.new("a", l); o.location = (-.5, -.35, .62); o.rotation_euler = (Vector((0, 0, .06)) - o.location).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o)
        S.render.image_settings.file_format = "PNG"; S.render.filepath = f"{yol}/{kat or 'k'}-{q:.3f}.png"; bpy.ops.render.render(write_still=True)
json.dump(yerler, open(yol + "/yer.json", "w"))
print("KUSAK TAMAM")
