"""Oyun yazı tiplerine eksik sembolleri (⚜ ✓ ★ …) tek renkli glif olarak gömer.

Android bu sembolleri Cinzel/Crimson'da bulamayınca renkli emoji yazı tipine düşer;
glif yazı tipinin içinde olunca metin rengiyle (altın/parşömen) çizilir.
Kaynak glifler: DejaVu Sans (Bitstream Vera/DejaVu lisansı). Çıktı adları yeniden
adlandırılır (OFL Reserved Font Name kuralı). Kullanım:
  pip install fonttools && python3 scripts/yazitipi/sembol-gom.py

Türkçe türev: Cinzel küçük harfleri küçük büyük harf çizer; "i" noktasız "I" görünür
("AYI ILERLET"). Yazı tipinin kendi Türkçe glifi (i.locl) "i"ye bağlanıp *_TR.ttf olarak
kaydedilir; oyun dili Türkçe iken F.display bu aileyi kullanır (lib/i18n.tsx).
"""
import os
import re
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.svgLib.path import parse_path

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEJAVU = os.environ.get("DEJAVU", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
SYMBOLS = "⚜✓✔✗✕★☆✦✧♔♕♚♛♀♂❧☙⚖⚔⌄→←↑↓↔↗•◆◇♦☼☾"
FONTS = [
    ("@expo-google-fonts/cinzel/400Regular/Cinzel_400Regular.ttf", "Cinzel_400Regular.ttf", "Kronikler Cinzel"),
    ("@expo-google-fonts/cinzel/700Bold/Cinzel_700Bold.ttf", "Cinzel_700Bold.ttf", "Kronikler Cinzel"),
    ("@expo-google-fonts/crimson-text/400Regular/CrimsonText_400Regular.ttf", "CrimsonText_400Regular.ttf", "Kronikler Crimson"),
    ("@expo-google-fonts/crimson-text/400Regular_Italic/CrimsonText_400Regular_Italic.ttf", "CrimsonText_400Regular_Italic.ttf", "Kronikler Crimson"),
]

def main():
    src = TTFont(DEJAVU)
    scmap, sglyphs = src.getBestCmap(), src.getGlyphSet()
    for rel, out, family in FONTS:
        f = TTFont(os.path.join(ROOT, "node_modules", rel))
        cmap = f.getBestCmap()
        scale = f["head"].unitsPerEm / src["head"].unitsPerEm * 0.92  # metinle aynı göz boyu
        order = list(f.getGlyphOrder())
        added = 0
        for ch in SYMBOLS:
            cp = ord(ch)
            if cp in cmap or cp not in scmap:
                continue
            name = "kr_uni%04X" % cp
            pen = TTGlyphPen(None)
            sglyphs[scmap[cp]].draw(TransformPen(pen, (scale, 0, 0, scale, 0, 0)))
            f["glyf"].glyphs[name] = pen.glyph()
            f["hmtx"][name] = (round(src["hmtx"][scmap[cp]][0] * scale), 0)
            order.append(name)
            for table in f["cmap"].tables:
                if table.isUnicode():
                    table.cmap[cp] = name
            added += 1
        f.setGlyphOrder(order)
        f["glyf"].glyphOrder = order
        f["maxp"].numGlyphs = len(order)
        for rec in f["name"].names:
            if rec.nameID in (1, 4, 16):
                old = rec.toUnicode()
                rec.string = old.replace("Crimson Text", family).replace("Cinzel", family) if family not in old else old
        f.save(os.path.join(ROOT, "assets", "fonts", out))
        print(out, "+%d sembol" % added)

AKCE = 0xE0A0  # lib/para.ts AKCE ile aynı

def akce_gom():
    """Akçe simgesi: arayüzün "coins" ikonu (lib/icon-paths.ts) büyük harf boyunda gömülür."""
    ts = open(os.path.join(ROOT, "lib", "icon-paths.ts"), encoding="utf8").read()
    yollar = re.findall(r'"([^"]+)"', re.search(r'"coins": \[(.*?)\]', ts, re.S).group(1))
    for _, out, _ in FONTS:
        yol = os.path.join(ROOT, "assets", "fonts", out)
        f = TTFont(yol)
        boy = f["OS/2"].sCapHeight or round(f["head"].unitsPerEm * 0.7)
        olcek = boy * 1.12 / 512
        pen = TTGlyphPen(None)
        for d in yollar:
            parse_path(d, TransformPen(Cu2QuPen(pen, 1.0, reverse_direction=False), (olcek, 0, 0, -olcek, boy * 0.06, boy * 1.06)))
        ad = "kr_akce"
        f["glyf"].glyphs[ad] = pen.glyph()
        f["hmtx"][ad] = (round(boy * 1.24), 0)
        sira = [x for x in f.getGlyphOrder() if x != ad] + [ad]
        for table in f["cmap"].tables:
            if table.isUnicode():
                table.cmap[AKCE] = ad
        f.setGlyphOrder(sira)
        f["glyf"].glyphOrder = sira
        f["maxp"].numGlyphs = len(sira)
        f.save(yol)
        print(out, "+ akçe")

TR_FONTS = [("Cinzel_400Regular.ttf", "Cinzel_400Regular_TR.ttf", "Regular"), ("Cinzel_700Bold.ttf", "Cinzel_700Bold_TR.ttf", "Bold")]

def tr_varyant():
    for src, out, style in TR_FONTS:
        f = TTFont(os.path.join(ROOT, "assets", "fonts", src))
        if "i.locl" not in f.getGlyphOrder():
            raise SystemExit(src + ": i.locl glifi yok")
        for table in f["cmap"].tables:
            if table.isUnicode() and 0x69 in table.cmap:
                table.cmap[0x69] = "i.locl"
        for rec in f["name"].names:
            if rec.nameID in (1, 16):
                rec.string = "Kronikler Cinzel TR"
            elif rec.nameID == 4:
                rec.string = "Kronikler Cinzel TR " + style
            elif rec.nameID == 6:
                rec.string = "KroniklerCinzelTR-" + style
        f.save(os.path.join(ROOT, "assets", "fonts", out))
        print(out, "i → i.locl")

if __name__ == "__main__":
    main()
    akce_gom()
    tr_varyant()
