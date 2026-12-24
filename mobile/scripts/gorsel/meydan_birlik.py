# Meydan muharebesi birlik yaprağı (kendi çizimimiz: bütün figürler burada temel biçimlerden kurulur, dış varlık yok).
# blender -b --python meydan_birlik.py -- <çıktı.png> [örnek]  → 2× boy, saydam; meydan_yaprak.py küçültüp paketler.
# Düzen (hücre 96 px, 2× = 192): sütunlar yön/kare, satırlar tür/taraf; tablo lib/meydan-sahne.ts ile aynıdır.
import bpy, sys, math, random
from mathutils import Vector, Matrix, Euler
arg = sys.argv[sys.argv.index("--") + 1:]; OUT = arg[0]; SPP = int(arg[1]) if len(arg) > 1 else 40
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection
AT, YA = 96, 80           # atlı ve yaya hücresi (px)
PPM = 27.0                # metre başına px
EL = math.radians(44)     # kamera yüksekliği
SAG, YUKARI, BAK = Vector((1, 0, 0)), Vector((0, math.sin(EL), math.cos(EL))), Vector((0, math.cos(EL), -math.sin(EL)))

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
    dict(kaftan="#2A5C69", etek="#1D434F", salvar="#BFAA80", ortu="#CDB480", kalkan="#2B6875", gobek=TUNC, flama="#2F8696", at=["#5A3A22", "#8A6A48", "#3B2A1E"]),
    dict(kaftan="#74291E", etek="#521B15", salvar="#4A372A", ortu="#2A1C16", kalkan="#86301F", gobek=CELIK, flama="#A83824", at=["#2A1E18", "#46301F", "#6B4C33"]),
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
        """(cx, cy): yapraktaki px merkezi (y aşağı). Figürün ayak noktası hücre merkezinin altına oturur."""
        me = bpy.data.meshes.new("f"); M = Matrix.Rotation(donus, 4, "Z") @ Matrix.Translation(Vector(kay))
        if egim: M = M @ egim
        me.from_pydata([M @ v for v in s.v], [], s.f); [me.materials.append(m) for m in s.ms]
        for p, i in zip(me.polygons, s.mi): p.material_index = i; p.use_smooth = True
        o = bpy.data.objects.new("f", me); col.objects.link(o)
        o.location = SAG * (cx / PPM) - YUKARI * (cy / PPM); return o

def insan(f, t, tur, poz, k0=Vector((0, 0, 0)), binek=False, tohum=0):
    T = TARAF[t]; rg = random.Random(tohum); P = lambda x, y, z: k0 + Vector((x, y, z))
    kaf, etek, sal = (T["kaftan"], .85), (T["etek"], .85), (T["salvar"], .9)
    adim = {"dur": 0, "w1": 1, "w2": -1, "vur": .7, "ger": .3}[poz] if not binek else 0
    one = .12 if poz == "vur" else 0.03 * abs(adim)
    if binek:
        for x in (-1, 1): f.boru(P(x * .16, 0, .02), P(x * .34, .16, -.26), .12, .1, sal); f.boru(P(x * .34, .16, -.26), P(x * .33, .02, -.62), .085, .07, DERI); f.boru(P(x * .33, .02, -.64), P(x * .33, .2, -.66), .06, .05, DERI)
        kal = 0.0
    else:
        for x in (-1, 1):
            a = adim * x * .26; f.boru(P(x * .11, 0, .82), P(x * .13, a * .55 + .04, .45), .12, .1, sal); f.boru(P(x * .13, a * .55 + .04, .45), P(x * .13, a - (.05 if a < 0 else 0), .1 + (.08 if a < 0 else 0)), .085, .07, DERI); f.boru(P(x * .13, a, .06), P(x * .13, a + .16, .05), .065, .05, DERI)
        kal = .82
    # kaftan: etek konisi, gövde, kuşak, göğüs
    f.boru(P(0, .0, kal - (.34 if not binek else .02)), P(0, one * .5, kal + .16), .3 if not binek else .27, .2, etek, 12, False)
    f.boru(P(0, one * .5, kal + .12), P(0, one, kal + .56), .205, .235, kaf, 12)
    f.boru(P(0, one * .5, kal + .13), P(0, one * .5, kal + .2), .222, .222, (T["ortu"], .8), 12, False)
    om = kal + .58
    f.kure(P(0, one, om), (.27, .17, .11), kaf)
    bas = P(0, one + .03, kal + .84); f.kure(bas, (.125, .135, .15), TEN)
    if t == 0:   # sivri tepeli miğfer, altından sarık bezi
        f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .1)), .165, .16, ("#E3D6B8", .9), 12); f.boru(bas + Vector((0, 0, .1)), bas + Vector((0, 0, .33)), .14, .02, CELIK, 12, False); f.boru(bas + Vector((0, 0, .3)), bas + Vector((0, 0, .42)), .018, .01, TUNC, 6)
    else:        # kürk kenarlı börk ve demir tepelik
        f.boru(bas + Vector((0, 0, .02)), bas + Vector((0, 0, .1)), .185, .18, ("#231712", .95), 12); f.kure(bas + Vector((0, 0, .1)), (.15, .15, .17), CELIK); f.boru(bas + Vector((0, 0, .24)), bas + Vector((0, 0, .36)), .03, .012, ("#7A1F14", .8), 6)
    f.boru(bas + Vector((0, -.04, -.16)), bas + Vector((0, -.02, 0)), .16, .15, ("#7C8086", .5, .6), 10, False)
    sol, sag = P(-.27, one, om), P(.27, one, om)
    if tur == "okcu":
        yay = poz == "vur"
        if yay:   # yay havada, ok yüksek açıyla gerili
            el = P(-.12, one + .52, om + .34); cek = P(.2, one - .04, om + .06)
            f.boru(sol, P(-.24, one + .28, om + .12), .075, .065, kaf); f.boru(P(-.24, one + .28, om + .12), el, .06, .05, kaf); f.kure(el, .055, TEN)
            f.boru(sag, P(.42, one - .12, om + .12), .075, .065, kaf); f.boru(P(.42, one - .12, om + .12), cek, .06, .05, kaf); f.kure(cek, .055, TEN)
            d = (el - cek).normalized(); n = Vector((1, 0, 0)).cross(d).normalized()
            u1, u2 = el + n * .5 - d * .16, el - n * .5 - d * .16
            for a, b in ((el, el + n * .28 + d * .05), (el + n * .28 + d * .05, u1), (el, el - n * .28 + d * .05), (el - n * .28 + d * .05, u2)): f.boru(a, b, .026, .02, ("#8C5A2C", .5), 6)
            for u in (u1, u2): f.boru(u, cek, .008, .008, ("#E8DDC4", .8), 4)
            f.boru(cek, el + d * .22, .013, .013, AHSAP, 5)
        else:
            el = P(-.38, one + .16, om - .4); f.boru(sol, P(-.36, one + .02, om - .22), .075, .065, kaf); f.boru(P(-.36, one + .02, om - .22), el, .06, .05, kaf)
            f.boru(sag, P(.37, one + .02, om - .24), .075, .065, kaf); f.boru(P(.37, one + .02, om - .24), P(.33, one + .16, om - .44), .06, .05, kaf)
            for a, b in ((0, 1), (0, -1)): f.boru(el, el + Vector((-.02, .06, .3 * b)), .026, .022, ("#8C5A2C", .5), 6); f.boru(el + Vector((-.02, .06, .3 * b)), el + Vector((-.02, -.08, .5 * b)), .022, .014, ("#8C5A2C", .5), 6)
        f.boru(P(.2, one - .2, kal + .1), P(.1, one - .24, kal + .62), .075, .085, DERI, 8); [f.boru(P(.1 + dx, one - .24, kal + .6), P(.08 + dx, one - .26, kal + .78), .02, .03, ("#E9DFC6", .9), 4) for dx in (-.04, .03)]
        return
    # kalkan sol kolda, mızrak ya da kılıç sağda
    kk = P(-.3, one + .3, om - .22) if not binek else P(-.42, one + .16, om - .26)
    if poz == "ger" and not binek: kk = P(-.06, one + .36, om - .1)
    f.boru(sol, kk + Vector((.02, -.12, .04)), .08, .06, kaf)
    yonk = Vector((-.25 if not binek else -.8, 1 if not binek else .6, .28)); R = .33 if not binek else .27
    f.disk(kk, yonk, R, (T["kalkan"], .6)); f.disk(kk + yonk.normalized() * .02, yonk, R * .74, (T["ortu"], .7), .07); f.disk(kk + yonk.normalized() * .035, yonk, R * .6, (T["kalkan"], .6), .08); f.kure(kk + yonk.normalized() * .1, .075, T["gobek"])
    if poz == "vur":
        el = P(.3, one + .4, om - .02) if not binek else P(.34, one + .34, om + .02); f.boru(sag, P(.38, one + .12, om - .12), .08, .065, kaf); f.boru(P(.38, one + .12, om - .12), el, .06, .05, kaf); f.kure(el, .055, TEN)
        d = Vector((-.04, 1, -.16 if not binek else -.34)).normalized(); g, u = (.75, .8) if not binek else (.9, 1.15)
    else:
        el = P(.38, one + .12, om - .3); f.boru(sag, P(.4, one - .02, om - .2), .08, .065, kaf); f.boru(P(.4, one - .02, om - .2), el, .06, .05, kaf); f.kure(el, .055, TEN)
        d = Vector((.06, .12 if poz != "ger" else .75, 1)).normalized(); g, u = .95 if not binek else .5, 1.35
    f.boru(el - d * g, el + d * u, .024, .02, AHSAP, 6); uc = el + d * u; f.boru(uc, uc + d * .24, .05, .005, CELIK, 6, False)
    if poz != "vur" and (tohum % 2 == 0 or binek):   # küçük flama
        a = uc - d * .02; f.levha([a, a - d * .24, a - d * .2 + Vector((.32, -.12, -.02)), a - d * .02 + Vector((.36, -.14, 0))], (T["flama"], .8))

def at(f, t, poz, tohum=0):
    T = TARAF[t]; dr = (T["at"][tohum % 3], .7); koyu = ("#1B120D", .85); y0 = 0; z = 1.18
    # dörtnal evreleri: [ön sol, ön sağ, arka sol, arka sağ] ayak ucu ileri/geri ve yükseklik
    ev = {"dur": ([.05, -.02, .02, -.06], [0, 0, 0, 0], 0, 0), "g1": ([.62, .42, -.55, -.7], [.3, .22, .22, .12], .1, -.03), "g2": ([.28, .5, -.1, -.34], [.02, .12, .22, .3], .02, .05),
          "g3": ([-.32, -.12, .36, .2], [.34, .24, .02, .06], .06, .1), "g4": ([.02, .3, .16, -.12], [.4, .4, .05, .0], .12, .04), "vur": ([.4, .62, -.12, -.2], [.62, .5, 0, 0], .1, .22)}[poz]
    ay, yk, sic, sah = ev; kal, om = Vector((0, -.62, z + sic - sah * .5)), Vector((0, .5, z + sic + sah))
    f.boru(kal, om, .33, .3, dr, 14, True, .92); f.kure(kal + Vector((0, -.05, .02)), (.32, .34, .33), dr); f.kure(om + Vector((0, .04, 0)), (.29, .32, .34), dr)
    by = om + Vector((0, .5, .62 - (.14 if poz in ("g1", "g2") else 0))); f.boru(om + Vector((0, .16, .1)), by, .21, .13, dr, 10, True, .8)
    bu = by + Vector((0, .42, -.26 + (.06 if poz in ("g1",) else 0))); f.boru(by + Vector((0, .02, .02)), bu, .135, .085, dr, 10); f.kure(bu, .085, koyu, 8, 5)
    for x in (-1, 1): f.boru(by + Vector((x * .07, -.02, .1)), by + Vector((x * .08, -.03, .25)), .035, .008, dr, 6, False)
    for i in range(6): a = om + Vector((0, .1, .2)); q = a.lerp(by + Vector((0, -.06, .14)), i / 5); f.kure(q + Vector((0, -.06, .03)), (.045, .1, .11), koyu, 6, 4)
    f.boru(kal + Vector((0, -.3, .12)), kal + Vector((.05, -.62 - sic, -.08 + sic)), .07, .09, koyu, 7); f.boru(kal + Vector((.05, -.62 - sic, -.08 + sic)), kal + Vector((.1, -.78 - sic * 2, -.5 + sic * 2)), .085, .02, koyu, 7)
    for i, (x, bag) in enumerate(((-.16, om), (.16, om), (-.17, kal), (.17, kal))):
        on = i < 2; k = Vector((x, bag.y + (.06 if on else -.08), bag.z - .12)); uc = Vector((x, bag.y + ay[i], .06 + yk[i])); diz = (k + uc) / 2 + Vector((0, (.1 if on else -.12) + (0.06 if yk[i] > .1 else 0) * (1 if on else -1), .02))
        f.boru(k, diz, .13, .075, dr, 8); f.boru(diz, uc + Vector((0, 0, .06)), .065, .05, dr, 8); f.boru(uc + Vector((0, 0, .05)), uc, .06, .075, koyu, 8)
    # eyer örtüsü ve göğüslük
    f.boru((kal + om) / 2 + Vector((0, -.34, .015)), (kal + om) / 2 + Vector((0, .26, .015)), .352, .34, (T["etek"], .9), 14, False, .95); f.boru((kal + om) / 2 + Vector((0, -.36, .016)), (kal + om) / 2 + Vector((0, -.31, .016)), .36, .36, (T["ortu"], .8), 14, False, .95)
    f.boru(om + Vector((0, .2, -.02)), om + Vector((0, .25, -.02)), .3, .29, T["gobek"] if t == 0 else ("#7A1F14", .8), 12, False)
    return (kal + om) / 2 + Vector((0, 0, .36))

def suvari(t, poz, tohum):
    f = Fig(); e = at(f, t, poz, tohum); insan(f, t, "mizrak", "vur" if poz == "vur" else "dur", e, True, tohum * 2); return f

def sancak(t, kare, altin=False):
    f = Fig(); T = TARAF[t]; h = 4.0
    f.boru((0, 0, 0), (0, 0, h), .045, .035, AHSAP, 8); f.kure((0, 0, h + .1), .1, TUNC); f.boru((0, 0, h + .16), (0, 0, h + .42), .05, .004, TUNC, 8, False)
    for k in range(5): a = 2 * math.pi * k / 5; f.boru((0, 0, h - .02), (math.cos(a) * .13, math.sin(a) * .13, h - .55), .035, .012, ("#2A1A10" if t == 0 else "#120B08", .95), 5)
    n, m_ = 12, 5; W, H = 1.75, 1.2; V = []
    for j in range(m_ + 1):
        for i in range(n + 1):
            u, v = i / n, j / m_; dal = math.sin(u * 5.2 - kare * math.pi / 2) * .2 * u; V.append(Vector((.05 + u * W, dal, h - .2 - v * H - u * u * .22 + math.sin(u * 4 - kare * math.pi / 2) * .05 * u)))
    kenar = ("#D9A93F", .5) if altin else (T["ortu"], .8); ic = (T["flama"], .7); F1, F2 = [], []
    for j in range(m_):
        for i in range(n): (F1 if j in (0, m_ - 1) or i >= n - 1 or i == 0 else F2).append([j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i])
    f._ekle(V, F1, kenar); f._ekle(V, F2, ic)
    # ortada sekiz köşeli yıldız (dönem süsü; gerçek bir devletin sancağı değildir)
    def yuzey(u, v): dal = math.sin(u * 5.2 - kare * math.pi / 2) * .2 * u; return Vector((.05 + u * W, dal - .02, h - .2 - v * H - u * u * .22 + math.sin(u * 4 - kare * math.pi / 2) * .05 * u))
    N = [];
    for k in range(16): r = .3 if k % 2 == 0 else .17; a = math.pi * k / 8; N.append(yuzey(.48 + math.cos(a) * r / W, .5 + math.sin(a) * r / H))
    f.levha(N, ("#F0D9A0" if t == 0 else "#1A0F0B", .7)); return f

Y8 = [0, -45, -90, -135, 180, 135, 90, 45]     # yukarıdan saat yönünde sekiz yön
yer = lambda kol, sat, h, y0, ay: (kol * h + h / 2, y0 + sat * h + h / 2 + ay)
y0 = 0
# 1) Atlı: her taraf 6 satır (dur, g1..g4, vur) × 8 yön
for t in (0, 1):
    for s, poz in enumerate(("dur", "g1", "g2", "g3", "g4", "vur")):
        for k, d in enumerate(Y8): cx, cy = yer(k + 8 * t, s, AT, y0, 30); suvari(t, poz, k // 3 + t).koy(cx, cy, math.radians(d))
y0 += 6 * AT
# 2) Yaya: 4 yön × (dur, w1, w2, vur, ger) mızraklı ve (dur, w1, w2, vur) okçu; taraf başına 36 hücre, satırda 19
hucre = 0
for t in (0, 1):
    for tur, pozlar in (("mizrak", ("dur", "w1", "w2", "vur", "ger")), ("okcu", ("dur", "w1", "w2", "vur"))):
        for poz in pozlar:
            for k, d in enumerate((0, -90, 180, 90)):
                cx, cy = yer(hucre % 19, hucre // 19, YA, y0, 24); f = Fig(); insan(f, t, tur, poz, tohum=k + 1); f.koy(cx, cy, math.radians(d)); hucre += 1
y0 += 4 * YA
# 3) Sancak: 4 kare × (biz altın, biz, düşman) + yerdekiler (yaya ×2, at) iki taraf
for i in range(12): sancak(0 if i < 8 else 1, i % 4, i < 4).koy(*yer(i, 0, AT + 32, y0, 58))
y0 += AT + 32
kol = 0
for t in (0, 1):
    for i in range(2):
        f = Fig(); insan(f, t, "mizrak" if i else "okcu", "dur", tohum=1); cx, cy = yer(kol, 0, AT, y0, 8)
        f.koy(cx, cy, math.radians(50 + 160 * i), Matrix.Rotation(math.radians(-86), 4, "X"), (0, -.8, .16)); kol += 1
    f = Fig(); at(f, t, "g3", 1); cx, cy = yer(kol, 0, AT, y0, 8); f.koy(cx, cy, math.radians(-60), Matrix.Rotation(math.radians(82), 4, "Y"), (-.9, 0, .3)); kol += 1
y0 += AT
W, H = 16 * AT, y0
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = max(W, H) / PPM; cam.clip_end = 400; co = bpy.data.objects.new("c", cam); col.objects.link(co); sc.camera = co
co.rotation_euler = Euler((math.pi / 2 - EL, 0, 0)); co.location = SAG * (W / 2 / PPM) - YUKARI * (H / 2 / PPM) - BAK * 100
def gunes(rot, guc, rk, aci=4): l = bpy.data.lights.new("s", "SUN"); l.energy = guc; l.color = rk; l.angle = math.radians(aci); o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(a) for a in rot]; col.objects.link(o)
gunes((48, 0, -52), 4.6, (1, .86, .66)); gunes((62, 0, 140), 1.2, (.62, .75, 1), 20)
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .48, .5, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .75; sc.world = w
sc.render.engine = "CYCLES"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2; sc.render.threads_mode = "FIXED"; sc.render.threads = 3
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .1
sc.render.image_settings.color_mode = "RGBA"; sc.render.filepath = OUT; print("YAPRAK", W, H); bpy.ops.render.render(write_still=True)
