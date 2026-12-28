# Taht salonunun desenleri: yıldız-haç çini (Kubadâbâd düzeni), Selçuklu halısı, sancak. PYTHONPATH=<pillow+numpy> python3 desen.py <klasör>
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D = sys.argv[1] + '/'; random.seed(5); rs = np.random.default_rng(5)
def yildiz(cx, cy, r, a0=0, ic=.7654):  # sekiz köşeli yıldız: iki kare
    return [(cx + (r if k % 2 == 0 else r * ic) * math.cos(a0 + k * math.pi / 8), cy + (r if k % 2 == 0 else r * ic) * math.sin(a0 + k * math.pi / 8)) for k in range(16)]
def doku(im, guc=16, ince=1):
    a = np.asarray(im.convert('RGB'), np.float32); h, w = a.shape[:2]; n = rs.normal(0, 1, (h // ince, w // ince)); n = np.asarray(Image.fromarray(((n * 30 + 128).clip(0, 255)).astype('uint8')).resize((w, h), Image.BICUBIC), np.float32) - 128
    b = np.asarray(Image.fromarray((rs.random((h // 90 + 2, w // 90 + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), np.float32) / 255
    return Image.fromarray((a * (.80 + .32 * b)[..., None] + n[..., None] * guc / 30).clip(0, 255).astype('uint8'))
# --- çini
K, N = 256, 4; im = Image.new('RGB', (K * N, K * N), (24, 46, 104)); d = ImageDraw.Draw(im); bo = Image.new('L', im.size, 200); e = ImageDraw.Draw(bo)
for i in range(-1, N + 1):
    for j in range(-1, N + 1):
        cx, cy = i * K + K / 2, j * K + K / 2; t = random.uniform(.82, 1.12); z = tuple(int(c * t) for c in random.choice([(28, 122, 128), (30, 132, 132), (24, 108, 122)]))
        d.polygon([(cx + K / 2 + x, cy + K / 2 + y) for x, y in ((0, 0),)] * 3, fill=z)
        y = yildiz(cx, cy, K * .5 / math.cos(math.pi / 8) * .925 * .9239 * 1.08, 0); d.polygon(y, fill=z, outline=(12, 18, 30)); d.line(y + y[:1], fill=(14, 20, 32), width=7); e.line(y + y[:1], fill=60, width=9)
        d.polygon(yildiz(cx, cy, K * .30, math.pi / 8), outline=(226, 220, 196), width=4); d.polygon(yildiz(cx, cy, K * .17, 0), fill=(222, 214, 188)); d.polygon(yildiz(cx, cy, K * .10, 0), fill=(26, 44, 104))
        for k in range(8): a = k * math.pi / 4; d.ellipse([cx + math.cos(a) * K * .355 - 6, cy + math.sin(a) * K * .355 - 6, cx + math.cos(a) * K * .355 + 6, cy + math.sin(a) * K * .355 + 6], fill=(214, 204, 176))
        d.polygon(yildiz(i * K, j * K, K * .085, 0), fill=(206, 170, 92))
doku(im, 7).save(D + 'cini.png'); bo.filter(ImageFilter.GaussianBlur(2.5)).save(D + 'cini_b.png')
# --- halı (en 512 = halı eni; boy 1024 tekrar eder)
W, H = 512, 1024; im = Image.new('RGB', (W, H), (104, 17, 15)); d = ImageDraw.Draw(im)
def sekizgen(cx, cy, r): return [(cx + r * math.cos(math.pi / 8 + k * math.pi / 4), cy + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
for j in range(0, 5):
    for i in range(0, 3):
        cx, cy = 152 + i * 104, j * 256 + (128 if i % 2 else 0); d.polygon(sekizgen(cx, cy, 58), fill=(46, 26, 40), outline=(176, 126, 58)); d.polygon(yildiz(cx, cy, 44), fill=(150, 96, 38)); d.polygon(yildiz(cx, cy, 30), fill=(108, 18, 16)); d.polygon(yildiz(cx, cy, 13), fill=(196, 160, 98))
        d.polygon([(cx, cy + 128 - 34), (cx + 20, cy + 128), (cx, cy + 128 + 34), (cx - 20, cy + 128)], fill=(150, 96, 38)); d.polygon([(cx, cy + 128 - 18), (cx + 10, cy + 128), (cx, cy + 128 + 18), (cx - 10, cy + 128)], fill=(34, 34, 62))
for x0, x1, r in ((0, 92, (30, 27, 48)), (W - 92, W, (30, 27, 48))): d.rectangle([x0, 0, x1, H], fill=r)
for x in (4, 88, W - 92, W - 8): d.rectangle([x, 0, x + 5, H], fill=(176, 130, 62))
for x in (13, 80, W - 84, W - 18): d.rectangle([x, 0, x + 3, H], fill=(120, 28, 22))
for j in range(8):
    for cx in (48, W - 47): cy = j * 128 + 64; d.polygon(yildiz(cx, cy, 25), fill=(168, 118, 54)); d.polygon(yildiz(cx, cy, 13), fill=(104, 17, 15)); d.polygon([(cx, cy + 44), (cx + 9, cy + 64), (cx, cy + 84), (cx - 9, cy + 64)], fill=(188, 162, 118)); d.polygon([(cx, cy - 84), (cx + 9, cy - 64), (cx, cy - 44), (cx - 9, cy - 64)], fill=(188, 162, 118))
doku(im.filter(ImageFilter.GaussianBlur(.8)), 22).save(D + 'hali.png')
# --- sancak: al kadife, sırma bordür, ortada sekiz köşeli yıldız; altı üç dilli
W, H = 640, 1600; im = Image.new('RGB', (W, H), (128, 12, 14)); d = ImageDraw.Draw(im); al = (206, 152, 62)
for m, k in ((26, 12), (48, 4), (92, 4)): d.rectangle([m, m, W - m, H + 40], outline=al, width=k)
for j in range(16):
    for cx in (70, W - 70): d.polygon(yildiz(cx, 118 + j * 96, 17), fill=al)
for i in range(1, 6): d.polygon(yildiz(70 + i * (W - 140) / 6, 70, 17), fill=al)
cx, cy = W / 2, 640
for r, k in ((212, 11), (196, 3)): d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=al, width=k)
for a0 in (0, math.pi / 4): p = [(cx + 176 * math.cos(a0 + k * math.pi / 2), cy + 176 * math.sin(a0 + k * math.pi / 2)) for k in range(4)]; d.line(p + p[:2], fill=al, width=12, joint='curve')
d.polygon(yildiz(cx, cy, 104), outline=al, width=7); d.polygon(yildiz(cx, cy, 72), fill=al); d.polygon(yildiz(cx, cy, 38), fill=(128, 12, 14)); d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=al)
for k in range(8): a = k * math.pi / 4 + math.pi / 8; d.ellipse([cx + 150 * math.cos(a) - 9, cy + 150 * math.sin(a) - 9, cx + 150 * math.cos(a) + 9, cy + 150 * math.sin(a) + 9], fill=al)
for yy in (1010, 1090, 1170): d.polygon([(cx, yy - 34), (cx + 26, yy), (cx, yy + 34), (cx - 26, yy)], fill=al)
al2 = Image.new('L', (W, H), 255); e = ImageDraw.Draw(al2)
def alt(x): u = abs(((x / W * 3) % 1) * 2 - 1); return H - 16 - 190 * u ** 1.3
pts = [(x, alt(x)) for x in range(0, W + 1, 4)]; e.polygon(pts + [(W, H), (0, H)], fill=0); d.line([(x, y - 22) for x, y in pts], fill=al, width=14)
im = doku(im.filter(ImageFilter.GaussianBlur(.7)), 9); im.putalpha(al2); im.save(D + 'sancak.png')
