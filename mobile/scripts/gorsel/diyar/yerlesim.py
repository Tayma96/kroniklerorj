"""Diyar maketi 2/3 — yerleşim yerleri, ırmaklar, yollar. Kullanım: python yerlesim.py <ara klasör> <yerler.json>"""
import sys, json, heapq, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from numba import njit
A_ = sys.argv[1]; YER = json.load(open(sys.argv[2])); d = np.load(A_ + "/arazi.npz")
Z, A, rcv, K, bol, gol = d["z"].astype(float), d["A"], d["rcv"], d["K"], d["bol"], d["gol"]; H, W = Z.shape
rng = np.random.default_rng(7)
SIRA = ["demirhan", "yenisehir", "gumushisar", "aksehir", "karahisar"]
MERKEZ = {"Demirhan": (300, 372), "Yenişehir": (462, 193), "Gümüşhisar": (665, 205), "Akşehir": (220, 190), "Beyşehir": (590, 382)}
# Yükselti makete uygun hâle gelir: ovalar okunur, doruklar sivri kalır.
Zs = Z.copy(); YUK = .40 * np.power(np.maximum(Zs, 0), .78); YUK = np.where(K, YUK, 0.0)
# Dağ duvarları perde gibi durmasın: ince oluklar törpülenir, eteği genişler (yalnız kara üstünden ortalama alınır).
def orta(a, s): return nd.gaussian_filter(a, s) / np.maximum(nd.gaussian_filter(K.astype(float), s), .05)
YUK = .34 * YUK + .30 * orta(YUK, 3.2) + .36 * orta(YUK, 15); kiy = np.clip(nd.distance_transform_edt(K) / 16, 0, 1); YUK = np.where(K, YUK * (.25 + .75 * kiy) * 1.06 + .02, 0.0)

# ── ırmaklar: en çok su toplayan kollar denizden/gölden kaynağa izlenir ──
sab = (~K) | gol; ES = 2600.0
verici = {}
for i in np.flatnonzero((A.ravel() > ES) & ~sab.ravel()): verici.setdefault(int(rcv[i]), []).append(int(i))
agiz = [i for i in verici if sab.ravel()[i]]
hatlar = []; yigin = [(m, v) for m in agiz for v in verici[m]]
Af = A.ravel()
while yigin:
    once, i = yigin.pop(); hat = [once, i]
    while i in verici:
        cc = sorted(verici[i], key=lambda q: -Af[q]); [yigin.append((i, q)) for q in cc[1:]]; i = cc[0]; hat.append(i)
    if len(hat) > 26: hatlar.append(hat)
def yumusat(p, n=3, s=4.0):
    p = np.asarray(p, float); u = p.copy()
    for a in (0, 1): u[:, a] = nd.gaussian_filter1d(p[:, a], s, mode="nearest")
    u[0], u[-1] = p[0], p[-1]; return u
Rx = gx = None
def dalga(p, g):  # düz ovada kıvrılır
    t = np.arange(len(p)); d_ = np.gradient(p, axis=0); n_ = np.stack([-d_[:, 1], d_[:, 0]], -1); n_ /= np.linalg.norm(n_, axis=1, keepdims=True) + 1e-6
    egim = nd.map_coordinates(eg, [p[:, 1], p[:, 0]], order=1); a = 3.0 * np.exp(-egim * 9) * np.minimum(1, np.minimum(t, t[::-1]) / 14)
    return p + n_ * (a * (np.sin(t / 7.3 + g) + .6 * np.sin(t / 3.9 + 2 * g)))[:, None]
gy_, gx_ = np.gradient(nd.gaussian_filter(YUK, 2)); eg = np.hypot(gx_, gy_) * W / 15
O = 2; ir = Image.new("L", (W * O, H * O), 0); dr = ImageDraw.Draw(ir)
IRMAK = []
for no, hat in enumerate(sorted(hatlar, key=lambda h: -Af[h[1]])):
    p = np.array([(i % W, i // W) for i in hat], float); p = dalga(yumusat(p), no); a = Af[np.array(hat)]; a[0] = a[1]
    gen = np.clip(.55 + (a / 26000.0) ** .5 * 1.35, .55, 3.3); IRMAK.append((p, gen))
    for k in range(len(p) - 1):
        x0, y0 = p[k]; x1, y1 = p[k + 1]; r = gen[k] * O / 2 * 1.5; dr.line([(x0 * O, y0 * O), (x1 * O, y1 * O)], fill=255, width=max(1, int(round(2 * r)))); dr.ellipse([x0 * O - r, y0 * O - r, x0 * O + r, y0 * O + r], fill=255)
irm = np.asarray(ir.resize((W, H), Image.LANCZOS)).astype(float) / 255
uz = nd.distance_transform_edt(irm < .35)
# vadi tabanı ırmağa doğru yumuşar
tab = nd.gaussian_filter(np.where(K, YUK, 0), 5) / np.maximum(nd.gaussian_filter(K.astype(float), 5), .05); enaz = nd.minimum_filter(YUK, 5)
w = np.exp(-(uz / 4.2) ** 2); YUK = np.where(K, YUK * (1 - w * .8) + np.minimum(enaz, tab) * w * .8, 0); YUK = np.where(K, np.maximum(YUK - irm * .012, .014), 0)

# ── yerleşimler ──
eg2 = nd.gaussian_filter(eg, 5); ort = nd.gaussian_filter(YUK, 24); one = nd.gaussian_filter(YUK, 3) - ort
kiyi = nd.distance_transform_edt(K); suya = nd.distance_transform_edt((irm < .35) & ~gol)
sinir = nd.distance_transform_edt(nd.maximum_filter(bol, 3) == nd.minimum_filter(bol, 3))
yer = {}
def koy(ad, x, y): yer[ad] = (float(x), float(y))
for ad, (x, y) in MERKEZ.items():
    x, y = x * W / 900, y * H / 600; yy, xx = np.mgrid[int(y) - 26:int(y) + 27, int(x) - 26:int(x) + 27]
    s = -eg2[yy, xx] * 3 - np.abs(suya[yy, xx] - 13) * .06 - np.hypot(xx - x, yy - y) * .01; k = np.unravel_index(np.argmax(s), s.shape); koy(ad, xx[k], yy[k])
for tur in ("şehir", "kale", "köy"):
    for p in YER:
        if p["kind"] != tur or p["name"] in yer: continue
        m = (bol == SIRA.index(p["region"]) + 1) & (kiyi > 20) & (sinir > 16) & ~gol
        if tur == "kale": s = np.clip(one, 0, .22) * 9 - eg2 * .9 - np.clip(YUK - .75, 0, 9) * 6
        else: s = -eg2 * 4.2 - np.abs(np.clip(suya, 0, 60) - (12 if tur == "şehir" else 9)) * .028 - np.clip(YUK - .45, 0, 9) * 4
        yy, xx = np.mgrid[0:H, 0:W]; u = np.full((H, W), 1e9)
        for a, (x, y) in yer.items(): u = np.minimum(u, np.hypot(xx - x, (yy - y)))
        s = s - np.clip((74 if tur != "köy" else 62) - u, 0, None) * .16 - np.clip(u - 150, 0, None) * .006 + rng.random((H, W)) * .05; s[~m] = -1e9
        k = np.unravel_index(np.argmax(s), s.shape); koy(p["name"], k[1], k[0])
YARI = {"şehir": 21, "kale": 12.5, "köy": 12}
for p in YER:  # oturma düzlüğü
    x, y = yer[p["name"]]; r = YARI[p["kind"]] * (1.15 if p["name"] in MERKEZ else 1); yy, xx = np.mgrid[0:H, 0:W]; u = np.hypot(xx - x, yy - y)
    h0 = float(np.mean(YUK[u < r])) + (.05 if p["kind"] == "kale" else .006); w = 1 / (1 + np.exp(np.minimum(60, (u - r * 1.2) / (r * .14)))); YUK = np.where(K & (irm < .5), YUK * (1 - w) + h0 * w, YUK)

# ── yollar: en az yokuşlu iz; var olan yola katılmak ucuzdur ──
k = 2; h, w_ = H // k, W // k; e2 = nd.zoom(nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(YUK, 1.5))) * W / 15, 1), 1 / k, order=1)[:h, :w_]
kk = K[::k, ::k] & ~gol[::k, ::k] & (nd.distance_transform_edt(K)[::k, ::k] > 5); mal = 1 + 34 * e2 ** 1.7 + irm[::k, ::k] * 7; mal[~kk] = 1e7; yol = np.zeros((h, w_), bool)
@njit(cache=False)
def dij(m, sx, sy, hx, hy):
    h, w = m.shape; D = np.full(h * w, 1e18); P = np.full(h * w, -1); q = [(0.0, sy * w + sx)]; D[sy * w + sx] = 0
    while q:
        c, i = heapq.heappop(q)
        if c > D[i]: continue
        if i == hy * w + hx: break
        x = i % w; y = i // w
        for dx, dy, L in ((1, 0, 1.), (-1, 0, 1.), (0, 1, 1.), (0, -1, 1.), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414), (2, 1, 2.236), (1, 2, 2.236), (-2, 1, 2.236), (-1, 2, 2.236), (2, -1, 2.236), (1, -2, 2.236), (-2, -1, 2.236), (-1, -2, 2.236)):
            X = x + dx; Y = y + dy
            if X < 0 or Y < 0 or X >= w or Y >= h: continue
            j = Y * w + X; n = c + L * .5 * (m[y, x] + m[Y, X])
            if n < D[j]: D[j] = n; P[j] = i; heapq.heappush(q, (n, j))
    return D, P
def iz(a, b):
    ax, ay = [int(v / k) for v in yer[a]]; bx, by = [int(v / k) for v in yer[b]]; D, P = dij(np.where(yol, np.minimum(mal, 1) * .45, mal), ax, ay, bx, by)
    i = by * w_ + bx; o = [i]
    while P[i] >= 0: i = int(P[i]); o.append(i)
    p = np.array([(q % w_, q // w_) for q in o[::-1]], float) * k + .5
    for q in o: yol[q // w_, q % w_] = True
    return p, D[by * w_ + bx]
KENAR = []
def ekle(a, b):
    p, c = iz(a, b); KENAR.append((a, b, p)); return c
for a, b in [("Akşehir", "Yenişehir"), ("Yenişehir", "Gümüşhisar"), ("Demirhan", "Beyşehir"), ("Akşehir", "Demirhan"), ("Gümüşhisar", "Beyşehir"), ("Yenişehir", "Demirhan")]: ekle(a, b)
for bi, bb in enumerate(SIRA):
    bas = [m for m in MERKEZ if next(p for p in YER if p["name"] == m)["region"] == bb]; kal = [p["name"] for p in YER if p["region"] == bb and p["name"] not in bas]; bagli = list(bas)
    while kal:
        c, a, x = min((np.hypot(yer[a][0] - yer[x][0], yer[a][1] - yer[x][1]) * (1 if a in bas else 1.05), a, x) for a in bagli for x in kal); ekle(a, x); bagli.append(x); kal.remove(x)
yl = Image.new("L", (W * O, H * O), 0); dy = ImageDraw.Draw(yl); cik = []
def rdp(p, e):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; ab = b - a; L = np.hypot(*ab) + 1e-9; dd = np.abs(ab[0] * (p[:, 1] - a[1]) - ab[1] * (p[:, 0] - a[0])) / L; i = int(np.argmax(dd))
    return np.vstack([rdp(p[:i + 1], e)[:-1], rdp(p[i:], e)]) if dd[i] > e else np.stack([a, b])
for a, b, p in KENAR:
    q = yumusat(p, s=1.6) if len(p) > 4 else p; dy.line([tuple(v * O) for v in q], fill=255, width=2, joint="curve"); cik.append((a, b, rdp(q, .7)))
yolm = np.asarray(yl.resize((W, H), Image.LANCZOS)).astype(float) / 255
wx = lambda x: round((x / W - .5) * 15, 3); wz = lambda y: round((y / H - .5) * 10, 3)
hh = lambda x, y: round(float(nd.map_coordinates(YUK, [[y], [x]], order=1)[0]), 3)
json.dump({"yer": {p["name"]: [wx(yer[p["name"]][0]), wz(yer[p["name"]][1]), hh(*yer[p["name"]])] for p in YER},
           "yol": [[a, b, [c for q in pp for c in (wx(q[0]), wz(q[1]))]] for a, b, pp in cik]}, open(A_ + "/yer.json", "w"), ensure_ascii=False, separators=(",", ":"))
np.savez_compressed(A_ + "/yer.npz", y=YUK.astype("f4"), irm=irm.astype("f4"), yol=yolm.astype("f4"), px=np.array([yer[p["name"]] for p in YER]), kind=np.array([p["kind"] for p in YER]))
gy, gx = np.gradient(YUK * W / 15); nrm = np.sqrt(1 + gx ** 2 + gy ** 2); sh = np.clip((.5 * gx + .5 * gy + .7) / nrm, 0, 1); rgb = np.stack([sh] * 3, -1) * 200 + 30
T = np.array([(0, 0, 0), (224, 146, 46), (111, 160, 192), (156, 123, 196), (127, 166, 106), (197, 107, 92)]) / 255; rgb = rgb * (.5 + .5 * T[bol]); rgb[~K] = (20, 40, 60); rgb = rgb * (1 - irm[..., None]) + np.array([60, 140, 210]) * irm[..., None]; rgb[gol] = (40, 90, 120)
rgb = rgb * (1 - yolm[..., None]) + np.array([250, 230, 170]) * yolm[..., None]; I = Image.fromarray(np.clip(rgb, 0, 255).astype("u1")); D = ImageDraw.Draw(I)
for p in YER:
    x, y = yer[p["name"]]; r = YARI[p["kind"]]; D.ellipse([x - r, y - r, x + r, y + r], outline={"şehir": (255, 255, 255), "kale": (255, 80, 60), "köy": (255, 240, 90)}[p["kind"]], width=2)
I.save(A_ + "/yer.png"); print(len(YER), len(KENAR), len(IRMAK), YUK.max(), sum(len(p) for _, _, p in cik))
