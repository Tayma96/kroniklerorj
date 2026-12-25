// Devir töreninin çizimi: tek saatten (ms) okunan saf kare. Alev, duman ve yüz ışığı Skia gölgelendiricisi; masa ve
// mumlar üç ışık katı (assets/toren, scripts/gorsel/mumlar.py) olarak alevin titremesiyle toplanır. Rastgelelik yok:
// aynı ms hep aynı kareyi verir, bu yüzden önizleme ile telefon aynı görüntüyü çizer.
import { Skia, BlendMode, PaintStyle, StrokeCap, type SkCanvas, type SkImage } from "@shopify/react-native-skia";
import { alevCiz, atesKaynagi, dumanCiz, hale, isikKati, isikliYuz, kivilcim, kulPullari, sac, titre, yum, zemin, type Ates, type Yuz } from "../../canli/cizim";

/** Tören zaman çizelgesi (ms). Ses, titreşim ve yazılar da buradan okur. */
export const Z = { kisilma: 1150, sonus: 1850, kul: 1700, kozKalk: 2600, tutusma: 3650, ad: 4150, soz: 4900, kapanis: 7350, toplam: 7750 } as const;
/** mumlar.py -> yer.json: fitil uçlarının resim içindeki oranı. Resim oranı 5:6. */
export const FITIL = { eski: [0.2736, 0.4316], yeni: [0.7291, 0.1923] } as const;
const ORAN = 1.2;

export type Kaynak = Ates;
export type { Yuz };
/** Gölgelendirici derlenemezse null döner ve tören iki durağan kareye iner. */
export const mumKaynagi = atesKaynagi;
export interface Resimler { eski: SkImage; yeni: SkImage; dolgu: SkImage; olen: Yuz | null; varis: Yuz | null }
export interface Duzen { W: number; H: number; G: number; gx: number; gy: number; ex: number; ey: number; yx: number; yy: number; px: number; py: number; pr: number; alev: number; ad: number; adBoy: number; guc: number }

/** Portre üstte, mumlar ortada, yazı masanın önünde. `metin`: altta yazı ve düğmelere ayrılan yükseklik. */
export function mumDuzeni(W: number, H: number, ust: number, alt: number, metin = Math.max(118, H * 0.17)): Duzen {
  const acik = H - ust - alt - metin, G = Math.min(W, acik * 0.70, 560), gx = (W - G) / 2, h = G * ORAN;
  const gy = H - alt - metin - h * 0.70; // çanakların dibi resmin ~%70'inde
  const alev = G * 0.165, yy = gy + h * FITIL.yeni[1], bos = yy - alev * 0.75 - ust;
  return { W, H, G, gx, gy, ex: gx + G * FITIL.eski[0], ey: gy + h * FITIL.eski[1], yx: gx + G * FITIL.yeni[0], yy, px: W / 2, py: ust + bos * 0.5, pr: Math.min(W * 0.47, bos * 0.56), alev, ad: H - alt - metin + 4, adBoy: metin - 4, guc: 1 };
}
/** Seçim sahnelerinin tepesindeki alçak şerit: yalnız iki mum. `guc` sahne ilerledikçe düşer. */
export function seritDuzeni(W: number, h: number, guc: number): Duzen {
  const G = h / 0.80, gx = (W - G) / 2, gy = -G * 0.045, b = G * ORAN;
  return { W, H: h, G, gx, gy, ex: gx + G * FITIL.eski[0], ey: gy + b * FITIL.eski[1], yx: gx + G * FITIL.yeni[0], yy: gy + b * FITIL.yeni[1], px: 0, py: 0, pr: 0, alev: G * 0.175, ad: 0, adBoy: 0, guc };
}

/** Eski mumun gücü: dinginlik, üfürük, iki çırpınış, sönüş. */
export function eskiGuc(ms: number): number {
  "worklet";
  if (ms >= Z.sonus) return 0;
  const f = 1 + 0.07 * titre(ms / 1000, 0.4);
  if (ms < Z.kisilma) return f;
  const k = (ms - Z.kisilma) / (Z.sonus - Z.kisilma);
  return Math.max(0, f * (1 - yum(0, 0.34, k) * 0.72 + yum(0.36, 0.56, k) * 0.36 - yum(0.60, 1, k) * 0.66));
}
/** Yeni mumun gücü: köz değer, parlar, taşar, durulur. */
export function yeniGuc(ms: number): number {
  "worklet";
  const x = ms - Z.tutusma; if (x <= 0) return 0;
  return (yum(0, 420, x) * 1.22 - 0.22 * yum(420, 1150, x)) * (1 + 0.055 * titre(ms / 1000, 2.2));
}
export function kozYeri(d: Duzen, ms: number): { x: number; y: number } {
  "worklet";
  const k = yum(Z.kozKalk, Z.tutusma, ms), a = 1 - k, tepe = Math.min(d.ey, d.yy) - d.alev * 1.55;
  const sx = d.ex + d.G * 0.02, sy = tepe - (d.ey - tepe) * 0.12;
  return {
    x: a * a * d.ex + 2 * a * k * sx + k * k * d.yx + Math.sin(k * 9.5) * d.G * 0.012 * (1 - k),
    y: a * a * d.ey + 2 * a * k * sy + k * k * (d.yy - d.alev * 0.04),
  };
}

export type Sahne = "bekle" | "gecis" | "kul"; // bekle: eski mum yanar (mersiye); gecis: tören; kul: mum çoktan sönmüş, köz külden kalkar

/** Bir kare. `ms` geçişte 0..Z.toplam, beklemede serbest akan saattir. */
export function mumKaresi(c: SkCanvas, k: Kaynak, im: Resimler, d: Duzen, ms: number, sahne: Sahne) {
  "worklet";
  const t = ms / 1000, bekle = sahne === "bekle";
  const e = bekle ? d.guc * (1 + 0.06 * titre(t, 0.4)) : sahne === "kul" ? 0 : eskiGuc(ms), y = bekle ? 0 : yeniGuc(ms);
  const sonus = sahne === "kul" ? -2600 : Z.sonus;
  // Yavaş yaklaşma: sahne nefes alır, yazılar sabit kalır.
  const s = bekle ? 1 : 1 + 0.05 * (ms / Z.toplam), ox = d.W / 2, oy = (d.py + d.yy) / 2 + 20;
  zemin(c); // ışık toplanarak çizilir, zemin opak olmalı
  c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy);
  const gece = 0.055 + 0.03 * yum(sonus, sonus + 500, ms) * (1 - y);

  // Yüzler: ölen, alevle birlikte söner ve küle döner; vâris yeni alevle karanlıktan çıkar.
  if (im.olen && (e > 0.01 || ms < sonus + 900)) isikliYuz(c, k, d.px, d.py, d.pr, im.olen, d.ex, d.ey - d.alev * 0.5, e, 0.25 + 0.75 * yum(Z.kisilma, sonus + 200, bekle ? 0 : ms), gece * (bekle ? 1 : 1 - yum(sonus, sonus + 850, ms)));
  if (im.varis && y > 0) isikliYuz(c, k, d.px, d.py, d.pr, im.varis, d.yx, d.yy - d.alev * 0.5, y * yum(0, 900, ms - Z.tutusma), 0, 0.05 * yum(0, 900, ms - Z.tutusma));

  isikKati(c, im.dolgu, d.gx, d.gy, d.G, d.G * ORAN, 0.62); isikKati(c, im.eski, d.gx, d.gy, d.G, d.G * ORAN, 0.86 * e); isikKati(c, im.yeni, d.gx, d.gy, d.G, d.G * ORAN, 0.86 * y);

  // Duman: sönen fitilden; yeni ışık yanınca ısınır.
  const yas = (ms - sonus) / 1000;
  if (!bekle && yas > 0 && ms < Z.toplam) {
    const boy = Math.min(d.ey - 6, d.G * 0.95), b = 1 - yum(3.1, 5.2, yas), w = Math.min(1, y);
    dumanCiz(c, k, d.ex, d.ey, boy, t, yas + 0.12, [0.40 + 0.42 * w, 0.44 + 0.22 * w, 0.52 + 0.04 * w], b * 0.55 * yum(0, 0.35, yas));
  }

  alevCiz(c, k, d.alev, d.ex, d.ey, e, t, bekle ? 0.02 * titre(t * 0.4, 1) : 0.34 * yum(Z.kisilma, Z.kisilma + 260, ms) * (1 - 0.5 * yum(Z.kisilma + 300, Z.sonus, ms)), 1.7);
  alevCiz(c, k, d.alev, d.yx, d.yy, y, t, 0.03 * titre(t * 0.4, 3), 6.3);

  if (!bekle) {
    // Fitilde kalan köz, sonra yola çıkan köz ve izi.
    const kf = yum(sonus - 120, sonus + 60, ms) * (1 - yum(Z.kozKalk, Z.kozKalk + 200, ms)), nab = 0.8 + 0.2 * Math.sin(t * 11);
    hale(c, d.ex, d.ey, 15, [1, 0.30, 0.06], 0.75 * kf * nab);
    if (kf > 0.01) { const p = Skia.Paint(); p.setColor(Float32Array.of(1, 0.55, 0.2, kf * nab)); c.drawCircle(d.ex, d.ey, 1.6, p); }
    if (ms > Z.kozKalk && ms < Z.tutusma + 500) {
      const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus); p.setStrokeCap(StrokeCap.Butt); p.setStyle(PaintStyle.Stroke);
      for (let i = 26; i >= 1; i--) { // kuyruk: kısalan çizgi parçaları
        const g = ms - i * 13; if (g < Z.kozKalk || g > Z.tutusma) continue;
        const q = kozYeri(d, g), n = kozYeri(d, Math.min(g + 13, Z.tutusma)), f = 1 - i / 27;
        p.setColor(Float32Array.of(1, 0.28 + 0.40 * f, 0.04 + 0.22 * f * f, f * f * 0.8)); p.setStrokeWidth(0.5 + 2.6 * f);
        c.drawLine(q.x, q.y, n.x, n.y, p);
      }
      p.setStyle(PaintStyle.Fill);
      for (let i = 0; i < 16; i++) { // kuyruktan düşen kıvılcımlar
        const g = Z.kozKalk + (Z.tutusma - Z.kozKalk) * (0.08 + 0.86 * i / 16), l = (ms - g) / 620; if (l <= 0 || l >= 1) continue;
        const q = kozYeri(d, g);
        p.setColor(Float32Array.of(1, 0.55 - 0.25 * l, 0.16, (1 - l) * 0.8));
        c.drawCircle(q.x + (sac(i, 1) - 0.5) * 34 * l, q.y + (sac(i, 2) * 16 - 6) * l + 34 * l * l, 1.25 * (1 - 0.6 * l), p);
      }
      if (ms < Z.tutusma + 60) {
        const q = kozYeri(d, ms), a = yum(Z.kozKalk, Z.kozKalk + 160, ms);
        hale(c, q.x, q.y, 30, [1, 0.42, 0.10], 0.85 * a); p.setColor(Float32Array.of(1, 0.86, 0.58, a)); c.drawCircle(q.x, q.y, 2.3, p);
      }
    }
    // Tutuşma: kısa parıltı ve kıvılcımlar.
    const v = ms - Z.tutusma;
    if (v > -60 && v < 1500) {
      hale(c, d.yx, d.yy - d.alev * 0.35, d.G * 0.62, [1, 0.62, 0.26], 0.42 * yum(-60, 90, v) * (1 - yum(110, 900, v)));
      kivilcim(c, d.yx, d.yy, d.G * 0.72, v);
    }
  }
  // Havada süzülen közler: alevden kopar, yanmayan mumdan çıkmaz.
  {
    const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
    for (let i = 0; i < 9; i++) {
      const sure = 3.4 + 2.2 * sac(i, 6), n = t / sure + sac(i, 7), q = n - Math.floor(n), dogum = t - q * sure;
      const yeni = !bekle && dogum * 1000 > Z.tutusma, var_ = yeni ? y : e;
      if (var_ < 0.3 || (!yeni && !bekle && dogum < 0 && i % 2)) continue;
      const tur = Math.floor(n), x0 = yeni ? d.yx : d.ex, y0 = (yeni ? d.yy : d.ey) - d.alev * 0.8;
      p.setColor(Float32Array.of(1, 0.55, 0.18, 0.62 * Math.sin(Math.PI * Math.min(1, q * 1.02)) * Math.min(1, var_)));
      c.drawCircle(x0 + (sac(i + tur, 8) - 0.5) * d.G * 0.55 * q + Math.sin(q * 7 + i) * 7, y0 - q * d.G * (0.42 + 0.3 * sac(i, 9)), 0.8 + 0.7 * sac(i, 10), p);
    }
  }
  c.restore();
}

/** Adın külü: harfler dağılırken ad satırından savrulan pullar. */
export function kulKaresi(c: SkCanvas, d: Duzen, en: number, ms: number) {
  "worklet";
  const w = Math.min(en, d.W - 40);
  kulPullari(c, d.W / 2 - w / 2, d.ad + 18, w, ms - Z.kul);
}
