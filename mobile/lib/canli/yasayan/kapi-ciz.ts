// KAPI EŞİĞİ: içeriden bakış. Kapı çalınır, açılır; kişi eşikte, soğuğun önünde durur, ocağın ışığı yüzüne vurur. Şıkkın sonucu burada OLUR:
// ver: kese elden ele geçer, baş eğilir · al: kese ondan gelir · kabul: göz göze baş sallanır · buyur: içeri geçer, kapı ardından kapanır · reddet: yüz düşer, kapı kapanır, gölgesi tahtaların arasından geçer.
// Saf kare: (t sahne saati, v karardan beri geçen süre) → resim. Zemin resimleri scripts/gorsel/sahne3d/kapi.py, eller el-kese.py.
import { Skia, BlendMode, ClipOp, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { sac, titre, yum } from "../cizim";
import { EL, elCiz, elKaresi, golge, hale, KARSI, type ElYer } from "./el-ciz";
import { kar, kisiCiz, kisiOlcu, sakin, type Hal, type KisiYuz } from "./kisi-ciz";

export type KapiEylem = "ver" | "al" | "kabul" | "buyur" | "reddet";
/** Açılış: iki vuruş, kapının açılmaya başlaması ve bitişi. */
export const K = { vur1: 90, vur2: 330, ac: 520, acik: 1240 } as const;
/** Karardan sonraki anlar (ms). `soz`: sonucun yazısı ne zaman gelir; `son`: gösterinin bittiği yer. */
export const KV: Record<KapiEylem, { soz: number; son: number; temas: number }> = { ver: { temas: 900, soz: 1500, son: 3000 }, al: { temas: 980, soz: 1650, son: 2900 }, kabul: { temas: 420, soz: 700, son: 1900 }, buyur: { temas: 420, soz: 1500, son: 2900 }, reddet: { temas: 1560, soz: 1750, son: 3700 } };
export interface KapiResim { duvar: SkImage; kanat: SkImage; dis: SkImage; el: SkImage; elYer: ElYer; karsi: SkImage; karsiYer: ElYer; foto: SkImage; maske: SkImage }
export interface KapiDuzen { W: number; H: number; s: number; x0: number; y0: number; yx: number; yy: number; yb: number; alt: number }
const RW = 800, RH = 1000, KX = 114, KEN = 555, KY = 203, ACX = 122, ACEN = 556, ACY = 205; // resim pikseli: kanadın yeri ve açıklık
export function kapiDuzeni(W: number, H: number, f?: KisiYuz): KapiDuzen { const s = Math.max(W / RW, H / RH), x0 = (W - RW * s) / 2; return { W, H, s, x0, y0: 0, yx: x0 + 398 * s, yy: 506 * s, yb: (f ? kisiOlcu(f, 206, 506 - ACY + 6, 398 - ACX, ACX + ACEN - 398) : 206) * s, alt: f?.n[29] ? 0.45 : 1 }; }

/** Kanadın menteşesinden dönüşü: gerçek kamerayla aynı izdüşüm. a: açı (rad). Göz çizgisini geçince dış yüzü, arada kalınlığı görünür. */
function kanat(c: SkCanvas, im: SkImage, d: KapiDuzen, a: number, isik: number, kizil: number) {
  "worklet";
  const D = 1.945, q = D / 1652, xh = (KX - 400) * q, sn = Math.sin(a), cs = Math.cos(a), KAL = 0.034, dis = xh * sn + D * cs < 0;
  // düzlem: başlangıç (x0, y0), birim yön (ux, uy); kaynak genişlik en (px) → gerçek boy (m)
  const duzlem = (x0: number, y0: number, ux: number, uy: number, kx: number, ken: number, boy: number, g: number, m: number) => {
    const wx = uy / D, w0 = y0 / D, p = Skia.Paint(); c.save();
    c.concat(Skia.Matrix([400 * wx + ux / q, 0, 400 * w0 + x0 / q, 500 * wx, 1, 500 * w0 - 500, wx, 0, w0]));
    p.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(Math.min(1, g * (1 - 0.30 * m)), Math.min(1, g * (0.92 - 0.06 * kizil - 0.10 * m)), Math.min(1, g * (0.84 - 0.10 * kizil + 0.10 * m)), 1), BlendMode.Modulate));
    c.drawImageRectOptions(im, Skia.XYWHRect(kx, 0, ken, im.height()), Skia.XYWHRect(0, KY, boy, RH - KY), FilterMode.Linear, MipmapMode.None, p); c.restore();
  };
  const T = dis ? KAL : 0, L = KEN * q;
  c.save(); c.translate(d.x0, d.y0); c.scale(d.s, d.s);
  duzlem(xh + T * sn, D + T * cs, cs, -sn, 0, im.width(), L, isik * (dis ? 0.55 : 1 - 0.62 * sn), dis ? 1 : 0);
  if (a > 0.02) duzlem(xh + L * cs, D - L * sn, sn, cs, im.width() * 0.86, im.width() * 0.05, KAL, isik * (0.5 + 0.35 * sn), 0);
  c.restore();
}
/** Kapının açıklığı 0…1: yaylı değil, ağır; sonda hafif geri teper. */
function aci(t: number, v: number, ey: KapiEylem | null): number {
  "worklet";
  const x = Math.min(1, Math.max(0, (t - K.ac) / (K.acik - K.ac))), ac = 1 - Math.pow(1 - x, 2.4) + 0.030 * Math.sin(Math.max(0, x - 0.72) * 22) * (1 - x);
  if (ey === "reddet") { const q = Math.min(1, Math.max(0, (v - 760) / 800)), s = Math.max(0, v - 1560); return ac * (1 - q * q * (1.6 - 0.6 * q)) + 0.016 * Math.exp(-s / 70) * Math.abs(Math.sin(s / 28)) * (s > 0 ? 1 : 0); }
  if (ey === "buyur") { const q = yum(1500, 2350, v); return ac * (1 - q); }
  return ac;
}
function yuzHali(t: number, v: number, ey: KapiEylem | null, iz: number, eg: number): Hal {
  "worklet";
  let h = sakin(t / 1000, iz); if (!ey) return h;
  const a = (b: number, s: number) => yum(b, s, v), ara = (b: number, o: number, u: number, s: number) => a(b, o) * (1 - a(u, s));
  if (ey === "ver" || ey === "al") {
    h = kar(h, { bakY: 1, bakX: 0.1, bas: 0.5, uzgun: 0.35, egim: 0.02 }, ara(160, 420, 1080, 1300)); // göz keseye iner
    h = kar(h, { gulus: 0.95, uzgun: 0.42 }, a(980, 1500));
    h = kar(h, { bas: 1, kay: 0.115 * eg, kapak: 0.96, egim: 0.05 }, ara(1240, 1680, 2080, 2560)); // teşekkür: baş eğilir, göz yumulur
    return kar(h, { bakX: 0, bakY: 0, bas: 0.02, don: 0 }, a(2300, 2700));
  }
  if (ey === "kabul" || ey === "buyur") {
    h = kar(h, { gulus: 1, uzgun: 0.30, bakX: 0, bakY: 0 }, a(80, 520));
    return kar(h, { bas: 0.95, kay: 0.085 * eg, kapak: 0.9 }, ara(300, 620, 820, 1180) + (ey === "kabul" ? 0.45 * ara(1180, 1380, 1440, 1700) : 0));
  }
  h = kar(h, { uzgun: 1, gulus: -1, bakX: 0, bakY: 0.1 }, a(40, 300)); // önce bakakalır
  h = kar(h, { bakY: 1, bas: 0.95, kay: 0.10 * eg, kapak: 0.42 }, a(420, 820));
  return kar(h, { don: 0.95, egim: 0.07 }, a(800, 1400));
}

function duvar(c: SkCanvas, im: SkImage, d: KapiDuzen, g: number, kizil: number) {
  "worklet";
  const p = Skia.Paint(); p.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(Math.min(1, g), Math.min(1, g * (0.95 - 0.05 * kizil)), Math.min(1, g * (0.90 - 0.08 * kizil)), 1), BlendMode.Modulate));
  c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(d.x0, d.y0, RW * d.s, RH * d.s), FilterMode.Linear, MipmapMode.None, p);
}
/** Lentodan dökülen toz: her vuruşta birkaç tane, kapı çarpınca çok. */
function toz(c: SkCanvas, d: KapiDuzen, yas: number, n: number, iz: number, isik: number) {
  "worklet";
  if (yas < 0 || yas > 1500) return;
  const s = yas / 1000, p = Skia.Paint(), o = d.s;
  for (let i = 0; i < n; i++) {
    const om = 0.7 + 0.8 * sac(i, 3 + iz), q = s / om; if (q >= 1) continue;
    const x = d.x0 + (ACX + ACEN * sac(i, 5 + iz) + 26 * Math.sin(s * 2 + i) * q) * o, y = (ACY - 6 + (90 + 330 * sac(i, 9 + iz)) * q * (0.35 + 0.65 * q)) * o, a = 0.55 * isik * (1 - q) * Math.min(1, q * 9);
    p.setColor(Float32Array.of(0.86, 0.70, 0.50, a)); c.drawCircle(x, y, (0.9 + 2.0 * sac(i, 7 + iz) * (0.5 + q)) * o * 1.6, p);
  }
}
/** hava: 0 sakin (uçuşan toz), 1 kar, 2 yağmur */
export function kapiKaresi(c: SkCanvas, kk: SkRuntimeEffect, ke: SkRuntimeEffect, im: KapiResim, f: KisiYuz, d: KapiDuzen, t: number, v: number, ey: KapiEylem | null, hava: number, iz: number) {
  "worklet";
  const sn = t / 1000, o = d.s, ac = aci(t, v, ey), a = ac * 1.82 + (t < K.ac + 200 ? 0.045 * ((t > K.vur1 ? Math.exp(-(t - K.vur1) / 55) : 0) + (t > K.vur2 ? 1.2 * Math.exp(-(t - K.vur2) / 60) : 0)) : 0), u = d.H / 487, ates = 1 + 0.075 * titre(sn * 0.55, 1.3) + 0.03 * Math.sin(sn * 2.1);
  const v1 = Math.max(0, t - K.vur1), v2 = Math.max(0, t - K.vur2), carp = ey === "reddet" ? v - 1560 : ey === "buyur" ? v - 2350 : -1;
  const sars = (v1 > 0 ? Math.exp(-v1 / 46) : 0) + (v2 > 0 ? Math.exp(-v2 / 46) : 0) + (carp > 0 ? 2.2 * Math.exp(-carp / 70) : 0);
  const isik = (0.80 + 0.10 * ac + (ey && ey !== "reddet" ? 0.10 * yum(900, 1700, v) : 0)) * ates * (ey === "reddet" ? 1 - 0.30 * yum(1500, 2300, v) : 1);
  c.save(); c.translate(0.5 * sars * Math.sin(t * 0.21) * u, 0.7 * sars * Math.sin(t * 0.27) * u);
  c.drawColor(Float32Array.of(0.02, 0.014, 0.012, 1));
  const gel = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - K.ac - 60) / 900)), 3), gir = ey === "buyur" ? yum(860, 1900, v) : 0;
  const kisi = (kx: number, ky: number, kw: number, kh: number) => { // pencere: kişinin göründüğü alan; içeri adım atınca pervazın önüne geçer
    const git = ey === "reddet" ? yum(900, 1600, v) : 0, h = yuzHali(t, v, ey, iz, d.alt), adim = Math.abs(Math.sin(gir * Math.PI * 2)), b = d.yb * (0.96 + 0.04 * gel - 0.03 * git) * (1 + 0.95 * gir * gir + 0.25 * gir);
    c.save(); c.clipRect(Skia.XYWHRect(kx, ky, kw, kh), ClipOp.Intersect, true);
    kisiCiz(c, kk, im.foto, im.maske, f, h, d.yx + (6 * (1 - gel) + 12 * git) * u + gir * gir * d.W * 1.25, d.yy + (5 * (1 - gel) + 3 * git) * u + (gir * 40 - adim * 6) * u, b, isik * (0.46 + 0.74 * Math.min(1, ac * 1.1)) * (1 - 0.40 * git) * (1 + 0.30 * gir * (1 - gir)), 1.0 - 0.6 * gir, 1, { x: kx, y: ky, w: kw, h: kh }); c.restore();
  };
  if (ac > 0.002) { // ── dışarısı ve kişi: yalnız açıklığın içinde
    const p = Skia.Paint(), dx = d.x0 + ACX * o, dy = (ACY - 4) * o, den = ACEN * o, db = d.H - dy;
    c.save(); c.clipRect(Skia.XYWHRect(dx - 3 * o, dy, den + 6 * o, db + 4), ClipOp.Intersect, true);
    p.setColorFilter(Skia.ColorFilter.MakeBlend(hava === 2 ? Float32Array.of(0.16, 0.24, 0.42, 1) : Float32Array.of(0.40, 0.52, 0.80, 1), BlendMode.Modulate));
    c.drawImageRectOptions(im.dis, Skia.XYWHRect(0, 0, im.dis.width(), im.dis.height()), Skia.XYWHRect(dx - 40 * o, dy - 30 * o, den + 80 * o, (den + 80 * o) * 1.34), FilterMode.Linear, MipmapMode.None, p);
    const yag = (n: number, on: boolean) => {
      const q = Skia.Paint(); q.setAntiAlias(true);
      for (let i = 0; i < n; i++) {
        const j = i + (on ? 60 : 0), hz = hava === 2 ? 1.9 + 0.9 * sac(j, 2) : 0.12 + 0.12 * sac(j, 2), y = ((sac(j, 3) + sn * hz * (on ? 1.3 : 1)) % 1) * db, x = dx + ((sac(j, 4) + (hava === 2 ? 0.06 : 0.05 * Math.sin(sn * 0.8 + j)) * (y / db) + 1) % 1) * den, b = (on ? 1.5 : 0.9) * u;
        if (hava === 2) { q.setColor(Float32Array.of(0.66, 0.78, 1, on ? 0.30 : 0.18)); q.setStrokeWidth(b * 0.7); q.setStyle(1); c.drawLine(x, y + dy, x - 2 * u, y + dy + (on ? 22 : 13) * u, q); }
        else if (hava === 1) { q.setColor(Float32Array.of(0.86, 0.92, 1, on ? 0.80 : 0.5)); c.drawCircle(x, y + dy, b * (0.7 + 0.7 * sac(j, 6)), q); }
        else { q.setColor(Float32Array.of(1, 0.82, 0.58, 0.28 * (0.5 + 0.5 * Math.sin(sn * 1.3 + j)))); c.drawCircle(x, dy + ((y + dy) % db), b * 0.7, q); }
      }
    };
    yag(hava === 0 ? 8 : 26, false);
    const git = ey === "reddet" ? yum(900, 1600, v) : 0;
    if (gir < 0.02) kisi(dx - 3 * o, dy, den + 6 * o, db + 4);
    if (hava) yag(hava === 1 ? 7 : 9, true);
    c.restore();
  }
  duvar(c, im.duvar, d, Math.min(1, isik * 1.05), 0.4 + 0.6 * (1 - ac));
  kanat(c, im.kanat, d, a, Math.min(1, isik * 1.12), 1 - ac);
  if (gir >= 0.02 && gir < 0.995) { const q = yum(0.06, 0.42, gir), x = d.x0 + (ACX - 3) * o; kisi(x * (1 - q), (ACY - 4) * o * (1 - q), (ACEN + 6) * o + (d.W - (ACEN + 6) * o) * q + (x * 0) , d.H + 6); }
  { const g = 1 - yum(0.0, 0.10, ac); if (g > 0.01) { const p = Skia.Paint(); p.setColor(Float32Array.of(0.035, 0.020, 0.012, 0.93 * g)); c.drawRect(Skia.XYWHRect(d.x0 + (KX + KEN - 1) * o, KY * o, 15 * o, d.H), p); } } // kapalı kapıda söve karanlıktır
  if (ac < 0.6) { // kapalıyken tahtaların aralığından dışarının ışığı sızar; reddedilenin gölgesi oradan geçer
    const g = (1 - yum(0.02, 0.10, ac)), son = ey === "reddet" ? v - 1700 : t < K.ac ? 1e4 : -1;
    if (g > 0.01) for (let i = 0; i < 3; i++) {
      const x = d.x0 + (KX + KEN * [0.262, 0.502, 0.747][i]) * o, gec = ey === "reddet" ? 1 - 0.96 * Math.exp(-Math.pow((son - 420 - i * 330) / 190, 2)) : t < K.ac ? 0.25 : 1, p = Skia.Paint(), al = 0.55 * g * gec * (ey === "reddet" ? yum(0, 260, son) : 1), y0 = (KY + 14) * o;
      p.setBlendMode(BlendMode.Plus); p.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: y0 }, { x: 0, y: d.H }, [Float32Array.of(0.20 * al, 0.27 * al, 0.42 * al, 1), Float32Array.of(0.30 * al, 0.38 * al, 0.54 * al, 1), Float32Array.of(0.14 * al, 0.19 * al, 0.30 * al, 1)], [0, 0.35, 1], TileMode.Clamp));
      for (const [a0, a1] of [[KY + 12, 334], [370, 620], [657, 926]]) c.drawRect(Skia.XYWHRect(x, a0 * o, 1.1 * u, (a1 - a0) * o), p); // demir kuşaklar ışığı keser
      hale(c, x, d.H * 0.5, 22 * u, [0.16, 0.22, 0.36], 0.22 * al);
    }
  }
  toz(c, d, t - K.vur1, 9, 1, isik); toz(c, d, t - K.vur2, 13, 2, isik); if (carp > 0) toz(c, d, carp, 34, 3, isik);
  // ── eller ve kese
  if (ey === "ver" || ey === "al") {
    const buy = d.yb / (206 * d.s), mx = d.W * 0.51, my = (404 + 40 * (buy - 1)) * u, boy = 318 * Math.pow(buy, 0.6) * u, l: [number, number, number] = [1.12 * isik, 1.06 * isik, 1.0 * isik], alir = ey === "ver", T = alir ? 900 : 980;
    const o1 = yum(alir ? 60 : 420, T, v), o2 = yum(alir ? 460 : 120, T - 80, v), s1 = yum(T + 130, T + 560, v), s2 = yum(T + 260, T + 1000, v), otur = v > T ? 5 * Math.exp(-(v - T) / 90) * Math.sin((v - T) / 30) : 0;
    const onX = mx + (1 - o1) * 130 * u + s1 * 200 * u, onY = my + (1 - o1) * 190 * u + s1 * 260 * u - 22 * u * Math.sin(Math.PI * o1) + otur, oX = mx - (1 - o2) * 10 * u - s2 * 8 * u, oY = my + (1 - o2) * 200 * u + s2 * s2 * 215 * u - 12 * u * Math.sin(Math.PI * Math.min(1, s2 * 1.6)) + otur;
    const kes = alir ? v >= T : v < T, a2 = o2 > 0.004 && v < T + 1010 ? 1 : 0;
    golge(c, oX - 6 * u, oY + 40 * u, 62 * u, 26 * u, 0.42 * a2);
    c.save(); c.clipRect(Skia.XYWHRect(d.x0 + (ACX + 2) * o, 0, d.W, d.H + 9), ClipOp.Intersect, true); // kol kapının içinden uzanır
    elCiz(c, ke, im.karsi, im.karsiYer, (kes ? KARSI.a3 : KARSI.a0)[f.h[1] === 432 ? 1 : 0], oX, oY, boy * (0.98 - 0.10 * s2), 0, l, a2, [f.n[26], f.n[27], f.n[28]], 1); c.restore();
    const tut = alir ? v < T : v >= T; elCiz(c, ke, im.el, im.elYer, tut ? EL.u4 : elKaresi(alir ? 1 - (v - T) / 200 : (v - T + 170) / 170), onX, onY, boy * 1.03, 0, l, yum(0, 60, v));
  }
  c.restore();
}
