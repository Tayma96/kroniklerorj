# Oyuncu portrelerinin saydamlık maskesi (Taç anının son bakışı). Duvarı figürden ayırır; tek atlas yazar.
# PYTHONPATH=<opencv, pillow> python3 portre_maske.py <mobile/assets/portre> <çıktı.webp> [önizleme.jpg]
# Atlas: 6 sütun (ergen…ihtiyar) × 2 satır (erkek, kadın), hücre 128; parlaklık = saydamlık.
import sys, cv2, numpy as np
from PIL import Image
D, OUT = sys.argv[1], sys.argv[2]; B = 640; H = 128
A = Image.new('L', (6 * H, 2 * H)); O = Image.new('RGB', (6 * 200, 400), (24, 40, 110))
for r, c in enumerate('ek'):
    for k, y in enumerate(('ergen', 'genc', 'yetiskin', 'olgun', 'yasli', 'ihtiyar')):
        p = Image.open(f'{D}/{c}_{y}.webp').convert('RGB'); im = np.array(p.resize((B, B), Image.LANCZOS))[:, :, ::-1].copy()
        m = np.full((B, B), cv2.GC_PR_BGD, np.uint8); f = lambda v: int(v * B); mx = .65 if y != 'ergen' or c == 'e' else .70; my = .41 if c == 'e' else .33
        if y == 'ergen' and c == 'e': my = .30
        cv2.ellipse(m, (f(mx), f(my + .02)), (f(.26), f(.40)), 0, 0, 360, cv2.GC_PR_FGD, -1); cv2.fillPoly(m, [np.array([[f(.38), B], [f(.50), f(.72)], [f(.80), f(.66)], [B, f(.78)], [B, B]], np.int32)], cv2.GC_PR_FGD)
        cv2.ellipse(m, (f(mx), f(my)), (f(.13), f(.20)), 0, 0, 360, cv2.GC_FGD, -1); cv2.fillPoly(m, [np.array([[f(.52), B], [f(.60), f(.78)], [f(.76), f(.74)], [f(.94), f(.90)], [f(.94), B]], np.int32)], cv2.GC_FGD)
        if c == 'k': cv2.ellipse(m, (f(mx + .02), f(.10)), (f(.15), f(.10)), 0, 0, 360, cv2.GC_FGD, -1)
        else: cv2.ellipse(m, (f(mx + .02), f(my - .25)), (f(.12), f(.10)), 0, 0, 360, cv2.GC_FGD, -1)
        m[:, :f(.26)] = cv2.GC_BGD
        cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 9, cv2.GC_INIT_WITH_MASK)
        a = ((m == 1) | (m == 3)).astype(np.uint8); n, L, S, _ = cv2.connectedComponentsWithStats(a); a = (L == 1 + S[1:, 4].argmax()).astype(np.uint8)
        a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
        a = np.clip((cv2.GaussianBlur(cv2.erode(a, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 5) - .12) / .8, 0, 1)
        g = Image.fromarray((a * 255).astype(np.uint8)); A.paste(g.resize((H, H), Image.LANCZOS), (k * H, r * H)); q = p.resize((200, 200)); O.paste(q, (k * 200, r * 200), g.resize((200, 200)))
A.save(OUT, quality=80, method=6)
if len(sys.argv) > 3: O.save(sys.argv[3])
