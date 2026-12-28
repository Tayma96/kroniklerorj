"""Diyar maketi 3/3 — ışık, gölge ve malzeme haritalarını pişirir; oyunun okuduğu dosyaları yazar.
Kullanım: python pisir.py <ara klasör>   → assets/diyar/*.png|jpg ve lib/uc/diyar-veri.ts"""
import sys, json, base64, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from numba import njit, prange
KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")); A_ = sys.argv[1]
a = np.load(A_ + "/arazi.npz"); d = np.load(A_ + "/yer.npz"); K, gol, bol = a["K"], a["gol"], a["bol"]; Y, irm, yol, px, kind = d["y"].astype(float), d["irm"], d["yol"], d["px"], d["kind"]
H, W = Y.shape; PB = W / 15.0  # piksel / birim
GX, GZ = 1280, 853
GUN = np.array([-.78, -.62]); GUN /= np.hypot(*GUN); YUKSEKLIK = np.tan(np.radians(33))
YP = Y * PB
def gurultu(olcek, tohum, okt=4):
    out = np.zeros((H, W)); amp = 1.0; g = np.random.default_rng(tohum)
    for _ in range(okt):
        nx, ny = int(np.ceil(W / olcek)) + 4, int(np.ceil(H / olcek)) + 4; zy, zx = np.mgrid[0:H, 0:W]
        out += amp * nd.map_coordinates(g.standard_normal((ny, nx)), [zy / olcek + 1, zx / olcek + 1], order=3, mode="reflect"); amp *= .5; olcek = max(2.2, olcek / 2)
    return out / out.std()
@njit(parallel=True, cache=False)
def ufuk(z, dx, dy, n):
    H, W = z.shape; o = np.zeros((H, W))
    for y in prange(H):
        for x in range(W):
            m = 0.0
            for k in range(1, n):
                t = k * (1 + k * .03); X = x + dx * t; Yy = y + dy * t
                if X < 0 or Yy < 0 or X >= W - 1 or Yy >= H - 1: break
                i = int(X); j = int(Yy); fx = X - i; fy = Yy - j
                h = (z[j, i] * (1 - fx) + z[j, i + 1] * fx) * (1 - fy) + (z[j + 1, i] * (1 - fx) + z[j + 1, i + 1] * fx) * fy
                s = (h - z[y, x]) / t
                if s > m: m = s
            o[y, x] = m
    return o
# Ufuk haritası: güneşin geldiği üç yönde (batıdan kuzeye 4°, 30°, 56°) arazinin kapattığı açı (tan). Güneş nereye kayarsa kaysın
# gölge telefonda bu haritadan hesaplanır: aya göre değişir, akşam uzar. Yumuşak kenar için her yön beş ışının ortalaması.
UFUK = []
for f_ in (4, 30, 56):
    UFUK.append(sum(ufuk(YP, -np.cos(np.radians(f_ + e)), -np.sin(np.radians(f_ + e)), 92) for e in (-7, -3.5, 0, 3.5, 7)) / 5)
gol_ = np.clip((YUKSEKLIK + .09 - UFUK[1]) / .18, 0, 1)
acik = 0
for t in range(16):
    an = t / 16 * 2 * np.pi; acik = acik + (1 - np.sin(np.arctan(ufuk(YP, np.cos(an), np.sin(an), 26)))) / 16
acik = np.clip(acik, 0, 1) ** 1.35
for (x, y), k in zip(px, kind):  # yapı temellerinde temas gölgesi
    r = {"şehir": 19, "kale": 12, "köy": 10}[str(k)]; yy, xx = np.mgrid[0:H, 0:W]; u = np.hypot(xx - x, yy - y); acik *= 1 - .3 * np.exp(-(u / r) ** 4)
gy, gx = np.gradient(YP); n = np.sqrt(1 + gx ** 2 + gy ** 2); nx, nz = -gx / n, -gy / n
# yerleşim çevresinde açık toprak + ekili tarlalar
yerl = np.zeros((H, W)); tar = np.zeros((H, W)); yy, xx = np.mgrid[0:H, 0:W]
for (x, y), k in zip(px, kind):
    r = {"şehir": 24, "kale": 12, "köy": 13}[str(k)]; u = np.hypot(xx - x, yy - y) + gurultu(9, int(x), 2) * 1.1; yerl = np.maximum(yerl, np.clip((r - u) / 4, 0, 1))
    if str(k) != "kale": R = 58 if str(k) == "şehir" else 42; tar = np.maximum(tar, np.clip((R - u - gurultu(22, int(y), 3) * 5) / 12, 0, 1))
egim = np.hypot(gx, gy); tar *= np.clip((.34 - nd.gaussian_filter(egim, 2)) / .16, 0, 1) * K * ~gol
nem = np.exp(-nd.distance_transform_edt(irm < .35) / 26.0)
orman = np.clip(.55 * gurultu(46, 91, 4) + .1 + .5 * nem + np.clip(nz * -1.2, -.4, .5), 0, 1) * np.clip((Y - .045) / .05, 0, 1) * np.clip((.46 - Y) / .12, 0, 1) * np.clip((1.35 - egim) / .5, 0, 1) * (1 - np.clip(tar * 1.5, 0, 1)) * (1 - np.clip(yerl * 2, 0, 1)) * (1 - np.clip(yol * 3, 0, 1)) * (1 - np.clip(irm * 2, 0, 1)) * K * ~gol
orman *= np.clip(nd.distance_transform_edt(K) / 6 - .5, 0, 1)
su = np.maximum(irm, nd.gaussian_filter(gol.astype(float), .8)); yer_ = np.clip(np.maximum(yol * .95, yerl), 0, 1)
kiyi = np.where(K, nd.distance_transform_edt(K), -nd.distance_transform_edt(~K)); kiyi = nd.gaussian_filter(kiyi, .8)
sin_ = nd.distance_transform_edt(~((nd.maximum_filter(np.where(K, bol, 0), 3) != nd.minimum_filter(np.where(K, bol, 9), 3)) & K & nd.binary_erosion(K, iterations=2)))
CIKTI = KOK + "/assets/diyar"; os.makedirs(CIKTI, exist_ok=True); os.makedirs(KOK + "/lib/uc", exist_ok=True)
def yaz(ad, k, w, h, **o):
    I = Image.merge("RGB", [Image.fromarray(np.clip(np.rint(c * 255), 0, 255).astype("u1")).resize((w, h), Image.LANCZOS) for c in k]); p = f"{CIKTI}/{ad}"; I.save(p, **o); print(ad, I.size, os.path.getsize(p) // 1024, "KB")
J = dict(quality=88, subsampling=0, optimize=True)
# gece: yerleşimlerin çevreye döktüğü ocak ışığı; yamaç ışığa dönükse parlar
ocak = np.zeros((H, W))
for (x, y), k in zip(px, kind):
    R = {"şehir": 46, "kale": 30, "köy": 27}[str(k)]; dx, dz = x - xx, y - yy; dy = YP[int(y), int(x)] + 15 - YP; u = np.sqrt(dx * dx + dz * dz + dy * dy)
    ocak += np.clip((nx * dx + nz * dz + dy / n) / u, 0, 1) * np.exp(-(np.hypot(dx, dz) / R) ** 1.5) * {"şehir": 1, "kale": .85, "köy": .7}[str(k)]
yaz("isik.jpg", (nx * .5 + .5, nz * .5 + .5, np.clip(ocak, 0, 1)), GX, GZ, **J)
yaz("ufuk.jpg", [np.sqrt(np.clip(u / 1.8, 0, 1)) for u in UFUK], 768, 512, **J)
yaz("zemin.jpg", (acik, su, yer_), GX, GZ, **J)
yaz("ortu.jpg", (orman, tar, np.clip(nem, 0, 1)), 768, 512, **J)
# kıyı uzaklığı (0.5 = kıyı), sınır uzaklığı, beylik numarası (kayıpsız)
sb = nd.distance_transform_edt(bol == 0, return_distances=False, return_indices=True); bt = bol[sb[0], sb[1]]
I = Image.merge("RGB", [Image.fromarray(np.clip(np.rint(c), 0, 255).astype("u1")).resize((768, 512), f) for c, f in ((127.5 + np.where(kiyi > 0, kiyi * 6, np.maximum(kiyi, -120) * 1.06), Image.BILINEAR), (sin_ * 8, Image.BILINEAR), (bt * 50, Image.NEAREST))]); I.save(CIKTI + "/sinir.png", optimize=True); print("sinir", os.path.getsize(CIKTI + "/sinir.png") // 1024, "KB")
# döşenebilir gürültü: R kaba bulut, G ince taş, B parşömen lifi
def dose(us, t, S=256, yon=1.0):
    g = np.random.default_rng(t); f = np.fft.fft2(g.standard_normal((S, S))); fy, fx = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S, indexing="ij"); r = np.hypot(fx * yon, fy); r[0, 0] = 1; q = np.real(np.fft.ifft2(f / r ** us)); q = (q - q.mean()) / q.std(); return np.clip(q * .17 + .5, 0, 1)
I = Image.merge("RGB", [Image.fromarray((c * 255).astype("u1")) for c in (dose(1.75, 1), dose(.85, 2), dose(1.05, 3, yon=5))]); I.save(CIKTI + "/doku.png", optimize=True); print("doku", os.path.getsize(CIKTI + "/doku.png") // 1024, "KB")
# yükselti ızgarası + ağaç yerleri
gw, gh = 312, 208; ys = (np.arange(gh)) / (gh - 1) * (H - 1); xs = np.arange(gw) / (gw - 1) * (W - 1); g2 = np.meshgrid(ys, xs, indexing="ij")
Kg = nd.binary_dilation(K, iterations=6); dol = nd.distance_transform_edt(~K, return_distances=False, return_indices=True); Yd = np.where(K, Y, np.where(Kg, .014, 0)); hz = np.where(nd.map_coordinates(Kg.astype(float), g2, order=1) > .3, np.maximum(nd.map_coordinates(nd.gaussian_filter(Yd, .5), g2, order=1), .014), 0)
# doruklar ızgaraya düşünce törpülenmesin
tep = nd.map_coordinates(nd.maximum_filter(Yd, 3), g2, order=0); hz = np.where((hz > .2), .55 * hz + .45 * tep, hz)
hu = np.rint(hz / 1.6 * 65535).astype("<u2")
rng = np.random.default_rng(5); cand = rng.random((60000, 2)); X, Yy = cand[:, 0] * (W - 1), cand[:, 1] * (H - 1); o = nd.map_coordinates(orman, [Yy, X], order=1); sec = np.flatnonzero(rng.random(60000) < o ** 1.5 * 1.1)[:3600]
ag = np.stack([X[sec] / (W - 1) * 65535, Yy[sec] / (H - 1) * 65535], -1).round().astype("<u2"); print("ağaç", len(sec), "kara köşe", int((hu > 0).sum()))
yer = json.load(open(A_ + "/yer.json"))
b64 = lambda q: base64.b64encode(q.tobytes()).decode()
open(KOK + "/lib/uc/diyar-veri.ts", "w").write(f"""// ÜRETİLMİŞ DOSYA — scripts/gorsel/diyar/pisir.py yazar, elle değiştirme.
// Yükselti ızgarası (u16, 0 = deniz, 65535 = 1.6 birim), ağaç yerleri, 42 yerleşimin yeri ve yol ağı. Birim: harita 15 × 10.
export const IZGARA = {{ w: {gw}, h: {gh}, en: 15, boy: 10, tepe: 1.6 }};
export const YER: Record<string, readonly [number, number, number]> = {json.dumps(yer["yer"], ensure_ascii=False, separators=(",", ":"))};
export const YOL: readonly (readonly [string, string, readonly number[]])[] = {json.dumps(yer["yol"], ensure_ascii=False, separators=(",", ":"))};
export const YUKSELTI = "{b64(hu)}";
export const AGAC = "{b64(ag)}";
"""); print("veri", os.path.getsize(KOK + "/lib/uc/diyar-veri.ts") // 1024, "KB")
Image.fromarray(np.clip(np.stack([orman, tar, gol_], -1) * 255, 0, 255).astype("u1")).save(A_ + "/bak.png"); Image.fromarray(np.clip(np.stack([acik * (.35 + .65 * gol_ * np.clip(nx * GUN[0] * .89 + nz * GUN[1] * .89 + .454 / n, 0, 1) * 1.6)] * 3, -1) * 255, 0, 255).astype("u1")).save(A_ + "/isik.png")
