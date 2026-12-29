# Kişi portrelerinden (npc) saydam figür maskesi ve yüz noktaları; tek atlas ve tek sayı tablosu yazar.
# PYTHONPATH=<mediapipe, onnxruntime, opencv, pillow> python3 kisi-maske.py <mobile> <model klasörü ya da - (yalnız renkleri yeniler): isnet-general-use.onnx, face_landmarker.task> [önizleme klasörü]
# Atlas: 16 sütun (e01…e08, k01…k08) × 4 satır (ergen, genç, olgun, yaşlı), hücre 144; parlaklık = saydamlık. Kare kesim yüzün ortasına göre seçilir.
import sys, os, json, numpy as np
from PIL import Image
KOK, MD = sys.argv[1], sys.argv[2]; ON = sys.argv[3] if len(sys.argv) > 3 else None; D = KOK + '/assets/npc/'; H = 144; B = 768; EV = ('ergen', 'genc', 'olgun', 'yasli'); KM = [f'{c}0{i}' for c in 'ek' for i in range(1, 9)]
JS, AT = KOK + '/lib/canli/yasayan/yuz-nokta.json', KOK + '/assets/canli/yasayan/kisi-maske.webp'
def tam(k, ev):
    if ev != 'ergen': return Image.open(f'{D}{k}_{ev}.webp').convert('RGB'), (0, 0)
    i = int(k[2]) - 1; p = Image.open(f"{D}{k[0]}0{1 if i < 4 else 5}-0{4 if i < 4 else 8}_yas-atlas-v1.webp").convert('RGB'); w, h = p.size[0] / 4, p.size[1] / 2; c = (i % 4 % 2) * 2 + 1; r = (i % 4) // 2
    return p.crop((int(c * w) + 1, int(r * h) + 1, int((c + 1) * w) - 1, int((r + 1) * h) - 1)), None
IFADE = os.environ.get('IFADE') # 1: yalnız ifade ölçüsü yenilenir, maskeler olduğu gibi kalır
ESKI = json.load(open(JS)) if os.path.exists(JS) else {}
if MD != '-' and not IFADE:
    import cv2, onnxruntime as ort, mediapipe as mp
    from mediapipe.tasks import python as P
    from mediapipe.tasks.python import vision as V
    s = ort.InferenceSession(MD + '/isnet-general-use.onnx'); n = s.get_inputs()[0].name
    L = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=MD + '/face_landmarker.task'), num_faces=1, min_face_detection_confidence=.2, min_face_presence_confidence=.2))
    def nokta(im):
        r = L.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.array(im).copy())); return np.array([(p.x, p.y) for p in r.face_landmarks[0]]) if r.face_landmarks else None
    A = Image.new('L', (16 * H, 4 * H)); T = {}
    for x, k in enumerate(KM):
        for y, ev in enumerate(EV):
            im, _ = tam(k, ev); w, h = im.size; q = nokta(im); assert q is not None, (k, ev)
            b = h; x0 = 0 if w <= h else int(min(max(q[1][0] * w - b / 2, 0), w - b)); g = im.crop((x0, 0, x0 + b, b)) if w > h else im
            q = nokta(g.resize((B, B), Image.LANCZOS)); q = nokta(g) if q is None else q; m_ = lambda *i: q[list(i)].mean(0)
            a = (np.array(g.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255 - .5).transpose(2, 0, 1)[None]; a = s.run(None, {n: a})[0][0, 0]; a = (a - a.min()) / (a.max() - a.min() + 1e-6)
            mk = Image.fromarray((np.clip((a - .06) / .88, 0, 1) * 255).astype(np.uint8)); A.paste(mk.resize((H, H), Image.LANCZOS), (x * H, y * H))
            # sol göz (resimde solda): iç/dış köşe, üst/alt kapak; sağ göz; kaş içleri; ağız köşeleri; alın, çene; burun
            r = lambda v: [round(float(z), 4) for z in v]; e = lambda d, i, u, l: r([(q[d][0] + q[i][0]) / 2, (q[d][1] + q[i][1]) / 2, abs(q[d][0] - q[i][0]) / 2, m_(*u)[1], m_(*l)[1]])
            T[f'{k}_{ev}'] = [round(x0 / w, 4) if w > h else 0] + e(33, 133, (159, 158, 160), (145, 144, 153)) + e(263, 362, (386, 385, 387), (374, 373, 380)) + r(m_(55, 107)) + r(m_(285, 336)) + r(q[61]) + r(q[291]) + r(q[10]) + r(q[152]) + r(q[1])
            if ON: g.resize((B, B)).save(f'{ON}/{k}_{ev}.jpg', quality=94); mk.resize((B, B)).save(f'{ON}/{k}_{ev}.png')
    A.save(AT, quality=76, method=6)
else: T = {k: v[:25] for k, v in json.load(open(JS)).items()}
# 29–31: figür karenin üstünden / solundan / sağından taşıyor mu (sahne kesik kenarı kapının pervazına saklar)
# ışık ve kumaş: yüzün ortalama parlaklığı (doğrusal) ve göğüsteki kumaşın rengi; sahne her portreyi aynı ışığa getirir, uzanan yen aynı kumaştan olur
A = np.array(Image.open(AT).convert('L')); lin = lambda a: (a / 255.) ** 2.2
def tepe(m): # başlığın karenin üst kenarındaki ortası, yarı eni ve kesilen tepenin yüksekliği (kenarın eğiminden süren yay)
    en = lambda a, b: (lambda x: (x.max() - x.min()) / 2 / H if len(x) else 0)(np.where(m[a:b].mean(0) > .5)[0]); x = np.where(m[1:4].mean(0) > .5)[0]
    if not len(x): return [.5, 0, .02]
    w = float(x.max() - x.min()) / 2 / H; e = max(0., (en(7, 10) - w) / (6 / H)); return [round(float(x.min() + x.max()) / 2 / H, 3), round(w, 3), round(max(.02, w * min(.8, max(.2, (1 + e * e) ** .5 - e))), 3)]
for x, k in enumerate(KM):
    for y, ev in enumerate(EV):
        im, _ = tam(k, ev); n = T[f'{k}_{ev}']; w, h = im.size; b = min(w, h); a = np.array(im.crop((int(n[0] * w), 0, int(n[0] * w) + b, b)).resize((H, H), Image.LANCZOS)).astype(np.float32); m = A[y * H:(y + 1) * H, x * H:(x + 1) * H] > 150
        q = np.mgrid[0:H, 0:H] / H; R = np.hypot(n[19] - n[21], n[20] - n[22]); f = np.hypot(q[1] - (n[19] + n[21]) / 2, q[0] - (n[20] + n[22]) / 2) < R * .36; g = m & (q[0] > min(.88, n[22] + .5 * R)); g = g if g.sum() > 60 else m & (q[0] > .9)
        c = np.median(a[g], 0) / 255.; l = float(c @ (.3, .59, .11)); T[f'{k}_{ev}'] = n[:25] + [round(float((lin(a[f]) @ (.3, .59, .11)).mean()), 4)] + [round(float(v), 3) for v in np.clip(c / max(l, .04), .4, 2.2) * (.30 + .9 * l) / 2.6] + [int((m[1:4].mean(0) > .5).sum() > .24 * H), int((m[:, 1:4].mean(1) > .5).sum() > 3), int((m[:, -4:-1].mean(1) > .5).sum() > 3)] + tepe(m) + ESKI.get(f'{k}_{ev}', [])[35:39]
# 35–38: portredeki gülüş (0…1), iç dudakların ortası (üst, alt), ağız köşesinin durgun yüze göre fazlalığı (yüz boyu). Borç isterken sahne bu gülüşü geri alır
if MD != '-':
    import mediapipe as mp
    from mediapipe.tasks import python as P
    from mediapipe.tasks.python import vision as V
    L = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=MD + '/face_landmarker.task'), num_faces=1, min_face_detection_confidence=.2, min_face_presence_confidence=.2, output_face_blendshapes=True))
    for k in KM:
        for ev in EV:
            im, _ = tam(k, ev); n = T[f'{k}_{ev}'][:35]; w, h = im.size; b = min(w, h); r = L.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.array(im.crop((int(n[0] * w), 0, int(n[0] * w) + b, b)).resize((B, B), Image.LANCZOS)).copy())); q = r.face_landmarks[0]
            g = {c.category_name: c.score for c in r.face_blendshapes[0]}; g = (g['mouthSmileLeft'] + g['mouthSmileRight']) / 2; R = np.hypot(n[19] - n[21], n[20] - n[22]); fz = .018 + ((q[13].y + q[14].y) - (q[61].y + q[291].y)) / 2 / R
            T[f'{k}_{ev}'] = n + ([round(float(g), 2), round(q[13].y, 4), round(q[14].y, 4), round(float(np.clip(fz, 0, .09)), 3)] if g > .15 else [0, 0, 0, 0])
open(JS, 'w').write(json.dumps(T, separators=(',', ':')).replace('],"', '],\n"')); print('TAMAM', len(T))
