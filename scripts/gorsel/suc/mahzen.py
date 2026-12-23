"""yeralti_mahzen: han altı tonozlu mahzen; alçak sofra tahtası üstünde tek mum, boş iskemleler, sandıklar, küpler."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import kit as K

yol, w, orn = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
K.basla(); K.tohum(23)
tas = K.malzeme("tas", attr="renk", puruz=0.82, kabart=0.95, ince=38, leke=0.5, ara=0.012)
ahsap = K.malzeme("ahsap", (0.17, 0.095, 0.045), 0.62, 0.7, damar=True, leke=0.55)
koyu = K.malzeme("koyu", (0.085, 0.048, 0.026), 0.6, 0.7, damar=True, leke=0.5)
demir = K.malzeme("demir", (0.12, 0.09, 0.07), 0.5, 0.35, 55, metal=0.8, leke=0.6)
kil = K.malzeme("kil", (0.33, 0.15, 0.075), 0.8, 0.4, 60, leke=0.45)
kil2 = K.malzeme("kil2", (0.27, 0.18, 0.11), 0.8, 0.4, 60, leke=0.45)
bez = K.malzeme("bez", (0.27, 0.20, 0.125), 0.95, 0.5, 220, leke=0.3)
mum = K.malzeme("mum", (0.75, 0.58, 0.32), 0.5, 0.1, leke=0.1)
bakir = K.malzeme("bakir", (0.55, 0.24, 0.10), 0.38, 0.2, 60, metal=0.95, leke=0.5)
T = (0.29, 0.245, 0.19)
ORG = dict(sira=(0.24, 0.36), en=(0.32, 0.8), derz=0.013, cik=0.016, oynak=0.15, kirik=0.011)
RT, SP, UZ = 2.35, 1.0, 8.2          # tonoz yarıçapı, üzengi, uzunluk (kamera y=0 yönünden bakar)


def tonoz(u, v, h):
    """v yayı izler: sol duvar -> tepe -> sağ duvar; u derinlik."""
    yay = math.pi * RT
    a = np.clip((v - SP) / RT, 0, math.pi)
    x = -RT * np.cos(a); z = SP + RT * 0.92 * np.sin(a)
    nx, nz = np.cos(a), -np.sin(a)
    z = np.where(v < SP, v, np.where(v > SP + yay, 2 * SP + yay - v, z))
    nz = np.where((v < SP) | (v > SP + yay), 0, nz)
    return x + h * nx, u, z + h * nz


K.yuzey("tonoz", K.orgu(UZ, 2 * SP + math.pi * RT, taban=T, kay=1, ada=.013, **ORG), tonoz, tas,
        renk_f=lambda u, v: 1 - .4 * K.yum(K.gur(u, v, .5, 4, 3), 0, .8))
KW, KS, KR = 0.62, 1.25, 0.62
kem = lambda x: KS + np.sqrt(np.clip(KR * KR - np.clip(np.abs(x), 0, KW) ** 2, 0, None))
KX = -0.75
K.yuzey("arka", K.orgu(2 * RT + .3, 3.6, taban=T, kay=2, **ORG), K.duz((-RT - .15, UZ - .02, 0), (1, 0, 0), (0, 0, 1)), tas,
        delik=lambda u, v: (np.abs(u - RT - .15 - KX) < KW) & (v < kem(u - RT - .15 - KX)))
for i in range(13):                   # arka geçidin kemer taşları
    a = -math.pi / 2 + math.pi * (i + .5) / 13; q = KR + .15
    K.kutu((.172, .5, .30), tas, (KX + q * math.sin(a), UZ + .19, KS + q * math.cos(a)), don=(0, a, 0), pah=.012, gurb=.009, renk=T)
for yon in (-1, 1):
    for z, hh in ((.2, .4), (.62, .42), (1.04, .40)):
        K.kutu((.32, .5, hh), tas, (KX + yon * (KW + .15), UZ + .19, z), pah=.014, gurb=.009, renk=T)
K.yuzey("gecit", K.orgu(2.4, 3, taban=T, kay=5, ada=.03, **ORG), K.duz((KX - 1.2, UZ + 2.2, 0), (1, 0, 0), (0, 0, 1)), tas)
zem = K.orgu(2 * RT + .2, UZ + 2.4, ada=.012, sira=(.4, .6), en=(.4, .8), derz=.016, cik=.012, taban=(.20, .155, .11), kay=6)
K.yuzey("zemin", zem, K.duz((-RT - .1, -.1, 0), (1, 0, 0), (0, 1, 0)), tas)

# --- ortadaki alçak masa: kaba tahta, iki ayak
MX, MY, MZ = 0.05, 4.05, 0.42
for i in range(5):
    K.kutu((1.06 + K.R.uniform(-.04, .04), .148, .042), ahsap, (MX, MY + (i - 2) * .153, MZ), (0, K.R.normal(0, .003), K.R.normal(0, .004)), pah=.006, gurb=.0025)
for x in (-.38, .38):
    K.kutu((.07, .66, .06), koyu, (MX + x, MY, MZ - .05), pah=.006)
    for y in (-.27, .27):
        K.kutu((.07, .07, .38), koyu, (MX + x * 1.03, MY + y, .19), (0, .05 * np.sign(x), 0), pah=.008)
ust = MZ + .022
# mum: bodur, erimiş; toprak altlık
K.torna([(0, 0), (.062, 0), (.07, .012), (.03, .03), (.018, .06), (.024, .09), (.016, .12), (.022, .15), (.052, .172), (.05, .178), (.03, .172), (0, .17)], bakir, (MX + .06, MY, ust), gurb=.0012)
K.torna([(0, .17), (.030, .17), (.027, .18), (.0235, .22), (.023, .262), (.021, .268), (.013, .263), (0, .262)], mum, (MX + .06, MY, ust), gurb=.004, dil=40)
K.boru([(MX + .06, MY, ust + .26), (MX + .061, MY, ust + .273), (MX + .064, MY, ust + .284)], .0016, demir)
K.alev((MX + .062, MY, ust + .276), boy=.062, guc=26, isik=float(os.environ.get("MUM", 46)), yaricap=.016)
# masada: bakır tas, küçük testi, birkaç sikke, kapalı kese
K.torna([(0, .004), (.03, 0), (.055, .02), (.07, .05), (.064, .05), (.048, .022), (0, .01)], bakir, (MX - .33, MY - .13, ust), gurb=.0015)
K.torna([(0, 0), (.045, 0), (.075, .06), (.07, .12), (.035, .165), (.03, .2), (.04, .215), (.03, .21), (.02, .17), (0, .15)], kil2, (MX + .36, MY + .16, ust), gurb=.002)
for i in range(9):
    K.torna([(0, .0022), (.0105, .002), (.0115, .001), (.0105, 0), (0, 0)], bakir, (MX - .10 + K.R.normal(0, .035), MY - .2 + K.R.normal(0, .025), ust + .001 + .002 * (i % 3)), (K.R.normal(0, .06), K.R.normal(0, .06), 0), dil=20, gurb=.0004)
K.cuval(bez, (MX + .25, MY - .19, ust - .003), r=.052, h=.10, don=1)


def iskemle(x, y, don=0.0, r=.17, h=.33):
    K.torna([(0, h), (r * .8, h), (r, h - .006), (r * 1.01, h - .03), (r * .92, h - .042), (0, h - .042)], ahsap, (x, y, 0), (0, 0, don), gurb=.005)
    for i in range(3):
        a = don + i * 2 * math.pi / 3
        p0 = np.array([x + .55 * r * math.cos(a), y + .55 * r * math.sin(a), h - .03]); p1 = np.array([x + 1.02 * r * math.cos(a), y + 1.02 * r * math.sin(a), 0])
        t = np.linspace(0, 1, 10)[:, None]
        K.boru(p0 * (1 - t) + p1 * t, np.linspace(.021, .015, 10), koyu, gurb=.003)


iskemle(-1.02, 4.0, .4); iskemle(1.08, 4.22, 1.3); iskemle(-.62, 4.95, 2.2); iskemle(.62, 5.0, .9)


def sandik(x, y, don, L=1.0, W=.52, H=.50):
    ca, sa = math.cos(don), math.sin(don); P = lambda a, b, z: (x + ca * a - sa * b, y + sa * a + ca * b, z)
    n = 3
    for i in range(n):
        z = .05 + (i + .5) * (H - .13) / n
        for b in (-1, 1):
            K.kutu((L, .035, (H - .13) / n - .004), koyu, P(0, b * W / 2, z), (0, 0, don), pah=.005)
        for a in (-1, 1):
            K.kutu((W, .035, (H - .13) / n - .004), koyu, P(a * L / 2 - a * .02, 0, z), (0, 0, don + math.pi / 2), pah=.005)
    for i in range(3):
        K.kutu((L + .06, (W + .06) / 3 - .003, .04), koyu, P(0, (i - 1) * (W + .06) / 3, H - .06), (0, 0, don), pah=.007)
    for a in (-.34, .34):
        K.kutu((.045, .012, H - .06), demir, P(a * L, -W / 2 - .022, H / 2 - .02), (0, 0, don), pah=.003, gurb=.0015)
        K.kutu((.045, W + .09, .010), demir, P(a * L, 0, H - .035), (0, 0, don), pah=.003, gurb=.0015)
        for z in (.1, .22, .34):
            K.torna([(0, .010), (.009, .007), (.012, 0)], demir, P(a * L, -W / 2 - .028, z), (math.pi / 2, 0, don), dil=12, gurb=0)
    K.kutu((.10, .014, .13), demir, P(0, -W / 2 - .024, H - .13), (0, 0, don), pah=.004)
    a = np.linspace(0, 2 * math.pi, 30)
    K.boru([P(.032 * math.sin(t), -W / 2 - .042, H - .15 - .032 * math.cos(t)) for t in a], .005, demir)


sandik(-1.65, 5.25, 1.25); sandik(-1.72, 6.6, 1.45, L=1.15, H=.6); sandik(1.72, 6.2, -1.35, L=1.05)
KUP = [(0, 0), (.09, 0), (.17, .10), (.235, .3), (.24, .46), (.17, .63), (.105, .70), (.10, .74), (.135, .775), (.125, .79), (.085, .75), (0, .72)]
for x, y, o, m in ((1.72, 4.9, 1.05, kil), (1.38, 5.35, .8, kil2), (.95, 7.55, 1.2, kil), (1.5, 7.5, 1.0, kil2), (-1.72, 4.25, .75, kil)):
    K.torna(KUP, m, (x, y, 0), (0, 0, K.R.uniform(0, 6)), gurb=.012, olcek=o)
K.cuval(bez, (-1.62, 3.5, 0), r=.30, h=.62, don=.5); K.cuval(bez, (1.78, 3.95, 0), r=.27, h=.55, don=2.1); K.cuval(bez, (1.75, 3.35, 0), r=.3, h=.5, don=3.1)
# ışık: tek mum; çok zayıf soğuk dolgu yalnız gölgeyi okutur
K.isik("AREA", (0, .4, 2.6), (0, 6, .9), float(os.environ.get("DOLGU", 24)), (.55, .68, 1.0), boy=1.6)
K.isik("AREA", (KX, UZ + 1.6, 2.6), (KX, UZ + .3, .2), 7, (.42, .60, 1.0), boy=.7)
K.sis((-RT, .02, .0), (RT, UZ + 2.1, SP + RT), 0.022, yon=.3)
K.cek(yol, (0.10, 1.75, 1.30), (0.03, 5.4, .20), odak=31, w=w, h=w * 9 // 16, ornek=orn, poz=float(os.environ.get("POZ", 0)))
