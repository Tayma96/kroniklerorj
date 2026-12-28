#!/usr/bin/env python3
"""mobile/assets/ses/insan/*.m4a → mobile/lib/ses-insan-katalog.ts. Dosya adı: <an>[_<ses>]_<sıra>.m4a. Dosya değişince çalıştır."""
import glob, os, re, subprocess
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
satir, anlar = [], {}
sayi = lambda f: [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", os.path.basename(f))]
for f in sorted(glob.glob(os.path.join(KOK, "mobile", "assets", "ses", "insan", "*.m4a")), key=sayi):
    ad = os.path.basename(f)[:-4]; havuz = re.sub(r"_\d+$", "", ad)
    ms = round(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True, check=True).stdout) * 1000)
    satir.append(f"  {ad}: {{ kaynak: require('../assets/ses/insan/{ad}.m4a'), ms: {ms} }},"); anlar.setdefault(havuz, []).append(ad)
with open(os.path.join(KOK, "mobile", "lib", "ses-insan-katalog.ts"), "w", encoding="utf-8") as c:
    c.write("// Üretildi: scripts/ses/insan_katalog.py; elle düzenleme. Sözsüz insan sesleri ve temas efektleri.\n"
            "export const INSAN: Record<string, { kaynak: number; ms: number }> = {\n" + "\n".join(satir) + "\n};\n"
            "/** Aynı anın çeşitleri: an ya da an_ses → dosyalar. */\nexport const INSAN_HAVUZ: Record<string, readonly string[]> = {\n"
            + "\n".join(f"  {k}: [{', '.join(repr(a) for a in v)}]," for k, v in anlar.items()) + "\n};\n")
print(len(satir), "kayıt", len(anlar), "havuz")
