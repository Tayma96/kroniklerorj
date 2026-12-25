"""Devir töreni masası: tek açı, üç ışık katı (eski mum / yeni mum / soğuk dolgu). Uygulamada katlar alevin titremesiyle toplanır.
Kullanım: blender -t 2 -b --python-exit-code 1 -P mumlar.py -- <cikti-klasoru> <en> <ornek> [eski,yeni,dolgu]
Alevler burada yoktur: Skia gölgelendiricisi çizer. Fitil uçlarının resim içindeki yeri yer.json'a yazılır."""
import json
import math
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector, noise

yol, W, ORN = sys.argv[sys.argv.index("--") + 1], int(sys.argv[sys.argv.index("--") + 2]), int(sys.argv[sys.argv.index("--") + 3])
KATLAR = (sys.argv[sys.argv.index("--") + 4] if len(sys.argv) > sys.argv.index("--") + 4 else "eski,yeni,dolgu").split(",")
R = np.random.default_rng(12)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene


def malzeme(ad, renk, puruz, metal=0.0, sss=0.0, kabart=0.0, olcek=60.0, damar=False, leke=0.0):
    m = bpy.data.materials.new(ad); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*renk, 1); b.inputs["Roughness"].default_value = puruz; b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (1.0, 0.68, 0.40); b.inputs["Subsurface Scale"].default_value = 0.062
        b.inputs["Coat Weight"].default_value = 0.25; b.inputs["Coat Roughness"].default_value = 0.3
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); L.new(tc.outputs["Object"], mp.inputs[0])
    mp.inputs["Scale"].default_value = (1.8, 15, 15) if damar else (1, 1, 1)
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 7 if damar else olcek; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .62
    n.inputs["Distortion"].default_value = .8 if damar else 0
    L.new(mp.outputs[0], n.inputs["Vector"])
    if leke:
        cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = .32; cr.color_ramp.elements[1].position = .7
        cr.color_ramp.elements[0].color = (*[c * (1 - leke) for c in renk], 1); cr.color_ramp.elements[1].color = (*[min(1, c * (1 + leke)) for c in renk], 1)
        L.new(n.outputs["Fac"], cr.inputs[0]); L.new(cr.outputs[0], b.inputs["Base Color"])
        mr = N.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = min(1, puruz + .16); mr.inputs["To Max"].default_value = max(.05, puruz - .12)
        L.new(n.outputs["Fac"], mr.inputs["Value"]); L.new(mr.outputs[0], b.inputs["Roughness"])
    if kabart:
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = kabart; bp.inputs["Distance"].default_value = .0025
        L.new(n.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return m


def ag(ad, P, nu, nv, mat):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing="ij"); a = (i * nv + j).ravel()
    f = np.stack([a, a + 1, a + nv + 1, a + nv], -1)
    me = bpy.data.meshes.new(ad); me.from_pydata(P.reshape(-1, 3).tolist(), [], f.tolist()); me.validate()
    me.shade_smooth(); o = bpy.data.objects.new(ad, me); S.collection.objects.link(o); me.materials.append(mat)
    return o


def torna(kesit, mat, yer, dil=96, ince=8, oynat=None, ad="torna"):
    k = np.array(kesit, float); t = np.linspace(0, len(k) - 1, (len(k) - 1) * ince + 1); r, z = (np.interp(t, np.arange(len(k)), k[:, i]) for i in (0, 1))
    for _ in range(3):                                 # köşe yumuşatma; uçlar sabit
        r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4; z[1:-1] = (z[:-2] + 2 * z[1:-1] + z[2:]) / 4
    a = np.linspace(0, 2 * math.pi, dil); rr, aa = np.meshgrid(r, a, indexing="ij"); zz = np.meshgrid(z, a, indexing="ij")[0]
    if oynat is not None:
        rr, zz = oynat(rr, zz, aa)
    return ag(ad, np.stack([rr * np.cos(aa) + yer[0], rr * np.sin(aa) + yer[1], zz + yer[2]], -1), len(r), dil, mat)


def boru(yolu, r, mat, dil=14):
    p = np.array(yolu, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    a = np.cross(t, [0.02, 1, 0.03]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(t, a)
    q = np.linspace(0, 2 * math.pi, dil); rr = np.broadcast_to(np.asarray(r, float), (len(p),))
    return ag("boru", p[:, None] + rr[:, None, None] * (np.cos(q)[None, :, None] * a[:, None] + np.sin(q)[None, :, None] * b[:, None]), len(p), dil, mat)


mum = malzeme("mum", (.86, .70, .46), .42, sss=1.0, kabart=.12, olcek=26)
pirinc = malzeme("pirinc", (.62, .37, .13), .34, metal=1.0, kabart=.22, olcek=34, leke=.45)
fitil = malzeme("fitil", (.012, .009, .007), .9)
ahsap = malzeme("ahsap", (.125, .062, .026), .46, kabart=.8, damar=True, leke=.55)

# --- masa: üç kalın, yıpranmış tahta
for i, (y0, y1) in enumerate(((-.42, -.075), (-.070, .20), (.205, .55))):
    nx, ny = 240, 60
    x = np.linspace(-.75, .75, nx); y = np.linspace(y0, y1, ny); X, Y = np.meshgrid(x, y, indexing="ij")
    kenar = np.minimum(Y - y0, y1 - Y)
    Z = -.006 * np.exp(-(kenar / .004)) - .0016 * np.array([[noise.noise(Vector((a * 5, b * 30 + i * 9, 0))) for b in y] for a in x])
    ag("tahta", np.stack([X, Y, Z], -1), nx, ny, ahsap)
    o = ag("yan", np.stack([np.repeat(x[:, None], 2, 1), np.full((nx, 2), y0), np.stack([np.full(nx, -.006), np.full(nx, -.05)], 1)], -1), nx, 2, ahsap)

ESKI, YENI = (-.080, 0.0), (.080, 0.0)
for (x, y), s in ((ESKI, 1.0), (YENI, 1.0)):   # iki eş pirinç şamdan: geniş çanak, boğumlu kısa gövde
    torna([(0, .001), (.050, .001), (.0535, .004), (.0525, .0085), (.040, .0105), (.022, .014), (.0125, .021), (.0165, .027), (.0125, .033), (.0165, .040), (.031, .046), (.0335, .049), (.0315, .051), (.0225, .0485), (.0205, .049), (.0205, .058), (.0190, .058), (.0185, .049), (0, .0485)],
          pirinc, (x, y, 0), dil=128)


def govde(x, y, z0, boy, r, erimis):
    ku = R.uniform(0, 50)

    def oy(rr, zz, aa):
        q = np.array([[noise.noise(Vector((math.cos(b) * 1.3 + ku, math.sin(b) * 1.3, c * 24))) for b, c in zip(sa, sz)] for sa, sz in zip(aa, zz)])
        k = np.clip((zz - (z0 + boy * .55)) / (boy * .45), 0, 1) if erimis else 0
        rr = rr * (1 + (.075 if erimis else .018) * q)
        if erimis:                                     # ağız bir yandan çökmüş
            zz = zz - k * .010 * (1 + np.cos(aa - 5.2)) / 2 + k * .0022 * np.sin(aa * 3 + 1)
        return rr, zz
    torna([(r * .99, 0), (r, boy * .1), (r * (.99 if erimis else 1), boy * .6), (r * (.97 if erimis else .985), boy * .93), (r * .90, boy * 1.0), (r * .74, boy * 1.002), (r * .55, boy - .0050 * (1.5 if erimis else .6)), (r * .25, boy - .0065 * (1.5 if erimis else .6)), (0, boy - .0062 * (1.5 if erimis else .6))],
          mum, (x, y, z0), dil=110, oynat=lambda a, b, c: oy(a, b, c) if not erimis else oy(a, b, c), ad="mum")


Z0 = .050
BE, BY, RM = .046, .148, .0172
govde(*ESKI, Z0, BE, RM * 1.06, True)
govde(*YENI, Z0, BY, RM, False)

# eski mumun akıntıları: ağızdan gövdeye, çanağa ve masaya donmuş damlalar
for a, u, k in ((4.4, .050, 1.25), (4.95, .034, 1.0), (5.45, .060, 1.35), (3.8, .040, .9), (5.9, .026, .8), (2.9, .05, 1.1), (0.6, .045, 1.0), (4.68, .018, .8), (6.4, .052, 1.05)):
    n = 26; s = np.linspace(0, 1, n); ust = Z0 + BE - .004 - (.008 if 4.6 < a < 6 else .001)
    z = ust - s * u; q = RM * 1.06 * (1.0 + .05 * np.sin(s * 5 + a)) + .0008
    q = np.where(z < .0585, q + np.clip(.0585 - z, 0, .008) * .9, q)          # yuva dudağından taşar
    r = .0025 * k * (.75 + .35 * s + .75 * np.exp(-((s - .94) / .07) ** 2)); r[0] *= .4; r[-1] *= .25
    da = a + .05 * np.sin(s * 4 + a)
    boru(np.stack([ESKI[0] + q * np.cos(da), q * np.sin(da), z], -1), r, mum)
for a, d, b in ((4.5, .029, .0085), (5.3, .030, .0065), (4.9, .043, .005), (3.7, .030, .006)):   # çanakta göllenmiş mum
    torna([(0, .0030), (b * .6, .0026), (b, .0012), (b * 1.1, 0)], mum, (ESKI[0] + d * math.cos(a), d * math.sin(a), .0465 if d < .031 else .010), dil=36)

UC = {}
for ad, (x, y), boy, egri in (("eski", ESKI, BE, -.004), ("yeni", YENI, BY, .0022)):
    z = Z0 + boy - (.0092 if ad == "eski" else .0040); n = 14; s = np.linspace(0, 1, n); h = .0135 if ad == "eski" else .0125
    p = np.stack([x + egri * s ** 2, np.full(n, y), z + h * s], -1); boru(p, np.linspace(.00115, .0009, n), fitil, 10); UC[ad] = p[-1]

# --- kamera
yer, hedef = Vector((0, -.80, .30)), Vector((0, 0, .088))
c = bpy.data.cameras.new("k"); c.lens = 80; c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.dof.use_dof = True; c.dof.aperture_fstop = 5.6; c.dof.focus_distance = (yer - Vector((0, -.015, .1))).length
k = bpy.data.objects.new("k", c); k.location = yer; k.rotation_euler = (hedef - yer).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(k); S.camera = k
c.clip_start = .02; c.shift_y = -.05
S.render.resolution_x, S.render.resolution_y = W, W * 6 // 5
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = ORN; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.max_bounces = 6; S.cycles.sample_clamp_indirect = 3
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[1].default_value = 0
bpy.context.view_layer.update()
json.dump({a: [round(q, 4) for q in ((lambda v: (v.x, 1 - v.y))(world_to_camera_view(S, k, Vector(p))))] for a, p in UC.items()}, open(yol + "/yer.json", "w"))


def nokta(p, guc, renk, r):
    l = bpy.data.lights.new("n", "POINT"); l.energy = guc; l.color = renk; l.shadow_soft_size = r
    o = bpy.data.objects.new("n", l); o.location = p; S.collection.objects.link(o); return o


for kat in KATLAR:
    for o in [o for o in S.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    if kat == "dolgu":
        l = bpy.data.lights.new("a", "AREA"); l.energy = 1.5; l.color = (.56, .68, 1.0); l.size = .5
        o = bpy.data.objects.new("a", l); o.location = (-.62, .18, .62); o.rotation_euler = (Vector((0, 0, .06)) - o.location).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o)
    else:
        u = UC[kat]; nokta((u[0], u[1], u[2] + .012), .62, (1.0, .53, .22), .007)
        for kk in range(2):                                # alevin boyu: tek nokta sert gölge verir
            nokta((u[0], u[1], u[2] + .004 + kk * .018), .16, (1.0, .50, .20), .005)
    S.render.image_settings.file_format = "PNG"; S.render.filepath = f"{yol}/{kat}.png"
    bpy.ops.render.render(write_still=True)
print("MUMLAR TAMAM")
