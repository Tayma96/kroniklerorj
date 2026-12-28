"""Diyar maketi 1/3 — arazi: haritadaki kıyının içinde sıradağ, yayla ve yanardağ yükseltip akarsuyla aşındırır (dış veri yok).
Kullanım: python arazi.py <ara klasör>   (gerekenler: numpy, scipy, numba, pillow)"""
import sys, os, json, heapq, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from numba import njit
KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
CIK = sys.argv[1]; os.makedirs(CIK, exist_ok=True)
W, H = 1536, 1024
rng = np.random.default_rng(1243)

im = np.asarray(Image.open(KOK + "/assets/map/anadolu.webp").convert("RGB")).astype(float) / 255
b = np.stack([nd.gaussian_filter(im[..., i], 4) for i in range(3)], -1)
r, g, bl = b[..., 0], b[..., 1], b[..., 2]
# Deniz koyu ve mavi/yeşile çalar; kara ya sıcak renkli ya da açıktır.
kara = (r > bl * 0.86) & (b.max(-1) > 0.17) | (b.max(-1) > 0.245)
kara[:18] = kara[-18:] = 0; kara[:, :28] = kara[:, -28:] = 0
et, n = nd.label(kara); boy = nd.sum(kara, et, range(1, n + 1)); kara = et == 1 + int(np.argmax(boy))
kara = nd.binary_fill_holes(kara); kara = nd.binary_opening(kara, iterations=3)
et, n = nd.label(kara); boy = nd.sum(kara, et, range(1, n + 1)); kara = et == 1 + int(np.argmax(boy))

# Beylik sınırları (harita resmindeki krem çizgiler)
SINIR = [
    [(338, 60), (335, 98), (332, 140), (350, 190), (367, 220), (363, 273)],
    [(585, 70), (573, 100), (585, 135), (560, 170), (575, 210), (555, 250), (553, 272)],
    [(90, 312), (125, 312), (165, 318), (220, 285), (290, 270), (363, 273)],
    [(363, 273), (410, 283), (430, 310), (455, 325)],
    [(455, 325), (500, 300), (553, 272)],
    [(553, 272), (590, 265), (640, 295), (652, 322), (710, 308), (745, 330), (790, 335)],
    [(455, 325), (470, 380), (440, 430), (430, 480), (405, 510), (400, 540)]]
c = Image.new("L", (900, 600), 0); d = ImageDraw.Draw(c)
for s in SINIR: d.line(s, fill=255, width=3)
parca, n = nd.label(~(np.asarray(c) > 0) & kara)
TOHUM = {"demirhan": (300, 372), "yenisehir": (460, 190), "gumushisar": (665, 205), "aksehir": (220, 190), "karahisar": (590, 382)}
bolge = np.zeros((600, 900), int)
seeds = np.zeros((600, 900), int)
for i, (k, (x, y)) in enumerate(TOHUM.items()): seeds[(parca == parca[y, x]) & kara] = i + 1
idx = nd.distance_transform_edt(seeds == 0, return_distances=False, return_indices=True)
bolge = seeds[idx[0], idx[1]]

def buyut(a, o=1):
    zy, zx = np.mgrid[0:H, 0:W]
    return nd.map_coordinates(a.astype(float), [(zy + .5) * 600 / H - .5, (zx + .5) * 900 / W - .5], order=o, mode="nearest")
def gurultu(olcek, tohum, okt=5, k=0.5):
    out = np.zeros((H, W)); amp = 1.0; g = np.random.default_rng(tohum)
    for _ in range(okt):
        nx, ny = int(np.ceil(W / olcek)) + 4, int(np.ceil(H / olcek)) + 4
        t = g.standard_normal((ny, nx)); zy, zx = np.mgrid[0:H, 0:W]
        out += amp * nd.map_coordinates(t, [zy / olcek + 1, zx / olcek + 1], order=3, mode="reflect"); amp *= k; olcek = max(2.2, olcek / 2)
    return out / out.std()

# Kıyı: resimdeki yumuşak hat ince gürültüyle girinti çıkıntı kazanır.
sdf = buyut(nd.distance_transform_edt(kara) - nd.distance_transform_edt(~kara)) * W / 900
sdf += gurultu(60, 3, 5) * 5.5
K = sdf > 0
et, n = nd.label(K); boy = nd.sum(K, et, range(1, n + 1)); ana = et == 1 + int(np.argmax(boy))
K = nd.binary_fill_holes(ana)
# Kıyıya yakın birkaç adacık
ada = np.zeros_like(K); zy, zx = np.mgrid[0:H, 0:W]
for x, y, rr in [(48, 352, 13), (45, 208, 11), (225, 525, 11), (352, 535, 9), (677, 525, 12), (855, 342, 13), (833, 92, 10), (613, 48, 10), (255, 40, 8), (787, 530, 7), (545, 42, 9)]:
    ada |= (np.hypot((zx * 900 / W - x), (zy * 600 / H - y) * 1.25) + gurultu(26, x + y, 4) * 2.1) < rr
K = K | ada
bol = np.where(K, np.rint(buyut(bolge, 0)).astype(int), 0)

# Yükselme hızı: yer kabuğu kuzey–güney sıkışır, kıvrımlar doğu–batı uzanır. Beylik sınırı bu hesaba GİRMEZ (bol yalnız boyama içindir).
# Kuzeyde kıyıya koşut, birbirini aşan kademeli sırtlar; güneyde kıyı yayı ve kuzeydoğuya ayrılan kolu; arada doğuya yükselen yayla; tek tük yanardağ.
XX, YY = (zx + .5) * 900 / W, (zy + .5) * 600 / H
# Kıvrım hattı bükülsün diye uzay gürültüyle eğrilir.
wx_, wy_ = XX + gurultu(150, 41, 3) * 9 + gurultu(38, 43, 3) * 3, YY + gurultu(150, 42, 3) * 9 + gurultu(38, 44, 3) * 3
def sirt(hat):  # en yakın noktanın uzaklığı ve hat boyunca yeri (0–1)
    p = np.array(hat, float); L = np.hypot(*np.diff(p, axis=0).T); top = np.r_[0, np.cumsum(L)]; en = np.full((H, W), 1e9); yer = np.zeros((H, W))
    for i in range(len(L)):
        d_ = (p[i + 1] - p[i]) / L[i]; t = np.clip((wx_ - p[i, 0]) * d_[0] + (wy_ - p[i, 1]) * d_[1], 0, L[i]); u = np.hypot(wx_ - p[i, 0] - d_[0] * t, wy_ - p[i, 1] - d_[1] * t)
        m = u < en; en[m] = u[m]; yer[m] = (top[i] + t[m]) / top[-1]
    return en, yer
# (hat, [(yer, güç)…] sırt boyunca alçalıp yükselen çizgi: düşük değerler geçit ve boyundur, yarı genişlik)
SIRA = [([(40, 232), (120, 246), (200, 262), (285, 240), (350, 196), (392, 158)], [(0, .25), (.2, .62), (.36, .3), (.55, .7), (.74, .95), (.88, .5), (1, .1)], 21),
        ([(262, 92), (325, 112), (390, 122), (455, 126), (530, 134), (585, 178), (640, 176)], [(0, .1), (.16, .95), (.3, .6), (.46, .22), (.6, .62), (.8, 1.0), (.92, .45), (1, .1)], 20),
        ([(560, 92), (640, 80), (715, 128), (790, 152), (850, 196)], [(0, .1), (.24, .5), (.42, .3), (.62, .85), (.8, .55), (1, .2)], 20),
        ([(70, 428), (150, 436), (235, 452), (330, 470), (420, 484), (510, 470), (600, 482)], [(0, .2), (.14, .7), (.27, .35), (.42, .5), (.56, .7), (.68, .85), (.79, .3), (.9, .5), (1, .1)], 24),
        ([(590, 455), (650, 444), (705, 424), (752, 384), (800, 330)], [(0, .1), (.24, .72), (.42, .45), (.58, .22), (.76, .7), (1, .15)], 21)]
yayla = np.clip(nd.distance_transform_edt(K) / 95, 0, 1); yayla = yayla * yayla * (3 - 2 * yayla)
U = .035 + yayla * (.02 + .045 * XX / 900)
for no, (hat, guc, gen) in enumerate(SIRA):
    m, t = sirt(hat); g_ = np.interp(t, *zip(*guc)); g_ = nd.gaussian_filter(g_, 10)
    U += g_ * (.62 * np.exp(-(m / gen) ** 2) + .30 * np.exp(-(m / (gen * 2.5)) ** 1.6))
# Yanardağ: tek başına, içbükey yamaçlı koni
KONI = [(548, 398, .95, 11), (768, 232, 1.15, 13), (246, 322, .5, 10)]
# Alçak tepe öbekleri: güneybatı–kuzeydoğu çizgili, eşikli gürültü
cap = nd.rotate(np.pad(gurultu(46, 21, 3), 420, mode="reflect"), 28, reshape=False, order=1); cap = nd.gaussian_filter(cap, (3, 16)); cap = nd.rotate(cap, -28, reshape=False, order=1)[420:420 + H, 420:420 + W]; cap /= cap.std()
U += .13 * np.clip(cap - .35, 0, 1.6) * np.clip(gurultu(210, 23, 2) + .5, 0, 1.4)
U *= np.exp(.26 * gurultu(120, 9, 4))
for x, y, g_, r in KONI: u = np.hypot(XX - x, YY - y) * (1 + .06 * gurultu(60, int(x), 3)); U += g_ * (.8 * np.exp(-u / r) + .2 * np.exp(-(u / (r * 2.6)) ** 2))
# Yerleşimin altı oturulur olsun: şehir ve köyde yükselme kesilir (su oraya toplanır), kalenin tepesi biraz yükselir.
YERLER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "yerler.json")))
for p in YERLER:
    u = np.hypot(zx - p["x"], zy - p["y"])
    if p["kind"] == "kale": U += .30 * np.exp(-(u / 17) ** 2)
    else: U *= 1 - .86 * np.exp(-(u / (52 if p["kind"] == "şehir" else 34)) ** 2)
GOL = (508, 190); gol = (np.hypot((zx * 900 / W - GOL[0]) / 1.65, zy * 600 / H - GOL[1]) + gurultu(40, 77, 4) * 2.0) < 15
gol2 = (np.hypot((zx * 900 / W - 385) / 1.0, (zy * 600 / H - 402) / 1.5) + gurultu(34, 78, 4) * 1.8) < 9.5
GOLLER = (gol | gol2) & K

@njit(cache=False)
def akis(z, sabit, W, H):
    N = W * H; INF = 1e18; dolu = np.full(N, INF); rcv = np.arange(N); sira = np.empty(N, np.int64); n = 0
    kap = np.zeros(N, np.uint8); q = [(0.0, 0)]; q.pop()
    for i in range(N):
        if sabit[i]: heapq.heappush(q, (z[i], i)); dolu[i] = z[i]; kap[i] = 1
    while q:
        h, i = heapq.heappop(q); sira[n] = i; n += 1; x = i % W; y = i // W
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                X = x + dx; Y = y + dy
                if X < 0 or Y < 0 or X >= W or Y >= H: continue
                j = Y * W + X
                if kap[j]: continue
                kap[j] = 1; rcv[j] = i; dolu[j] = max(z[j], h + 1e-7); heapq.heappush(q, (dolu[j], j))
    # en dik iniş (dolmuş yüzeyde)
    for i in range(N):
        if sabit[i]: continue
        x = i % W; y = i // W; en = 0.0
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                X = x + dx; Y = y + dy
                if (dx == 0 and dy == 0) or X < 0 or Y < 0 or X >= W or Y >= H: continue
                j = Y * W + X; e = (dolu[i] - dolu[j]) / (1.41421356 if dx and dy else 1.0)
                if e > en: en = e; rcv[i] = j
    return dolu, rcv, sira[:n]
@njit(cache=False)
def asindir(z, rcv, sira, F0, m, A, W, U, dt, sabit):
    for k in range(sira.size - 1, -1, -1):
        i = sira[k]
        if rcv[i] != i: A[rcv[i]] += A[i]
    for k in range(sira.size):
        i = sira[k]
        if sabit[i]: continue
        j = rcv[i]; dist = 1.0 if (abs(i - j) == 1 or abs(i - j) == W) else 1.41421356
        F = F0 * A[i] ** m / dist
        z[i] = (z[i] + dt * U[i] + F * z[j]) / (1 + F)
    return z, A

def evrim(z, K, U, gol, adim, Kf, dif, dx):
    h, w = z.shape; sab = (~K).ravel().copy(); U = np.where(gol, 0, U)  # göl suyu tutmaz: ayağından taşar, ırmak denize iner
    for t in range(adim):
        dolu, rcv, sira = akis(z.ravel().copy(), sab, w, h)
        A = np.ones(w * h) * dx * dx; zz, A = asindir(np.maximum(z.ravel(), dolu) if t % 5 == 0 else z.ravel().copy(), rcv, sira, Kf / dx, .5, A, w, U.ravel(), 1.0, sab)
        z = zz.reshape(h, w)
        # yamaç sürünmesi: uçurum eşiği üstünde güçlü
        L = nd.laplace(z); z = np.where(K, z + dif * L, z)
    return z, A.reshape(h, w), rcv, sira

k = 2; kuc = lambda a, o=1: nd.zoom(a.astype(float), 1 / k, order=o)[:H // k, :W // k]
K2, G2 = K[::k, ::k], GOLLER[::k, ::k]; U2 = U[::k, ::k] * .012
z = np.where(K2, .02 + .03 * np.abs(gurultu(40, 5, 4)[::k, ::k]) + U2 * 6, 0.0)
z, A, _, _ = evrim(z, K2, U2, G2, 260, .055, .05, 2.0)
print("kaba", z.max(), np.percentile(z[K2], [10, 50, 90, 99]))
Z = nd.zoom(z, k, order=3); Z = np.where(K, np.maximum(Z, .002), 0)
Z += np.where(K & ~GOLLER, .004 * gurultu(14, 31, 4) * np.clip(Z * 5, .1, 1.3), 0); Z = np.where(K, np.maximum(Z, .002), 0)
Z, A, rcv, sira = evrim(Z, K, U * .012 * .5, GOLLER, 45, .032, .035, 1.0)
print("ince", Z.max(), np.percentile(Z[K], [10, 50, 90, 99]), A.max())
np.savez_compressed(CIK + "/arazi.npz", z=Z.astype("f4"), A=A.astype("f4"), rcv=rcv.astype("i4"), K=K, bol=bol.astype("u1"), gol=GOLLER, U=U.astype("f4"))
gx, gy = np.gradient(Z)[1], np.gradient(Z)[0]; s = 60; nrm = np.sqrt(1 + (s * gx) ** 2 + (s * gy) ** 2); sh = np.clip((.5 * s * gx + .5 * s * gy + .7) / nrm, 0, 1)
rgb = np.stack([sh] * 3, -1) * 255; rgb[~K] = (20, 40, 60); rgb[GOLLER] = (40, 90, 120); rgb[(A > 2500) & K] = (60, 120, 190)
Image.fromarray(rgb.astype("u1")).save(CIK + "/arazi.png")
