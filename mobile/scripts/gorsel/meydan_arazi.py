# Meydan muharebesi zeminleri (kendi çizimimiz: yordamsal arazi, dış varlık yok). Kamera ve güneş meydan_birlik.py ile aynıdır.
# blender -b --python meydan_arazi.py -- <çıktı klasörü> [örnek] [ova,tepe,dere,orman] [bahar,yaz,kis]
import bpy, sys, math, random, os
from mathutils import Vector, Euler, noise
arg = sys.argv[sys.argv.index("--") + 1:]; OUT = arg[0]; SPP = int(arg[1]) if len(arg) > 1 else 40
YERLER = (arg[2] if len(arg) > 2 else "ova,tepe,dere,orman").split(","); MEVSIM = (arg[3] if len(arg) > 3 else "bahar,yaz,kis").split(",")
EL = math.radians(44); EN = 32.0; BOY = EN / math.sin(EL) # görünen zemin: 32 m en, ~46 m derinlik
def lin(h): h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
RENK = dict(  # ot koyu, ot açık, toprak, ağaç, tutam
    bahar=("#3C4526", "#5F6236", "#5E4A33", "#2B3A20", "#6C7040"), yaz=("#5E4E2C", "#85703F", "#6A5135", "#3A3C20", "#9A8348"), kis=("#9DA4AC", "#C9CED3", "#5C4C3D", "#4A4F50", "#8C7F68"))
def yuk(yer, x, y):
    h = noise.noise(Vector((x * .09, y * .09, 3))) * .5 + noise.noise(Vector((x * .3, y * .3, 7))) * .12
    if yer == "tepe": d = (y - 9 - x * .16) / 7.5; h += 3.1 * math.exp(-d * d) + .8 * noise.noise(Vector((x * .14, y * .14, 11))) * math.exp(-d * d)
    if yer == "dere":
        m = math.sin(x * .19 + .6) * 1.7 + math.sin(x * .43) * .5; d = abs(y - m); h = h * min(1, d / 5) - 1.0 * max(0, 1 - (d / 2.5) ** 2)
    return h
def kur(yer, mev):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; rg = random.Random(hash_(yer)); R = RENK[mev]
    NX, NY = 200, 290; GX, GY = EN * 1.3, BOY * 1.35; V, F, T = [], [], []
    for j in range(NY + 1):
        for i in range(NX + 1): x, y = (i / NX - .5) * GX, (j / NY - .5) * GY; V.append((x, y, yuk(yer, x, y)))
    for j in range(NY):
        for i in range(NX): a = j * (NX + 1) + i; F.append((a, a + 1, a + NX + 2, a + NX + 1))
    me = bpy.data.meshes.new("z"); me.from_pydata(V, [], F); [setattr(p, "use_smooth", True) for p in me.polygons]
    m = bpy.data.materials.new("z"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; b.inputs["Roughness"].default_value = .95
    def gur(sk, det, tip="ShaderNodeTexNoise"): t = n.new(tip); t.inputs["Scale"].default_value = sk; t.inputs["Detail"].default_value = det; return t
    ko = n.new("ShaderNodeTexCoord"); g1, g2, g3 = gur(.22, 6), gur(1.6, 8), gur(9, 6)
    for g in (g1, g2, g3): l.new(ko.outputs["Object"], g.inputs["Vector"])
    def karis(a, b_, fac, lo, hi):
        r = n.new("ShaderNodeMapRange"); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; r.clamp = True; l.new(fac, r.inputs[0]); x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; l.new(r.outputs[0], x.inputs[0])
        for k, v in ((6, a), (7, b_)):
            if isinstance(v, str): x.inputs[k].default_value = lin(v)
            else: l.new(v, x.inputs[k])
        return x.outputs[2]
    ot = karis(R[0], R[1], g2.outputs[0], .35, .68)
    # iki ordunun arasında çiğnenmiş toprak kuşağı + lekeler
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(ko.outputs["Object"], sep.inputs[0]); mu = n.new("ShaderNodeMath"); mu.operation = "ABSOLUTE"; l.new(sep.outputs[1], mu.inputs[0])
    ku = n.new("ShaderNodeMapRange"); ku.inputs[1].default_value = 2; ku.inputs[2].default_value = 13; ku.inputs[3].default_value = .16; ku.inputs[4].default_value = 0; l.new(mu.outputs[0], ku.inputs[0])
    tp = n.new("ShaderNodeMath"); tp.operation = "ADD"; l.new(g1.outputs[0], tp.inputs[0]); l.new(ku.outputs[0], tp.inputs[1])
    tp2 = n.new("ShaderNodeMath"); tp2.operation = "MULTIPLY_ADD"; l.new(g3.outputs[0], tp2.inputs[0]); tp2.inputs[1].default_value = .22; l.new(tp.outputs[0], tp2.inputs[2])
    e = .1 if mev == "kis" else 0; zem = karis(ot, R[2], tp2.outputs[0], .7 + e, .84 + e); koy = karis("#000000", zem, g3.outputs[0], .1, .55)
    ka = n.new("ShaderNodeMix"); ka.data_type = "RGBA"; ka.inputs[0].default_value = .72; l.new(koy, ka.inputs[6]); l.new(zem, ka.inputs[7]); l.new(ka.outputs[2], b.inputs["Base Color"])
    bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .7; bu.inputs["Distance"].default_value = .12; l.new(g3.outputs[0], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
    me.materials.append(m); col.objects.link(bpy.data.objects.new("z", me))
    def duz(h, puruz=.9): k = bpy.data.materials.new("d"); k.use_nodes = True; q = k.node_tree.nodes["Principled BSDF"]; q.inputs["Base Color"].default_value = lin(h); q.inputs["Roughness"].default_value = puruz; return k
    if yer == "dere":
        su = bpy.data.meshes.new("s"); su.from_pydata([(-GX, -6, -.5), (GX, -6, -.5), (GX, 6, -.5), (-GX, 6, -.5)], [], [(0, 1, 2, 3)]); sm = duz("#2E3A34" if mev != "kis" else "#8D9AA0", .3 if mev != "kis" else .5); t = sm.node_tree
        nn = t.nodes.new("ShaderNodeTexNoise"); nn.inputs["Scale"].default_value = 60; bb = t.nodes.new("ShaderNodeBump"); bb.inputs["Strength"].default_value = .25; t.links.new(nn.outputs[0], bb.inputs["Height"]); t.links.new(bb.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"]); su.materials.append(sm); col.objects.link(bpy.data.objects.new("s", su))
    # ot tutamları, taşlar
    def orn(ad, V, F, mm): q = bpy.data.meshes.new(ad); q.from_pydata(V, [], F); q.materials.append(mm); return q
    tut = []
    for k in range(4):
        VV, FF = [], []
        for i in range(9): a = rg.random() * 6.3; r = rg.random() * .14; p = Vector((math.cos(a) * r, math.sin(a) * r, 0)); u = Vector((math.cos(a), math.sin(a), 0)) * .13; w = Vector((-u.y, u.x, 0)) * .16; n0 = len(VV); VV += [p - w, p + w, p + u + Vector((0, 0, .2 + rg.random() * .22))]; FF.append((n0, n0 + 1, n0 + 2))
        tut.append(orn("t", VV, FF, duz(R[4])))
    def tas(k):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.3); o = bpy.context.object; q = o.data
        for v in q.vertices: v.co *= .75 + .5 * noise.noise(v.co * 3 + Vector((k * 9, 0, 0))); v.co.z *= .6
        q.materials.append(duz("#6D665C" if mev != "kis" else "#8E9298")); bpy.data.objects.remove(o); return q
    taslar = [tas(k) for k in range(3)]
    def koy_(q, x, y, s, dz=0.): o = bpy.data.objects.new("o", q); o.location = (x, y, yuk(yer, x, y) + dz); o.scale = (s, s, s); o.rotation_euler = (0, 0, rg.random() * 6.3); col.objects.link(o)
    suda = lambda x, y: yer == "dere" and yuk(yer, x, y) < -.38
    for i in range(3400 if mev != "kis" else 900):
        x, y = (rg.random() - .5) * GX, (rg.random() - .5) * GY
        if not suda(x, y) and noise.noise(Vector((x * .16, y * .16, 21))) > -.12: koy_(rg.choice(tut), x, y, .7 + rg.random() * .9)
    for i in range(70): x, y = (rg.random() - .5) * GX, (rg.random() - .5) * GY; koy_(rg.choice(taslar), x, y, .35 + rg.random() ** 3 * 1.8, .02)
    # ağaçlar: ormanda iki yan ve arka, öbür yerlerde birkaç köşe
    def agac(k):
        VV, FF, MI = [], [], []; cam_ = k % 2 == 0
        def kon(z0, z1, r0, r1, nn, i, kat=0.):
            a0 = len(VV)
            for z, r in ((z0, r0), (z1, r1)):
                for q in range(nn): t = 6.283 * q / nn; rr = r * (1 + kat * (rg.random() - .5)); VV.append((math.cos(t) * rr, math.sin(t) * rr, z + kat * (rg.random() - .5) * .5))
            for q in range(nn): FF.append((a0 + q, a0 + (q + 1) % nn, a0 + nn + (q + 1) % nn, a0 + nn + q)); MI.append(i)
        kon(0, 1.6 if not cam_ else 1.0, .16, .11, 7, 0)
        if cam_:
            for q in range(6): kon(.7 + q * .55, 1.55 + q * .6, 1.25 - q * .19, .16, 14, 1, .5)
        else:
            for q in range(9):
                c = Vector(((rg.random() - .5) * 1.7, (rg.random() - .5) * 1.7, 2.0 + rg.random() * 1.3)); r = .55 + rg.random() * .4; a0 = len(VV); N, M = 10, 7
                for j in range(M + 1):
                    for i in range(N): f, t = math.pi * j / M, 6.283 * i / N; d = Vector((math.sin(f) * math.cos(t), math.sin(f) * math.sin(t), math.cos(f))); VV.append(tuple(c + d * r * (.85 + .5 * noise.noise(d * 2.5 + c * 3))))
                for j in range(M):
                    for i in range(N): FF.append((a0 + j * N + i, a0 + (j + 1) * N + i, a0 + (j + 1) * N + (i + 1) % N, a0 + j * N + (i + 1) % N)); MI.append(1)
        q = bpy.data.meshes.new("a"); q.from_pydata(VV, [], FF); q.materials.append(duz("#3B2A1C")); y = duz(R[3], .95); t = y.node_tree; g = t.nodes.new("ShaderNodeNewGeometry"); sx = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Normal"], sx.inputs[0]); mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -.1; mr.inputs[2].default_value = .9; t.links.new(sx.outputs[2], mr.inputs[0]); mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = lin(R[3]); mx.inputs[7].default_value = lin("#DDE2E6" if mev == "kis" else R[1]); t.links.new(mr.outputs[0], mx.inputs[0]); t.links.new(mx.outputs[2], t.nodes["Principled BSDF"].inputs["Base Color"]); q.materials.append(y)
        for p, i in zip(q.polygons, MI): p.material_index = i; p.use_smooth = not cam_
        return q
    ag = [agac(k) for k in range(6)]; adet = dict(ova=7, tepe=12, dere=16, orman=120)[yer]; konan = 0
    while konan < adet:
        x, y = (rg.random() - .5) * EN * 1.15, (rg.random() - .5) * BOY * 1.15; kx = abs(x) / (EN / 2); ky = y / (BOY / 2)
        if yer == "orman": ok = kx > .8 + .1 * noise.noise(Vector((0, y * .2, 5))) or ky > .84
        else: ok = kx > .8 and abs(ky) > .25 or ky > .88
        if ok and not suda(x, y): koy_(rg.choice(ag), x, y, .8 + rg.random() * .55); konan += 1
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = EN; cam.clip_end = 400; co = bpy.data.objects.new("c", cam); col.objects.link(co); sc.camera = co; co.rotation_euler = Euler((math.pi / 2 - EL, 0, 0)); co.location = -Vector((0, math.cos(EL), -math.sin(EL))) * 100
    def gunes(rot, guc, rk, aci=4): s = bpy.data.lights.new("s", "SUN"); s.energy = guc; s.color = rk; s.angle = math.radians(aci); o = bpy.data.objects.new("s", s); o.rotation_euler = [math.radians(a) for a in rot]; col.objects.link(o)
    gunes((58, 0, -52), 4.2 if mev != "kis" else 3.0, (1, .84, .62), 3); gunes((62, 0, 140), .8, (.62, .75, 1), 20)
    w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.46, .47, .54, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6; sc.world = w
    sc.render.engine = "CYCLES"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.resolution_x = sc.render.resolution_y = 800; sc.render.threads_mode = "FIXED"; sc.render.threads = 2
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .25
    sc.render.filepath = os.path.join(OUT, f"{yer}_{mev}.png"); bpy.ops.render.render(write_still=True); print("ZEMIN", yer, mev, flush=True)
def hash_(s): return sum(ord(c) * 31 ** i for i, c in enumerate(s))
for y in YERLER:
    for m in MEVSIM: kur(y, m)
