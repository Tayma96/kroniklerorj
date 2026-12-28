#!/usr/bin/env python3
"""Kış baş resimlerini altın saate çeker (yerel, tohumsuz). Kaynak: git show 03f70f4b:mobile/assets/hero/*_kis.webp.
Gök, hazır gök maskesinden ayrılır; bulut ayrıntısı korunur, ufka şeftali ışık verilir. Yerde kar ışığı sıcak, gölge mavi kalır.
Kullanım: kis_isit.py <kaynak klasörü> <maske klasörü> <çıktı klasörü>"""
import sys, numpy as np
from PIL import Image, ImageFilter
K, M, C = sys.argv[1:4]
AYAR = {  # güneşin yeri (0..1), ufuk satırı, güç
    'cocuk_kis': (.12, .40, 1.0), 'genc_kis': (.05, .42, 1.0), 'orta_kis': (.92, .36, 1.0), 'yasli_kis': (.32, .55, .9)}
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - .055)
renk = lambda h: lin(np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]))
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for ad, (gx, uf, guc) in AYAR.items():
    im = Image.open(f'{K}/{ad}.webp').convert('RGB'); w, h = im.size; a = lin(np.asarray(im) / 255.)
    m = np.asarray(Image.open(f'{M}/{ad}.webp').convert('L').resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))) / 255.; m = m[..., None]
    y, x = np.mgrid[0:h, 0:w]; x = x / w; y = y / h; L = (a @ [.2126, .7152, .0722])[..., None]
    # gök: yükseklik ve güneşe uzaklıkla renk, bulut ayrıntısı parlaklıktan
    yer = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(60))) / 255.; ay = L / np.maximum(lin(yer)[..., None], .02)
    t = np.clip(y / uf, 0, 1)[..., None]; g = np.exp(-(((x - gx) / .42) ** 2 + ((y - uf * .86) / .20) ** 2))[..., None]
    ust, orta, alt = renk('#465A7E'), renk('#A3827F'), renk('#E2A05E')
    gk = np.where(t < .55, ust + (orta - ust) * sm(0, .55, t), orta + (alt - orta) * sm(.55, 1, t)); gk = gk + g * renk('#FFB65E') * .42
    gk = gk * np.clip(ay, .35, 1.9) ** 1.35; sky = a * (1 - .88 * guc) + gk * .88 * guc
    # yer: parlak yüzey sıcak, gölge mavi, koyu duvar toprak
    s = sm(.10, .55, L); yon = (.72 + .55 * np.exp(-((x - gx) / .55) ** 2))[..., None]
    sicak, golge, duvar = np.array([1.42, 1.02, .70]), np.array([.80, .94, 1.30]), np.array([1.62, 1.08, .66])
    kar = golge + (sicak - golge) * sm(.30, .62, L * yon); doy = duvar + (kar - duvar) * s; yr = a * (1 + (doy - 1) * guc) * (.86 + .22 * yon)
    pus = np.exp(-((y - uf) / .07) ** 2)[..., None] * .16 * yon; yr = yr * (1 - pus) + renk('#F2B27C') * pus
    o = yr * (1 - m) + sky * m; o = np.clip(srgb(np.clip(o, 0, 1)), 0, 1)
    if ad == 'genc_kis': orj = np.asarray(im) / 255.; at = np.clip((orj[..., 0] - orj[..., 2] - .22) / .2, 0, 1)[..., None]; o = o * (1 - at) + orj * at  # ocak ateşi olduğu gibi kalır
    Image.fromarray((o * 255 + .5).astype('uint8')).save(f'{C}/{ad}.webp', quality=86, method=6)
