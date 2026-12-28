"""Diyar maketi 2/3 — ova birikimi, ırmaklar, yerleşim, yollar. Kullanım: python yerlesim.py <ara klasör>
Yerleşimlerin haritadaki yeri yerler.json'da SABİTTİR; arazi değişse de kaymaz, yalnız yükseklikleri yeniden ölçülür."""
import sys, os, json, heapq, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from numba import njit
A_ = sys.argv[1]; YER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "yerler.json"))); d = np.load(A_ + "/arazi.npz")
Z, A, rcv, K, bol, gol = d["z"].astype(float), d["A"], d["rcv"], d["K"], d["bol"], d["gol"]; H, W = Z.shape
SIRA = ["demirhan", "yenisehir", "gumushisar", "aksehir", "karahisar"]
MERKEZ = ["Demirhan", "Yenişehir", "Gümüşhisar", "Akşehir", "Beyşehir"]
def orta(a, s): return nd.gaussian_filter(np.where(K, a, 0), s) / np.maximum(nd.gaussian_filter(K.astype(float), s), .05)
sab = ~K; Af = A.ravel()
# Birikim: dağdan inen toprak vadi tabanlarını doldurur. Taban zarfı = yakındaki akarsu yatakları; üstündeki küçük kabartı söner, dağ kalır.
YUK = .32 * np.power(np.maximum(Z, 0), .80)
yatak = nd.distance_transform_edt(~((A > 420) | ~K | gol), return_distances=False, return_indices=True); taban = orta(np.where(K, YUK, 0)[yatak[0], yatak[1]], 7); taban = np.minimum(orta(taban, 5), orta(YUK, 9))
kab = np.maximum(YUK - taban, 0); ESIK = .062; YUK = taban + kab * kab / (kab + ESIK) * 1.12
# Etek: ince oluklar törpülenir, yamaç ovaya yayılarak iner; kaya sırtı yalnız yüksekte keskin kalır.
sert = np.clip((orta(kab, 6) - .16) / .16, 0, 1); YUK = (.30 + .32 * sert) * YUK + (.36 - .10 * sert) * orta(YUK, 3) + (.34 - .22 * sert) * orta(YUK, 11)
TAV = .40; YUK = np.where(YUK > TAV, TAV + (YUK - TAV) * .62, YUK)
# Birikinti yelpazesi: dik koldan ovaya çıkan her akarsu ağzında yarım koni.
dik = nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(YUK, 3))) * W / 15, 4); ust = nd.maximum_filter(dik, 17); aday = []
for i in np.flatnonzero(((A > 420) & (A < 16000) & (dik < .24) & (ust > .36) & K & ~gol).ravel()): aday.append((-ust.ravel()[i] * Af[i] ** .15, int(i)))
YELP = []
for _, i in sorted(aday):
    x, y = i % W, i // W
    if any(np.hypot(x - q[0], y - q[1]) < 30 for q in YELP): continue
    j = i
    for _ in range(14): j = int(rcv.ravel()[j])
    v = np.array([j % W - x, j // W - y], float); L = np.hypot(*v)
    if L > 5 and len(YELP) < 48: YELP.append((x, y, *(v / L)))
for x, y, vx, vy in YELP:
    R = 40; y0, y1, x0, x1 = max(0, y - R), min(H, y + R), max(0, x - R), min(W, x + R); yy, xx = np.mgrid[y0:y1, x0:x1]; dx, dy = xx - x, yy - y; u = np.hypot(dx, dy) + 1e-6
    # ağız vadi tabanıyla aynı kottadır; koni ovaya doğru iner, yalnız çukuru doldurur
    ac = np.clip(((dx * vx + dy * vy) / u - .25) / .45, 0, 1); koni = YUK[y, x] + .004 - (YUK[y, x] - YUK[int(np.clip(y + vy * R, 0, H - 1)), int(np.clip(x + vx * R, 0, W - 1))]) * (u / R) ** .8 * 1.05
    YUK[y0:y1, x0:x1] += np.clip(koni * (1 + .012 * np.cos(np.arctan2(dy, dx) * 11)) - YUK[y0:y1, x0:x1], 0, .035) * ac * np.clip(1.15 - u / R, 0, 1)
YUK = np.where(K, .5 * YUK + .5 * orta(YUK, 1.6), 0)
# yayla düz masa değildir: alçak, yayvan dalga
dal = np.random.default_rng(31); dal = sum(a * (lambda t: t / t.std())(nd.gaussian_filter(dal.standard_normal((H, W)), (s_ * .7, s_ * 1.2))) for a, s_ in ((1, 34), (.5, 15), (.22, 7)))
YUK += .0125 * np.clip(dal + .6, 0, 3) * np.clip(1.2 - orta(kab, 6) / .2, 0, 1)
kiy = np.clip(nd.distance_transform_edt(K) / 22, 0, 1); YUK = np.where(K, YUK * (.2 + .8 * kiy) + .022, 0.0)

# ── ırmaklar: en çok su toplayan kollar denizden/gölden kaynağa izlenir ──
ES = 2600.0
verici = {}
for i in np.flatnonzero((A.ravel() > ES) & ~sab.ravel()): verici.setdefault(int(rcv[i]), []).append(int(i))
agiz = [i for i in verici if sab.ravel()[i]]
hatlar = []; yigin = [(m, v) for m in agiz for v in verici[m]]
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

# ── yerleşimler (yeri sabit) ──
yer = {p["name"]: (p["x"], p["y"]) for p in YER}; suya = nd.distance_transform_edt((irm < .35) & ~gol)
YARI = {"şehir": 21, "kale": 12.5, "köy": 12}
yy, xx = np.mgrid[0:H, 0:W]; puruz = np.random.default_rng(12).standard_normal((H, W)); puruz = nd.gaussian_filter(puruz, 7); puruz = np.clip(puruz / puruz.std(), -2, 2)
hash_ = lambda ad: sum(map(ord, ad)) % 7 / 7 * 1.6 - .8
for p in YER:  # şehir ve köyde oturma düzlüğü; kale, kayalık bir tepenin başında
    x, y = yer[p["name"]]; r = YARI[p["kind"]] * (1.15 if p["name"] in MERKEZ else 1); u = np.hypot(xx - x, yy - y)
    if p["kind"] == "kale":
        an = hash_(p["name"]); v = np.hypot((xx - x) * np.cos(an) + (yy - y) * np.sin(an), ((yy - y) * np.cos(an) - (xx - x) * np.sin(an)) * 1.6) * (1 + .2 * puruz); YUK = np.where(K, YUK + .075 * np.exp(-(v / 44) ** 1.7) * (irm < .5), YUK)
    h0 = float(np.mean(YUK[u < r])) + .006; w = 1 / (1 + np.exp(np.minimum(60, (u - r * 1.12) / (r * .2)))); YUK = np.where(K & (irm < .5), YUK * (1 - w) + h0 * w, YUK)

# ── yollar: en az yokuşlu iz; var olan yola katılmak ucuzdur ──
k = 2; h, w_ = H // k, W // k; e2 = nd.zoom(nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(YUK, 1.5))) * W / 15, 1), 1 / k, order=1)[:h, :w_]
kk = K[::k, ::k] & ~gol[::k, ::k] & (nd.distance_transform_edt(K)[::k, ::k] > 5); mal = 1 + 34 * e2 ** 1.7 + irm[::k, ::k] * 4; mal[~kk] = 1e7; yol = np.zeros((h, w_), bool)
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
for a, b in [("Yenişehir", "Alaşehir"), ("Yenişehir", "Demirhan"), ("Yenişehir", "Gümüşhisar"), ("Demirhan", "Beyşehir"), ("Akşehir", "Yenişehir"), ("Akşehir", "Demirhan"), ("Gümüşhisar", "Beyşehir")]: ekle(a, b)
for bi, bb in enumerate(SIRA):
    bas = [m for m in MERKEZ if next(p for p in YER if p["name"] == m)["region"] == bb]; kal = [p["name"] for p in YER if p["region"] == bb and p["name"] not in bas]; bagli = list(bas)
    while kal:
        c, a, x = min((np.hypot(yer[a][0] - yer[x][0], yer[a][1] - yer[x][1]) * (1 if a in bas else 1.05), a, x) for a in bagli for x in kal); ekle(a, x); bagli.append(x); kal.remove(x)
# göl yüzü düzdür, kıyısı suyun üstünde kalır
for i in range(1, nd.label(gol)[1] + 1):
    g_ = nd.label(gol)[0] == i; hal = nd.binary_dilation(g_, iterations=5) & ~g_; su_ = np.percentile(YUK[hal], 15) - .004; YUK[g_] = su_; YUK[hal] = np.maximum(YUK[hal], su_ + .002)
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
I.save(A_ + "/yer.png")
print("ağız", sorted(((int(Af[v]), m % W, m // W) for m in agiz for v in verici[m]), reverse=True)[:5]); print("yelpaze", len(YELP), "yükseklik", np.percentile(YUK[K], [10, 50, 75, 90, 97, 99]).round(3), "suya", sorted((int(suya[int(yer[p["name"]][1]), int(yer[p["name"]][0])]), p["name"]) for p in YER if p["kind"] != "kale")[-9:]); print(len(YER), len(KENAR), len(IRMAK), YUK.max(), sum(len(p) for _, _, p in cik))
