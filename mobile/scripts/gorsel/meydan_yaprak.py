# Meydan yaprağını paketler: birlik.png (meydan_birlik.py) + gölge, toz, ok, halka gibi etkiler → assets/meydan/birlik.webp;
# zeminler (meydan_arazi.py) → assets/meydan/<yer>-<mevsim>.webp. Kullanım: python3 meydan_yaprak.py <birlik.png> <zemin klasörü>
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, ZEM = sys.argv[1:3]; OUT = os.path.join(os.path.dirname(__file__), "../../assets/meydan"); os.makedirs(OUT, exist_ok=True)
OLCEK = 1.25 # yaprak pikseli / mantıksal piksel (lib/meydan-sahne.ts ile aynı)
W, H, EH = 1536, 1120, 128; K = 2
b = Image.open(SRC).convert("RGBA"); assert b.size == (W * K, H * K)
yap = Image.new("RGBA", (W * K, (H + EH) * K), (0, 0, 0, 0))
# ayak altı gölgeleri figürle birlikte pişer: çalışma anında ek çizim yok
g = Image.new("L", (W * K, H * K), 0); d = ImageDraw.Draw(g)
def golge(cx, cy, rx, ry, a): d.ellipse([(cx - rx) * K, (cy - ry) * K, (cx + rx) * K, (cy + ry) * K], fill=a)
for r in range(6):
    for c in range(16):
        k = c % 8; yatay = abs(math.sin(k * math.pi / 4)); golge(c * 96 + 52, r * 96 + 74, 14 + 20 * yatay, 13 - 5 * yatay, 105)
for i in range(72): golge(i % 19 * 80 + 43, 576 + i // 19 * 80 + 64, 13, 6, 110)
for i in range(6): golge(i * 96 + 48, 1024 + 56, 26 if i % 3 < 2 else 40, 11, 80)
yap.paste(Image.merge("RGBA", [Image.new("L", g.size, 12), Image.new("L", g.size, 8), Image.new("L", g.size, 6), g.filter(ImageFilter.GaussianBlur(3.2))]), (0, 0)); yap.alpha_composite(b)
rg = np.random.default_rng(7); y0 = H * K
def gurultu(n, sk):
    t = np.zeros((n, n)); a = 1.
    for s in (sk, sk * 2, sk * 4): t += a * np.asarray(Image.fromarray((rg.random((s, s)) * 255).astype("u1")).resize((n, n), Image.BICUBIC), float) / 255; a *= .5
    return t / 1.75
def bulut(x, boy, renk, guc, tohum_sk=4):
    n = boy * K; yy, xx = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(xx, yy) + (gurultu(n, tohum_sk) - .5) * .85
    a = np.clip((.66 - r) / .5, 0, 1) ** 1.25 * guc; isik = np.clip(.86 + .22 * gurultu(n, 6) - .14 * (yy + xx), .6, 1.15)
    im = np.dstack([np.clip(c * isik, 0, 255) for c in renk] + [a * 255]).astype("u1"); yap.alpha_composite(Image.fromarray(im, "RGBA"), (x * K, y0))
bulut(0, 128, (196, 160, 112), .72); bulut(128, 128, (232, 236, 242), .8); bulut(256, 128, (214, 216, 212), .85, 3) # toz · kar tozu · sis
e = Image.new("RGBA", (W * K, EH * K), (0, 0, 0, 0)); d = ImageDraw.Draw(e); S = lambda *v: [q * K for q in v]
# 384: su sıçraması
for i in range(46): a = -math.pi * rg.random(); r = 14 + 34 * rg.random(); x, y = 432 + math.cos(a) * r, 74 + math.sin(a) * r * .9; q = 1 + 2.6 * rg.random(); d.ellipse(S(x - q, y - q, x + q, y + q), fill=(206, 222, 226, int(120 + 110 * rg.random())))
d.arc(S(398, 62, 466, 90), 0, 360, fill=(214, 226, 230, 150), width=4)
# 480: uçan ok (sağa bakar), 560: saplanmış ok, 592: toprak sıçraması
d.line(S(486, 20, 540, 20), fill=(74, 50, 30, 255), width=5); d.polygon(S(540, 16, 552, 20, 540, 24), fill=(214, 214, 206, 255)); d.polygon(S(484, 14, 496, 20, 484, 26, 490, 20), fill=(236, 226, 204, 255))
d.line(S(576, 58, 568, 22), fill=(66, 44, 26, 255), width=5); d.polygon(S(562, 16, 570, 26, 575, 14), fill=(236, 226, 204, 255)); d.ellipse(S(568, 54, 588, 62), fill=(20, 12, 6, 90))
for i in range(26): a = -math.pi * (.15 + .7 * rg.random()); r = 6 + 22 * rg.random(); x, y = 624 + math.cos(a) * r, 52 + math.sin(a) * r; q = 1 + 2 * rg.random(); d.ellipse(S(x - q, y - q, x + q, y + q), fill=(92, 66, 42, 230))
# 672: çakım (çelik çeliğe)
for i in range(8): a = i * math.pi / 4 + .2; r = 26 if i % 2 == 0 else 15; d.polygon(S(704 + math.cos(a) * r, 32 + math.sin(a) * r, 704 + math.cos(a + 1.5) * 3, 32 + math.sin(a + 1.5) * 3, 704 + math.cos(a - 1.5) * 3, 32 + math.sin(a - 1.5) * 3), fill=(255, 236, 190, 255))
# 768: oyuncunun halkası (yere yatık), 1024: düşmüş sancak bizim / düşman
d.ellipse(S(774, 10, 1018, 118), outline=(24, 14, 4, 120), width=14); d.ellipse(S(774, 8, 1018, 116), outline=(232, 190, 96, 235), width=7); d.ellipse(S(786, 16, 1006, 108), outline=(232, 190, 96, 110), width=3)
yap.alpha_composite(e.filter(ImageFilter.GaussianBlur(.6)), (0, y0))
for i, hc in enumerate((4, 8)):
    s = b.crop((hc * 128 * K, 896 * K, (hc + 1) * 128 * K, 1024 * K)).rotate(-78, Image.BICUBIC); s = s.resize((s.width, int(s.height * .7)), Image.LANCZOS); yap.alpha_composite(s, ((1024 + i * 128) * K, y0 + 20 * K))
im = yap.resize((int(W * OLCEK), int((H + EH) * OLCEK)), Image.LANCZOS); im.save(f"{OUT}/birlik.webp", quality=74, alpha_quality=82, method=6); top = os.path.getsize(f"{OUT}/birlik.webp"); print("birlik", im.size, top)
for y in ("ova", "tepe", "dere", "orman"):
    for m in ("bahar", "yaz", "kis"):
        a = np.asarray(Image.open(f"{ZEM}/{y}_{m}.png").convert("RGB"), float) / 255; n = a.shape[0]
        if y == "tepe": # sırtın ışıklı yüzü ve gölgeli eteği: kuşbakışında yükselti okunur
            yy, xx = np.mgrid[0:n, 0:n] / n; wx = (xx - .5) * 32; wy = (.5 - yy) * 32 / .695; t = (wy - 8.2 - wx * .16 + np.sin(wx * .5) * .8) / 3.6
            a = a * (1 + .34 * np.exp(-((t - .1) / .5) ** 2) - .42 * np.exp(-((t + 1.25) / .7) ** 2) * (1 - .25 * np.cos(wx * .9)))[..., None]
        yy, xx = np.mgrid[0:n, 0:n] / n * 2 - 1; a *= (1 - .3 * np.clip(np.hypot(xx, yy) - .75, 0, 1))[..., None]
        p = f"{OUT}/{y}-{m}.webp"; Image.fromarray((np.clip(a, 0, 1) * 255).astype("u1")).resize((640, 640), Image.LANCZOS).save(p, quality=52, method=6); top += os.path.getsize(p); print(y, m, os.path.getsize(p))
print("TOPLAM", top)
