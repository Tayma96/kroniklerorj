"""Diyar maketi 1/3 — arazi: haritadaki kıyı ve beylik sınırlarından yükselti üretir (akarsu aşındırması; dış veri yok).
Kullanım: python arazi.py <ara klasör>   (gerekenler: numpy, scipy, numba, pillow)"""
import sys, os, heapq, numpy as np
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

# Yükselme hızı: dağ sıraları (resimdeki sıradağ yerleri), ovalar alçak
SIRA = [([(120, 125), (165, 95), (215, 58), (262, 82), (305, 118)], 1.0, 30), ([(365, 118), (405, 78), (445, 56), (500, 78), (548, 108)], 1.15, 32),
        ([(608, 142), (650, 100), (697, 66), (745, 96), (782, 135), (822, 205)], 1.3, 34), ([(150, 335), (235, 306), (320, 286), (395, 308)], .85, 24),
        ([(478, 345), (525, 312), (590, 292), (650, 318), (705, 332), (770, 372)], 1.12, 30), ([(105, 452), (165, 432), (225, 462), (290, 500), (360, 492)], .95, 27),
        ([(440, 470), (500, 492), (548, 520), (610, 478), (680, 468), (735, 500)], .95, 28), ([(368, 215), (362, 260), (395, 285)], .55, 18), ([(562, 175), (572, 235), (545, 280)], .7, 20)]
U = np.full((H, W), .10)
for hat, g_, gen in SIRA:
    cc = Image.new("L", (900, 600), 0); ImageDraw.Draw(cc).line(hat, fill=255, width=2)
    m = nd.distance_transform_edt(np.asarray(cc) == 0); m = buyut(m) + gurultu(110, int(hat[0][0]), 3) * 6
    U = np.maximum(U, g_ * np.exp(-(np.maximum(m, 0) / gen) ** 2 * .9))
U *= np.exp(.34 * gurultu(150, 9, 4)); U += .05 * np.clip(gurultu(70, 21, 3), 0, 3)
for x, y in TOHUM.values(): U *= 1 - .8 * np.exp(-(np.hypot(zx * 900 / W - x, zy * 600 / H - y) / 36) ** 2)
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
    h, w = z.shape; sab = (~K | gol).ravel().copy()
    for t in range(adim):
        dolu, rcv, sira = akis(z.ravel().copy(), sab, w, h)
        A = np.ones(w * h) * dx * dx; zz, A = asindir(np.maximum(z.ravel(), dolu) if t % 5 == 0 else z.ravel().copy(), rcv, sira, Kf / dx, .5, A, w, U.ravel(), 1.0, sab)
        z = zz.reshape(h, w)
        # yamaç sürünmesi: uçurum eşiği üstünde güçlü
        L = nd.laplace(z); z = np.where(K & ~gol, z + dif * L, z)
    return z, A.reshape(h, w), rcv, sira

k = 2; kuc = lambda a, o=1: nd.zoom(a.astype(float), 1 / k, order=o)[:H // k, :W // k]
K2, G2 = K[::k, ::k], GOLLER[::k, ::k]; U2 = U[::k, ::k] * .012
z = np.where(K2, .02 + .03 * np.abs(gurultu(40, 5, 4)[::k, ::k]) + U2 * 6, 0.0); z[G2] = .035
z, A, _, _ = evrim(z, K2, U2, G2, 260, .055, .05, 2.0)
print("kaba", z.max(), np.percentile(z[K2], [10, 50, 90, 99]))
Z = nd.zoom(z, k, order=3); Z = np.where(K, np.maximum(Z, .002), 0); Z[GOLLER] = .035
Z += np.where(K & ~GOLLER, .004 * gurultu(14, 31, 4) * np.clip(Z * 5, .1, 1.3), 0); Z = np.where(K, np.maximum(Z, .002), 0)
Z, A, rcv, sira = evrim(Z, K, U * .012 * .5, GOLLER, 45, .032, .035, 1.0)
print("ince", Z.max(), np.percentile(Z[K], [10, 50, 90, 99]), A.max())
np.savez_compressed(CIK + "/arazi.npz", z=Z.astype("f4"), A=A.astype("f4"), rcv=rcv.astype("i4"), K=K, bol=bol.astype("u1"), gol=GOLLER, U=U.astype("f4"))
gx, gy = np.gradient(Z)[1], np.gradient(Z)[0]; s = 60; nrm = np.sqrt(1 + (s * gx) ** 2 + (s * gy) ** 2); sh = np.clip((.5 * s * gx + .5 * s * gy + .7) / nrm, 0, 1)
rgb = np.stack([sh] * 3, -1) * 255; rgb[~K] = (20, 40, 60); rgb[GOLLER] = (40, 90, 120); rgb[(A > 2500) & K] = (60, 120, 190)
Image.fromarray(rgb.astype("u1")).save(CIK + "/arazi.png")
