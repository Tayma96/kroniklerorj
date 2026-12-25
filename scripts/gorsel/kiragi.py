# Kırağı dokusu (assets/canli/felaket/kiragi.webp): cam kenarından içeri büyüyen buz eğreltileri. Gri: parlaklık = buzun koyuluğu.
# PYTHONPATH=<pillow+numpy> python3 kiragi.py <cikti.webp>
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
random.seed(1243); W, H, K = 640, 400, 3
def dal(d, x, y, a, boy, kal, der, isik):
    n = max(3, int(boy / 9)); e = boy / n
    for i in range(n):
        q = i / n; a += random.uniform(-.045, .045); x2, y2 = x + math.cos(a) * e, y + math.sin(a) * e
        d.line((x, y, x2, y2), fill=int(isik * (1 - .55 * q)), width=max(1, round(kal * (1 - .75 * q))))
        if der and i > 0:
            for s in (-1, 1):
                if random.random() < .93: dal(d, x2, y2, a + s * math.radians(random.uniform(52, 62)), boy * (.34 if der > 1 else .30) * (1 - q) ** .8 * random.uniform(.7, 1.15) + 5, kal * .55, der - 1, isik * .84)
        x, y = x2, y2
top = np.zeros((H * K, W * K), np.float32)
for kat in range(3):
    im = Image.new('L', (W * K, H * K)); d = ImageDraw.Draw(im); cev = 2 * (W + H) * K; s = 0
    while s < cev:
        s += random.uniform(26, 62) * K
        if s < W * K: x, y, a = s, 0, math.pi / 2
        elif s < (W + H) * K: x, y, a = W * K, s - W * K, math.pi
        elif s < (2 * W + H) * K: x, y, a = s - (W + H) * K, H * K, -math.pi / 2
        else: x, y, a = 0, s - (2 * W + H) * K, 0
        kose = 1 - min(1, math.hypot(min(x, W * K - x), min(y, H * K - y)) / (200 * K))
        dal(d, x, y, a + random.uniform(-.75, .75), K * random.uniform(34, 74) * (1 + 1.25 * kose) * (1.5 if y == H * K else 1), 5 - kat, 2, 235 - 45 * kat)
    im = im.filter(ImageFilter.GaussianBlur(.8 + 1.1 * kat)); top = np.maximum(top, np.asarray(im, np.float32) * (1 - .22 * kat))
# buğu: kenardan içeri düzensiz eriyen beyazlık
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = np.minimum(np.minimum(xx, W - xx), np.minimum(yy * 1.15, (H - yy) * .8))
g = np.asarray(Image.fromarray((np.random.default_rng(7).random((14, 22)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
g2 = np.asarray(Image.fromarray((np.random.default_rng(3).random((70, 110)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
bugu = np.clip(1 - u / (24 + 78 * g), 0, 1) ** 1.3
ince = np.asarray(Image.fromarray(top.clip(0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS), np.float32) / 255
sis = np.asarray(Image.fromarray((ince * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), np.float32) / 255
son = 1 - (1 - ince * .92) * (1 - sis * .50) * (1 - bugu * (.42 + .22 * g2))
Image.fromarray((son.clip(0, 1) * 255).astype(np.uint8)).save(sys.argv[1], quality=72, method=6)
