# Meydanın ganimeti: altı parça, tek ışık (alçak akşam güneşi soldan), saydam zemin ve gerçek temas gölgesi.
#   blender -b <silah.blend: oyunun kılıç, kalkan ve kını> --python ganimet.py -- <çıktı klasörü> [ad,ad] [px] [örnek]
import bpy, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector
arg = sys.argv[sys.argv.index("--") + 1:]; CIK = arg[0]; ADLAR = arg[1].split(",") if len(arg) > 1 and arg[1] else ["silah", "zirh", "at", "esir", "kese", "sancak"]; PX = int(arg[2]) if len(arg) > 2 else 512; ORNEK = int(arg[3]) if len(arg) > 3 else 96
sc = bpy.context.scene; HAZIR = {o.name: o for o in bpy.data.objects if o.type == "MESH"}
for o in list(bpy.data.objects): [c.objects.unlink(o) for c in o.users_collection]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def rk(h): h = h.lstrip("#"); return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))] + [1]
_m = {}
def mat(h, puruz=.7, metal=0., leke=0., tane=9., kabart=0., kadife=0.):
    """Tek renk değil: gürültü rengi ve parlaklığı oynatır, kabartma ışığı kırar."""
    k = (h, puruz, metal, leke, tane, kabart, kadife)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(h); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; c = rk(h); b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = puruz; b.inputs["Metallic"].default_value = metal
    if kadife: b.inputs["Sheen Weight"].default_value = kadife; b.inputs["Sheen Roughness"].default_value = .4
    if leke or kabart:
        kor = N.new("ShaderNodeTexCoord"); g = N.new("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = tane; g.inputs["Detail"].default_value = 8; L.new(kor.outputs["Object"], g.inputs["Vector"])
        if leke:
            r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = [x * (1 - leke) for x in c[:3]] + [1]; r.color_ramp.elements[1].color = [min(1, x * (1 + leke * .5)) for x in c[:3]] + [1]; L.new(g.outputs["Fac"], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"])
            q = N.new("ShaderNodeMapRange"); q.inputs["To Min"].default_value = min(1, puruz + .22); q.inputs["To Max"].default_value = max(.05, puruz - .12); L.new(g.outputs["Fac"], q.inputs["Value"]); L.new(q.outputs[0], b.inputs["Roughness"])
        if kabart: u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = kabart; u.inputs["Distance"].default_value = .02; L.new(g.outputs["Fac"], u.inputs["Height"]); L.new(u.outputs[0], b.inputs["Normal"])
    _m[k] = m; return m
CELIK, PIRINC, DEMIR, DERI, IP, AHSAP = mat("#B7BABD", .26, 1, .35, 7), mat("#C08E3C", .3, 1, .4, 9), mat("#57514B", .42, 1, .5, 14, .25), mat("#6A4023", .55, 0, .45, 11, .35), mat("#A98A58", .85, 0, .3, 20), mat("#6B4526", .55, 0, .4, 5, .2)
AL = mat("#8E2418", .75, 0, .28, 5, .12, .5)

def ag(ad, V, F, m, yumusak=True, sub=0, kalin=0.):
    me = bpy.data.meshes.new(ad); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); o = bpy.data.objects.new(ad, me); sc.collection.objects.link(o)
    if yumusak: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if kalin: s = o.modifiers.new("k", "SOLIDIFY"); s.thickness = kalin; s.offset = 0
    if sub: s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = sub
    return o
def torna(ad, prof, m, n=64, sub=1, kapali=False):
    V = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in prof for k in range(n)]; p = len(prof)
    return ag(ad, V, [[j * n + k, j * n + (k + 1) % n, (j + 1) % p * n + (k + 1) % n, (j + 1) % p * n + k] for j in range(p if kapali else p - 1) for k in range(n)], m, True, sub)
def yol(ad, nk, r, m, kapali=False, n=10, son=None):
    cu = bpy.data.curves.new(ad, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; s = cu.splines.new("NURBS"); s.points.add(len(nk) - 1); s.order_u = 4; s.use_endpoint_u = not kapali; s.use_cyclic_u = kapali; s.resolution_u = n
    for i, p in enumerate(nk): s.points[i].co = (*p, 1); s.points[i].radius = 1 if son is None else 1 + (son - 1) * i / (len(nk) - 1)
    cu.materials.append(m); o = bpy.data.objects.new(ad, cu); sc.collection.objects.link(o); return o
def kutu(ad, en, boy, yuk, m, pay=.01): x, y, z = en / 2, boy / 2, yuk / 2; o = ag(ad, [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], m, False); b = o.modifiers.new("b", "BEVEL"); b.width = pay; b.segments = 3; return o
def kon(o, M): o.matrix_world = M @ o.matrix_world; return o
def T(x, y, z): return Matrix.Translation((x, y, z))
def D(a, e): return Matrix.Rotation(math.radians(a), 4, e)
def hazir(ad, M): o = HAZIR[ad].copy(); sc.collection.objects.link(o); o.matrix_world = M; return o
def halat(nk, r, m, kapali=False):   # üç bükümlü ip
    P = [Vector(p) for p in nk]; n = len(P)
    for k in range(3):
        q = []
        for i, p in enumerate(P):
            d = (P[(i + 1) % n] - P[i - 1] if kapali or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])).normalized(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .01 else Vector((1, 0, 0)); w = d.cross(u); a = i * .95 + k * 2.094; q.append(p + (u * math.cos(a) + w * math.sin(a)) * r * .58)
        yol("ip", q, r * .62, m, kapali, 5)

def silah():
    hazir("Kalkan_oyuncu", T(.13, .1, .3) @ D(14, "Z") @ D(68, "X") @ Matrix.Scale(1.06, 4))
    for x, a, y, ad in ((-.09, -37, -.16, "Kilic_haydut"), (-.06, 35, -.24, "Kilic_oyuncu")): hazir(ad, T(x, y, .44) @ D(a, "Y") @ D(-14, "X") @ D(180, "X") @ D(90, "Z") @ T(*[-sum(c[i] for c in HAZIR[ad].bound_box) / 8 for i in range(3)]))
    for i, a in enumerate((58, 64, 71)):   # deste oklar
        e = Vector((math.cos(math.radians(a)), .1 * i, math.sin(math.radians(a)) * .12)).normalized(); p = Vector((-.42 + .03 * i, -.42 - .035 * i, .02 + .014 * i)); e = Vector((.97, -.12 + .06 * i, .02)); yol("ok", [p, p + e * .3, p + e * .62], .0075, AHSAP); u = p + e * .62
        ag("temren", [u + e * .07, u + Vector((0, .02, 0)), u + Vector((0, -.02, 0)), u + Vector((0, 0, .012)), u - Vector((0, 0, .008))], [[0, 1, 3], [0, 3, 2], [0, 2, 4], [0, 4, 1]], CELIK, False)
        for s in (0, 1, 2): t = 2.09 * s; v = Vector((0, math.cos(t), math.sin(t))) * .024; ag("tuy", [p + e * .01, p + e * .02 + v, p + e * .1 + v, p + e * .13], [[0, 1, 2, 3]], mat("#D8CBB0" if s else "#8E2418", .8), False)

def zirh():
    o = [torna("tas", [(.0005, .47), (.012, .452), (.028, .41), (.062, .345), (.1, .275), (.13, .2), (.147, .12), (.151, .05), (.151, 0)], CELIK, 64, 1), torna("alin", [(.15, .055), (.159, .058), (.163, .03), (.159, -.004), (.149, -.006), (.147, .02)], PIRINC, 64, 1, True), torna("tepe", [(.0005, .53), (.01, .518), (.013, .5), (.008, .484), (.021, .467), (.03, .447), (.031, .436)], PIRINC, 32, 1)]
    for k in range(14): a = 2 * math.pi * k / 14; o.append(yol("yiv", [(r * math.cos(a + (.2 * (z - .06))), r * math.sin(a + .2 * (z - .06)), z) for r, z in ((.151, .06), (.149, .12), (.131, .2), (.101, .275), (.063, .345), (.03, .41))], .0033, CELIK))
    o.append(yol("burun", [(0, -.17, .06), (0, -.176, .0), (0, -.176, -.06), (0, -.172, -.105)], .011, PIRINC)); o.append(yol("kas", [(.075, -.142, .012), (.04, -.166, .03), (0, -.178, .012), (-.04, -.166, .03), (-.075, -.142, .012)], .008, PIRINC))
    # Örme peçe: gerçek halkalar, yüzü açık; aşağıda dalgalanıp yere yığılır
    h = bpy.data.meshes.new("halka"); n1, n2, R, r = 14, 6, .0118, .0026
    h.from_pydata([((R + r * math.cos(6.283 * j / n2)) * math.cos(6.283 * i / n1), (R + r * math.cos(6.283 * j / n2)) * math.sin(6.283 * i / n1), r * math.sin(6.283 * j / n2)) for i in range(n1) for j in range(n2)], [], [[i * n2 + j, (i + 1) % n1 * n2 + j, (i + 1) % n1 * n2 + (j + 1) % n2, i * n2 + (j + 1) % n2] for i in range(n1) for j in range(n2)]); h.materials.append(mat("#8F9296", .3, 1, .4, 30)); h.polygons.foreach_set("use_smooth", [True] * len(h.polygons))
    for s in range(17):
        z = -.004 - s * .0145; bol = 1 + .16 * (s / 16) ** 1.4; adet = 62
        for k in range(adet):
            a = 2 * math.pi * (k + .5 * (s % 2)) / adet; on = abs((a + math.pi / 2 + math.pi) % (2 * math.pi) - math.pi)   # yüz açıklığı −Y'de
            if on < .62 - .02 * s: continue
            rr = (.152 + .012 * math.sin(a * 7 + s * .12) * s / 16) * bol; q = bpy.data.objects.new("h", h); sc.collection.objects.link(q); q.matrix_world = T(rr * math.cos(a), rr * math.sin(a), z) @ Matrix.Rotation(a, 4, "Z") @ D(90, "Y") @ D(24 if s % 2 else -24, "X"); o.append(q)
    o.append(torna("ic", [(.143, .02), (.146, -.1), (.158, -.235)], mat("#241712", .95), 48, 0))
    M = T(0, 0, .47) @ D(-20, "Z") @ D(-3, "X") @ Matrix.Scale(1.9, 4)
    bpy.context.view_layer.update(); [kon(x, M) for x in o]

def at():
    import meydan_at as A
    class F:
        def __init__(s): s.o = []
        def renkli(s, V, FF, C):
            me = bpy.data.meshes.new("at"); me.from_pydata([tuple(v) for v in V], [], [list(map(int, q)) for q in FF]); a = me.color_attributes.new("renk", "FLOAT_COLOR", "POINT"); C = np.asarray(C); a.data.foreach_set("color", np.hstack([C[:, :3], np.ones((len(C), 1))]).ravel().astype(np.float32)); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
            m = bpy.data.materials.new("don"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; q = N.new("ShaderNodeAttribute"); q.attribute_name = "renk"; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = .38; b.inputs["Sheen Weight"].default_value = .25; L.new(q.outputs["Color"], b.inputs["Base Color"])
            me.materials.append(m); o = bpy.data.objects.new("at", me); sc.collection.objects.link(o); s_ = o.modifiers.new("s", "SMOOTH"); s_.factor = .5; s_.iterations = 6; z = o.modifiers.new("u", "SUBSURF"); z.levels = z.render_levels = 1; s.o.append(o)
        def boru(s, a, b, r1, r2, m, n=10, kapak=True, bas=1.0):
            a, b = Vector(a), Vector(b); d = b - a; d = d.normalized() if d.length > 1e-6 else Vector((0, 0, 1)); u = d.orthogonal().normalized(); w = d.cross(u); n = max(n, 12); V = []; prof = [(a, r1 * .5), (a + d * r1 * .4, r1), (b - d * r2 * .2, r2), (b + d * r2 * .4, r2 * .4)]
            for p, r in prof: V += [p + u * math.cos(6.283 * k / n) * r + w * math.sin(6.283 * k / n) * r * bas for k in range(n)]
            s.o.append(ag("b", V, [[j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k] for j in range(3) for k in range(n)] + [list(range(n))[::-1], [3 * n + k for k in range(n)]], mat(m[0], m[1], m[2] if len(m) > 2 else 0)))
        def kure(s, c, r, m, n=10, h=7):
            c = Vector(c); r = Vector(r if hasattr(r, "__len__") else (r, r, r)); n, h = 18, 12; s.o.append(ag("k", [c + Vector((r.x * math.sin(math.pi * j / h) * math.cos(6.283 * k / n), r.y * math.sin(math.pi * j / h) * math.sin(6.283 * k / n), r.z * math.cos(math.pi * j / h))) for j in range(h + 1) for k in range(n)], [[j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n] for j in range(h) for k in range(n)], mat(m[0], m[1], m[2] if len(m) > 2 else 0)))
        def levha(s, V, m): s.o.append(ag("l", V, [list(range(len(V)))], mat(m[0], m[1])))
    f = F(); A.at_kur(f, "dur", "doru")
    # Eyer: keçe belleme, meşin oturak, iki kaş; binicisi yok
    def sirt(x, y, z=0): return (x, y, 1.52 - 1.15 * x * x + z + .02 * math.cos(y * 9))
    n = 14; V = [sirt(-.33 + .66 * i / n, -.36 + .62 * j / n, .012 + .006 * math.sin(i * 1.3 + j)) for j in range(n + 1) for i in range(n + 1)]; Fk = [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i] for j in range(n) for i in range(n)]; f.o.append(ag("kece", V, Fk, AL, True, 1, .02))
    V = [(x * .17, y * .2 - .05, 1.565 - .3 * abs(x * .17) + .13 * abs(y) ** 3 + (.05 if y > 0 else .02) * abs(y) ** 4) for y in np.linspace(-1, 1, 11) for x in np.linspace(-1, 1, 9)]; f.o.append(ag("eyer", V, [[j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i] for j in range(10) for i in range(8)], DERI, True, 2, .035))
    for x in (-1, 1): f.o.append(yol("uzengi", [(x * .2, -.02, 1.48), (x * .3, -.02, 1.25), (x * .31, -.02, .98)], .012, DERI)); f.o.append(yol("halka", [(x * .31, -.02 + .065 * math.sin(t), .91 + .075 * math.cos(t)) for t in [6.283 * k / 10 for k in range(10)]], .011, DEMIR, True))
    bpy.context.view_layer.update(); M = Matrix.Scale(.47, 4) @ D(-122, "Z") @ T(0, -.25, 0); [kon(o, M) for o in f.o]

def esir():
    rg = random.Random(4); P = []   # yere sarılı halat, üstünde açılmış iki bilezikli zincir
    for i in range(150): a = i * .19; r = .37 - .0011 * i; P.append((r * math.cos(a) * 1.05, r * math.sin(a) * .95, .04 + .078 * int(a / 6.283) + .01 * math.sin(i * .7)))
    halat(P, .037, IP); u = P[-1]; halat([(u[0] + .02 * k * 1.6, u[1] - .05 * k, u[2] + .05 * math.sin(k * .5) - .012 * k) for k in range(12)], .036, IP)
    def bilezik(M):
        o = [yol("b", [(.15 * math.cos(t), .15 * math.sin(t), 0) for t in np.linspace(-2.5, 2.5, 22)], .03, DEMIR)]; o[0].scale = (1, 1, 1.25)
        for s in (-1, 1): t = 2.62 * s; o.append(torna("kulak", [(.0001, .03), (.034, .03), (.042, .02), (.042, -.02), (.034, -.03), (.0001, -.03)], DEMIR, 24)); o[-1].matrix_world = T(.165 * math.cos(t), .165 * math.sin(t), 0) @ D(90, "Y")
        bpy.context.view_layer.update(); [kon(x, M) for x in o]
    bilezik(T(-.19, -.14, .43) @ D(-24, "X") @ D(16, "Y") @ D(150, "Z")); bilezik(T(.27, -.24, .4) @ D(-34, "X") @ D(-12, "Y") @ D(20, "Z"))
    A, B = Vector((-.05, -.26, .4)), Vector((.13, -.25, .4)); K = [A.lerp(B, t) + Vector((0, -.17 * math.sin(math.pi * t), -.17 * math.sin(math.pi * t))) for t in np.linspace(0, 1, 9)]
    for i in range(8):
        a, b = K[i], K[i + 1]; d = (b - a).normalized(); w = d.cross(Vector((0, 0, 1))).normalized(); w = w if i % 2 else d.cross(w); c = (a + b) / 2; yol("z", [c + d * .036 * x + w * .02 * y for x, y in ((-1, 0), (-.8, .8), (0, 1), (.8, .8), (1, 0), (.8, -.8), (0, -1), (-.8, -.8))], .0085, DEMIR, True)

def kese():
    n = 72; prof = [(.0005, .012), (.14, .0), (.245, .035), (.3, .13), (.285, .25), (.215, .35), (.12, .415), (.077, .445), (.082, .475), (.13, .53), (.165, .56)]; V = []
    for j, (r, z) in enumerate(prof):
        for k in range(n): a = 2 * math.pi * k / n; b = max(0, (j - 3) / 5); q = 1 + (.085 * min(1.3, b)) * math.sin(a * 13 + .6 * math.sin(a * 3)) + .028 * math.sin(a * 3 + j) * (j > 1); V.append((r * q * math.cos(a), r * q * .92 * math.sin(a), z + (.022 * math.sin(a * 13) if j > 8 else 0)))
    ag("kese", V, [[j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k] for j in range(len(prof) - 1) for k in range(n)], mat("#5C3318", .78, 0, .55, 8, .7), True, 1, .012).matrix_world = T(-.12, .1, 0) @ D(-4, "Y") @ Matrix.Scale(1.18, 4)
    halat([(-.115 + .1 * math.cos(t), .1 + .095 * math.sin(t), .525 + .004 * math.sin(t * 2)) for t in [6.283 * k / 40 for k in range(40)]], .014, mat("#C9A24A", .7, 0, .2), True); halat([(-.05 + .02 * k, -.0 - .028 * k + .01 * math.sin(k), .52 - .0045 * k * k + .01 * k) for k in range(9)], .013, mat("#C9A24A", .7, 0, .2))
    rg = random.Random(9); G = mat("#C6C3BA", .24, 1, .45, 26, .35); m = None; dolu = []
    for i in range(36):   # dökme gümüş: yığılır, birbirine yaslanır
        for _ in range(60):
            a, r = rg.uniform(-2.5, .35), rg.random() ** .6 * .31; x, y = .16 + r * math.cos(a) * 1.05, -.16 + r * math.sin(a) * .8
            if (x + .12) ** 2 + (y - .1) ** 2 > .31 ** 2: break
        ust = max([z + .019 for u, v, z in dolu if (u - x) ** 2 + (v - y) ** 2 < .075 ** 2] or [.011]); dolu.append((x, y, ust)); R = rg.uniform(.057, .064)
        o = torna("akce", [(.0005, .006), (R * .7, .006), (R * .78, .0085), (R * .95, .0085), (R, .004), (R, -.004), (R * .95, -.0085), (.0005, -.0065)], G if i % 6 else PIRINC, 28, 0); eg = 0 if ust < .012 else 1; o.matrix_world = T(x, y, ust) @ D(rg.uniform(-1, 1) * 17 * eg, "X") @ D(rg.uniform(-1, 1) * 17 * eg, "Y") @ D(rg.uniform(0, 360), "Z")

def sancak():
    # Devrilmiş düşman sancağı: gönder yerden kalkık, al kumaş kıvrılıp toprağa serilmiş
    a, b = Vector((-.5, .2, .03)), Vector((.52, -.02, .62)); d = (b - a).normalized(); yol("gonder", [a, a.lerp(b, .5), b], .02, AHSAP); M = T(*b) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    o = torna("alem", [(.0005, .2), (.018, .15), (.034, .1), (.02, .06), (.011, .045), (.03, .025), (.034, .008), (.022, -.012), (.022, -.05)], PIRINC, 32); o.matrix_world = M
    for k in range(26): t = 6.283 * k / 26; r = .02 + .01 * (k % 3); p = M @ Vector((r * math.cos(t), r * math.sin(t), -.05)); yol("tug", [p, p + Vector((.03 * math.cos(t), .03 * math.sin(t), -.08)), p + Vector((.035 * math.cos(t) - .02, .03 * math.sin(t) - .02, -.19 - .02 * (k % 4)))], .0075, mat("#15100E", .5), False, 6, .25)
    n, k_ = 46, 30; V = []
    for j in range(k_ + 1):
        v = j / k_
        for i in range(n + 1):
            u = i / n; p = a.lerp(b, .22 + .7 * u); asil = p.z - .01; dus = .82 * v * (1 - .18 * abs(math.sin(u * 3.14 * 2)) * v); z = p.z - dus; yer = max(0, -z + .02); z = max(.012 + .02 * abs(math.sin(u * 17 + v * 6)) * min(1, yer * 6), z); kiv = .055 * math.sin(u * 15 + 1.5 * v) * (.25 + .75 * v)
            V.append((p.x + kiv * .3 - .1 * v * v, p.y - .025 - kiv - yer * .85, z))
    ag("bez", V, [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i] for j in range(k_) for i in range(n)], AL, True, 1, .006)
    kn = [V[k_ * (n + 1) + i] for i in range(0, n + 1, 2)]; yol("sacak", [(x, y - .004, z + .006) for x, y, z in kn], .011, mat("#C39A48", .6, .2, .3, 30, .5))
    for s in (0, n): yol("serit", [(V[j * (n + 1) + s][0], V[j * (n + 1) + s][1] - .006, V[j * (n + 1) + s][2] + .003) for j in range(0, k_ + 1, 2)], .009, mat("#C39A48", .6, .2, .3, 30, .5))

BAK = {"silah": (.32, 1.24), "zirh": (.66, 1.7), "at": (.5, 1.24), "esir": (.27, 1.12), "kese": (.28, 1.36), "sancak": (.36, 1.75)}   # bakılan yükseklik, kadrın boyu
def kur():
    r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = ORNEK; sc.cycles.use_denoising = True; r.film_transparent = True; r.resolution_x = r.resolution_y = PX; r.resolution_percentage = 100; r.threads_mode = "FIXED"; r.threads = 2; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .55
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; g = N.new("ShaderNodeTexGradient"); k = N.new("ShaderNodeTexCoord"); e = N.new("ShaderNodeValToRGB"); m = N.new("ShaderNodeMapping"); m.inputs["Rotation"].default_value = (0, math.radians(90), 0); L.new(k.outputs["Generated"], m.inputs[0]); L.new(m.outputs[0], g.inputs[0]); L.new(g.outputs[0], e.inputs[0]); e.color_ramp.elements[0].color = (.09, .055, .035, 1); e.color_ramp.elements[1].color = (.32, .4, .55, 1); L.new(e.outputs[0], N["Background"].inputs[0]); N["Background"].inputs[1].default_value = .7
    def alan(yer, guc, boy, renk): l = bpy.data.lights.new("l", "AREA"); l.energy = guc; l.size = boy; l.color = renk; o = bpy.data.objects.new("l", l); o.location = yer; o.rotation_euler = (Vector((0, 0, .3)) - o.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    alan((-1.7, -1.5, 1.75), 82, .7, (1, .8, .55)); alan((1.6, 1.7, 1.5), 60, .8, (.62, .76, 1)); alan((.6, -2.4, .7), 9, 1.6, (1, .9, .8))   # akşam güneşi · arkadan serin çizgi · hafif dolgu
    p = ag("yer", [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [[0, 1, 2, 3]], mat("#6B5236", .9)); p.is_shadow_catcher = True
for ad in ADLAR:
    for o in list(sc.collection.all_objects): sc.collection.objects.unlink(o)
    globals()[ad](); kur(); y, boy = BAK[ad]; c = bpy.data.cameras.new("c"); c.lens = 70; c.sensor_width = 36; o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); u = boy * 70 / 36; o.location = (.0, -u * math.cos(.36), y + u * math.sin(.36)); o.rotation_euler = (Vector((0, 0, y)) - o.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = o
    sc.render.filepath = os.path.join(CIK, ad + ".png"); bpy.ops.render.render(write_still=True); print("CIZILDI", ad)
