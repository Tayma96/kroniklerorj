#!/usr/bin/env python3
"""Kronikler Online simgesi: tek oyunculunun taş mühründen türetilir. Yıldızın közü Selçuklu çinisi turkuazına döner,
ortadaki ocak ateşi altın kalır; böylece iki oyun yan yana dururken karışmaz ama kardeş oldukları anlaşılır.
Kullanım (mobile/ içinden): python3 scripts/gorsel/online_simge.py   (Pillow, numpy)"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAMPA = np.array([[0, 10, 12], [2, 62, 70], [10, 140, 146], [64, 214, 208], [214, 255, 246]], float)
DURAK = np.array([0, 70, 150, 215, 255], float)


def turkuaz(yol, merkez, yaricap):
    """yol'daki közü turkuaza çevirir. merkez/yaricap: ocak ateşinin elipsi (genişlik oranı), dokunulmaz."""
    im = Image.open(yol).convert("RGBA")
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    parlak = np.maximum(np.maximum(r, g), b)
    renkli = (parlak - np.minimum(np.minimum(r, g), b)) / np.maximum(parlak, 1)
    # Köz: doygun sıcak renk. Taşın solgun kahvesi yerinde kalır.
    w = np.clip((renkli - 0.42) / 0.25, 0, 1) * np.clip((r - g + 20) / 40, 0, 1)
    isik = 0.62 * r + 0.45 * g + 0.1 * b
    yeni = np.stack([np.interp(np.clip(isik, 0, 255), DURAK, RAMPA[:, k]) for k in range(3)], -1)
    h, en = r.shape
    y, x = np.mgrid[0:h, 0:en] / en
    d = np.hypot((x - merkez[0]) / yaricap[0], (y - merkez[1]) / yaricap[1])
    w = w * np.clip((d - 1) / 0.12, 0, 1)
    out = a.copy()
    out[..., :3] = a[..., :3] * (1 - w[..., None]) + yeni * w[..., None]
    return Image.fromarray(out.clip(0, 255).astype("uint8"), "RGBA")


def tek_renk():
    """Android 13 temalı simge: dolu mühür yerine halka + dolu yıldız; içinde aynı ateş."""
    s = np.asarray(Image.open("assets/android-icon-monochrome.png").convert("RGBA"))[..., 3]
    N = s.shape[0]
    yy, xx = np.nonzero(s > 128)
    cx, cy, R = (xx.min() + xx.max()) / 2, (yy.min() + yy.max()) / 2, (xx.max() - xx.min()) / 2
    y, x = np.mgrid[0:N, 0:N]
    d = np.hypot(x - cx, y - cy)
    bosluk = Image.fromarray(np.where((s < 128) & (d < R * 0.97), 255, 0).astype("uint8"))
    # Boşluğun dış konturu (yıldız) doldurulur, içteki ateş yine boşluk kalır.
    dis = bosluk.copy(); ImageDraw.floodfill(dis, (int(cx), int(cy - R * 0.94)), 128)
    yildiz = np.asarray(dis) != 128
    disk = d < R * 0.97
    ates = (np.asarray(bosluk) > 0) & (d < R * 0.5)
    halka = (d <= R) & (d >= R * 0.92)
    m = Image.fromarray((((yildiz & disk & ~ates) | halka) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
    o = Image.new("RGBA", (N, N), (255, 255, 255, 0)); o.putalpha(m)
    return o


if __name__ == "__main__":
    ikon = turkuaz("assets/icon.png", (0.5, 0.5), (0.095, 0.145))
    ikon.convert("RGB").save("assets/online/icon.png", optimize=True)
    ikon.resize((512, 512), Image.LANCZOS).save("store/icon-online-512.png", optimize=True)
    turkuaz("assets/android-icon-foreground.png", (0.5, 0.5), (0.075, 0.113)).save("assets/online/android-icon-foreground.png", optimize=True)
    z = np.asarray(Image.open("assets/android-icon-background.png").convert("RGB")).astype(float).mean(-1, keepdims=True)
    Image.fromarray((z * np.array([0.35, 1.05, 1.15])).clip(0, 255).astype("uint8")).save("assets/online/android-icon-background.png", optimize=True)
    tek_renk().save("assets/online/android-icon-monochrome.png", optimize=True)
    # Açılış perdesinin yanan yıldız katmanı (lib/acilis-kimlik.cevrimici.ts)
    turkuaz("assets/acilis/yildiz.webp", (0.5, 0.5), (0.001, 0.001)).save("assets/online/yildiz.webp", quality=88, method=6)
