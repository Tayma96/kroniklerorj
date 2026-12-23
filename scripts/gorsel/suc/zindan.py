"""zindan: kesme taş hücre, soldaki yüksek mazgaldan ay ışığı, sivri kemerli demir kaplı kapı, saman."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import kit as K

yol, w, orn = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
K.basla(); K.tohum(11)
tas = K.malzeme("tas", attr="renk", puruz=0.8, kabart=0.95, ince=38, islak=0.12, leke=0.5, ara=0.012)
demir = K.malzeme("demir", (0.16, 0.115, 0.085), 0.5, 0.35, 55, metal=0.75, leke=0.6)
ahsap = K.malzeme("ahsap", (0.13, 0.08, 0.045), 0.75, 0.6, damar=True, leke=0.5)
saman = K.malzeme("saman", (0.20, 0.125, 0.05), 0.9, 0.1, leke=0.4)
kil = K.malzeme("kil", (0.30, 0.15, 0.08), 0.8, 0.3, 80)

EN, DER, YUK = 4.6, 5.2, 3.5          # x: 0..EN, y: 0..DER, z
T = (0.30, 0.245, 0.18)
ORG = dict(sira=(0.30, 0.44), en=(0.42, 0.95), derz=0.012, cik=0.016, oynak=0.13, kirik=0.009, ada=0.011)
KX, KW, KS = 2.45, 0.54, 1.42         # kapı: merkez, yarı en, üzengi yüksekliği
RR = 0.80


def kemer(x, w=KW, s=KS, r=RR):
    a = np.clip(np.abs(x), 0, w)
    return s + np.sqrt(r * r - a * a) - math.sqrt(r * r - w * w)


nem = lambda u, v: 1 - 0.5 * K.yum(0.9 - v + 0.35 * K.gur(u, v, 1.2, 4, 9), 0, 0.9)
# arka duvar (y = DER)
K.yuzey("arka", K.orgu(EN, YUK, taban=T, kay=1, **ORG), K.duz((0, DER, 0), (1, 0, 0), (0, 0, 1)), tas,
        delik=lambda u, v: (np.abs(u - KX) < KW + 0.02) & (v < kemer(u - KX) + 0.02), renk_f=nem)
# sol duvar (x = 0), mazgal pencere
PY, PZ, PW, PH = 3.95, 2.45, 0.27, 0.85
u0 = DER - PY
K.yuzey("sol", K.orgu(DER, YUK, taban=T, kay=2, **ORG), K.duz((0, 0, 0), (0, 1, 0), (0, 0, 1)), tas,
        delik=lambda u, v: (np.abs(u - PY) < PW) & (np.abs(v - PZ) < PH / 2), renk_f=nem)
K.yuzey("sag", K.orgu(DER, YUK, taban=T, kay=3, **ORG), K.duz((EN, DER, 0), (0, -1, 0), (0, 0, 1)), tas, renk_f=nem)
K.yuzey("on", K.orgu(EN, YUK, ada=0.05, taban=T, kay=4), K.duz((EN, 0, 0), (-1, 0, 0), (0, 0, 1)), tas)
# tavan ve zemin döşemesi
K.yuzey("tavan", K.orgu(EN, DER, ada=0.03, taban=T, kay=5), K.duz((0, DER, YUK), (1, 0, 0), (0, -1, 0)), tas)
zem = K.orgu(EN, DER, sira=(0.42, 0.62), en=(0.45, 0.85), derz=0.022, cik=0.02, taban=(0.21, 0.185, 0.155), kay=6)
K.yuzey("zemin", zem, K.duz((0, 0, -0.02), (1, 0, 0), (0, 1, 0)), tas)
# pencere yuvası: kalın duvar, demir parmaklık
KAL = 0.32
for dy, dz, b in ((-PW - .13, 0, (KAL, .26, PH + .5)), (PW + .13, 0, (KAL, .26, PH + .5)), (0, PH / 2 + .13, (KAL, 2 * PW + .02, .26)), (0, -PH / 2 - .13, (KAL, 2 * PW + .02, .26))):
    K.kutu(b, tas, (-KAL / 2 + 0.035, PY + dy, PZ + dz), pah=0.03, gurb=0.012, renk=[.35 * t for t in T])
for i in range(4):
    y = PY + (i - 1.5) * 0.135
    K.boru([(-0.05, y, z) for z in np.linspace(PZ - PH / 2 - .02, PZ + PH / 2 + .02, 12)], 0.014, demir, gurb=0.002)
for z in (PZ - .14, PZ + .14):
    K.boru([(-0.05, y, z) for y in np.linspace(PY - PW - .02, PY + PW + .02, 10)], 0.013, demir, gurb=0.002)
# kapı yuvası: sivri kemer taşları
GK = 0.42
for yon in (-1, 1):
    z = 0.0
    while z < KS - 0.05:
        hh = min(K.R.uniform(.26, .36), KS - z)
        K.kutu((K.R.uniform(.24, .34), GK + .06, hh - .012), tas, (KX + yon * (KW + .13), DER + GK / 2 - .05, z + hh / 2), pah=.012, gurb=.010, renk=[.88 * t for t in T])
        z += hh
zm = KS - math.sqrt(RR * RR - KW * KW); a1 = math.asin(KW / RR) + .03; n = 9
for i in range(n):
    a = -a1 + 2 * a1 * (i + .5) / n; q = RR + .17
    K.kutu((2 * a1 * (RR + .12) / n - .006, GK + .06, .36), tas, (KX + q * math.sin(a), DER + GK / 2 - .045, zm + q * math.cos(a)),
           don=(0, a, 0), pah=.010, gurb=.009, ust=lambda P: P * np.array([1, 1, 1]) * np.stack([1 + P[:, 2] * .9, np.ones(len(P)), np.ones(len(P))], -1), renk=[.95 * t for t in T])
# demir kaplı kapı kanadı
yk = DER + 0.24
u, v = np.meshgrid(np.linspace(-KW - .03, KW + .03, 260), np.linspace(0.02, 2.35, 480), indexing="ij")
bant = (v % 0.235) / 0.235
h = 0.010 * K.yum(bant, 0, .06) + 0.006 * K.gur(u, v, 3, 4) + 0.0025 * K.gur(u, v, 16, 3)
f = K.izgara(*u.shape); q = (v > kemer(u) + .05).ravel(); f = f[~q[f].any(1)]
K.ag("kanat", np.stack([KX + u, yk - h, v], -1).reshape(-1, 3), f, demir)
for r in range(10):
    z = 0.235 * r + .055
    for i in range(9):
        x = -KW + .06 + i * (2 * KW - .12) / 8
        if z < kemer(np.array(x)) - .03:
            K.torna([(0, .019), (.012, .016), (.021, .006), (.023, 0)], demir, (KX + x, yk - .008, z), (math.pi / 2, 0, 0), dil=14, gurb=.001)
for z in (.52, 1.42):                 # menteşe kuşakları
    K.kutu((2 * KW - .1, .022, .085), demir, (KX, yk - .022, z), pah=.006, gurb=.003)
K.kutu((.62, .05, .06), demir, (KX + .22, yk - .055, 1.02), pah=.012, gurb=.003)      # sürgü
for x in (-.02, .38):
    K.kutu((.045, .09, .12), demir, (KX + x, yk - .04, 1.02), pah=.01, gurb=.002)
a = np.linspace(0, 2 * math.pi, 40)
K.boru(np.c_[KX - .24 + .075 * np.sin(a), np.full(40, yk - .05), .99 - .075 * np.cos(a)], .011, demir)
K.kutu((2 * KW + .3, .5, .12), tas, (KX, DER + .18, .03), pah=.03, gurb=.012, renk=T)  # eşik
# karanlık arkalık
K.kutu((3, .05, 4), demir, (KX, DER + .5, 1.5), gurb=0)
# taş seki + hasır, çömlek, tas
K.kutu((.78, 2.1, .16), tas, (EN - .40, 3.55, .42), pah=.03, gurb=.014, renk=T)
for y in (2.75, 3.5, 4.3):
    K.kutu((.62, .5, .36), tas, (EN - .36, y, .17), pah=.03, gurb=.014, renk=T)
K.torna([(0, 0), (.10, 0), (.15, .08), (.17, .2), (.12, .33), (.06, .4), (.055, .45), (.075, .48), (.06, .47), (.04, .4), (0, .38)], kil, (1.45, 4.62, .02), gurb=.004)
K.torna([(0, .01), (.05, 0), (.09, .025), (.115, .06), (.105, .06), (.08, .03), (0, .02)], ahsap, (1.95, 4.05, .035), (.03, .02, 0), gurb=.003)


def samanla(cx, cy, sx, sy, n, z=.03):
    V, F, Y = [], [], []
    for i in range(n):
        x, y = K.R.normal(cx, sx), K.R.normal(cy, sy)
        if not (.12 < x < EN - .1 and .5 < y < DER - .12):
            continue
        yig = math.exp(-((x - cx) / (1.3 * sx)) ** 2 - ((y - cy) / (1.3 * sy)) ** 2)
        a = K.R.uniform(0, math.pi); l = K.R.uniform(.05, .17); e = K.R.normal(0, .10) * (0.2 + yig)
        d = np.array([math.cos(a), math.sin(a), e]) * l; k = np.array([-math.sin(a), math.cos(a), 0]) * K.R.uniform(.0014, .0028)
        p = np.array([x, y, z + K.R.uniform(0, .11) * yig + abs(d[2])])
        b = np.array([0, 0, -.012 * K.R.random()])
        o = len(V); V += [p - d - k, p - d + k, p + b + k, p + b - k, p + d + k, p + d - k]
        F += [(o, o + 1, o + 2, o + 3), (o + 3, o + 2, o + 4, o + 5)]
    K.ag("saman", V, F, saman, yer=np.array(V), yumusak=False)


samanla(2.85, 4.25, .42, .26, 5000); samanla(2.5, 3.9, 1.0, .7, 700)
# ay ışığı: mazgaldan kapının dibine
ay = (0.50, 0.66, 1.0)
hed = np.array([2.60, 4.62, 0.12]); p0 = np.array([0.0, PY, PZ]); yn = (hed - p0) / np.linalg.norm(hed - p0)
kay = p0 - yn * 5
K.isik("SPOT", kay, hed, float(os.environ.get("AY", 42000)), ay, boy=0.09, aci=math.radians(13))
K.isik("AREA", (3.7, 0.4, 3.0), (2.1, 5.0, 1.0), float(os.environ.get("DOLGU", 85)), (1.0, 0.86, 0.72), boy=1.2)
if not os.environ.get("SISSIZ"): K.sis((.0, .0, .0), (EN, DER + .3, YUK), 0.022, yon=.5)
K.cek(yol, (2.75, 0.30, 1.50), (1.95, DER, 1.15), odak=25, w=w, h=w * 9 // 16, ornek=orn, poz=float(os.environ.get("POZ", 0)))
