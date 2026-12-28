# Meydanın atı: kendi oymamız. Kesitlerden kurulur, tek deri hâline kaynatılır, donu tepe noktasına boyanır. meydan_ordu.py kullanır.
# +Y ileri, +Z yukarı, ölçü metre. Cidago 1,5 m; boyun ve baş aynı boyda, sağrı ve göğüs dolgun.
import bpy, math, numpy as np
from mathutils import Vector, Matrix

GOVDE = [(-.8, 1.26, .08, .13), (-.7, 1.25, .21, .24), (-.52, 1.24, .285, .3), (-.3, 1.222, .268, .272), (-.05, 1.17, .285, .302), (.2, 1.14, .285, .342), (.42, 1.155, .25, .375), (.58, 1.13, .225, .335), (.7, 1.11, .13, .21)]   # y, z, yarı en, yarı boy
BOYUN = [((.4, 1.2), .17, .34), ((.6, 1.4), .15, .29), ((.76, 1.6), .125, .235), ((.875, 1.775), .105, .19), ((.95, 1.9), .09, .15)]   # (y, z), yarı en, yarı kalınlık
BAS = [((.93, 1.93), .085, .125), ((1.03, 1.85), .108, .155), ((1.12, 1.74), .1, .148), ((1.215, 1.6), .074, .108), ((1.29, 1.48), .062, .086), ((1.335, 1.4), .066, .08), ((1.355, 1.355), .045, .055)]
# Bilek hedefleri (y, z): ön sol, ön sağ, arka sol, arka sağ · eğim° · yükseliş · boyun° · baş° · kuyruk (0 sarkık … 1 savrulur)
DURUS = {
    "dur": (((.46, .14), (.42, .14), (-.72, .14), (-.6, .15)), 0, 0, 0, 0, 0),
    "g1": (((.36, .5), (.52, .6), (-.16, .42), (-.02, .5)), 1, .16, 6, 4, .75),          # toplanma: dört ayak da havada, karnın altında
    "g2": (((.86, .56), (.98, .72), (-.28, .14), (-.08, .2)), 7, .05, 4, 2, .65),        # arka ayaklar basar, önler uzanır
    "g3": (((1.16, .34), (1.0, .2), (-1.2, .34), (-1.06, .2)), 0, -.03, -14, -8, 1),     # uzanma: boydan boya gerilir
    "g4": (((.46, .14), (.2, .2), (-.98, .62), (-.84, .74)), -7, .02, -8, 2, .85),       # öne biner, arka toparlanır
    "vur": (((.98, 1.3), (.84, 1.02), (-.56, .14), (-.4, .14)), 27, .2, 4, 22, .35),     # şaha kalkar
}
DON = {  # gövde, karın, bacak ucu, yele-kuyruk, burun, akıtma, sekil (ak ayak), toynak
    "doru": ("#5C3019", "#754A2B", "#17100C", "#110C0A", "#241812", .034, 1, "#1A1512"),
    "yagiz": ("#241C1A", "#33271F", "#14100F", "#0C0A0A", "#171211", .022, 0, "#141110"),
    "kir": ("#9A9A98", "#B4B2AB", "#4D4B4C", "#3A383B", "#3C393A", 0, 0, "#262324"),
    "al": ("#6A2C10", "#80431F", "#58260F", "#94602F", "#4A281A", .042, 3, "#3A2C22"),
    "ak": ("#D9D3C6", "#E6E0D4", "#B9B1A3", "#EDE7DA", "#6B5E58", 0, 0, "#3A3230"),
}
def _lin(h): h = h.lstrip("#"); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def _ara(l, n):   # düğümler arasında yumuşak geçiş (Catmull-Rom)
    P = np.array(l, float); o = []; m = len(P)
    for i in range(m - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(m - 1, i + 2)]
        for k in range(n): t = k / n; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o.append(P[-1]); return np.array(o)
def dokum(V, F, kesit, eksen, N=20, us=2.0):
    """kesit: merkez(3), yarı en, yarı kalınlık. Kalınlık yönü eksene dik, sagital düzlemdedir."""
    n0 = len(V); m = len(kesit)
    for j in range(m):
        c = Vector(kesit[j][:3]); d = (Vector(kesit[min(m - 1, j + 1)][:3]) - Vector(kesit[max(0, j - 1)][:3])).normalized(); k = Vector((1, 0, 0)).cross(d).normalized(); rx, rk = max(.004, kesit[j][3]), max(.004, kesit[j][4])
        for q in range(N): a = 2 * math.pi * q / N; ca, sa = math.cos(a), math.sin(a); V.append(c + Vector((math.copysign(abs(ca) ** (2 / us), ca) * rx, 0, 0)) + k * math.copysign(abs(sa) ** (2 / us), sa) * rk)
    for j in range(m - 1):
        for q in range(N): F.append((n0 + j * N + q, n0 + j * N + (q + 1) % N, n0 + (j + 1) * N + (q + 1) % N, n0 + (j + 1) * N + q))
    F.append(tuple(range(n0, n0 + N))[::-1]); F.append(tuple(range(n0 + (m - 1) * N, n0 + m * N)))
def iki(k, u, a, b, yon):   # iki parçalı bacak: eklem yeri (y, z düzlemi)
    k, u = np.array(k, float), np.array(u, float); d = u - k; L = np.hypot(*d); e = d / L
    if L > (a + b) * .995: u = k + e * (a + b) * .995; L = (a + b) * .995
    if L < abs(a - b) * 1.08 + .02: L = abs(a - b) * 1.08 + .02; u = k + e * L
    x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(0, a * a - x * x)); return k + e * x + np.array([-e[1], e[0]]) * h * yon, u

class At:
    def __init__(s, poz):
        s.poz = poz; s.ay, eg, yuk, s.bo, s.ba, s.ku = DURUS[poz]; s.B = Matrix.Translation((0, 0, yuk)) @ Matrix.Translation((0, -.1, 1.1)) @ Matrix.Rotation(math.radians(eg), 4, "X") @ Matrix.Translation((0, .1, -1.1))
        s.NB = s.B @ Matrix.Translation((0, .5, 1.28)) @ Matrix.Rotation(math.radians(s.bo), 4, "X") @ Matrix.Translation((0, -.5, -1.28)); s.HB = s.NB @ Matrix.Translation((0, .95, 1.9)) @ Matrix.Rotation(math.radians(s.ba), 4, "X") @ Matrix.Translation((0, -.95, -1.9))
        s.sele = s.B @ Vector((0, -.06, 1.475)); s.kap = []   # boyama için parça kapsülleri: (etiket, a, b, ra, rb)
    def yz(s, M, y, z): p = M @ Vector((0, y, z)); return p.y, p.z
    def deri(s):
        V, F = [], []; g = _ara(GOVDE, 4); dokum(V, F, [(*(s.B @ Vector((0, y, z))), rx, rz) for y, z, rx, rz in g], None, 24, 2.15)
        b = _ara([(y, z, r, k) for (y, z), r, k in BOYUN], 4); NK = [(*(s.NB @ Vector((0, y, z))), r, k) for y, z, r, k in b]; dokum(V, F, NK, None, 20)
        h = _ara([(y, z, r, k) for (y, z), r, k in BAS], 4); HK = [(*(s.HB @ Vector((0, y, z))), r, k) for y, z, r, k in h]; dokum(V, F, HK, None, 18, 2.3)
        s.kap += [("govde", Vector(g_), Vector(g2), .3, .3) for g_, g2 in [(s.B @ Vector((0, -.6, 1.2)), s.B @ Vector((0, .5, 1.14)))]] + [("boyun", Vector(NK[2][:3]), Vector(NK[-2][:3]), .27, .16), ("bas", Vector(HK[0][:3]), Vector(HK[10][:3]), .13, .13), ("burun", Vector(HK[13][:3]), Vector(HK[-1][:3]), .09, .07)]
        s.uclar = []
        for i, (ty, tz) in enumerate(s.ay):
            on = i < 2; x = (-.135 if i % 2 == 0 else .135) if on else (-.15 if i % 2 == 0 else .15)
            if on:
                om = s.yz(s.B, .5, 1.12); ky = s.yz(s.B, .44, .9); dz, bl = iki(ky, (ty, tz), .4, .35, 1)
                zin = [((x * 1.15, *om), .115, .2), ((x * 1.12, *ky), .095, .135), ((x, (ky[0] * .5 + dz[0] * .5), (ky[1] * .5 + dz[1] * .5)), .062, .078), ((x, *dz), .052, .058), ((x, *(dz * .72 + bl * .28)), .034, .042), ((x, *(dz * .25 + bl * .75)), .033, .04), ((x, *bl), .044, .05)]
            else:
                kl = s.yz(s.B, -.56, 1.2); st = s.yz(s.B, -.42, .9); dz, bl = iki(st, (ty, tz), .46, .4, -1)
                zin = [((x * .95, *kl), .15, .27), ((x * 1.05, *(np.array(kl) * .4 + np.array(st) * .6)), .145, .235), ((x * 1.05, *(np.array(st) * .72 + dz * .28)), .1, .14), ((x, *(np.array(st) * .3 + dz * .7)), .056, .072), ((x, *dz), .05, .062), ((x, *(dz * .72 + bl * .28)), .036, .045), ((x, *(dz * .25 + bl * .75)), .035, .042), ((x, *bl), .046, .052)]
            z = _ara([(*c, a, b_) for c, a, b_ in zin], 3); dokum(V, F, [tuple(q) for q in z], None, 14)
            d2 = bl - dz; d2 = d2 / np.hypot(*d2); havada = bl[1] - .14 > .05; kiv = np.array([.09, -.1]) if not havada else d2 * .1 + np.array([(-.05 if on and tz < .8 and s.poz not in ("g2", "g3") else .02), -.04])
            to = bl + kiv; s.uclar.append((x, bl, to, havada)); dokum(V, F, [(x, *bl, .044, .05), (x, *((bl + to) / 2), .038, .042), (x, *to, .045, .05)], None, 12)
            s.kap += [("ust", Vector((x, *(ky if on else st))), Vector((x, *dz)), .1, .05), ("alt", Vector((x, *dz)), Vector((x, *bl)), .05, .045), ("alt", Vector((x, *bl)), Vector((x, *to)), .045, .045)]
        me = bpy.data.meshes.new("d"); me.from_pydata(V, [], F); o = bpy.data.objects.new("d", me); bpy.context.scene.collection.objects.link(o)
        r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = .021; m = o.modifiers.new("s", "SMOOTH"); m.factor = .55; m.iterations = 7
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("co", P); N = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("normal", N); yz = [tuple(p.vertices) for p in e.polygons]
        o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); s.P, s.N, s.F = P.reshape(-1, 3), N.reshape(-1, 3), yz; return s
    def boya(s, don):
        gv, kr, uc, _, bu, ak, sek, _ = DON[don]; P = s.P; en = np.full(len(P), 9.); et = np.zeros(len(P), int); uu = np.zeros(len(P))
        for i, (ad, a, b, ra, rb) in enumerate(s.kap):
            a, b = np.array(a), np.array(b); ab = b - a; t = np.clip((P - a) @ ab / (ab @ ab), 0, 1); d = np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t); k = d < en; en[k] = d[k]; et[k] = i; uu[k] = t[k]
        ad = np.array([k[0] for k in s.kap])[et]; G, K, U, B = map(_lin, (gv, kr, uc, bu)); c = np.tile(G, (len(P), 1)); kar = lambda c, R, w: c * (1 - w[:, None]) + R * w[:, None]
        yer = np.array([tuple(p) for p in (s.B.inverted() @ Vector(q) for q in P)]); alt = np.clip((1.02 - yer[:, 2]) / .16, 0, 1) * np.isin(ad, ("govde",)); c = kar(c, K, alt * .8)
        c = kar(c, G * .55, np.clip((yer[:, 2] - 1.4) / .1, 0, 1) * (ad == "govde") * .55)   # sırt çizgisi koyulur
        if don in ("kir",): dal = np.sin(P[:, 0] * 31 + np.sin(P[:, 1] * 17) * 2) * np.sin(P[:, 1] * 29) * np.sin(P[:, 2] * 27); c = kar(c, _lin("#CBC9C2"), np.clip(dal * 1.5, 0, .5) * np.isin(ad, ("govde", "ust")))
        c = kar(c, U, np.where(ad == "alt", 1., np.where(ad == "ust", np.clip((uu - .55) / .4, 0, 1), 0)))
        for q in range(4):
            if sek and (q in ((2,), (2,), (2, 3), (1, 2, 3))[sek]): x, bl, to, _h = s.uclar[q]; w = np.linalg.norm(P - np.array([x, *((bl + to) / 2)]), axis=1); c = kar(c, _lin("#DCD5C6"), np.clip((.16 - w) / .03, 0, 1))
        hb = np.array([tuple(p) for p in (s.HB.inverted() @ Vector(q) for q in P)]); bas = np.isin(ad, ("bas", "burun")); c = kar(c, B, np.clip((uu + .15) * 1.3, 0, 1) * (ad == "burun"))
        ez = np.array([.36, -.93]); on = (hb[:, 1] - .93) * .93 + (hb[:, 2] - 1.93) * .36; nh = s.N @ np.array(s.HB.to_3x3().inverted().transposed()).T
        if ak: c = kar(c, _lin("#E9E2D2"), ((np.abs(hb[:, 0]) < ak + .012 * np.sin(hb[:, 2] * 40)) & bas & (nh[:, 1] * .9 + nh[:, 2] * .42 > .55) & (hb[:, 2] < 1.95) & (hb[:, 2] > (1.44 if don != "yagiz" else 1.7))) * 1.)
        return np.clip(c, 0, 1)

def tel(f, nk, r0, r1, m, yas=.5, n=6):   # yele ve kuyruk teli: inceltilen yassı şerit
    for i in range(len(nk) - 1): u, w = i / (len(nk) - 1), (i + 1) / (len(nk) - 1); f.boru(nk[i], nk[i + 1], r0 + (r1 - r0) * u, r0 + (r1 - r0) * w, m, n, False, yas)
def at_kur(f, poz, don, kosum=True, eyer=False, _onbellek={}):
    """Çıplak at + yele, kuyruk, toynak, göz ve dizgin. f.renkli(...) ile tepe rengi taşınır."""
    if poz not in _onbellek: _onbellek[poz] = At(poz).deri()
    a = _onbellek[poz]; f.renkli([Vector(p) for p in a.P], a.F, a.boya(don)); D = DON[don]; tuy, toy = (D[3], .62), (D[7], .45); hiz = a.ku; import random; rg = random.Random(7)
    for x, bl, to, hv in a.uclar:
        d = to - bl; d = d / np.hypot(*d); d = np.array([.42, -.9]) if not hv else d; y0 = to - d * .015; y1 = to + d * (.075 if hv else .05); f.boru((x, *y0), (x, y1[0], max(.0, y1[1])), .05, .066, toy, 10, False)
    H, N, B = a.HB, a.NB, a.B
    for x in (-1, 1):
        k = H @ Vector((x * .062, .945, 2.02)); u = H @ Vector((x * .078, .955 if hiz < .5 else .9, 2.2)); f.boru(k, k.lerp(u, .5), .034, .032, (D[0], .7), 7, False, .6); f.boru(k.lerp(u, .5), u, .032, .004, (D[3] if don != "al" else D[0], .7), 7, False, .6)
        f.kure(H @ Vector((x * .101, 1.075, 1.84)), (.012, .026, .022), ("#0A0706", .15), 8, 6); f.kure(H @ Vector((x * .05, 1.345, 1.4)), (.014, .016, .018), ("#0A0706", .6), 6, 5)
    # Yele: tepe çizgisinden sağa dökülen teller; hızda geriye savrulur
    tepe = [(.955, 2.035), (.86, 1.985), (.765, 1.87), (.67, 1.755), (.57, 1.65), (.46, 1.565), (.36, 1.51)]; tp = _ara(tepe, 4)
    for i in range(len(tp) - 1): f.boru(N @ Vector((0, *tp[i])), N @ Vector((0, *tp[i + 1])), .045, .045, tuy, 7, False)
    for i, (y, z) in enumerate(tp):
        for x in (1, 1, -1) if i % 2 else (1, 1):
            u = .34 * (1 - .3 * abs(i / len(tp) - .45)) * rg.uniform(.75, 1.1) * (1 if x > 0 else .55); k = N @ Vector((0, y, z)); g = Vector((0, -hiz * .3 - rg.uniform(0, .05), hiz * .1)); p1 = k + Vector((x * .125, -.02, -.07)) + g * .35; p2 = k + Vector((x * (.15 + .02 * rg.random()), -.03, -u * (1 - hiz * .35))) + g
            tel(f, [k, p1, p1.lerp(p2, .5) + Vector((x * .02, 0, 0)), p2], .04, .008, tuy)
    for x in (-.03, .03): tel(f, [H @ Vector((x, .97, 2.03)), H @ Vector((x * 1.3, 1.07, 1.95)), H @ Vector((x * .8, 1.13, 1.83))], .035, .008, tuy)   # perçem
    # Kuyruk
    k = B @ Vector((0, -.79, 1.39)); h = hiz
    for i in range(11):
        x = rg.uniform(-1, 1); s_ = rg.uniform(.85, 1.08); yol = [k, k + Vector((x * .025, -.12 - .1 * h, .03 + .06 * h)), k + Vector((x * .08, -.2 - .32 * h, -.24 + .2 * h)) * 1, k + Vector((x * .11, -.21 - .62 * h, -.6 + .38 * h) ) * 1, k + Vector((x * .09, -.17 - .86 * h, -1.0 * s_ + .5 * h))]; tel(f, [Vector(q) for q in _ara([tuple(q) for q in yol], 3)], .05, .012, tuy, .8)
    if kosum:   # başlık ve dizgin: koyu meşin, pirinç düğme
        me, pr = ("#2A1A10", .6), ("#C79A45", .3, .9)
        def halka(M, y, z, rx, rk, yo, kal=.014):
            d = Vector((0, *yo)).normalized(); e = Vector((1, 0, 0)).cross(d); q = [M @ (Vector((0, y, z)) + Vector((math.cos(t) * rx, 0, 0)) + e * math.sin(t) * rk) for t in [2 * math.pi * i / 16 for i in range(17)]]
            for i in range(16): f.boru(q[i], q[i + 1], kal, kal, me, 5, False)
        halka(H, 1.235, 1.565, .08, .108, (.45, -.9)); halka(H, 1.01, 1.87, .112, .158, (.45, -.6))
        for x in (-1, 1): f.boru(H @ Vector((x * .108, 1.02, 1.84)), H @ Vector((x * .078, 1.24, 1.55)), .012, .012, me, 5, False); f.kure(H @ Vector((x * .082, 1.235, 1.535)), .024, pr, 7, 5); f.boru(H @ Vector((x * .08, 1.24, 1.53)), B @ Vector((x * .1, .3, 1.62)), .011, .011, me, 5, False)
    return a

def ortu(f, a, y0, y1, dus, ren, kenar, bol=9, pay=.022, sac=0, dalga=0, bant=.13):
    """Sırttan iki yana inen bez: gövdenin kesitini izler, eteğinde bordür (ve püskül) taşır. dus: sırttan aşağı boy (m)."""
    g = _ara(GOVDE, 6); ys = g[:, 0]; M = 12; al = lambda y, k: float(np.interp(y, ys, g[:, k]))
    def nokta(y, v, dp=0.):   # v: sırttan ölçülen yay boyu, işareti yan
        z, rx, rz = al(y, 1), al(y, 2) + pay + dp + .085 * math.exp(-((y + .56) / .17) ** 2), al(y, 3) + pay + dp; sg = 1 if v >= 0 else -1; u = abs(v); cy = .5 * math.pi * math.sqrt((rx * rx + rz * rz) / 2)
        if u < cy: t = u / cy * math.pi / 2; return a.B @ Vector((sg * rx * math.sin(t), y, z + rz * math.cos(t)))
        k = u - cy; return a.B @ Vector((sg * rx * (1 + .06 * k + dalga * k * math.sin(y * 21 + sg)), y - a.ku * .1 * k, z - k))
    for q0, q1, r, dp in ((0, 1 - bant, ren, 0), (1 - bant, 1, kenar, .006)):
        V, F = [], []
        for i in range(bol):
            y = y0 + (y1 - y0) * i / (bol - 1)
            for sg in (-1, 1):
                for j in range(M): V.append(nokta(y, sg * dus * (q0 + (q1 - q0) * j / (M - 1)) + sg * 1e-5, dp))
        for i in range(bol - 1):
            for q in (0, M):
                for j in range(M - 1): n = (i * 2 * M) + q + j; F.append((n, n + 1, n + 2 * M + 1, n + 2 * M))
        f._ekle(V, F, r)
    for y in (y0, y1): 
        L = [nokta(y, dus * j / 14, .008) for j in range(-14, 15)]
        for i in range(28): f.boru(L[i], L[i + 1], .018, .018, kenar, 5, False)
    if sac:
        for sg in (-1, 1):
            for i in range(int((y1 - y0) / .075)): y = y0 + .04 + i * .075; p = nokta(y, sg * dus, .006); f.boru(p, p + Vector((0, 0, -sac)), .014, .02, kenar, 5, False)
def gogusluk(f, a, ren, puskul, topuz):
    q = [a.B @ Vector((math.sin(t) * .27, .44 + .33 * math.cos(t), 1.17 - .06 * math.cos(t))) for t in [math.pi * (-.62 + 1.24 * i / 18) for i in range(19)]]
    for i in range(18): f.boru(q[i], q[i + 1], .026, .026, ren, 6, False)
    for i in range(3, 16, 2): f.boru(q[i], q[i] + Vector((0, .01, -.15)), .02, .032, puskul, 6)
    f.kure(q[9] + Vector((0, .02, 0)), .045, topuz, 9, 6)
