# Canlı meydanın toprağı: yer × mevsim renk haritaları (130×130 m) + yakında netleşen döşeme dokusu + ufuk şeridi. Kendi çizimimiz, dış varlık yok.
# python3 meydan_yer.py <mobile/assets/meydan>
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; rg = np.random.default_rng(11); top = 0
def yaz(im, ad, q):
    global top; p = f"{OUT}/{ad}.webp"; im.save(p, quality=q, method=6); top += os.path.getsize(p); print(ad, im.size, os.path.getsize(p))
def gur(n, sk, okt=4, tasi=True): # döşenebilir gürültü
    t = np.zeros((n, n)); a, top_ = 1., 0
    for o in range(okt):
        s = sk * 2 ** o; g = rg.random((s, s)); g = np.pad(g, 2, mode="wrap") if tasi else np.pad(g, 2, mode="edge"); im = Image.fromarray((g * 255).astype("u1")).resize((n * (s + 4) // s, n * (s + 4) // s), Image.BICUBIC); k = (im.width - n) // 2; t += a * np.asarray(im, float)[k:k + n, k:k + n] / 255; top_ += a; a *= .5
    return t / top_
# ── Döşeme: nötr gri çevresinde, renk haritasının üstüne "overlay" biner ──
def dose(ad, n, kar):
    N = n * 2; z = gur(N, 24, 4); taban = 96 + 60 * (z - .5); im = Image.fromarray(np.dstack([taban * 1.02, taban * .98, taban * .9]).clip(0, 255).astype("u1")); d = ImageDraw.Draw(im); m = gur(N, 5, 3)
    K = 15000 if not kar else 900; ys = np.sort(rg.random(K)) * N; xs = rg.random(K) * N
    for i in range(K // 9 if not kar else 60): # taş ve kesek
        x, y, r = rg.random() * N, rg.random() * N, 1.5 + 5 * rg.random() ** 3; v = int(120 + 60 * rg.random())
        for ox in (0, -N if x > N / 2 else N): d.ellipse([x + ox - r * 1.2, y - r * .3, x + ox + r * 1.8, y + r], fill=(52, 48, 44)); d.ellipse([x + ox - r, y - r * .8, x + ox + r, y + r * .7], fill=(v, v - 4, v - 14))
    for x, y in zip(xs, ys):
        sik = m[int(y) % N, int(x) % N]
        if sik < .42 + .1 * rg.random(): continue
        h = (9 + 17 * rg.random()) * (.6 + sik); eg = rg.normal(0, .35) * h + 2; v = 118 + 84 * rg.random(); r = (v * (1.0 + .1 * rg.random()), v, v * .74) if not kar else (120, 108, 88)
        for ox in (0, -N, N):
            if -30 < x + ox < N + 30:
                for oy in (0, N) if y < 40 else (0,):
                    a = (x + ox, y + oy); d.line([a[0] + 2.5, a[1] + 1, a[0] + h * .55, a[1] + 2], fill=(44, 40, 34), width=2); d.line([a, (a[0] + eg * .4, a[1] - h * .6)], fill=tuple(int(c * .74) for c in r), width=3); d.line([(a[0] + eg * .4, a[1] - h * .6), (a[0] + eg, a[1] - h)], fill=tuple(int(min(255, c * 1.12)) for c in r), width=2)
    a = np.asarray(im.resize((n, n), Image.LANCZOS), float); g = a.mean(2); alc = np.asarray(Image.fromarray(np.pad(g, n // 2, mode="wrap").clip(0, 255).astype("u1")).filter(ImageFilter.GaussianBlur(26)), float)[n // 2:n // 2 + n, n // 2:n // 2 + n]
    a = a.mean(2, keepdims=True) * .72 + a * .28; alc = alc; a = 127 + (a - alc[..., None]) * (.92 if not kar else .8); yaz(Image.fromarray(a.clip(0, 255).astype("u1")), ad, 40 if not kar else 36)
dose("dose-ot", 512, False); dose("dose-kar", 384, True)
# ── Renk haritası: x ±65, y −50…+80 m ──
n = 640; yy, xx = np.mgrid[0:n, 0:n]; X = (xx / n - .5) * 130; Y = 80 - yy / n * 130
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
PAL = dict(bahar=("#56633a", "#75804c", "#8f8a5e", "#846a4c"), yaz=("#7d7040", "#a08a50", "#bda465", "#8f6d4a"), kis=("#b9c0c8", "#d6dbe0", "#a39c90", "#7a6857"))
DERE = [(-65, -2.5), (-38, -3.3), (-11.4, -3.8), (0, 1.1), (11.4, 6), (22.8, 3.3), (38, 1.1), (65, 4)]
def dereY(x): # benzetimdeki kırık çizginin köşeleri yuvarlatılmış hâli
    return sum(_dereY(np.clip(x + d, -64.9, 64.9)) for d in (-3, -1.5, 0, 1.5, 3)) / 5
def _dereY(x):
    i = np.clip(np.searchsorted([p[0] for p in DERE], x) - 1, 0, len(DERE) - 2); a = np.array(DERE); u = (x - a[i, 0]) / (a[i + 1, 0] - a[i, 0]); return a[i, 1] + (a[i + 1, 1] - a[i, 1]) * u
yum = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
for m, (r0, r1, r2, tp) in PAL.items():
    rg = np.random.default_rng(5); g1, g2, g3, g4 = gur(n, 4, 5, False), gur(n, 13, 5, False), gur(n, 60, 3, False), gur(n, 7, 4, False)
    for y in ("ova", "tepe", "dere", "orman"):
        a = hx(r0) + (hx(r1) - hx(r0)) * yum(g1 + (g3 - .5) * .35, .36, .64)[..., None]; a += (hx(r2) - a) * (yum(g2, .52, .74) * .75)[..., None]
        kat = lambda a, r, w: a + (hx(r) - a) * np.clip(w, 0, 1)[..., None]
        # uzaktaki tarlalar: evlekleri başka yöne sürülmüş parseller, arası taş duvar
        tar = yum(Y + (g1 - .5) * 40, 42, 54); px, py = X + Y * .18 + (g4 - .5) * 9, Y - X * .1 + (g1 - .5) * 12; ix, iy = np.floor(px / 17), np.floor(py / 11); h = np.modf(np.abs(np.sin(ix * 12.98 + iy * 78.2) * 43758.5))[0]; ev = np.sin(np.where(h > .5, px, py) * 4.2) * .5 + .5
        tr = {"bahar": ("#6b7a44", "#84704e", "#8f9058"), "yaz": ("#bfa468", "#8c7450", "#a08a58"), "kis": ("#dfe4e8", "#c3c5c6", "#cfd5da")}[m]; tc = np.where((h < .4)[..., None], hx(tr[0]), np.where((h < .72)[..., None], hx(tr[1]), hx(tr[2]))) * (.9 + .16 * ev[..., None]); a += (tc - a) * (tar * .6)[..., None]
        sinir = np.minimum(np.abs(px / 17 - np.round(px / 17)) * 17, np.abs(py / 11 - np.round(py / 11)) * 11); a = kat(a, "#5a5138" if m != "kis" else "#8d9296", (1 - yum(sinir + (g3 - .5), .25, .9)) * tar * .34)
        # yol: meydanı boydan geçer, tekerlek izi çift
        yx = -15 + 9 * np.sin(Y * .055 + .7) + 3 * np.sin(Y * .13); u = np.abs(X - yx) + (g3 - .5) * 1.6; a = kat(a, tp, (1 - yum(u, 1.1, 2.6)) * .85); a *= (1 - .2 * np.exp(-((u - .85) / .28) ** 2))[..., None]
        # çiğnenmiş orta
        a = kat(a, tp, np.exp(-(Y / 9) ** 2) * (.2 + .75 * yum(g4, .42, .66)) * .8)
        if y == "dere":
            q = np.abs(Y - dereY(X) + (g2 - .5) * 1.6); a = kat(a, "#8d7a58" if m != "kis" else "#8a8479", 1 - yum(q, 3.2, 5.2)); a = kat(a, "#5d4b36", (1 - yum(q, 2.7, 3.5)) * .9); s = 1 - yum(q, 2.2, 3); a = kat(a, "#5f7468" if m != "kis" else "#6d8a98", s); a = kat(a, "#33463f" if m != "kis" else "#4a6b7c", (1 - yum(q, .4, 2.2)) * .8); a += (s * 34 * yum(np.sin(X * 1.1 + g3 * 14 + q * 3), .75, 1))[..., None]
        if y == "tepe":
            k = np.clip(1 - np.abs(Y) / 9, 0, 1); a = kat(a, "#b3a27c" if m != "kis" else "#eef1f4", yum(k + (g3 - .5) * .6, .55, 1) * .75); a = kat(a, "#6b5f4a", yum(g3 * k * 2, .95, 1.3) * .7)
        if y == "orman":
            k = yum(np.abs(X) + (g1 - .5) * 16 + (g2 - .5) * 8, 21, 27) * (1 - yum(Y + (g1 - .5) * 20, 40, 52)); a = kat(a, "#3b4024" if m != "kis" else "#8a9094", k * .62); a *= (1 - .22 * k * yum(g3, .4, .62))[..., None]
        a *= (.92 + .16 * g3)[..., None]; yaz(Image.fromarray(a.clip(0, 255).astype("u1")), f"yer-{y}-{m}", 46)
# ── Ufuk: katman katman soluk sıradağ, saydam üst ──
W, H = 1400, 190; im = np.zeros((H, W, 4)); x = np.arange(W)
rg = np.random.default_rng(9)
doku = gur(1408, 9, 5)[:H, :W]
for kat, (tb, gen, rk, al) in enumerate(((58, 62, (176, 146, 136), 225), (98, 44, (142, 116, 106), 240), (138, 26, (104, 90, 72), 255))):
    p = gur(1408, 4 + kat * 3, 7)[7, :W]; p = (p - p.min()) / (p.max() - p.min()); s = tb - (p - .35) * gen; eg = np.convolve(np.pad(np.gradient(s), 9, mode="edge"), np.ones(19) / 19, "valid")
    Yg = np.arange(H)[:, None]; w = np.clip(Yg - s[None], 0, 1); isik = 1 + np.clip(eg * -.35, -.16, .2)[None] + (doku - .5) * .5; der = np.clip((Yg - s[None]) / 70, 0, 1)
    for k in range(3): c = np.clip(rk[k] * isik + der * (34, 26, 18)[k], 0, 255); im[..., k] = im[..., k] * (1 - w) + c * w
    im[..., 3] = np.maximum(im[..., 3], w * al)
yaz(Image.fromarray(im.clip(0, 255).astype("u1"), "RGBA"), "ufuk", 62); print("TOPLAM", top)
