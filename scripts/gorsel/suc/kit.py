"""Suç bölümü fonları için ortak yapı taşları: yordamsal taş örgü, ahşap, demir, çömlek, alev, ışık.

Bütün geometri ve dokular burada hesaplanır; dış model, doku ya da fotoğraf kullanılmaz.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector
from scipy.ndimage import map_coordinates

R = np.random.default_rng(1)


def tohum(n):
    global R
    R = np.random.default_rng(n)


# ---------- gürültü ----------
_G = np.random.default_rng(77).random((256, 256)).astype(np.float32)


def gur(u, v, olcek=1.0, oktav=4, kay=0.0, kaz=0.5):
    """fbm değer gürültüsü, yaklaşık -1..1"""
    t, a, top = 0.0, 1.0, 0.0
    f = olcek
    for i in range(oktav):
        c = np.stack([np.ravel(u) * f + kay * 13.7 + i * 31.3, np.ravel(v) * f + kay * 7.1 + i * 17.9])
        t = t + a * (map_coordinates(_G, c, order=3, mode="grid-wrap").reshape(np.shape(u)) * 2 - 1)
        top += a
        a *= kaz
        f *= 2.03
    return t / top * 1.6


def yum(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- malzeme ----------
def malzeme(ad, renk=(0.3, 0.25, 0.2), puruz=0.85, kabart=0.25, ince=60.0, attr=None, metal=0.0, damar=False,
            leke=0.35, islak=0.0, ara=0.004):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = 0.35
    if damar:
        at = N.new("ShaderNodeAttribute"); at.attribute_name = "yer"
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 22, 22)
        L.new(at.outputs["Vector"], mp.inputs["Vector"])
        koord = mp.outputs["Vector"]
    else:
        tc = N.new("ShaderNodeTexCoord"); koord = tc.outputs["Object"]
        g = N.new("ShaderNodeNewGeometry"); koord = g.outputs["Position"]
    n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 2.2 if damar else ince * 0.12
    n1.inputs["Detail"].default_value = 8; n1.inputs["Roughness"].default_value = 0.65
    n1.inputs["Distortion"].default_value = 0.6 if damar else 0.0
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 7 if damar else ince
    n2.inputs["Detail"].default_value = 6; n2.inputs["Roughness"].default_value = 0.7
    L.new(koord, n1.inputs["Vector"]); L.new(koord, n2.inputs["Vector"])
    cr = N.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.3; cr.color_ramp.elements[1].position = 0.72
    d, p = 1 - leke, 1 + leke
    cr.color_ramp.elements[0].color = (d, d, d, 1); cr.color_ramp.elements[1].color = (p, p, p, 1)
    L.new(n1.outputs["Fac"], cr.inputs["Fac"])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1
    if attr:
        a = N.new("ShaderNodeAttribute"); a.attribute_name = attr
        L.new(a.outputs["Color"], mx.inputs["A"])
    else:
        mx.inputs["A"].default_value = (*renk, 1)
    L.new(cr.outputs["Color"], mx.inputs["B"])
    L.new(mx.outputs["Result"], b.inputs["Base Color"])
    rr = N.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = max(0.05, puruz - 0.18 - islak); rr.inputs["To Max"].default_value = min(1, puruz + 0.12)
    L.new(n1.outputs["Fac"], rr.inputs["Value"]); L.new(rr.outputs["Result"], b.inputs["Roughness"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = kabart; bp.inputs["Distance"].default_value = ara
    L.new(n2.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def isima(ad, renk, guc):
    m = bpy.data.materials.new(ad); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial")
    e.inputs["Color"].default_value = (*renk, 1); e.inputs["Strength"].default_value = guc
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    return m


# ---------- ağ ----------
def ag(ad, v, f, mat, renk=None, yer=None, yumusak=True):
    me = bpy.data.meshes.new(ad)
    f = np.asarray(f, dtype=np.int32); v = np.asarray(v, dtype=np.float32)
    k = f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel())
    me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, k, dtype=np.int32))
    me.update(calc_edges=True)
    if yumusak:
        me.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    if renk is not None:
        a = me.color_attributes.new("renk", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.c_[renk, np.ones(len(v))].astype(np.float32).ravel())
    if yer is not None:
        a = me.attributes.new("yer", "FLOAT_VECTOR", "POINT")
        a.data.foreach_set("vector", np.asarray(yer, dtype=np.float32).ravel())
    me.materials.append(mat)
    o = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def izgara(nu, nv):
    i = np.arange(nu * nv).reshape(nu, nv)
    return np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)


def orgu(gen, yuk, ada=0.012, sira=(0.2, 0.34), en=(0.28, 0.7), derz=0.028, cik=0.03, taban=(0.30, 0.26, 0.21),
         oynak=0.22, kirik=0.018, kay=0.0):
    """Taş örgü yüzeyi: u, v ızgarası, yükseklik ve renk döndürür."""
    nu, nv = int(gen / ada) + 1, int(yuk / ada) + 1
    u, v = np.meshgrid(np.linspace(0, gen, nu), np.linspace(0, yuk, nv), indexing="ij")
    uu = u + 0.035 * gur(u, v, 1.3, 3, kay + 1)
    vv = v + 0.028 * gur(u, v, 1.1, 3, kay + 2)
    sin = [-0.1]
    while sin[-1] < yuk + 0.2:
        sin.append(sin[-1] + R.uniform(*sira))
    sin = np.array(sin)
    s = np.clip(np.searchsorted(sin, vv) - 1, 0, len(sin) - 2)
    dv = np.minimum(vv - sin[s], sin[s + 1] - vv)
    du = np.zeros_like(u); kim = np.zeros(u.shape, int); cu = np.zeros_like(u)
    top = 0
    for i in range(len(sin) - 1):
        k = [-R.uniform(0.1, 0.6)]
        while k[-1] < gen + 0.3:
            k.append(k[-1] + R.uniform(*en))
        k = np.array(k); q = s == i
        if q.any():
            j = np.clip(np.searchsorted(k, uu[q]) - 1, 0, len(k) - 2)
            du[q] = np.minimum(uu[q] - k[j], k[j + 1] - uu[q]); cu[q] = (k[j] + k[j + 1]) / 2
            kim[q] = top + j
        top += len(k)
    # yuvarlatılmış köşe + yenmiş kenar
    rr = 0.05
    a, b = np.clip(rr - du, 0, None), np.clip(rr - dv, 0, None)
    d = np.where((du < rr) & (dv < rr), rr - np.sqrt(a * a + b * b), np.minimum(du, dv))
    d = d + kirik * gur(u, v, 7, 4, kay + 3)
    tas = yum(d, derz * 0.35, derz * 0.35 + 0.022)
    n = kim.max() + 1
    of, eu, ev = R.normal(0, 0.011, n), R.normal(0, 0.035, n), R.normal(0, 0.035, n)
    cv = (sin[s] + sin[s + 1]) / 2
    yuz = cik + of[kim] + eu[kim] * (uu - cu) + ev[kim] * (vv - cv)
    puru = 0.011 * gur(u, v, 4, 5, kay + 4, 0.55) + 0.006 * gur(u, v, 19, 3, kay + 5)
    oyuk = -0.012 * yum(gur(u, v, 6, 4, kay + 6), 0.45, 0.9)
    h = tas * (yuz + puru + oyuk) + (1 - tas) * (0.007 * gur(u, v, 22, 4, kay + 7))
    ton = np.exp(R.normal(0, oynak, n)); sic = R.normal(0, 0.05, n)
    c = np.array(taban)[None, None] * ton[kim][..., None]
    c = c * np.stack([1 + sic[kim], np.ones_like(u), 1 - sic[kim]], -1)
    harc = np.array(taban) * 0.55
    c = tas[..., None] * c + (1 - tas[..., None]) * harc
    kir = 1 - 0.45 * yum(gur(u, v, 0.6, 5, kay + 8), -0.1, 0.7)
    c = np.clip(c * kir[..., None], 0.004, 1)
    return u, v, h, c


def yuzey(ad, org, harita, mat, delik=None, renk_f=None):
    """orgu() çıktısını harita(u,v,h)->xyz ile yerleştirir; delik(u,v) True olan yüzler silinir."""
    u, v, h, c = org
    p = np.stack(harita(u, v, h), -1).reshape(-1, 3)
    f = izgara(*u.shape)
    if delik is not None:
        q = delik(u, v).ravel()
        f = f[~q[f].any(1)]
    if renk_f is not None:
        c = c * renk_f(u, v)[..., None]
    return ag(ad, p, f, mat, renk=c.reshape(-1, 3))


def duz(o, U, V):
    o, U, V = (np.asarray(x, float) for x in (o, U, V)); N = np.cross(U, V)
    return lambda u, v, h: tuple(o[i] + u * U[i] + v * V[i] + h * N[i] for i in range(3))


def kutu(boy, mat, yer=(0, 0, 0), don=(0, 0, 0), pah=0.012, gurb=0.004, ada=0.035, ad="kutu", ust=None, renk=None, egri=0.0):
    """Kenarı yenmiş, hafif eğri kutu; boy = (uzun, en, yükseklik). Merkez yerel sıfırda."""
    L = np.array(boy, float); V, F, Y = [], [], []; bas = 0
    for eks in range(3):
        for yon in (-1, 1):
            a, b = [i for i in range(3) if i != eks]
            na = int(min(max(3, L[a] / ada), 90)) + 1; nb = int(min(max(3, L[b] / ada), 90)) + 1

            def adim(n, l):
                t = np.linspace(-l / 2, l / 2, n)
                p = min(pah, l * 0.3)
                return np.unique(np.r_[t, -l / 2 + p * np.array([0, .3, .7, 1.1]), l / 2 - p * np.array([0, .3, .7, 1.1])])
            ga, gb = np.meshgrid(adim(na, L[a]), adim(nb, L[b]), indexing="ij")
            P = np.zeros((*ga.shape, 3)); P[..., a] = ga; P[..., b] = gb; P[..., eks] = yon * L[eks] / 2
            f = izgara(*ga.shape)
            d = (np.cross(np.eye(3)[a], np.eye(3)[b])[eks]) * yon
            if d < 0:
                f = f[:, ::-1]
            V.append(P.reshape(-1, 3)); F.append(f + bas); bas += ga.size
    P = np.concatenate(V); F = np.concatenate(F); yerel = P.copy()
    p = np.minimum(pah, L * 0.3)
    ic = np.clip(P, -(L / 2 - p), L / 2 - p); fark = P - ic
    boyu = np.linalg.norm(fark / p, axis=1, keepdims=True)
    P = np.where(boyu > 1e-6, ic + fark / np.maximum(boyu, 1), P)
    k = R.uniform(0, 50)
    n = np.stack([gur(P[:, (i + 1) % 3] + k + P[:, i] * .7, P[:, (i + 2) % 3] + P[:, i] * .9, 6, 4, k + i) for i in range(3)], -1)
    P = P + gurb * n
    if egri:
        P[:, 2] += egri * (P[:, 0] / L[0] * 2) ** 2
    if ust:
        P = ust(P)
    M = Matrix.Translation(Vector(yer)) @ __import__("mathutils").Euler(don).to_matrix().to_4x4()
    M = np.array(M); W = P @ M[:3, :3].T + M[:3, 3]
    r = None if renk is None else np.tile(np.array(renk) * math.exp(R.normal(0, 0.2)), (len(W), 1))
    return ag(ad, W, F, mat, renk=r, yer=yerel + R.uniform(0, 40, 3))


def torna(kesit, mat, yer=(0, 0, 0), don=(0, 0, 0), dil=64, gurb=0.002, ad="torna", olcek=1.0, ince=6):
    """Döner gövde; kesit [(yarıçap, z), ...] köşeleri yumuşatılarak sıklaştırılır."""
    k = np.array(kesit, float) * olcek
    t = np.linspace(0, len(k) - 1, (len(k) - 1) * ince + 1)
    from scipy.interpolate import PchipInterpolator
    r, z = (PchipInterpolator(np.arange(len(k)), k[:, i])(t) for i in (0, 1))
    a = np.linspace(0, 2 * math.pi, dil + 1)
    rr, aa = np.meshgrid(r, a, indexing="ij"); zz = np.meshgrid(z, a, indexing="ij")[0]
    ku = R.uniform(0, 60); ca, sa = np.cos(aa), np.sin(aa)
    q = gurb * gur(ca * 1.2 + ku, sa * 1.2 + zz * 3, 1.6, 4, ku)
    rr = rr + q * (rr > 1e-5)
    P = np.stack([rr * ca, rr * sa, zz], -1).reshape(-1, 3)
    M = np.array(Matrix.Translation(Vector(yer)) @ __import__("mathutils").Euler(don).to_matrix().to_4x4())
    return ag(ad, P @ M[:3, :3].T + M[:3, 3], izgara(*rr.shape)[:, ::-1], mat, yer=P + ku)


def boru(yol, r, mat, dil=12, ad="boru", gurb=0.0):
    p = np.array(yol, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    ref = np.array([0, 0, 1.0]) if abs(t[:, 2]).max() < 0.9 else np.array([0.3, 1.0, 0.1])
    a = np.cross(t, ref); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(t, a)
    q = np.linspace(0, 2 * math.pi, dil + 1); rr = np.broadcast_to(np.asarray(r, float), (len(p),))
    P = p[:, None] + rr[:, None, None] * (np.cos(q)[None, :, None] * a[:, None] + np.sin(q)[None, :, None] * b[:, None])
    if gurb:
        P += gurb * np.stack([gur(P[..., 0] + i * 5, P[..., 1] + P[..., 2], 9, 3, i) for i in range(3)], -1)
    return ag(ad, P.reshape(-1, 3), izgara(len(p), dil + 1), mat, yer=P.reshape(-1, 3))


def cuval(mat, yer, r=0.28, h=0.55, don=0.0, yat=0.0):
    """Dolu çuval: altı yayvan, ağzı büzülüp bağlı, kırışıklı."""
    a = np.linspace(0, 2 * math.pi, 121); t = np.linspace(0, 1, 90)
    T, A = np.meshgrid(t, a, indexing="ij")
    prof = np.interp(t, [0, .02, .1, .35, .62, .8, .87, .93, 1], [0, .72, .98, 1.04, .9, .5, .2, .3, .36])
    k = R.uniform(0, 60)
    kir = 0.06 * np.sin(A * 9 + 5 * gur(np.cos(A) + k, T * 3, 1.2, 3)) * yum(T, .5, .85) + 0.09 * gur(np.cos(A) * 1.1 + k, np.sin(A) * 1.1 + T * 1.5, 1.6, 4)
    rr = r * np.interp(T, t, prof) * (1 + kir)
    z = h * np.interp(T, [0, .02, .1, .8, 1], [0, .0, .06, .8, 1.0]) + 0.02 * gur(np.cos(A) + k, np.sin(A) + T, 2, 3)
    P = np.stack([rr * np.cos(A) * 1.1, rr * np.sin(A) * .92, z], -1).reshape(-1, 3)
    M = np.array(Matrix.Translation(Vector(yer)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(yat, 4, "Y"))
    return ag("cuval", P @ M[:3, :3].T + M[:3, 3], izgara(*T.shape)[:, ::-1], mat, yer=P)


def alev(yer, boy=0.05, guc=60, isik=12, renk=(1.0, 0.56, 0.26), yaricap=0.018):
    """Mum/kandil alevi: içi parlak, ucu turuncu küçük damla + sıcak nokta ışık."""
    m = bpy.data.materials.new("alev"); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "yer"; sp = N.new("ShaderNodeSeparateXYZ")
    cr = N.new("ShaderNodeValToRGB"); e = N.new("ShaderNodeEmission"); o = N.new("ShaderNodeOutputMaterial")
    cr.color_ramp.elements[0].color = (0.25, 0.12, 0.10, 1); cr.color_ramp.elements[1].color = (1, 0.36, 0.06, 1)
    x = cr.color_ramp.elements.new(0.35); x.color = (1, 0.72, 0.34, 1)
    L.new(at.outputs["Vector"], sp.inputs[0]); L.new(sp.outputs["Z"], cr.inputs[0]); L.new(cr.outputs[0], e.inputs[0])
    e.inputs[1].default_value = guc; L.new(e.outputs[0], o.inputs[0])
    k = [(0, 0), (.13, .06), (.19, .22), (.17, .42), (.1, .68), (.035, .9), (0, 1)]
    ob = torna(k, m, (0, 0, 0), dil=24, gurb=0, olcek=1.0)
    ob.scale = (boy, boy, boy); ob.location = yer; ob.rotation_euler = (0.05, 0.07, 0)
    a = np.zeros(len(ob.data.vertices) * 3, np.float32); ob.data.vertices.foreach_get("co", a)
    ob.data.attributes["yer"].data.foreach_set("vector", a); ob.visible_shadow = False
    l = bpy.data.lights.new("alev", "POINT"); l.energy = isik; l.color = renk; l.shadow_soft_size = yaricap
    lo = bpy.data.objects.new("alev_isik", l); lo.location = (yer[0], yer[1], yer[2] + boy * 0.6)
    bpy.context.scene.collection.objects.link(lo)
    return lo


def sis(alt, ust, yogun, renk=(1, 1, 1), yon=0.3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(a + b) / 2 for a, b in zip(alt, ust)])
    o = bpy.context.object; o.scale = [b - a for a, b in zip(alt, ust)]
    m = bpy.data.materials.new("sis"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    s = nt.nodes.new("ShaderNodeVolumeScatter"); q = nt.nodes.new("ShaderNodeOutputMaterial")
    s.inputs["Color"].default_value = (*renk, 1); s.inputs["Density"].default_value = yogun; s.inputs["Anisotropy"].default_value = yon
    nt.links.new(s.outputs[0], q.inputs["Volume"]); o.data.materials.append(m)
    return o


def isik(tur, yer, hedef, guc, renk, boy=0.3, aci=None):
    l = bpy.data.lights.new(tur, tur); l.energy = guc; l.color = renk
    if tur == "AREA":
        l.size = boy
    elif tur == "SUN":
        l.angle = boy
    else:
        l.shadow_soft_size = boy
    if aci:
        l.spot_size = aci; l.spot_blend = 0.4
    o = bpy.data.objects.new(tur, l); o.location = yer
    o.rotation_euler = (Vector(hedef) - Vector(yer)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def basla():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def cek(yol, yer, hedef, odak=30, w=1920, h=1080, ornek=128, poz=0.0, gok=(0.0, 0.0, 0.0), gokg=1.0, f=None, netlik=None,
        gorunum="AgX - Medium High Contrast"):
    s = bpy.context.scene
    c = bpy.data.cameras.new("k"); c.lens = odak; o = bpy.data.objects.new("k", c); s.collection.objects.link(o)
    o.location = yer; o.rotation_euler = (Vector(hedef) - Vector(yer)).to_track_quat("-Z", "Y").to_euler(); s.camera = o
    c.clip_start = 0.02
    if f:
        c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = netlik
    wd = s.world or bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True
    bg = wd.node_tree.nodes.get("Background") or wd.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (*gok, 1); bg.inputs[1].default_value = gokg
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = ornek
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.015
    s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5; s.cycles.volume_bounces = 1; s.cycles.sample_clamp_indirect = 4
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    s.view_settings.view_transform = "AgX"; s.view_settings.look = gorunum; s.view_settings.exposure = poz
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_depth = "16"
    s.render.filepath = yol
    bpy.ops.render.render(write_still=True)
