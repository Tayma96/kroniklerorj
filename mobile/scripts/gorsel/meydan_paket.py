# Canlı meydanın yaprağını dizer: meydan_ordu.py çıktısını kırpar, sancak/işaret/etki hücrelerini çizer, tek webp + tablo (ts) yazar.
# python3 meydan_paket.py <ordu klasörü> <glif.png (6×128 px beyaz işaret)> <mobile/>
import sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
IN, GLIF, MOB = sys.argv[1:4]; HED, GOL, GEN = 36 / 40.5, .4, 2048 # 1 metre = 36 px; gölge bunun 0,4'ü
hucre = {} # ad -> (resim, çapa x, çapa y)
def kirp(im, ax, ay, pay=1):
    b = im.getchannel("A").point(lambda v: 255 if v > 9 else 0).getbbox()
    if not b: return Image.new("RGBA", (2, 2)), 0, 0
    x0, y0, x1, y1 = max(0, b[0] - pay), max(0, b[1] - pay), min(im.width, b[2] + pay), min(im.height, b[3] + pay); return im.crop((x0, y0, x1, y1)), ax - x0, ay - y0
def boya(im): # ölçülü renk: doygunluk biraz iner, orta tonlar açılır
    r = ImageEnhance.Color(im.convert("RGB")).enhance(.9); a = np.asarray(r, float) / 255; a = np.clip(a ** .84 * 1.04, 0, 1); o = Image.fromarray((a * 255).astype("u1")).convert("RGBA"); o.putalpha(im.getchannel("A")); return o
def kucult(im, k): # saydam kenar kirlenmesin: önceden çarpılmış küçültme
    return im.convert("RGBa").resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert("RGBA")
BASK = 1.5; basyer = {}   # baş hücreleri 1,5 kat ince çizilir · gövde hücresinde başın yeri
for bol in ("at", "bizat", "dusat", "bizya", "dusya", "bas", "bey", "diger", "cadir", "bosat"):
    t = json.load(open(f"{IN}/{bol}.json")); B = t["olcek"]; fig = boya(Image.open(f"{IN}/{bol}.png").convert("RGBA")); gol = Image.open(f"{IN}/{bol}-golge.png").convert("RGBA")
    for ad, x, y, w, h, cx, cy, *by in t["hucre"]:
        if by: basyer[ad] = [v * 36 / 27 for v in by]
        kutu = [round(v * B) for v in (x, y, x + w, y + h)]
        for kat, kay, k in (("", fig, HED if bol != "bas" else 36 * BASK / 81), ("g.", gol, HED * GOL)):
            if kat and bol in ("at", "bas"): continue
            if kat and ad.split(".")[-2] == "ot": continue
            c = kay.crop(kutu)
            if kat and any(q in ad for q in (".agac.", ".servi.", ".cali.")): # ağacın uzun gölgesi hücresine sığmaz: kendi siluetinden yere yatırılır
                fc = fig.crop(kutu); ax, ay = cx * B - kutu[0], cy * B - kutu[1]; ky, kx = .14 / .72, 1.25 / .72; g = fc.getchannel("A").transform((int(fc.width * 2.2), fc.height), Image.AFFINE, (1, kx / ky, -kx / ky * ay, 0, 1 / ky, ay - ay / ky), Image.BICUBIC); c = Image.new("RGBA", g.size, (0, 0, 0, 0)); c.putalpha(g)
            elif kat: c.paste((0, 0, 0, 0), (0, 0, max(0, int((cx - 1.4 * 27) * B) - kutu[0]), c.height)) # yandaki hücrenin taşan gölgesi
            if kat: c = c.filter(ImageFilter.GaussianBlur(1.8))
            hucre[kat + ad] = kirp(kucult(c, k), (cx * B - kutu[0]) * k, (cy * B - kutu[1]) * k)
# ── Sancak ── kendi çizimimiz: dalgalı çatal uçlu bez, birliğin türü üstündeki işaretten okunur
S = 4; rg = np.random.default_rng(7)
def bez(kare, ic, ken, w=66, h=46):
    W, H = (w + 14) * S, (h + 22) * S; im = np.zeros((H, W, 4)); yy, xx = np.mgrid[0:H, 0:W] / S
    u = (xx - 4) / w; dal = lambda u: np.sin(u * 5.6 - kare * math.pi / 2) * 4.2 * np.clip(u, 0, 1) ** .8; v = (yy - 8 - dal(u) - 3 * u * u) / h; catal = 1 - .2 * np.abs(1 - np.abs(v - .5) * 2)
    icte = (u >= 0) & (u <= catal) & (v >= 0) & (v <= 1); kenar = icte & ((v < .1) | (v > .9) | (u > catal - .075)); isik = 1 + .3 * np.cos(u * 5.6 - kare * math.pi / 2 + .5) * np.clip(u * 2, 0, 1) - .14 * v
    doku = 1 + .05 * np.sin(xx * 6) * np.sin(yy * 6)
    for k in range(3): im[..., k] = np.where(kenar, ken[k], ic[k]) * isik * doku
    im[..., 3] = icte * 255; o = Image.fromarray(np.clip(im, 0, 255).astype("u1"), "RGBA"); return o
RENK = {"biz": ((44, 128, 146), (238, 224, 190)), "dus": ((168, 48, 32), (44, 24, 18)), "alt": ((206, 156, 52), (96, 24, 30))}
for ad, (ic, ken) in RENK.items():
    for kare in range(4):
        b = bez(kare, ic, ken); T = Image.new("RGBA", (92 * S, 112 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(T); d.rectangle([5 * S, 6 * S, 8 * S, 110 * S], fill=(70, 46, 26, 255)); d.rectangle([5 * S, 6 * S, 6 * S, 110 * S], fill=(134, 96, 58, 255)); d.ellipse([3 * S, 0, 10 * S, 7 * S], fill=(224, 182, 84, 255))
        gol = Image.new("RGBA", T.size, (0, 0, 0, 0)); gol.paste((12, 7, 4, 150), (5 * S, 3 * S), b.getchannel("A")); T2 = Image.alpha_composite(gol.filter(ImageFilter.GaussianBlur(2 * S)), T); T2.alpha_composite(b, (4 * S, 2 * S)); hucre[f"sancak.{ad}.{kare}"] = kirp(kucult(T2, 1 / S * .9), 6.5 * .9, 110 * .9)
    if ad != "alt": y = T.copy(); y.alpha_composite(b, (4 * S, 2 * S)); y = y.rotate(-74, Image.BICUBIC, expand=True); y = y.resize((y.width, int(y.height * .72))); hucre[f"kirik.{ad}"] = kirp(kucult(y, .62 / S), y.width * .31 / S, y.height * .36 / S)
gl = Image.open(GLIF).convert("L")
for i in range(6):
    m = gl.crop((i * 128, 0, i * 128 + 128, 128)).resize((34, 34), Image.LANCZOS)
    for ad, r in (("a", (250, 240, 214)), ("k", (74, 18, 22))): c = Image.new("RGBA", (40, 40), (0, 0, 0, 0)); gs = Image.new("RGBA", (40, 40), (20, 10, 6, 0)); q = Image.new("L", (40, 40)); q.paste(m, (3, 3)); gs.putalpha(q.filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: min(255, int(v * (1.1 if ad == "a" else 0))))); c.alpha_composite(gs); f = Image.new("RGBA", (40, 40), r + (0,)); f.putalpha(q); c.alpha_composite(f); hucre[f"im.{ad}.{i}"] = (c, 20, 20)
# ── Etkiler ──
def gurultu(n, sk):
    t = np.zeros((n, n)); a = 1.
    for s in (sk, sk * 2, sk * 4): t += a * np.asarray(Image.fromarray((rg.random((s, s)) * 255).astype("u1")).resize((n, n), Image.BICUBIC), float) / 255; a *= .5
    return t / 1.75
def bulut(ad, n, renk, guc, sk=4, sert=.5):
    yy, xx = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(xx, yy) + (gurultu(n, sk) - .5) * .85; a = np.clip((.62 - r) / sert, 0, 1) ** 1.25 * guc; isik = np.clip(.84 + .3 * gurultu(n, 6) - .2 * (yy + xx * .6), .55, 1.2)
    hucre[ad] = (Image.fromarray(np.dstack([np.clip(c * isik, 0, 255) for c in renk] + [a * 255]).astype("u1"), "RGBA"), n / 2, n * .6)
bulut("toz.0", 96, (214, 176, 126), .8); bulut("toz.1", 96, (206, 166, 116), .8, 5); bulut("kar", 96, (236, 240, 246), .85); bulut("sis", 128, (226, 214, 196), .8, 3, .9); bulut("ez", 96, (66, 44, 26), .9, 6, .7); bulut("kan", 40, (74, 20, 12), .8, 4, .3); bulut("leke", 48, (8, 5, 3), .75, 2, .9)
def ciz(w, h, f, ax, ay, ad): T = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); f(ImageDraw.Draw(T)); hucre[ad] = kirp(kucult(T, 1 / S), ax, ay)
q = lambda *v: [a * S for a in v]
def su(d):
    for i in range(46): a = -math.pi * rg.random(); r = 14 + 34 * rg.random(); x, y = 48 + math.cos(a) * r, 70 + math.sin(a) * r * .9; b = 1 + 2.4 * rg.random(); d.ellipse(q(x - b, y - b, x + b, y + b), fill=(214, 230, 234, 200))
ciz(96, 80, su, 48, 70, "su")
ciz(64, 12, lambda d: (d.line(q(4, 6, 54, 6), fill=(60, 40, 24, 255), width=6), d.polygon(q(53, 2.6, 62, 6, 53, 9.4), fill=(232, 234, 230, 255)), d.polygon(q(1, 1.5, 12, 6, 1, 10.5, 5, 6), fill=(244, 236, 214, 255))), 32, 6, "ok")
ciz(30, 44, lambda d: (d.ellipse(q(12, 37, 27, 43), fill=(16, 10, 5, 90)), d.line(q(17, 40, 9, 10), fill=(66, 44, 26, 255), width=6), d.polygon(q(3, 4, 11, 14, 15, 2), fill=(244, 236, 214, 255))), 17, 40, "sapli")
def toprak(d):
    for i in range(30): a = -math.pi * (.1 + .8 * rg.random()); r = 5 + 26 * rg.random(); x, y = 34 + math.cos(a) * r, 46 + math.sin(a) * r; b = 1 + 2.2 * rg.random(); d.ellipse(q(x - b, y - b, x + b, y + b), fill=(84, 58, 36, 240))
ciz(68, 52, toprak, 34, 46, "toprak")
def cakim(d):
    for i in range(8): a = i * math.pi / 4 + .2; r = 24 if i % 2 == 0 else 13; d.polygon(q(28 + math.cos(a) * r, 28 + math.sin(a) * r, 28 + math.cos(a + 1.5) * 2.4, 28 + math.sin(a + 1.5) * 2.4, 28 + math.cos(a - 1.5) * 2.4, 28 + math.sin(a - 1.5) * 2.4), fill=(255, 240, 196, 255))
ciz(56, 56, cakim, 28, 28, "cakim")
# ── Dizgi ── raf raf, boya göre
sira = sorted(hucre, key=lambda a: (-hucre[a][0].height, a)); x = y = raf = 0; yer = {}
for a in sira:
    w, h = hucre[a][0].size
    if x + w + 1 > GEN: x, y, raf = 0, y + raf + 1, 0
    yer[a] = (x, y); x += w + 1; raf = max(raf, h)
YUK = y + raf + 1; im = Image.new("RGBA", (GEN, YUK), (0, 0, 0, 0))
for a in sira: im.paste(hucre[a][0], yer[a])
im.save(f"{MOB}/assets/meydan/ordu.webp", quality=int(sys.argv[4]) if len(sys.argv) > 4 else 40, alpha_quality=60, method=6)
# ── Tablo ── hücre: x,y,en,boy,çapa x,çapa y
dizi = []; bas = {}
def koy(ad, liste):
    bas[ad] = len(dizi) // 6
    for a in liste: c = hucre[a]; dizi.extend([*yer[a], *c[0].size, round(c[1], 1), round(c[2], 1)])
YA = {"mizrak": ("dur", "w1", "w2", "i1", "i2", "duvar", "v1", "v2"), "azap": ("dur", "w1", "w2", "v1", "v2"), "okcu": ("dur", "w1", "w2", "yay", "sal")}; AT = {"agir": ("dur", "g1", "g2", "g3", "g4", "c1", "c2", "vur"), "okcu": ("dur", "g1", "g2", "g3", "g4", "yay0", "yay1")}
for kat in ("", "g."):
    for t in (0, 1):
        for tur, p in AT.items(): koy(f"{kat}{t}.at.{tur}", [f"{kat}{t}.at.{tur}.{z}.{k}" for z in p for k in range(8)])
        for tur, p in YA.items(): koy(f"{kat}{t}.ya.{tur}", [f"{kat}{t}.ya.{tur}.{z}.{k}" for z in p for k in range(8)])
    koy(f"{kat}bey", [f"{kat}2.at.bey.{z}.{k}" for z in ("dur", "g1", "g2", "g3", "g4", "vur") for k in range(8)])
YUV = [round(v, 1) for ad in [a for t in (0, 1) for q, l in (("at", AT), ("ya", YA)) for tur, p in l.items() for z in p for k in range(8) for a in [f"{t}.{q}.{tur}.{z}.{k}"]] + [f"2.at.bey.{z}.{k}" for z in ("dur", "g1", "g2", "g3", "g4", "vur") for k in range(8)] for v in basyer[ad]]
koy("at", [f"at.{o}.{z}.{k}" for o in ("doru", "yagiz", "al", "kir", "ak") for z in ("dur", "g1", "g2", "g3", "g4", "vur") for k in range(8)])
koy("bas", [f"bas.{t}.{tur}.{c}.{k}" for t in (0, 1) for tur in ("mizrak", "azap", "okcu", "atliokcu", "agir") for c in range(4) for k in range(8)] + [f"bas.2.bey.0.{k}" for k in range(8)])
koy("yer", [f"yer.{t}.{i}" for t in (0, 1) for i in range(4)])
DOGA = [("agac", 2), ("servi", 1), ("cali", 2), ("kaya", 2)]
for m in ("bahar", "yaz", "kis"): koy(f"doga.{m}", [f"doga.{m}.{a}.{i}" for a, n in DOGA for i in range(n)] + [f"g.doga.{m}.{a}.{i}" for a, n in DOGA for i in range(n)] + [f"doga.{m}.ot.{i}" for i in range(3)])
koy("cadir", [f"{g}cadir.{t}.{o}" for g in ("", "g.") for t in (0, 1) for o in range(4)]); koy("bosat", [f"{g}bosat.{p}.{y}" for g in ("", "g.") for p in ("g1", "g3") for y in ("sag", "sol")]); koy("sancak", [f"sancak.{a}.{k}" for a in ("alt", "biz", "dus") for k in range(4)]); koy("kirik", ["kirik.biz", "kirik.dus"]); koy("im", [f"im.{a}.{i}" for a in "ak" for i in range(6)])
koy("etki", ["toz.0", "toz.1", "kar", "sis", "su", "ok", "sapli", "toprak", "cakim", "ez", "kan", "leke"])
open(f"{MOB}/lib/meydan-yaprak.ts", "w").write("// Üretilir: scripts/gorsel/meydan_paket.py. Hücre: x, y, en, boy, çapa x, çapa y (36 px = 1 metre; gölgeler GOLGE_OLCEK ölçeğinde).\nexport const YAPRAK_PX = 36, GOLGE_OLCEK = " + str(GOL) + ", BAS_OLCEK = " + str(BASK) + ";\nexport const YAPRAK_BAS = " + json.dumps(bas) + " as const;\n// prettier-ignore\nexport const YAPRAK: number[] = [" + ",".join(f"{v:g}" for v in dizi) + "];\n// Başın yeri: gövde hücresi başına çapadan x, y (px)\n// prettier-ignore\nexport const BAS_YERI: number[] = [" + ",".join(f"{v:g}" for v in YUV) + "];\n")
import os; print("ORDU", im.size, os.path.getsize(f"{MOB}/assets/meydan/ordu.webp"), "hücre", len(dizi) // 6)
