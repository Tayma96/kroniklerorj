# Canlı meydanın birlik yaprağı (kendi çizimimiz: bütün figürler burada temel biçimlerden kurulur, dış varlık yok).
# blender -b --python meydan_ordu.py -- <çıktı klasörü> <bolum: at|bizat|dusat|bizya|dusya|bas|diger|cadir|bosat> [örnek]
# Katmanlar: at (dört don) + binici (atın önüne geçen yeri oyuk) + baş (dört yüz, türün başlığı); oyun üst üste dizer, her nefer başka çıkar.
# Her bölüm iki resim (figür, yere düşen gölge) ve hücre listesi (json) verir; meydan_paket.py kırpıp tek yaprağa dizer.
import bpy, sys, os, math, random, json, numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meydan_at import at_kur, ortu, gogusluk
from mathutils import Vector, Matrix, Euler
arg = sys.argv[sys.argv.index("--") + 1:]; OUT, BOLUM = arg[0], arg[1]; SPP = int(arg[2]) if len(arg) > 2 else 28
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection; CISIM, GOLGELER = bpy.data.collections.new("cisim"), bpy.data.collections.new("golge"); col.children.link(CISIM); col.children.link(GOLGELER)
PPM = 54.0 if BOLUM == "bas" else 110. if BOLUM == "dene" else 27.0; BUYUT = 1.5 if BOLUM != "dene" else 1   # metre başına px · yaprak bunun 1,5 katı çizilir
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
DONMAT = bpy.data.materials.new("don"); DONMAT.use_nodes = True; _a = DONMAT.node_tree.nodes.new("ShaderNodeAttribute"); _a.attribute_name = "renk"; _b = DONMAT.node_tree.nodes["Principled BSDF"]; _b.inputs["Roughness"].default_value = .42; DONMAT.node_tree.links.new(_a.outputs["Color"], _b.inputs["Base Color"])
CELIK, TUNC, TEN, DERI, AHSAP = ("#B9BDC0", .32, .85), ("#B98A3E", .38, .8), ("#B9835C", .6, 0), ("#3A2719", .8, 0), ("#6B4A2B", .8, 0)
TARAF = [  # bizim: çivit-firuze ve kum; düşman: kök boya kızılı ve koyu deri
    dict(kaftan="#2F6D7C", etek="#1D434F", salvar="#BFAA80", ortu="#CDB480", kalkan="#2B6875", gobek=TUNC, flama="#2F8696", at=["#4A2E1C", "#A07C52"]),
    dict(kaftan="#7C2719", etek="#4A1712", salvar="#4A372A", ortu="#2A1C16", kalkan="#86301F", gobek=CELIK, flama="#A83824", at=["#241A16", "#6E4A30"]),
    dict(kaftan="#B9832A", etek="#9A6A1E", salvar="#E3D6B4", ortu="#7C1E2A", kalkan="#B9832A", gobek=TUNC, flama="#C99A2E", at=["#CFC6B8", "#CFC6B8"]),   # oyuncunun kendisi: kır at, al kaftan, altın
]

class Fig:
    """Tek figür: parçalar yerel koordinatta (+Y ileri, +Z yukarı) kurulur, sonra hücresine taşınır."""
    def __init__(s): s.v, s.f, s.mi, s.ms, s.vr, s.me = [], [], [], [], [], None
    def renkli(s, V, F, C):   # rengi tepe noktasında taşıyan ağ (atın donu)
        n = len(s.v); s.v += V; s.ms.append(DONMAT); i = len(s.ms) - 1; s.f += [[n + k for k in q] for q in F]; s.mi += [i] * len(F); s.vr.append((n, C))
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
    def koy(s, cx, cy, donus=0, egim=None, kay=(0, 0, 0), kat="cisim", golge=True):
        """(cx, cy): yapraktaki px merkezi (y aşağı); ayak noktası oraya oturur. Gölgesi aynı ağın güneşten yere izdüşümüdür."""
        M = Matrix.Rotation(donus, 4, "Z") @ Matrix.Translation(Vector(kay))
        if egim: M = M @ egim
        yr = SAG * (cx / PPM) - YUKARI * (cy / PPM)
        if not s.me:
            me = s.me = bpy.data.meshes.new("f"); me.from_pydata(s.v, [], s.f); [me.materials.append(m) for m in s.ms]; me.polygons.foreach_set("material_index", s.mi); me.polygons.foreach_set("use_smooth", [True] * len(s.f))
            if s.vr:
                k = me.color_attributes.new("renk", "FLOAT_COLOR", "POINT"); d = [1.] * (len(s.v) * 4)
                for n, C in s.vr: d[n * 4:(n + len(C)) * 4] = [x for c in C for x in (*c, 1.)]
                k.data.foreach_set("color", d)
        o = bpy.data.objects.new("f", s.me); CISIM.objects.link(o); o.matrix_world = Matrix.Translation(yr) @ M
        if kat == "delik": o.is_holdout = True      # önünde durduğu yeri oyar
        if kat == "gizli": o.visible_camera = False # görünmez, yalnız gölgesi düşer
        if not golge: return
        V = np.array(s.v, float).reshape(-1, 3) @ np.array(M.to_3x3()).T + np.array(M.translation); z = np.maximum(0, V[:, 2]); V = np.stack([V[:, 0] + z * GOLGE[0], V[:, 1] + z * GOLGE[1], z * 0], 1)
        g = bpy.data.meshes.new("g"); g.from_pydata(V.tolist(), [], s.f); g.materials.append(KARA); go = bpy.data.objects.new("g", g); GOLGELER.objects.link(go); go.location = yr

SAC = ("#1C130E", "#2B1B11", "#120D0B", "#6E675D")
def kafa(f, t, tur, c, b, B=1.14):
    """Baş ayrı katmandır. c: dört yüz (ten, sakal, bıyık) ve başlığın dört hâli. Tür başlığından okunur:
    mızraklı sivri miğfer · azap keçe külah · okçu sarık · atlı okçu kürklü börk · ağır atlı tuğlu miğfer · bey sorguçlu miğfer"""
    ce, se = math.cos(.24), math.sin(.24); V = lambda x, y, z: b + Vector((x, y * ce - z * se, z * ce + y * se)) * B; T = TARAF[t]; bo = lambda a, e, r1, r2, m, n=12, k=True, bas=1.: f.boru(a, e, r1 * B, r2 * B, m, n, k, bas); kr = lambda p, r, m, n=12, h=9: f.kure(p, [q * B for q in (r if hasattr(r, "__len__") else (r, r, r))], m, n, h)
    ten = (("#A8704A", "#8F5B3A", "#B57E58", "#9A6543")[c], .55, 0); sac = (SAC[c], .8); koyu = ("#2A160E", .7); yan = ("#2F8294", .75) if t == 0 else ("#A8321F", .75) if t == 1 else ("#8E2230", .75); altin = ("#D0A045", .28, .9)
    bo(V(0, -.03, -.27), V(0, -.01, -.06), .072, .07, ten); kr(V(0, 0, 0), (.103, .118, .142), ten, 16, 12); kr(V(0, .035, -.075), (.08, .082, .075), ten); kr(V(0, -.035, -.03), (.109, .1, .118), sac)
    bo(V(0, .108, .015), V(0, .142, -.032), .013, .022, ten, 7)
    for x in (-1, 1):
        kr(V(x * .106, .0, -.01), (.018, .028, .036), ten, 7, 5); kr(V(x * .044, .1, .012), (.027, .02, .017), koyu, 8, 6); bo(V(x * .018, .116, .035), V(x * .075, .095, .036), .01, .008, sac, 5); kr(V(x * .062, .078, -.03), (.03, .03, .024), (("#B5714B", "#985C3C", "#C08058", "#A5684A")[c], .5), 8, 6)
    if c != 2: kr(V(0, .05, -.1), (.082, .076, (.062, .085, 0, .1)[c]), sac); [kr(V(x * .08, .03, -.06), (.026, .045, .062), sac, 8, 6) for x in (-1, 1)]
    for x in (-1, 1): bo(V(x * .008, .137, -.048), V(x * .062, .108, -.066), .014, .008, sac, 6)
    celik = [("#C3C8CC", .24, .95), ("#A9AFB5", .3, .95), ("#C3C8CC", .24, .95), ("#8E949B", .34, .95)][c] if t == 0 else [("#8B9096", .28, .95), ("#6E7379", .3, .95), ("#8B9096", .28, .95), ("#A9853F", .3, .9)][c]
    zincir = ("#6A7077" if t == 0 else "#4A4C50", .42, .75)
    def pecelik(boy, on=False):   # miğferden omuza inen zincir örgü; yüz açık kalır
        for i in range(13 if not on else 16): a = math.pi * ((1.0 + i / 12) if not on else (.8 + 1.4 * i / 15)); a = a + 0; x, y = math.cos(a), math.sin(a); bo(V(x * .118, y * .122, .05), V(x * .142, y * .145 - .01, -boy), .032, .036, zincir, 6)
    if tur == "mizrak":
        if c != 1: pecelik(.17)
        bo(V(0, 0, .042), V(0, 0, .085), .134, .132, yan if c != 3 else altin, 18, False); bo(V(0, 0, .08), V(0, 0, .19), .128, .1, celik, 18, False); bo(V(0, 0, .19), V(0, 0, .34 if t == 0 else .29), .1, .022, celik, 18, False); bo(V(0, 0, .33 if t == 0 else .28), V(0, 0, .43 if t == 0 else .34), .017, .009, altin, 7)
        for i in range(6): a = math.pi * i / 3 + .3; bo(V(math.cos(a) * .13, math.sin(a) * .13, .085), V(math.cos(a) * .1, math.sin(a) * .1, .19), .009, .009, altin if t == 0 else zincir, 5, False)   # dilim çıtaları
        bo(V(0, .13, .08), V(0, .143, -.02), .013, .011, celik, 6)   # burunluk
        if t == 1: [bo(V(0, 0, .33), V(.07 * math.cos(a), .07 * math.sin(a) - .03, .2), .016, .026, ("#B02E1C", .85), 6) for a in (0, 1.05, 2.1, 3.14, 4.2, 5.25)]
    elif tur == "azap":
        kece = [("#7A6242", .95), ("#5C4630", .95), ("#94794F", .95), ("#3F5A60", .95)][c] if t == 0 else [("#4A2A1E", .95), ("#6E2C1D", .95), ("#33241D", .95), ("#7A5636", .95)][c]; eg = (-.03, .05, .0, -.06)[c]
        bo(V(0, 0, .035), V(0, 0, .1), .137, .134, yan, 16); bo(V(0, 0, .1), V(eg * .4, -.015, .225), .126, .1, kece, 16, False); bo(V(eg * .4, -.015, .225), V(eg, -.04, .325), .1, .066, kece, 16, False); kr(V(eg, -.04, .325), (.068, .066, .05), kece)
        if c in (1, 3): bo(V(eg, -.05, .335), V(eg * 2, -.14, .27), .055, .03, kece, 10)
        if c == 2: [bo(V(.13 * math.cos(a), .13 * math.sin(a), .045), V(.13 * math.cos(a + .5), .13 * math.sin(a + .5), .09), .014, .014, ("#D9C08A", .8), 5) for a in [i * .7 for i in range(9)]]
    elif tur == "okcu":   # sarık: kat kat dolanan bez, ortasında kavuk
        bez = [("#C2A671", .9), ("#8F7A52", .9), ("#5E8C94", .9), ("#B8873F", .9)][c] if t == 0 else [("#3A2420", .9), ("#8C2B1E", .9), ("#6B4A34", .9), ("#A8763C", .9)][c]; golge = (["#8E7748", "#665636", "#3E666E", "#85602A"][c] if t == 0 else ["#1F1310", "#5C1A12", "#463021", "#77522A"][c], .95)
        kr(V(0, 0, .1), (.115, .115, .12), yan)
        for q in range(4):
            z0 = .035 + .042 * q; r = (.128, .146, .14, .118)[q]; e = (.35, -.3, .25, -.2)[q]; L = [V(math.cos(a) * r, math.sin(a) * r, z0 + e * .1 * math.sin(a + q)) for a in [2 * math.pi * i / 16 for i in range(17)]]
            for i in range(16): bo(L[i], L[i + 1], .031, .031, bez if q % 2 == 0 else golge if i % 4 == 3 else bez, 7, False)
        if c in (0, 3): bo(V(.06, -.13, .06), V(.08, -.17, -.17), .035, .024, bez, 7, True, .5)   # taylasan
    elif tur == "atliokcu":
        kurk = [("#4A3320", .98), ("#2A1D15", .98), ("#6B4E30", .98), ("#3B2A1E", .98)][c]; tepe = [("#2C7587", .8), ("#275D70", .8), ("#7A6240", .85), ("#3A8A92", .8)][c] if t == 0 else [("#97301F", .8), ("#6E2118", .8), ("#4A3024", .85), ("#B0542A", .8)][c]; rg = random.Random(c)
        bo(V(0, 0, .09), V(0, -.01, .2), .125, .1, tepe, 14, False); bo(V(0, -.01, .2), V(0, -.03, .33), .1, .03, tepe, 14); kr(V(0, -.03, .35), .026, altin, 8, 6)
        for i in range(44): a = 2 * math.pi * i / 22; r = .136; kr(V(math.cos(a) * r, math.sin(a) * r, .045 + .045 * (i // 22) + rg.uniform(-.01, .01)), rg.uniform(.034, .044), kurk, 6, 5)
        if c in (1, 2): [bo(V(x * .125, -.01, .03), V(x * .118, .0, -.12), .036, .028, kurk, 7) for x in (-1, 1)]
    else:
        bey = tur == "bey"; mg = ("#D8A94A", .25, .9) if bey else celik; pecelik(.2, not bey); rnk = ("#F0E4C6", .9) if bey else yan
        bo(V(0, 0, .04), V(0, 0, .09), .15 if bey else .136, .145 if bey else .134, rnk, 18); bo(V(0, 0, .085), V(0, 0, .2), .13, .105, mg, 18, False); bo(V(0, 0, .2), V(0, 0, .36), .105, .02, mg, 18, False)
        for i in range(8): a = math.pi * i / 4; bo(V(math.cos(a) * .131, math.sin(a) * .131, .09), V(math.cos(a) * .105, math.sin(a) * .105, .2), .009, .009, altin if not bey else ("#8E2230", .5), 5, False)
        tug = ("#F2EAD6", .85) if bey else (("#2F8AA0", .85), ("#E6D9BC", .85), ("#2F8AA0", .85), ("#1D4F5E", .85))[c] if t == 0 else (("#C2341E", .85), ("#1C1412", .85), ("#C2341E", .85), ("#D08A2E", .85))[c]
        bo(V(0, 0, .35), V(0, -.01, .46), .016, .014, altin, 6); [bo(V(0, -.01, .45), V(.05 * math.cos(a), -.1 + .05 * math.sin(a), .45 + .05 * math.sin(a * 2)), .02, .035, tug, 6) for a in (0, 1.3, 2.6, 3.9, 5.2)]; [bo(V(0, -.09, .46), V(.05 * math.cos(a), -.17, .3 + .02 * math.sin(a)), .035, .012, tug, 6) for a in (0, 1.6, 3.2, 4.8)]
        if not bey: bo(V(0, .13, .09), V(0, .145, -.02), .014, .011, mg, 6)

def insan(f, t, tur, poz, k0=Vector((0, 0, 0)), binek=False, tohum=0, bas=None):
    """tur: mizrak · azap · okcu · agir (atlı) · bey  ·  poz: dur w1 w2 | i1 i2 duvar (mızrak inik) | v1 v2 (vuruş) | yay sal
    Başı koymaz, yerini döndürür (baş ayrı katman); `bas` verilirse o yüzle tam figür kurar."""
    T = TARAF[t]; P = lambda x, y, z: k0 + Vector((x, y, z))
    kaf, etek, sal = (T["kaftan"], .8), (T["etek"], .85), (T["salvar"], .9); CEBE = ("#A4AAB0" if t != 1 else "#7B7F85", .28, .9)
    adim = 0 if binek else {"w1": 1, "w2": -1, "i1": 1, "i2": -1, "duvar": .75, "v1": -.45, "v2": 1.05}.get(poz, 0)
    one = {"v2": .24, "i1": .12, "i2": .12, "duvar": .08, "v1": -.05}.get(poz, .04 * abs(adim))
    if binek:
        for x in (-1, 1): f.boru(P(x * .16, 0, .04), P(x * .335, .17, -.24), .125, .1, sal); f.boru(P(x * .335, .17, -.24), P(x * .345, .03, -.6), .085, .068, DERI); f.boru(P(x * .345, .03, -.62), P(x * .345, .21, -.63), .06, .045, DERI); f.boru(P(x * .345, .1, -.69), P(x * .345, .1, -.2), .012, .012, DERI, 5, False); f.boru(P(x * .3, .11, -.7), P(x * .4, .11, -.7), .02, .02, CELIK, 6)
        kal = 0.0
    else:
        for x in (-1, 1):
            a = adim * x * .32; f.boru(P(x * .11, 0, .82), P(x * .13, a * .55 + .06, .45), .125, .1, sal); f.boru(P(x * .13, a * .55 + .06, .47), P(x * .13, a - (.08 if a < 0 else 0), .1 + (.12 if a < 0 else 0)), .088, .066, DERI); f.boru(P(x * .13, a, .06 + (.06 if a < 0 else 0)), P(x * .13, a + .17, .05), .065, .042, DERI)
        kal = .82
    # Etek: pilili, önü yırtmaçlı, ucu bordürlü
    zirhli, alt, ue = tur in ("agir", "bey"), kal - (.33 if not binek else .06), 26
    for z0, z1, r0, r1, rk in ((kal + .17, alt + .05, .2, .285, etek if tur != "azap" else kaf), (alt + .05, alt, .288, .296, (T["ortu"], .8))):
        V, F = [], []
        for z, r in ((z0, r0), ((z0 + z1) / 2, (r0 + r1) / 2 + .01), (z1, r1)):
            for i in range(ue + 1): a = math.pi / 2 + .16 + (2 * math.pi - .32) * i / ue; q = r * (1 + .055 * math.sin(a * 7) * (z0 - z + .02) / (z0 - z1 + .02)); V.append(P(math.cos(a) * q, math.sin(a) * q * .9 + one * .5 * (z - alt) / (kal + .2 - alt), z))
        for j in range(2): F += [[j * (ue + 1) + i, j * (ue + 1) + i + 1, (j + 1) * (ue + 1) + i + 1, (j + 1) * (ue + 1) + i] for i in range(ue)]
        f._ekle(V, F, rk)
    om = kal + .58; f.boru(P(0, one * .5, kal + .12), P(0, one * .8, kal + .36), .2, .225, kaf, 14, True, .82); f.boru(P(0, one * .8, kal + .36), P(0, one, kal + .55), .225, .2, kaf, 14, True, .8); f.kure(P(0, one, om - .02), (.262, .155, .1), kaf, 14, 8)
    ku = (T["ortu"], .75) if tur != "azap" else (("#C98F3A", .8) if t == 0 else ("#D2B27A", .8)); f.boru(P(0, one * .5, kal + .12), P(0, one * .55, kal + .21), .218, .222, ku, 14, False, .86); f.kure(P(0, one * .5 + .19, kal + .165), (.04, .025, .035), TUNC, 8, 6)
    if tur == "azap": f.boru(P(-.1, one * .5 + .17, kal + .13), P(-.13, one * .5 + .2, kal - .12), .035, .045, ku, 7, True, .5)   # kuşak ucu
    if zirhli:   # pullu zırh: üst üste binen madeni sıralar
        for i in range(6): z = kal + .2 + i * .062; r = .232 + .022 * math.sin(i * .5); f.boru(P(0, one * .7, z), P(0, one * .75, z + .07), r + .016, r - .006, CEBE if i % 2 == 0 else (CEBE[0], .4, .85), 16, False, .84)
        for x in (-1, 1): [f.kure(P(x * (.25 + .035 * i), one, om + .02 - .065 * i), (.095, .11, .05), CEBE if tur == "agir" else TUNC, 10, 6) for i in range(3)]
        f.kure(P(0, one + .175, kal + .4), (.085, .03, .085), TUNC, 12, 7)
    elif tur == "mizrak":   # zincir gömlek ve göğüs aynası
        f.boru(P(0, one * .75, kal + .23), P(0, one, kal + .54), .232, .222, ("#747B82" if t == 0 else "#55585D", .38, .8), 16, False, .82); f.kure(P(0, one + .165, kal + .39), (.1, .035, .1), TUNC if t == 0 else CEBE, 12, 7); [f.kure(P(x * .26, one, om - .01), (.1, .115, .07), ("#747B82" if t == 0 else "#55585D", .38, .8), 10, 7) for x in (-1, 1)]
    elif tur == "azap": [f.boru(P(x * .07, one * .6 + .185, kal + .22), P(x * .1, one + .125, kal + .55), .024, .024, ku, 6, False) for x in (-1, 1)]   # açık yelek kenarı
    else: f.boru(P(.2, one + .13, kal + .56), P(-.17, one * .6 + .16, kal + .24), .028, .028, DERI, 7, False); f.boru(P(.2, one - .1, kal + .58), P(-.12, one * .6 - .18, kal + .24), .028, .028, DERI, 7, False)   # sadak kayışı
    b = P(0, one + .03, kal + .86); f.boru(P(0, one, om + .02), b, .075, .07, ("#9A6543", .6, 0), 10)
    if bas is not None: kafa(f, t, tur if not (binek and tur == "okcu") else "atliokcu", bas, b)
    f.basYeri = b
    sol, sag = P(-.27, one, om), P(.27, one, om); kol = lambda a, d, e, r=.055: (f.boru(a, d, .08, .065, kaf), f.boru(d, e, .06, .05, kaf), f.kure(e, r, TEN))
    if tur == "okcu":
        yk = .34 if not binek else .12
        if poz in ("yay", "sal"):
            el = P(-.12, one + .52, om + yk); cek = P(.2, one - .04, om + yk * .2) if poz == "yay" else P(.34, one - .2, om + .02)
            kol(sol, P(-.24, one + .28, om + yk * .35), el); kol(sag, P(.42, one - .12, om + yk * .35), cek)
            d = (el - P(.2, one - .04, om + yk * .2)).normalized(); n = Vector((1, 0, 0)).cross(d).normalized(); ger = .16 if poz == "yay" else .02
            u1, u2 = el + n * .64 - d * ger, el - n * .64 - d * ger; ay = ("#C48A48", .45)
            for a, b in ((el, el + n * .3 + d * .05), (el + n * .3 + d * .05, u1), (el, el - n * .3 + d * .05), (el - n * .3 + d * .05, u2)): f.boru(a, b, .046, .036, ay, 6)
            for u in (u1, u2): f.boru(u, cek if poz == "yay" else el - d * .06, .01, .01, ("#E8DDC4", .8), 4)
            if poz == "yay": f.boru(cek, el + d * .24, .016, .016, AHSAP, 5)
        else:
            el = P(-.38, one + .16, om - .4) if not binek else P(-.36, one + .3, om - .24); kol(sol, P(-.36, one + .02, om - .22), el); kol(sag, P(.37, one + .02, om - .24), P(.33, one + .16, om - .44) if not binek else P(.16, one + .36, om - .34))
            for b in (1, -1): f.boru(el, el + Vector((-.02, .06, .34 * b)), .046, .04, ("#C48A48", .45), 6); f.boru(el + Vector((-.02, .06, .34 * b)), el + Vector((-.02, -.1, .64 * b)), .04, .022, ("#C48A48", .45), 6)
        f.boru(P(.2, one - .2, kal + .08), P(.1, one - .26, kal + .58), .085, .105, DERI, 9); f.boru(P(.115, one - .255, kal + .5), P(.1, one - .26, kal + .57), .112, .114, (T["flama"], .7), 9, False); [f.boru(P(.1 + dx, one - .26 + dy, kal + .56), P(.07 + dx, one - .29 + dy, kal + .8), .02, .042, ("#F1E8D2", .9), 5) for dx, dy in ((-.05, 0), (.045, .02), (0, -.045))]
        return
    # kalkan sol kolda: mızraklının büyük, azabın küçük
    onde = poz in ("duvar", "i1", "i2", "v1"); kk = P(-.42, one + .16, om - .26) if binek else P(-.1, one + .4, om - .16) if onde else P(-.32, one + .28, om - .22)
    f.boru(sol, kk + Vector((.02, -.12, .04)), .08, .06, kaf); yonk = Vector((-.8, .6, .28)) if binek else Vector((-.12 if onde else -.35, 1, .24)); R = .27 if binek else .37 if tur == "mizrak" else .25; un = yonk.normalized()
    f.disk(kk, yonk, R, (T["kalkan"], .45), .06, 22); f.disk(kk + un * .02, yonk, R * .7, (T["ortu"], .6), .07, 22); f.disk(kk + un * .032, yonk, R * .56, (T["kalkan"], .45), .08, 22); f.kure(kk + un * .1, R * .24, (T["gobek"][0], .18, .95), 12, 8)
    e1 = un.orthogonal().normalized(); e2 = un.cross(e1); L = [kk + (e1 * math.cos(q) + e2 * math.sin(q)) * R for q in [2 * math.pi * i / 22 for i in range(23)]]; [f.boru(L[i], L[i + 1], .024, .024, (CELIK[0], .2, .95), 6, False) for i in range(22)]   # parlayan çember
    [f.kure(kk + un * .05 + (e1 * math.cos(q) + e2 * math.sin(q)) * R * .8, .026, T["gobek"], 7, 5) for q in [math.pi / 3 * i for i in range(6)]]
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

def kosum(f, a, t, zirh):
    """Biniciyle birlikte çizilen takım: taraf rengi atın üstünde buradan okunur."""
    T = TARAF[t]; ren, ken = (T["etek"], .8) if t < 2 else ("#B07C24", .6), (T["ortu"], .7)
    if zirh: ortu(f, a, -.8, .6, .98, ren, ken, 12, .03, 0, .05, .16)   # ağır atın çulu dize iner
    else: ortu(f, a, -.42, .3, .66, (T["kaftan"], .8), ken, 8, .02, .06); gogusluk(f, a, DERI, (T["flama"], .8), T["gobek"])
    f.boru(a.B @ Vector((0, -.32, 1.5)), a.B @ Vector((0, -.36, 1.68)), .15, .13, DERI, 10, True, .4); f.boru(a.B @ Vector((0, .2, 1.47)), a.B @ Vector((0, .24, 1.62)), .07, .05, DERI, 8); f.boru(a.B @ Vector((0, -.32, 1.49)), a.B @ Vector((0, .2, 1.47)), .15, .13, DERI, 10, True, .45)   # eyer kaşları
    if zirh: f.kure(a.HB @ Vector((0, 1.13, 1.78)), (.062, .05, .15), (CELIK[0], .22, .95), 10, 8); f.boru(a.HB @ Vector((0, .98, 2.03)), a.HB @ Vector((0, .95, 2.24)), .03, .045, (T["flama"], .85), 7)   # alınlık ve tuğ

Y8 = [0, -45, -90, -135, 180, 135, 90, 45]     # yukarıdan saat yönünde sekiz yön
AT_POZ = {"c1": "g3", "c2": "g1", "yay0": "dur", "yay1": "g3"}; _af = {}
def cipa(poz, don="doru"):
    if (poz, don) not in _af: f = Fig(); _af[poz, don] = (f, at_kur(f, poz, don))
    return _af[poz, don]
def atli(t, tur, poz, bas=None):   # (binici ve takım, at)
    f = Fig(); g, a = cipa(AT_POZ.get(poz, poz), "ak" if tur == "bey" else "doru"); kosum(f, a, t, tur != "okcu"); insan(f, t, tur, {"yay0": "yay", "yay1": "yay", "vur": "vur", "c1": "inik", "c2": "inik"}.get(poz, "dur"), a.sele, True, 0, bas); return f, g
def yaya(t, tur, poz, bas=None): f = Fig(); insan(f, t, tur, poz, tohum=1, bas=bas); return f
def basi(t, tur, c, yer=Vector((0, 0, 0))): f = Fig(); kafa(f, t, tur, c, Vector(yer)); return f
YAYA = {"mizrak": ("dur", "w1", "w2", "i1", "i2", "duvar", "v1", "v2"), "azap": ("dur", "w1", "w2", "v1", "v2"), "okcu": ("dur", "w1", "w2", "yay", "sal")}
ATLI = {"agir": ("dur", "g1", "g2", "g3", "g4", "c1", "c2", "vur"), "okcu": ("dur", "g1", "g2", "g3", "g4", "yay0", "yay1")}
IS = []   # (ad, kurucu, dönüş, eğim, kayma)
# Kurucu [(figür, katman, gölgesi çıksın mı), baş yeri] döndürür
_o = {}
def al(kur, *a):
    if (kur, a) not in _o: _o[kur, a] = kur(*a)
    return _o[kur, a]
def kat_atli(t, tur, poz): f, g = al(atli, t, tur, poz); return [(f, "cisim", True), (g, "delik", True), (al(basi, t, "atliokcu" if tur == "okcu" else tur, 0, tuple(f.basYeri)), "gizli", True)], f.basYeri
def kat_yaya(t, tur, poz): f = al(yaya, t, tur, poz); return [(f, "cisim", True), (al(basi, t, tur, 0, tuple(f.basYeri)), "gizli", True)], f.basYeri
def kat_at(don, poz): f, _ = al(atli, 0, "okcu", poz); return [(cipa(poz, don)[0], "cisim", False), (f, "gizli", False)], None
BASLAR = [(t, tur) for t in (0, 1) for tur in ("mizrak", "azap", "okcu", "atliokcu", "agir")]
if BOLUM == "at":
    H = 176; KOL = 16
    for don in ("doru", "yagiz", "al", "kir", "ak"):
        for poz in ("dur", "g1", "g2", "g3", "g4", "vur"):
            for k, d in enumerate(Y8): IS.append((f"at.{don}.{poz}.{k}", (lambda don=don, poz=poz: kat_at(don, poz)), math.radians(d), None, (0, 0, 0)))
elif BOLUM == "bas":
    H = 64; KOL = 16
    for t, tur in BASLAR + [(2, "bey")]:
        for c in range(4 if tur != "bey" else 1):
            for k, d in enumerate(Y8): IS.append((f"bas.{t}.{tur}.{c}.{k}", (lambda t=t, tur=tur, c=c: al(basi, t, tur, c)), math.radians(d), None, (0, 0, 0)))
elif BOLUM == "bey":
    H = 176; KOL = 16
    for poz in ("dur", "g1", "g2", "g3", "g4", "vur"):
        for k, d in enumerate(Y8): IS.append((f"2.at.bey.{poz}.{k}", (lambda poz=poz: kat_atli(2, "bey", poz)), math.radians(d), None, (0, 0, 0)))
elif BOLUM[3:] in ("at", "ya"):
    t = 0 if BOLUM.startswith("biz") else 1; H = 176 if BOLUM.endswith("at") else 140; KOL = 16
    for tur, pozlar in (ATLI if BOLUM.endswith("at") else YAYA).items():
        for poz in pozlar:
            for k, d in enumerate(Y8): IS.append((f"{t}.{'at' if BOLUM.endswith('at') else 'ya'}.{tur}.{poz}.{k}", (lambda t=t, tur=tur, poz=poz: (kat_atli if BOLUM.endswith("at") else kat_yaya)(t, tur, poz)), math.radians(d), None, (0, 0, 0)))
elif BOLUM == "dene":   # tasarım bakışı: büyük, tek tek
    H = 400; KOL = 6; w = arg[3] if len(arg) > 3 else "at"
    def tam(t, tur, poz, c): f, g = atli(t, tur, poz, c); return [(f, "cisim", True), (g, "cisim", True)], None
    if w == "at": [IS.append((f"{poz}{don}{d}", (lambda poz=poz, don=don: [(cipa(poz, don)[0], "cisim", True)]), math.radians(d), None, (0, 0, 0))) for poz, don, d in [(p_, "doru", -90) for p_ in ("dur", "g1", "g2", "g3", "g4", "vur")] + [("dur", "yagiz", -45), ("dur", "kir", 135), ("dur", "al", 180), ("g3", "ak", 45), ("g1", "al", 0), ("g2", "yagiz", 135)]]
    if w == "atli": [IS.append((f"{t}{tur}{poz}{d}", (lambda t=t, tur=tur, poz=poz, c=c: tam(t, tur, poz, c)), math.radians(d), None, (0, 0, 0))) for t, tur, poz, d, c in ((0, "agir", "dur", -45, 0), (0, "agir", "g3", 0, 1), (1, "agir", "c1", 135, 2), (1, "agir", "vur", 90, 3), (2, "bey", "dur", 180, 0), (2, "bey", "g1", -90, 0), (0, "okcu", "dur", 45, 0), (0, "okcu", "yay0", -90, 1), (0, "okcu", "g1", 45, 2), (1, "okcu", "g3", 180, 3), (1, "okcu", "yay1", 135, 0), (1, "okcu", "g2", -45, 1))]
    if w == "ya": [IS.append((f"{t}{tur}{poz}{d}", (lambda t=t, tur=tur, poz=poz, c=c: yaya(t, tur, poz, c)), math.radians(d), None, (0, 0, 0))) for t, tur, poz, d, c in ((0, "mizrak", "dur", -45, 0), (0, "azap", "dur", 0, 1), (0, "okcu", "dur", 45, 2), (0, "mizrak", "duvar", 0, 3), (0, "azap", "v1", 45, 0), (0, "okcu", "yay", -45, 0), (1, "mizrak", "dur", 180, 0), (1, "azap", "dur", 180, 1), (1, "okcu", "dur", 135, 2), (1, "mizrak", "v2", 135, 3), (1, "azap", "v2", 180, 0), (1, "okcu", "yay", 180, 1))]
    if w == "bas": KOL = 8; H = 200; [IS.append((f"{t}{tur}{c}", (lambda t=t, tur=tur, c=c: basi(t, tur, c)), math.radians(180 if c < 2 else 135 if c == 2 else 0), None, (0, 0, 0))) for t, tur in BASLAR + [(2, "bey")] for c in range(4)]
    PPM = 330. if w == "bas" else PPM
else:
    H = 176; KOL = 10
    yat = Matrix.Rotation(math.radians(-86), 4, "X"); yan = Matrix.Rotation(math.radians(82), 4, "Y")
    for t in (0, 1):
        for i, (tur, d) in enumerate((("mizrak", 50), ("azap", 210), ("okcu", 130))): IS.append((f"yer.{t}.{i}", (lambda t=t, tur=tur, i=i: yaya(t, tur, "w1", i)), math.radians(d), yat, (0, -.8, .16)))
        def olu(t=t): f = Fig(); kosum(f, at_kur(f, "g4", ("doru", "yagiz")[t]), t, t == 1); return f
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
    def bos(p): f = Fig(); kosum(f, at_kur(f, p, "al"), 0, False); return f
    for p in ("g1", "g3"):
        for d in (-90, 90): IS.append((f"bosat.{p}.{'sag' if d < 0 else 'sol'}", (lambda p=p: bos(p)), math.radians(d), None, (0, 0, 0)))
SAT = -(-len(IS) // KOL); hucre = []
for n, (ad, kur, d, eg, kay) in enumerate(IS):
    cx, cy = (n % KOL + (.33 if BOLUM not in ("bas", "at", "dene") else .5)) * H, (n // KOL + (.72 if BOLUM[3:] in ("at", "ya") or BOLUM in ("at", "bey") else .62 if BOLUM == "bas" else .8)) * H; r = kur(); by = None
    if isinstance(r, tuple): r, by = r
    for f, kat, golge in (r if isinstance(r, list) else [(r, "cisim", True)]): f.koy(cx, cy, d, eg, kay, kat, golge)
    if by is not None: by = Matrix.Rotation(d, 4, "Z") @ by; by = [round(by.dot(SAG) * PPM, 2), round(-by.dot(YUKARI) * PPM, 2)]
    hucre.append([ad, n % KOL * H, n // KOL * H, H, H, cx, cy] + (by or []))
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
