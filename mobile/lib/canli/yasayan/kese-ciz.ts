// DÜŞEN KESE: çamurlu sokak, göz yere yakın. Kese ya önünde yürüyenin kuşağından düşer ya da ayağının dibinde durur. Şıkkın sonucu burada OLUR:
// yetistir: el uzanır, keseyi boğazından kavrar, karşıdan uzanan avuca bırakır · cebe: el bir an durur, keseyi çeker alır; ışık soğur, çamurda yalnız izi kalır.
// Saf kare: (t sahne saati, v karardan beri geçen süre) → resim. Zemin scripts/gorsel/sahne3d/kese.py (BOS=2); kese ve eller aynı kameradan, mobile/scripts/gorsel/el-kese.py.
import { Skia, BlendMode, BlurStyle, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { sac, titre, yum } from "../cizim";
import { EL, elCiz, elKaresi, golge, hale, KARSI, KESE_ALT, KESE_EN, type ElYer } from "./el-ciz";

export type KeseEylem = "yetistir" | "cebe";
/** Kesenin yere değdiği an; adamın görünüp uzaklaşması. */
export const KS = { dus: 180, yer: 560, sek: 760 } as const;
export const KSV: Record<KeseEylem, { soz: number; son: number; kavra: number; temas: number }> = { yetistir: { kavra: 560, temas: 1560, soz: 1750, son: 3200 }, cebe: { kavra: 760, temas: 1180, soz: 1500, son: 2900 } };
export interface KeseResim { zemin: SkImage; el: SkImage; elYer: ElYer; karsi: SkImage; karsiYer: ElYer }
export interface KeseDuzen { W: number; H: number; s: number; x0: number; y0: number; kx: number; ky: number; kb: number }
const OR = 0.8;
export function keseDuzeni(W: number, H: number): KeseDuzen { const h = Math.max(H, W / OR), w = h * OR, x0 = (W - w) / 2, y0 = (H - h) * 0.8; return { W, H, s: h / 487, x0, y0, kx: W / 2, ky: y0 + h * 0.772, kb: h * 0.36 }; }

/** Uzakta, odak dışında yürüyen adam. */
function adam(c: SkCanvas, x: number, y: number, b: number, ad: number, don: number, a: number) {
  "worklet";
  if (a <= 0.01) return;
  const p = Skia.Paint(), s = Math.sin(ad), g = Skia.Path.Make(); p.setAntiAlias(true); p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, b * 0.020, true)); p.setColor(Float32Array.of(0.15, 0.080, 0.050, a));
  c.save(); c.translate(x, y - Math.abs(Math.cos(ad)) * b * 0.012); c.rotate(1.1 * s, 0, 0);
  g.moveTo(-0.115 * b, -0.80 * b); g.quadTo(0, -0.88 * b, 0.115 * b, -0.80 * b); g.quadTo(0.165 * b, -0.60 * b, (0.150 + 0.02 * s) * b, -0.42 * b); g.lineTo((0.165 + 0.012 * s) * b, -0.10 * b); g.lineTo((-0.165 + 0.012 * s) * b, -0.10 * b); g.lineTo((-0.150 + 0.02 * s) * b, -0.42 * b); g.quadTo(-0.165 * b, -0.60 * b, -0.115 * b, -0.80 * b); g.close(); c.drawPath(g, p);
  c.drawOval(Skia.XYWHRect(-0.060 * b + don * 0.012 * b, -0.98 * b, 0.12 * b, 0.15 * b), p);
  for (const k of [-1, 1]) c.drawRect(Skia.XYWHRect((0.035 * k + 0.045 * s * k) * b, -0.13 * b, 0.055 * b, (0.125 - 0.03 * Math.max(0, s * k)) * b), p);
  p.setColor(Float32Array.of(0.62, 0.50, 0.38, a)); c.drawOval(Skia.XYWHRect(-0.082 * b, -1.03 * b, 0.164 * b, 0.095 * b), p); // sarık
  if (don > 0.02) { p.setColor(Float32Array.of(0.42, 0.24, 0.15, a * don)); c.drawOval(Skia.XYWHRect(-0.045 * b, -0.945 * b, 0.09 * b, 0.10 * b), p); }
  p.setColor(Float32Array.of(0.05, 0.026, 0.018, a * 0.55)); c.drawOval(Skia.XYWHRect(-0.20 * b, -0.025 * b, 0.40 * b, 0.05 * b), p); c.restore();
}
/** dusen: kese gözünün önünde düşer; değilse zaten yerdedir ve göz ona iner. bakan: uzakta durup sana bakan bir adam var. */
export function keseKaresi(c: SkCanvas, ke: SkRuntimeEffect, im: KeseResim, d: KeseDuzen, t: number, v: number, ey: KeseEylem | null, dusen: boolean, bakan = false) {
  "worklet";
  const sn = t / 1000, u = d.s, z = ey ? KSV[ey] : null, al = z ? yum(z.kavra, z.kavra + 260, v) : 0, soguk = ey === "cebe" ? yum(900, 1900, v) : 0, sic = ey === "yetistir" ? yum(1500, 2300, v) : 0;
  const gir = dusen ? yum(0, 900, t) : 1 - Math.pow(1 - Math.min(1, t / 1150), 3), vur = dusen && t > KS.yer ? Math.exp(-(t - KS.yer) / 60) * Math.sin((t - KS.yer) / 13) : 0;
  // ── göz: hafif iner, yaklaşır; el uzanınca eğilir
  const zm = 1.045 + 0.030 * gir + (dusen ? 0 : 0.10 * (1 - gir)) + 0.012 * Math.sin(sn * 0.5) + 0.05 * al * (1 - (ey === "yetistir" ? yum(1000, 1500, v) : 0)), kay = (dusen ? -10 : -24) * (1 - gir) * u + 2.2 * vur * u;
  c.save(); c.translate(d.W / 2 + 1.5 * Math.sin(sn * 0.7) * u, d.H * 0.62 + kay); c.scale(zm, zm); c.translate(-d.W / 2, -d.H * 0.62);
  const g = (1 + 0.03 * Math.sin(sn * 1.3)) * (1 - 0.42 * soguk) , p = Skia.Paint(); p.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(Math.min(1, g * (1 - 0.16 * soguk)), Math.min(1, g * (0.97 - 0.02 * soguk)), Math.min(1, g * (0.94 + 0.06 * soguk)), 1), BlendMode.Modulate));
  c.drawImageRectOptions(im.zemin, Skia.XYWHRect(0, 0, im.zemin.width(), im.zemin.height()), Skia.XYWHRect(d.x0, d.y0, 487 * OR * u, 487 * u), FilterMode.Linear, MipmapMode.None, p);
  // güneş: ufukta titreyen sıcak hava, su birikintilerinde gezen parıltı
  hale(c, d.x0 + 0.70 * 390 * u, d.y0 + 0.24 * 487 * u, 210 * u, [1, 0.55, 0.26], (0.17 + 0.03 * Math.sin(sn * 0.9)) * (1 - 0.85 * soguk));
  for (let i = 0; i < 9; i++) { const q = Math.max(0, Math.sin(sn * (1.1 + sac(i, 2)) + i * 2.4)); hale(c, d.x0 + (0.10 + 0.86 * sac(i, 4)) * 390 * u, d.y0 + (0.36 + 0.10 * sac(i, 6)) * 487 * u, (5 + 7 * sac(i, 8)) * u, [1, 0.80, 0.58], 0.55 * q * q * (1 - soguk)); }
  if (dusen || bakan) { // sahibi: fark etmeden yürür; yetiştirirsen döner
    const don = bakan ? 1 : ey === "yetistir" ? yum(420, 760, v) : 0, gel = ey === "yetistir" ? yum(640, 1400, v) : 0, uz = bakan ? 0.8 : Math.min(1, (t + 500) / 9000);
    adam(c, d.x0 + (0.60 - 0.05 * uz - 0.26 * gel) * 390 * u, d.y0 + (0.425 - 0.045 * uz + 0.10 * gel) * 487 * u, (130 - 46 * uz) * (1 + 1.3 * gel) * u, don > 0 && gel < 0.02 ? 0 : sn * (7.2 + 3 * gel), don, (0.95 - 0.10 * uz) * (1 - yum(1080, 1400, ey === "yetistir" ? v : 0)));
    if (ey === "yetistir") { const g = yum(2350, 3000, v); adam(c, d.x0 + 0.50 * 390 * u, d.y0 + 0.385 * 487 * u, 92 * u, sn * 6.6 * (1 - yum(2900, 3150, v)), yum(2900, 3200, v), 0.85 * g); } // kesesine kavuşan uzaklaşır, durup bir kez dönüp bakar
  }
  // ── kese
  const kw = d.kb * 1.02; let kx = d.kx, ky = d.ky, o = 1, don = 0, es = 1, yuk = 0;
  if (dusen && t < KS.sek + 260) {
    const q = Math.min(1, Math.max(0, (t - KS.dus) / (KS.yer - KS.dus)));
    if (t < KS.yer) { yuk = (1 - q * q) * 420 * u; don = -26 + 30 * q; es = 1 + 0.05 * q; }
    else { const s = (t - KS.yer) / 200, h = s < 1 ? 4 * s * (1 - s) : 0; yuk = 15 * h * u; es = 1 - 0.17 * Math.exp(-(t - KS.yer) / 60) * Math.cos((t - KS.yer) / 34); don = 4 * Math.exp(-(t - KS.yer) / 140) * Math.cos((t - KS.yer) / 60); }
  }
  const iz = Math.min(1, Math.max(0, 1 - yuk / (190 * u))) * (dusen && t < KS.dus ? 0 : 1); let ig = 1, el = 0, ex = 0, ey_ = 0, kare = EL.u0, elde = false;
  const K0 = z ? z.kavra : 0, T3 = 1562; let cik = 0, ver = 0;
  if (z) {
    const gel = yum(20, K0 - 90, v), bek = ey === "cebe" ? 1 - 0.34 * yum(300, 420, v) * (1 - yum(520, 640, v)) : 1; // cebe: el bir an duraksar
    el = 1; ex = (1 - gel * bek) * 300 * u; ey_ = (1 - gel * bek) * 330 * u - 30 * u * Math.sin(Math.PI * gel); kare = elKaresi((v - K0 + 170) / 170); elde = v >= K0; if (elde) { const s = Math.exp(-(v - K0) / 90) * Math.cos((v - K0) / 45); es = 1 - 0.07 * s; }
    if (ey === "cebe") { cik = Math.pow(Math.min(1, Math.max(0, (v - K0 - 60) / 520)), 2.0); kx += cik * 120 * u; ky += cik * 470 * u; o = 1 + 0.42 * cik; don += 10 * cik; }
    else {
      cik = yum(K0 + 60, 1300, v); ver = yum(1560, 1760, v); const uzat = yum(1080, 1520, v), geri = yum(1740, 2480, v);
      ky -= (58 * cik + 20 * uzat) * u; kx -= (6 * cik + 26 * uzat) * u; o = 1 - 0.05 * cik - 0.07 * uzat; don += 3 * Math.sin(v / 120) * cik * (1 - ver);
      ex += geri * 330 * u; ey_ += geri * 360 * u; if (v >= T3) { elde = false; kare = elKaresi(1 - (v - T3) / 200); }
    }
    yuk = Math.max(yuk, cik * 200 * u); ig = 1 - 0.25 * soguk;
  }
  // çamurdaki iz ve temas gölgesi
  const gx = d.kx + 0.07 * kw, gy = d.ky - 0.10 * d.kb; // gövdenin oturduğu yer (ip daha aşağı sarkar)
  if (iz > 0) { golge(c, gx + 5 * u, gy + 5 * u, kw * 0.46, 17 * u, 0.50 * iz * iz * (z ? 1 - 0.75 * yum(K0, K0 + 420, v) : 1)); golge(c, gx, gy, kw * 0.35, 10 * u, 0.92 * iz * iz * (z ? 1 - 0.35 * yum(K0, K0 + 500, v) : 1)); }
  if (z && v > K0) { const q = Skia.Paint(); q.setStyle(1); q.setStrokeWidth(3 * u); q.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 1.8 * u, true)); q.setColor(Float32Array.of(0.86, 0.62, 0.44, 0.50 * yum(K0 + 80, K0 + 600, v) * (1 - 0.4 * soguk))); c.drawArc(Skia.XYWHRect(gx - kw * 0.36, gy - 11 * u, kw * 0.72, 24 * u), 18, 144, false, q); } // çamurda kalan izin ışık alan dudağı
  if (dusen && t > KS.yer && t < KS.yer + 620) { // çamur sıçrar
    const s = (t - KS.yer) / 1000, q = Skia.Paint(); q.setAntiAlias(true);
    for (let i = 0; i < 22; i++) { const a = Math.PI * (0.06 + 0.88 * sac(i, 1)), h = (110 + 190 * sac(i, 2)) * u, x = d.kx + Math.cos(a) * (kw * 0.40 + h * s), y = gy - Math.sin(a) * h * s + 760 * u * s * s; if (y > d.ky + 16 * u) continue; const k = 0.7 + 0.6 * sac(i, 5); q.setColor(Float32Array.of(0.23 * k, 0.125 * k, 0.075 * k, 0.95 * (1 - yum(0.38, 0.62, s)))); c.drawCircle(x, y, (0.8 + 2.1 * sac(i, 3)) * u, q); }
  }
  // ten ve kumaş kışın ikindi ışığında: gök soğuk, güneş arkada; turuncuya kaçmaz
  const isk: [number, number, number] = [1.12 * ig * (1 - 0.14 * soguk), 1.05 * ig * (1 - 0.04 * soguk), 0.98 * ig * (1 + 0.14 * soguk)], hb = kw * 0.86 / KESE_EN * o, Y = () => ky - yuk * (z ? 0 : 1) - KESE_ALT * hb;
  let avuc = false;
  if (ey === "yetistir") { // karşıdaki avuç uzanır, keseyi tartar, alıp çekilir
    const g1 = yum(960, 1480, v), g2 = Math.pow(yum(1950, 3000, v), 1.4), tart = v > T3 ? 6 * Math.exp(-(v - T3) / 90) * Math.sin((v - T3) / 30) * u : 0; avuc = v >= T3;
    kx -= g2 * 330 * u; ky += tart - g2 * 210 * u; ex += g2 * 330 * u; ey_ += g2 * 210 * u - tart;
    if (g1 > 0.001) elCiz(c, ke, im.karsi, im.karsiYer, avuc ? KARSI.a3[0] : KARSI.a0[0], kx - (1 - g1) * 330 * u, Y() - (1 - g1) * 150 * u + (avuc ? 0 : 5 * u), hb, 0, isk, 1, [0.27, 0.21, 0.16]);
  }
  if (el && !elde && !avuc) golge(c, kx + ex + 0.34 * hb, d.ky + 0.4 * ey_ + 8 * u, 78 * u, 15 * u, 0.42 * (1 - Math.min(1, ey_ / (240 * u)))); // yaklaşan elin çamura düşen gölgesi
  if (!elde && !avuc && (dusen ? t > KS.dus - 40 : true)) elCiz(c, ke, im.karsi, im.karsiYer, KARSI.k, kx, Y(), hb, don, isk, 1, undefined, 0, 2 - es, es);
  if (el) elCiz(c, ke, im.el, im.elYer, elde ? EL.u4 : kare, kx + ex, Y() + ey_, hb, elde ? don : 0, isk, 1, undefined, 0, elde ? 2 - es : 1, elde ? es : 1);
  if (sic > 0) hale(c, kx, ky - 60 * u, 190 * u, [1, 0.66, 0.32], 0.20 * sic * (1 - 0.5 * yum(2500, 3200, v)));
  c.restore();
  // uçuşan toz
  const q = Skia.Paint(); for (let i = 0; i < 9; i++) { const x = ((sac(i, 11) + sn * 0.012 * (1 + sac(i, 12))) % 1) * d.W, y = (sac(i, 13) * 0.7 + 0.03 * Math.sin(sn * 0.7 + i)) * d.H; q.setColor(Float32Array.of(1, 0.84, 0.62, 0.30 * (0.5 + 0.5 * Math.sin(sn * 1.2 + i * 2)) * (1 - soguk))); c.drawCircle(x, y, (0.7 + sac(i, 14)) * u, q); }
}
