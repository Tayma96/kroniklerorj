# el-kese.py, kapi.py ve kese.py karelerini oyunun yediği webp'lere indirir. python3 yasayan-paket.py <el klasörü> <kapı kökü> <kese boş zemin.png ya da -> <mobile>
import sys, os
import numpy as np
from PIL import Image, ImageFilter
EL, KP, ZM, M = sys.argv[1:5]; O = M + '/assets/canli/yasayan/'; os.makedirs(O, exist_ok=True)
def ac(im, k=1.34): a = np.array(im).astype(np.float32); a[..., :3] = 255 * (1 - (1 - np.clip(a[..., :3] / 255, 0, 1)) ** k); return Image.fromarray(a.astype(np.uint8))
def yaz(im, ad, q): im.save(O + ad, quality=q, alpha_quality=80, method=6); print(ad, im.size, os.path.getsize(O + ad))
# eller: 900'lük kareler içeriğine kırpılıp atlasa dizilir; yerleri el-yer.json'a yazılır [atlas x, y, en, boy, hücredeki x, y].
# Oyuncunun yeni (sağ alt köşe) ve karşıdakinin yeni (sol kenar) her karede aynıdır: bir kez saklanır, kareye yalnız el girer.
if EL != '-':
    N = 900; YC, XC, XA, P2 = 505, 565, 128, 16; Y_ = {}
    ac_ = lambda f: np.array(Image.open(f'{EL}/{f}.png').convert('RGBA').resize((N, N), Image.LANCZOS))
    def kirp(a): ys, xs = np.where(a[:, :, 3] > 8); b = (max(0, xs.min() - 2), max(0, ys.min() - 2), min(N, xs.max() + 3), min(N, ys.max() + 3)); return a[b[1]:b[3], b[0]:b[2]], b
    def diz(ad, L, sut, q):
        L = [kirp(a) for a in L]; en = Y = 0; yer = []; r = 0
        for n in sut:
            X = h = 0
            for a, b in L[r:r + n]: yer.append([int(v) for v in (X, Y, a.shape[1], a.shape[0], b[0], b[1])]); X += a.shape[1] + 4; h = max(h, a.shape[0])
            en = max(en, X); Y += h + 4; r += n
        A = np.zeros((Y, en, 4), 'u1')
        for (a, _), k in zip(L, yer): A[k[1]:k[1] + k[3], k[0]:k[0] + k[2]] = a
        A[A[:, :, 3] == 0] = 0; yaz(Image.fromarray(A), f'el-{ad}.webp', q); Y_[ad] = yer
    def sil(a, kos): a = a.copy(); a[kos] = 0; return a
    def yum(a, m): a = a.copy(); a[:, :, 3] = (a[:, :, 3] * np.clip(m, 0, 1)).astype('u1'); return a # el parçasının kenarı yenin üstünde erir: ek yeri görünmez
    y, x = np.mgrid[0:N, 0:N]; yen = (x >= XC) & (y >= YC); dis = (x >= XC + P2) & (y >= YC + P2)
    for ad in ('cocuk', 'yetiskin', 'yasli'): diz(ad, [sil(ac_(f'{ad}-u4'), ~yen)] + [yum(sil(ac_(f'{ad}-{f}'), dis), np.maximum(YC + P2 - 1 - y, XC + P2 - 1 - x) / 10) for f in ('u0', 'u1', 'u2', 'u4')], (3, 2), int(os.environ.get('EQ', 50)))
    diz('karsi', [ac_('yetiskin-k')] + [q for ad in ('yetiskin', 'yasli') for q in (sil(ac_(f'{ad}-a3'), x >= XA), yum(ac_(f'{ad}-a0'), (x - XA + P2) / 10), yum(ac_(f'{ad}-a3'), (x - XA + P2) / 10))], (3, 2, 2), int(os.environ.get('EQ', 50)))
    open(M + '/lib/canli/yasayan/el-yer.json', 'w').write(str(Y_).replace("'", '"').replace(' ', '') + '\n')
if KP != '-':
    d = Image.open(KP + '-duvar.png').convert('RGBA').resize((800, 1000), Image.LANCZOS); d = ac(d)
    # lentonun altı dışarının göğünü olduğu gibi yansıtıyordu (açık mavi şerit): ahşabın koyu altına iner, yalnız dış kenarında soğuk bir çizgi kalır
    a = np.array(d).astype(np.float32); y = np.arange(1000)[:, None]; so = np.clip((a[..., 2] - a[..., 0] + 14) / 26, 0, 1) * (y > 192) * (y < 250) * np.clip((a[..., 2] - 40) / 50, 0, 1); kis = .17 + .30 * np.clip((y - 224) / 14, 0, 1) ** 2
    a[..., :3] = a[..., :3] * (1 - so[..., None]) + so[..., None] * a[..., :3] * kis[..., None] * (1.12, .98, .88); d = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    yaz(d, 'kapi-duvar.webp', 74)
    al = np.array(d)[:, :, 3] < 128; ys, xs = np.where(al[:, 100:700]); print('aciklik', (xs.min() + 100) / 800, (xs.max() + 101) / 800, ys.min() / 1000)
    k = Image.open(KP + '-kanat.png').convert('RGB').resize((800, 1000), Image.LANCZOS); k = ac(k); x0, x1, y0 = [int(v) for v in (os.environ.get('KANAT', '114,669,203')).split(',')]; yaz(k.crop((x0, y0, x1, 1000)), 'kapi-kanat.webp', 76)
    s = Image.open(M + '/assets/arka/mahalle_sokak.webp').convert('RGB').crop((0, 0, 330, 412)).filter(ImageFilter.GaussianBlur(3.2)).resize((110, 137), Image.LANCZOS); yaz(s, 'kapi-dis.webp', 92)
if ZM != '-': yaz(Image.open(ZM).convert('RGB'), 'kese-zemin.webp', 74)
