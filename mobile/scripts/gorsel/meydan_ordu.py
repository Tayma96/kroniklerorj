# Canlı meydanın birlik yaprağı (kendi çizimimiz: bütün figürler burada temel biçimlerden kurulur, dış varlık yok).
# blender -b --python meydan_ordu.py -- <çıktı klasörü> <bolum: bizat|dusat|bizya|dusya|diger> [örnek]
# Her bölüm iki resim (figür, yere düşen gölge) ve hücre listesi (json) verir; meydan_paket.py kırpıp tek yaprağa dizer.
import bpy, sys, math, random, json
from mathutils import Vector, Matrix, Euler
arg = sys.argv[sys.argv.index("--") + 1:]; OUT, BOLUM = arg[0], arg[1]; SPP = int(arg[2]) if len(arg) > 2 else 28
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection; CISIM, GOLGELER = bpy.data.collections.new("cisim"), bpy.data.collections.new("golge"); col.children.link(CISIM); col.children.link(GOLGELER)
PPM = 27.0; BUYUT = 1.5   # metre başına px · yaprak bunun 1,5 katı çizilir
EL = math.radians(44)     # kamera yüksekliği
GOLGE = (1.25, .2)        # alçak güneş soldan: bir metrelik boyun gölgesi sağa 1,25 m düşer
SAG, YUKARI, BAK = Vector((1, 0, 0)), Vector((0, math.sin(EL), math.cos(EL))), Vector((0, math.cos(EL), -math.sin(EL)))
KARA = bpy.data.materials.new("kara"); KARA.use_nodes = True; _n = KARA.node_tree; _e = _n.nodes.new("ShaderNodeEmission"); _e.inputs[0].default_value = (0, 0, 0, 1); _n.links.new(_e.outputs[0], _n.nodes["Material Output"].inputs[0])

def renk(h): h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
_m = {}
def mat(h, puruz=.75, metal=0.):
    k = (h, puruz, metal)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = renk(h); b.inputs["Roughness"].default_value = puruz; b.inputs["Metallic"].default_value = metal
    _m[k] = m; return m
CELIK, TUNC, TEN, DERI, AHSAP = ("#B9BDC0", .32, .85), ("#B98A3E", .38, .8), ("#B9835C", .6, 0), ("#3A2719", .8, 0), ("#6B4A2B", .8, 0)
TARAF = [  # bizim: çivit-firuze ve kum; düşman: kök boya kızılı ve koyu deri
    dict(kaftan="#2F6D7C", etek="#1D434F", salvar="#BFAA80", ortu="#CDB480", kalkan="#2B6875", gobek=TUNC, flama="#2F8696", at=["#4A2E1C", "#A07C52"]),
    dict(kaftan="#8A2F20", etek="#521B15", salvar="#4A372A", ortu="#2A1C16", kalkan="#86301F", gobek=CELIK, flama="#A83824", at=["#241A16", "#6E4A30"]),
    dict(kaftan="#8E2230", etek="#5E1720", salvar="#D9C38A", ortu="#E0B64C", kalkan="#7E1F2A", gobek=TUNC, flama="#C99A2E", at=["#CFC6B8", "#CFC6B8"]),   # oyuncunun kendisi: kır at, al kaftan, altın
]

class Fig:
    """Tek figür: parçalar yerel koordinatta (+Y ileri, +Z yukarı) kurulur, sonra hücresine taşınır."""
    def __init__(s): s.v, s.f, s.mi, s.ms, s.yum = [], [], [], [], []
    def _ekle(s, bm_v, bm_f, m):
        n = len(s.v); s.v += bm_v; mt = mat(*m)
        if mt not in s.ms: s.ms.append(mt)
        i = s.ms.index(mt)
        for f in bm_f: s.f.append([n + k for k in f]); s.mi.append(i)
    def boru(s, a, b, r1, r2, m, n=10, kapak=True, bas=1.0):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u)
        hal = [(-.0, 0)] ; V, F = [], []
        prof = [(a - d * r1 * .7, r1 * .55), (a, r1), (b, r2), (b + d * r2 * .7, r2 * .55)] if kapak else [(a, r1), (b, r2)]
        for p, r in prof:
            for k in range(n): t = 2 * math.pi * k / n; V.append(p + u * math.cos(t) * r + w * math.sin(t) * r * bas)
        for j in range(len(prof) - 1):
            for k in range(n): F.append([j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k])
        F.append(list(range(n))[::-1]); F.append([(len(prof) - 1) * n + k for k in range(n)]); s._ekle(V, F, m)
    def kure(s, c, r, m, n=10, h=7):
        c = Vector(c); r = Vector(r if hasattr(r, "__len__") else (r, r, r)); V, F = [], []
        for j in range(h + 1):
            f = math.pi * j / h
            for k in range(n): t = 2 * math.pi * k / n; V.append(c + Vector((r.x * math.sin(f) * math.cos(t), r.y * math.sin(f) * math.sin(t), r.z * math.cos(f))))
        for j in range(h):
            for k in range(n): F.append([j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n])
        s._ekle(V, F, m)
    def levha(s, noktalar, m, cift=True):
        V = [Vector(p) for p in noktalar]; s._ekle(V, [list(range(len(V)))], m)
    def disk(s, c, yon, r, m, bombe=.06, n=16):
        c, d = Vector(c), Vector(yon).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); V = [c + d * bombe]; F = []
        for rr, z in ((.55, bombe * .75), (1, 0)):
            for k in range(n): t = 2 * math.pi * k / n; V.append(c + d * z + (u * math.cos(t) + w * math.sin(t)) * r * rr)
        for k in range(n): F += [[0, 1 + k, 1 + (k + 1) % n], [1 + k, 1 + n + k, 1 + n + (k + 1) % n, 1 + (k + 1) % n]]
        s._ekle(V, F, m)
    def koy(s, cx, cy, donus=0, egim=None, kay=(0, 0, 0)):
        """(cx, cy): yapraktaki px merkezi (y aşağı); ayak noktası oraya oturur. Gölgesi aynı ağın güneşten yere izdüşümüdür."""
        M = Matrix.Rotation(donus, 4, "Z") @ Matrix.Translation(Vector(kay))
        if egim: M = M @ egim
        V = [M @ v for v in s.v]; yr = SAG * (cx / PPM) - YUKARI * (cy / PPM)
        me = bpy.data.meshes.new("f"); me.from_pydata(V, [], s.f); [me.materials.append(m) for m in s.ms]
        for p, i in zip(me.polygons, s.mi): p.material_index = i; p.use_smooth = True
        o = bpy.data.objects.new("f", me); CISIM.objects.link(o); o.location = yr
        g = bpy.data.meshes.new("g"); g.from_pydata([Vector((v.x + max(0, v.z) * GOLGE[0], v.y + max(0, v.z) * GOLGE[1], .0)) for v in V], [], s.f); g.materials.append(KARA)
        go = bpy.data.objects.new("g", g); GOLGELER.objects.link(go); go.location = yr

def insan(f, t, tur, poz, k0=Vector((0, 0, 0)), binek=False, tohum=0):
    """tur: mizrak · azap · okcu · agir (atlı) · bey  ·  poz: dur w1 w2 | i1 i2 duvar (mızrak inik) | v1 v2 (vuruş) | yay sal"""
    T = TARAF[t]; P = lambda x, y, z: k0 + Vector((x, y, z))
    kaf, etek, sal = (T["kaftan"], .85), (T["etek"], .85), (T["salvar"], .9)
    adim = 0 if binek else {"w1": 1, "w2": -1, "i1": 1, "i2": -1, "duvar": .75, "v1": -.45, "v2": 1.05}.get(poz, 0)
    one = {"v2": .24, "i1": .12, "i2": .12, "duvar": .08, "v1": -.05}.get(poz, .04 * abs(adim))
    if binek:
        for x in (-1, 1): f.boru(P(x * .16, 0, .02), P(x * .34, .16, -.26), .12, .1, sal); f.boru(P(x * .34, .16, -.26), P(x * .33, .02, -.62), .085, .07, DERI); f.boru(P(x * .33, .02, -.64), P(x * .33, .2, -.66), .06, .05, DERI)
        kal = 0.0
    else:
        for x in (-1, 1):
            a = adim * x * .32; f.boru(P(x * .11, 0, .82), P(x * .13, a * .55 + .06, .45), .12, .1, sal); f.boru(P(x * .13, a * .55 + .06, .45), P(x * .13, a - (.08 if a < 0 else 0), .1 + (.12 if a < 0 else 0)), .085, .07, DERI); f.boru(P(x * .13, a, .06 + (.06 if a < 0 else 0)), P(x * .13, a + .16, .05), .065, .05, DERI)
        kal = .82
    f.boru(P(0, .0, kal - (.34 if not binek else .02)), P(0, one * .5, kal + .16), .3 if not binek else .27, .2, etek, 12, False)
    f.boru(P(0, one * .5, kal + .12), P(0, one, kal + .56), .205, .235, kaf, 12)
    f.boru(P(0, one * .5, kal + .13), P(0, one * .5, kal + .2), .222, .222, (T["ortu"], .8), 12, False)
    om = kal + .58; f.kure(P(0, one, om), (.27, .17, .11), kaf if tur not in ("agir", "bey") else CELIK)
    if tur in ("agir", "bey"): f.boru(P(0, one * .6, kal + .2), P(0, one, kal + .5), .23, .255, ("#8D9296", .45, .8), 12)   # zırh gömleği
    bas = P(0, one + .03, kal + .84); f.kure(bas, (.125, .135, .15), TEN)
    # Tür başlığından da tanınır: mızraklı ve ağır atlı miğferli, azap keçe külahlı, okçu sarıklı
    if tur == "azap":
        kh = ("#E9DFC8", .95) if t == 0 else ("#B23A22", .95); f.boru(bas + Vector((0, 0, .03)), bas + Vector((0, 0, .1)), .17, .165, (T["ortu"], .9), 12); f.boru(bas + Vector((0, 0, .1)), bas + Vector((0, -.05, .42)), .145, .09, kh, 12); f.boru(bas + Vector((0, -.05, .42)), bas + Vector((0, -.2, .3)), .085, .05, kh, 8)
    elif tur == "okcu":
        kh = ("#EADFC6", .95) if t == 0 else ("#2A1A14", .95); f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .12)), .2, .19, kh, 12); f.kure(bas + Vector((0, 0, .13)), (.15, .15, .13), kaf)
    elif tur == "bey":
        f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .1)), .19, .18, ("#F1E6C8", .9), 12); f.boru(bas + Vector((0, 0, .1)), bas + Vector((0, 0, .36)), .15, .02, TUNC, 12, False); f.boru(bas + Vector((.02, -.02, .3)), bas + Vector((.1, -.14, .7)), .04, .01, ("#F4EFE2", .9), 6)
    elif t == 0:
        f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .1)), .165, .16, ("#E3D6B8", .9), 12); f.boru(bas + Vector((0, 0, .1)), bas + Vector((0, 0, .33)), .14, .02, CELIK, 12, False); f.boru(bas + Vector((0, 0, .3)), bas + Vector((0, 0, .42)), .018, .01, TUNC, 6)
    else:
        f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .1)), .185, .18, ("#231712", .95), 12); f.kure(bas + Vector((0, 0, .1)), (.15, .15, .17), CELIK); f.boru(bas + Vector((0, 0, .24)), bas + Vector((0, 0, .4)), .035, .012, ("#C23A22", .8), 6)
    if tur in ("mizrak", "agir", "bey"): f.boru(bas + Vector((0, -.04, -.16)), bas + Vector((0, -.02, 0)), .16, .15, ("#7C8086", .5, .6), 10, False)
    sol, sag = P(-.27, one, om), P(.27, one, om); kol = lambda a, d, e, r=.055: (f.boru(a, d, .08, .065, kaf), f.boru(d, e, .06, .05, kaf), f.kure(e, r, TEN))
    if tur == "okcu":
        yk = .34 if not binek else .12
        if poz in ("yay", "sal"):
            el = P(-.12, one + .52, om + yk); cek = P(.2, one - .04, om + yk * .2) if poz == "yay" else P(.34, one - .2, om + .02)
            kol(sol, P(-.24, one + .28, om + yk * .35), el); kol(sag, P(.42, one - .12, om + yk * .35), cek)
            d = (el - P(.2, one - .04, om + yk * .2)).normalized(); n = Vector((1, 0, 0)).cross(d).normalized(); ger = .16 if poz == "yay" else .02
            u1, u2 = el + n * .56 - d * ger, el - n * .56 - d * ger; ay = ("#A9713A", .5)
            for a, b in ((el, el + n * .3 + d * .05), (el + n * .3 + d * .05, u1), (el, el - n * .3 + d * .05), (el - n * .3 + d * .05, u2)): f.boru(a, b, .032, .025, ay, 6)
            for u in (u1, u2): f.boru(u, cek if poz == "yay" else el - d * .06, .01, .01, ("#E8DDC4", .8), 4)
            if poz == "yay": f.boru(cek, el + d * .24, .016, .016, AHSAP, 5)
        else:
            el = P(-.38, one + .16, om - .4) if not binek else P(-.36, one + .3, om - .24); kol(sol, P(-.36, one + .02, om - .22), el); kol(sag, P(.37, one + .02, om - .24), P(.33, one + .16, om - .44) if not binek else P(.16, one + .36, om - .34))
            for b in (1, -1): f.boru(el, el + Vector((-.02, .06, .32 * b)), .032, .027, ("#A9713A", .5), 6); f.boru(el + Vector((-.02, .06, .32 * b)), el + Vector((-.02, -.08, .56 * b)), .027, .016, ("#A9713A", .5), 6)
        f.boru(P(.2, one - .2, kal + .1), P(.1, one - .24, kal + .62), .075, .085, DERI, 8); [f.boru(P(.1 + dx, one - .24, kal + .6), P(.08 + dx, one - .26, kal + .8), .022, .035, ("#E9DFC6", .9), 4) for dx in (-.04, .03)]
        return
    # kalkan sol kolda: mızraklının büyük, azabın küçük
    onde = poz in ("duvar", "i1", "i2", "v1"); kk = P(-.42, one + .16, om - .26) if binek else P(-.1, one + .4, om - .16) if onde else P(-.32, one + .28, om - .22)
    f.boru(sol, kk + Vector((.02, -.12, .04)), .08, .06, kaf); yonk = Vector((-.8, .6, .28)) if binek else Vector((-.12 if onde else -.35, 1, .24)); R = .27 if binek else .37 if tur == "mizrak" else .25; un = yonk.normalized()
    f.disk(kk, yonk, R, (T["kalkan"], .6)); f.disk(kk + un * .02, yonk, R * .8, (T["ortu"], .7), .07); f.disk(kk + un * .035, yonk, R * .62, (T["kalkan"], .6), .08); f.kure(kk + un * .1, .08, T["gobek"])
    if tur in ("azap", "bey"):   # eğri kılıç
        if poz == "v1" or tur == "bey" and poz == "vur": el, d, e = P(.34, one + .02, om + .36), Vector((.1, -.5, 1)), P(.44, one - .08, om + .1)
        elif poz == "v2": el, d, e = P(.12, one + .5, om - .16), Vector((-.55, .9, -.3)), P(.36, one + .24, om - .1)
        else: el, d, e = P(.4, one + .16, om - .32), Vector((.12, .55, .7)), P(.42, one - .02, om - .2)
        kol(sag, e, el); d.normalize(); n = Vector((1, 0, 0)).cross(d).normalized(); p0 = el
        for i in range(4): p1 = el + d * (.22 * (i + 1)) - n * (.05 * (i + 1) ** 1.5 * .5); f.boru(p0, p1, .045 - i * .007, .038 - i * .008, ("#E6EAEC", .18, .9), 6, False); p0 = p1
        f.boru(el - Vector((.09, 0, 0)), el + Vector((.09, 0, 0)), .025, .025, TUNC, 6); return
    inik = poz in ("i1", "i2", "duvar", "v1", "v2", "inik", "vur"); uzun = 1.75 if binek else 1.55
    if inik:
        ger = {"v1": -.3, "v2": .34}.get(poz, 0); y = -.02 if poz != "vur" else -.3
        el = P(.32, one + .18 + ger, om - .24); kol(sag, P(.4, one - .1 + ger * .5, om - .2), el); d = Vector((-.06, 1, y if binek else -.02)).normalized(); g, u = .8, uzun
    else:
        el = P(.38, one + .12, om - .3); kol(sag, P(.4, one - .02, om - .2), el); d = Vector((.05, .1, 1)).normalized(); g, u = 1.0 if not binek else .5, uzun
    f.boru(el - d * g, el + d * u, .03, .024, AHSAP, 6); uc = el + d * u; f.boru(uc, uc + d * .3, .065, .005, ("#E6EAEC", .2, .85), 6, False)
    if binek or tohum % 3 == 0: a = uc - d * .04; yn = Vector((.1, -.4, -.05)) if not inik else Vector((.08, -.42, -.12)); f.levha([a, a - d * .22, a - d * .2 + yn, a - d * .02 + yn * 1.1], (T["flama"], .8))

def at(f, t, poz, zirh=False, don=None):
    T = TARAF[t]; dr = (don or T["at"][0 if zirh else 1], .7); koyu = ("#1B120D", .85); y0 = 0; z = 1.18
    # dörtnal evreleri: [ön sol, ön sağ, arka sol, arka sağ] ayak ucu ileri/geri ve yükseklik
    ev = {"dur": ([.05, -.02, .02, -.06], [0, 0, 0, 0], 0, 0), "g1": ([.62, .42, -.55, -.7], [.3, .22, .22, .12], .1, -.03), "g2": ([.28, .5, -.1, -.34], [.02, .12, .22, .3], .02, .05),
          "g3": ([-.32, -.12, .36, .2], [.34, .24, .02, .06], .06, .1), "g4": ([.02, .3, .16, -.12], [.4, .4, .05, .0], .12, .04), "c1": ([.62, .42, -.55, -.7], [.3, .22, .22, .12], .1, -.03), "c2": ([-.32, -.12, .36, .2], [.34, .24, .02, .06], .06, .1), "vur": ([.4, .62, -.12, -.2], [.62, .5, 0, 0], .1, .22)}[poz]
    ay, yk, sic, sah = ev; kal, om = Vector((0, -.62, z + sic - sah * .5)), Vector((0, .5, z + sic + sah))
    f.boru(kal, om, .33, .3, dr, 14, True, .92); f.kure(kal + Vector((0, -.05, .02)), (.32, .34, .33), dr); f.kure(om + Vector((0, .04, 0)), (.29, .32, .34), dr)
    by = om + Vector((0, .5, .62 - (.14 if poz in ("g1", "g2", "c1") else 0))); f.boru(om + Vector((0, .16, .1)), by, .21, .13, dr, 10, True, .8)
    bu = by + Vector((0, .42, -.26 + (.06 if poz in ("g1", "c1") else 0))); f.boru(by + Vector((0, .02, .02)), bu, .135, .085, dr, 10); f.kure(bu, .085, koyu, 8, 5)
    for x in (-1, 1): f.boru(by + Vector((x * .07, -.02, .1)), by + Vector((x * .08, -.03, .25)), .035, .008, dr, 6, False)
    for i in range(6): a = om + Vector((0, .1, .2)); q = a.lerp(by + Vector((0, -.06, .14)), i / 5); f.kure(q + Vector((0, -.06, .03)), (.045, .1, .11), koyu, 6, 4)
    f.boru(kal + Vector((0, -.3, .12)), kal + Vector((.05, -.62 - sic, -.08 + sic)), .07, .09, koyu, 7); f.boru(kal + Vector((.05, -.62 - sic, -.08 + sic)), kal + Vector((.1, -.78 - sic * 2, -.5 + sic * 2)), .085, .02, koyu, 7)
    for i, (x, bag) in enumerate(((-.16, om), (.16, om), (-.17, kal), (.17, kal))):
        on = i < 2; k = Vector((x, bag.y + (.06 if on else -.08), bag.z - .12)); uc = Vector((x, bag.y + ay[i], .06 + yk[i])); diz = (k + uc) / 2 + Vector((0, (.1 if on else -.12) + (0.06 if yk[i] > .1 else 0) * (1 if on else -1), .02))
        f.boru(k, diz, .13, .075, dr, 8); f.boru(diz, uc + Vector((0, 0, .06)), .065, .05, dr, 8); f.boru(uc + Vector((0, 0, .05)), uc, .06, .075, koyu, 8)
    # eyer örtüsü ve göğüslük
    f.boru((kal + om) / 2 + Vector((0, -.34, .015)), (kal + om) / 2 + Vector((0, .26, .015)), .352, .34, (T["etek"], .9), 14, False, .95); f.boru((kal + om) / 2 + Vector((0, -.36, .016)), (kal + om) / 2 + Vector((0, -.31, .016)), .36, .36, (T["ortu"], .8), 14, False, .95)
    f.boru(om + Vector((0, .2, -.02)), om + Vector((0, .25, -.02)), .3, .29, T["gobek"] if t == 0 else ("#7A1F14", .8), 12, False)
    if zirh:   # ağır atın çulu: sırttan dize iner, eteği şeritli
        ren = (T["etek"], .9) if t < 2 else ("#7E1F2A", .8); N, M_ = 7, 9
        for ust, alt, rk in ((0, .8, ren), (.8, 1, (T["ortu"], .8))):
            V, F = [], []
            for a in range(N):
                u = a / (N - 1); p = (kal + Vector((0, -.36, 0))).lerp(om + Vector((0, .36, 0)), u); en = .37 + .05 * math.sin(u * math.pi) + (.03 if ust else 0); tepe = p.z + .335
                for b in range(-M_, M_ + 1):
                    k = b / M_; q = ust + (alt - ust) * abs(k); sg = 1 if k >= 0 else -1; ya = min(1, q / .32); x = sg * en * math.sin(ya * math.pi / 2); zz = tepe - .37 * (1 - math.cos(ya * math.pi / 2)) - max(0, q - .32) * .72; V.append(Vector((x * (1 + .1 * max(0, q - .32) * math.sin(u * 19 + (0 if ust == 0 else 1))), p.y, max(.42, zz))))
            K = 2 * M_ + 1
            for a in range(N - 1):
                for b in range(K - 1):
                    if ust and b == M_ - 1 or ust and b == M_: continue
                    F.append([a * K + b, a * K + b + 1, (a + 1) * K + b + 1, (a + 1) * K + b])
            f._ekle(V, F, rk)
        f.boru(om + Vector((0, .14, .1)), by + Vector((0, -.06, .02)), .27, .175, ren, 12, False); f.boru(by + Vector((0, .1, .02)), by + Vector((0, .3, -.12)), .15, .12, CELIK, 8)
    return (kal + om) / 2 + Vector((0, 0, .36))

Y8 = [0, -45, -90, -135, 180, 135, 90, 45]     # yukarıdan saat yönünde sekiz yön
def atli(t, tur, poz):
    f = Fig(); e = at(f, t, "dur" if poz == "yay0" else "g1" if poz == "yay1" else poz, tur != "okcu"); insan(f, t, tur, {"yay0": "yay", "yay1": "yay", "vur": "vur", "c1": "inik", "c2": "inik"}.get(poz, "dur"), e, True); return f
def yaya(t, tur, poz): f = Fig(); insan(f, t, tur, poz, tohum=1); return f
YAYA = {"mizrak": ("dur", "w1", "w2", "i1", "i2", "duvar", "v1", "v2"), "azap": ("dur", "w1", "w2", "v1", "v2"), "okcu": ("dur", "w1", "w2", "yay", "sal")}
ATLI = {"agir": ("dur", "g1", "g2", "g3", "g4", "c1", "c2", "vur"), "okcu": ("dur", "g1", "g2", "g3", "g4", "yay0", "yay1")}
IS = []   # (ad, kurucu, dönüş, eğim, kayma)
if BOLUM[3:] in ("at", "ya"):
    t = 0 if BOLUM.startswith("biz") else 1; H = 176 if BOLUM.endswith("at") else 140; KOL = 16
    for tur, pozlar in (ATLI if BOLUM.endswith("at") else YAYA).items():
        for poz in pozlar:
            for k, d in enumerate(Y8): IS.append((f"{t}.{'at' if BOLUM.endswith('at') else 'ya'}.{tur}.{poz}.{k}", (lambda t=t, tur=tur, poz=poz: (atli if BOLUM.endswith("at") else yaya)(t, tur, poz)), math.radians(d), None, (0, 0, 0)))
else:
    H = 176; KOL = 10
    for poz in ("dur", "g1", "g3", "vur"):
        for k, d in enumerate(Y8): IS.append((f"2.at.bey.{poz}.{k}", (lambda poz=poz: atli(2, "bey", poz)), math.radians(d), None, (0, 0, 0)))
    yat = Matrix.Rotation(math.radians(-86), 4, "X"); yan = Matrix.Rotation(math.radians(82), 4, "Y")
    for t in (0, 1):
        for i, (tur, d) in enumerate((("mizrak", 50), ("azap", 210), ("okcu", 130))): IS.append((f"yer.{t}.{i}", (lambda t=t, tur=tur: yaya(t, tur, "w1")), math.radians(d), yat, (0, -.8, .16)))
        def olu(t=t): f = Fig(); at(f, t, "g3", t == 1); return f
        IS.append((f"yer.{t}.3", olu, math.radians(-60), yan, (-.9, 0, .3)))
    # Doğa: ayakta duran her şey askerlerle birlikte sıralanır, önüne arkasına geçilir
    def yaprak(f, c, r, renkler, rg, n):
        c = Vector(c); f.kure(c, (r * .72, r * .72, r * .55), (renkler[2], .95), 9, 6)
        for _ in range(n * 9):
            u = Vector((rg.gauss(0, 1), rg.gauss(0, 1), rg.gauss(0, 1))).normalized(); p = c + Vector((u.x, u.y, u.z * .76)) * r * rg.uniform(.7, 1.08); a = (u + Vector((rg.gauss(0, .5), rg.gauss(0, .5), rg.gauss(0, .5) + .3))).normalized(); e = a.orthogonal().normalized(); g = a.cross(e); q = r * rg.uniform(.09, .19)
            f.levha([p - e * q, p - g * q * .6, p + e * q, p + g * q * .6], (rg.choice(renkler), .9))
    PAL = {"yaz": ("#6F6A2E", "#8A7A34", "#5B5A28", "#9A8238"), "bahar": ("#4F6A2C", "#64803A", "#3F5826", "#7C9446"), "kis": ("#D6DCE2", "#EEF1F4", "#B9C2CB", "#7D8288")}
    def agac(m, i):
        f = Fig(); rg = random.Random(i * 7 + 3); h = 2.6 + i * .5; f.boru((0, 0, 0), (.1, .05, h * .6), .2, .13, ("#4A3524", .9), 8); f.boru((.1, .05, h * .6), (-.3, 0, h * .95), .11, .06, ("#4A3524", .9), 6); f.boru((.1, .05, h * .55), (.5, .1, h * .9), .1, .05, ("#4A3524", .9), 6)
        for c, r in (((0, 0, h + .5), 1.15), ((-.75, .1, h), .85), ((.8, 0, h + .05), .9)): yaprak(f, c, r, PAL[m], rg, 46 if m != "kis" or i else 30)
        return f
    def servi(m, i):
        f = Fig(); rg = random.Random(i + 40); f.boru((0, 0, 0), (0, 0, .7), .12, .1, ("#4A3524", .9), 7)
        for k in range(150): z = .5 + 4.1 * rg.random(); r = .62 * math.sin(min(1, (z - .3) / 1.4) * 1.57) * (1 - ((z - .5) / 4.3) ** 2) + .05; a = rg.random() * 6.28; q = .2 + .08 * rg.random(); f.kure((math.cos(a) * r * .8, math.sin(a) * r * .8, z), (q * .7, q * .7, q * 1.7), (rg.choice(("#2E3F22", "#3A4E2A", "#26351D") if m != "kis" else ("#5D6E5E", "#C9D2D8", "#E7ECEF")), .95), 6, 5)
        return f
    def cali(m, i): f = Fig(); rg = random.Random(i + 11); [yaprak(f, (rg.uniform(-.6, .6), rg.uniform(-.3, .3), .32), .5, PAL[m], rg, 20) for _ in range(2 + i)]; return f
    def kaya(m, i):
        f = Fig(); rg = random.Random(i + 5)
        for k in range(2 + i):
            c = Vector((rg.uniform(-.6, .6), rg.uniform(-.3, .3), .15)); r = rg.uniform(.35, .75); n0 = len(f.v); f.kure(c, (r, r * .75, r * .62), (rg.choice(("#8C857A", "#756E64", "#9C9484")), .9), 7, 5)
            for q in range(n0, len(f.v)): v = f.v[q]; f.v[q] = c + (v - c) * (1 + .3 * math.sin(v.x * 9 + v.z * 7 + i)); f.v[q].z = max(0, f.v[q].z)
            if m == "kis": f.kure(c + Vector((0, 0, r * .42)), (r * .75, r * .55, r * .3), ("#EEF1F4", .9), 8, 5)
        return f
    def ot(m, i):
        f = Fig(); rg = random.Random(i + 21); R = {"yaz": ("#B79A50", "#9C8240", "#C9AE66"), "bahar": ("#7E9446", "#5F7A34", "#97A857"), "kis": ("#B6A583", "#D9DEE2", "#8D8167")}[m]
        for k in range(26 + 8 * i): a = rg.random() * 6.28; b = rg.random() ** .6 * .42; h = rg.uniform(.35, .85); x, y = math.cos(a) * b, math.sin(a) * b * .7; f.boru((x, y, 0), (x * 1.9 + rg.uniform(-.1, .1), y * 1.6, h), .035, .008, (rg.choice(R), .95), 4, False)
        return f
    for m in ("bahar", "yaz", "kis"):
        for ad, fn, n in (("agac", agac, 2), ("servi", servi, 1), ("cali", cali, 2), ("kaya", kaya, 2), ("ot", ot, 3)):
            for i in range(n): IS.append((f"doga.{m}.{ad}.{i}", (lambda fn=fn, m=m, i=i: fn(m, i)), 0, None, (0, 0, 0)))
if BOLUM == "cadir":   # ordugâh: dilimli bezden yuvarlak çadır ve iki direkli otağ
    IS = []; H = 250; KOL = 4
    def cadir(t, o):   # o: 0 yuvarlak · 1 otağ · 2 yana dönük, dar · 3 öbür yana dönük, yayvan
        otag = o == 1; dn = (.15, 0, .85, -.7)[o]; rz = lambda x, u, v, z: (x + u * math.cos(dn) + v * math.sin(dn), v * math.cos(dn) - u * math.sin(dn), z)   # flama çadırla dönmez, rüzgâra bakar
        f = Fig(); ana = ("#246C7E" if t == 0 else "#8E2E1E", .85); koyu = ("#1D5767" if t == 0 else "#742317", .85); ak = ("#D8C8A6", .9); ham = ("#C7B48E", .9); sirma = ("#D9A441", .5, .3); N = 28 if otag else 16
        rx, ry, tepe, yk = (2.35, 1.45, 3.15, 1.25) if otag else ((1.3, 1.3, 2.75, 1.0), 0, (1.16, 1.16, 2.95, 1.08), (1.55, 1.4, 2.45, .92))[o]; m = 1.15 if otag else 0
        def yer(a, r, z): return Vector((math.cos(a) * rx * r, math.sin(a) * ry * r, z))
        def dam(a, u): # saçaktan tepeye içbükey inen örtü
            e = yer(a, 1.14, yk); px = max(-m, min(m, e.x * 1.1)); q = 1 - u; tz = tepe - (.42 * (1 - (px / m) ** 2) if m else 0); return Vector((px + (e.x - px) * q, e.y * q, yk + (tz - yk) * (1 - q ** .6)))
        for k in range(N):
            a, b = 2 * math.pi * k / N, 2 * math.pi * (k + 1) / N; o = (a + b) / 2; r = ana if k % 2 else koyu; on = math.sin(o) < -.93
            f.levha([yer(a, 1.02, 0), yer(b, 1.02, 0), yer(b, .97, yk), yer(a, .97, yk)], ("#1E1510", .95) if on else (ak if k % 2 else ham))
            U = (0, .1, .16, .3, .5, .7, .86, 1)
            for q in range(7): f.levha([dam(a, U[q]), dam(b, U[q]), dam(b, U[q + 1]), dam(a, U[q + 1])], ak if q == 1 else r)   # saçak üstünde açık kuşak
            f.levha([dam(a, 0), dam(b, 0), yer(b, 1.13, yk - .16), yer(o, 1.14, yk - .32), yer(a, 1.13, yk - .16)], sirma)   # dilimli saçak
            if k % (4 if otag else 4) == 1: f.boru(dam(o, 0), yer(o, 1.62, 0), .018, .018, ("#B9A27C", .9), 4, False)
        for x in ((-m, m) if otag else (0,)):
            f.boru((x, 0, tepe - .15), (x, 0, tepe + .75), .04, .03, AHSAP, 6); f.kure((x, 0, tepe + .1), .12, sirma, 9, 6); f.kure((x, 0, tepe + .78), .07, sirma, 8, 5)
            f.levha([(x, 0, tepe + .72), (x, 0, tepe + .38), rz(x, .75, -.12, tepe + .5), rz(x, .52, -.1, tepe + .58), rz(x, .78, -.14, tepe + .74)], ana)
        if otag: # öne açılan gölgelik ve iki mızrak direği
            f.levha([(-.8, -ry * 1.05, yk + .12), (.8, -ry * 1.05, yk + .12), (.95, -ry - 1.15, yk - .1), (-.95, -ry - 1.15, yk - .1)], ana); f.levha([(-.95, -ry - 1.15, yk - .1), (.95, -ry - 1.15, yk - .1), (.95, -ry - 1.17, yk - .28), (-.95, -ry - 1.17, yk - .28)], sirma)
            for x in (-.92, .92): f.boru((x, -ry - 1.13, 0), (x, -ry - 1.13, yk + .1), .035, .035, AHSAP, 6)
        return f
    for t in (0, 1):
        for o in range(4): IS.append((f"cadir.{t}.{o}", (lambda t=t, o=o: cadir(t, o)), (.15, 0, .85, -.7)[o], None, (0, 0, 0)))
if BOLUM == "bosat":   # süvarisini yitiren at: eyeri üstünde, dizgini boş
    IS = []; H = 176; KOL = 4
    def bos(p): f = Fig(); at(f, 1, p, False, "#5A3B25"); return f
    for p in ("g1", "g3"):
        for d in (-90, 90): IS.append((f"bosat.{p}.{'sag' if d < 0 else 'sol'}", (lambda p=p: bos(p)), math.radians(d), None, (0, 0, 0)))
SAT = -(-len(IS) // KOL); hucre = []
for n, (ad, kur, d, eg, kay) in enumerate(IS):
    cx, cy = (n % KOL + .33) * H, (n // KOL + (.72 if BOLUM[3:] in ("at", "ya") else .8)) * H; kur().koy(cx, cy, d, eg, kay); hucre.append([ad, n % KOL * H, n // KOL * H, H, H, cx, cy])
W, HH = KOL * H, SAT * H; json.dump({"olcek": BUYUT, "hucre": hucre}, open(f"{OUT}/{BOLUM}.json", "w"))
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = max(W, HH) / PPM; cam.clip_end = 400; co = bpy.data.objects.new("c", cam); col.objects.link(co); sc.camera = co
co.rotation_euler = Euler((math.pi / 2 - EL, 0, 0)); co.location = SAG * (W / 2 / PPM) - YUKARI * (HH / 2 / PPM) - BAK * 100
def gunes(rot, guc, rk, aci=4): l = bpy.data.lights.new("s", "SUN"); l.energy = guc; l.color = rk; l.angle = math.radians(aci); o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(a) for a in rot]; col.objects.link(o)
gunes((52, 0, -66), 6.2, (1, .8, .55)); gunes((60, 0, 150), 2.2, (1, .74, .5), 12); gunes((40, 0, 30), .9, (.6, .74, 1), 30)   # alçak ana güneş · arkadan kenar ışığı · gök dolgusu
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.52, .56, .68, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7; sc.world = w
sc.render.engine = "CYCLES"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = int(W * BUYUT), int(HH * BUYUT); sc.render.threads_mode = "FIXED"; sc.render.threads = 4
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Base Contrast"; sc.view_settings.exposure = .05; sc.render.image_settings.color_mode = "RGBA"
GOLGELER.hide_render = True; sc.render.filepath = f"{OUT}/{BOLUM}.png"; bpy.ops.render.render(write_still=True)
GOLGELER.hide_render, CISIM.hide_render = False, True; sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.filepath = f"{OUT}/{BOLUM}-golge.png"; bpy.ops.render.render(write_still=True)
print("YAPRAK", BOLUM, W, HH, len(IS))
