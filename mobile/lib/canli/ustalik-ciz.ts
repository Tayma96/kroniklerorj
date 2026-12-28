// Ustalık anının çizimi: aletin eli kalkar, iner; her vuruşta iş biçimlenir (dört hâl). Üçüncüden sonra peştamal açılıp dökülür.
// Tek kalıp, dört alet: cekic (örs), tokmak (kündekâri), kirkit (kilim), davul (öbür meslekler). Resimler scripts/gorsel/zanaat.py ve pestamal.py çıktısı.
import { BlendMode, BlurStyle, TileMode, FilterMode, MipmapMode, Skia, type SkCanvas, type SkImage } from "@shopify/react-native-skia";
import { cerceve } from "./evlat-ciz";
import { hale, isikKati, sac, suzulenKoz, titre, yum, zemin } from "./cizim";

export type ZanaatTuru = "cekic" | "tokmak" | "kirkit" | "davul";
/** Zaman (ms). hazir: dokununca alet önce bir karış daha kalkar; dus: değene dek; tut: değme; kalk: geri kalkış; son: üçüncü vuruştan finale; pest: peştamalın açılışı; ad: altın yazı. */
export const U = { yan: 380, dus: 240, hazir: 90, tut: 70, kalk: 430, son: 760, pest: 420, acil: 960, ad: 1500, enAz: 4200, kisa: 3000 } as const;
/** Vuruşun resimdeki yeri (zanaat.py kamerası). */
const YER: Record<ZanaatTuru, [number, number]> = { cekic: [0.328, 0.623], tokmak: [0.315, 0.569], kirkit: [0.333, 0.557], davul: [0.300, 0.554] };
/** kor: yalnız kızgın demirin ışığı (örs); ısısı ve rengi oyunda değişir. */
export interface UstalikResim { zemin: SkImage[]; kor?: SkImage[]; alet: SkImage[]; pest: SkImage[] }
export interface UstalikDuzen { W: number; H: number; G: number; h: number; gx: number; gy: number; metin: number }
export function ustalikDuzeni(W: number, H: number, ust: number, alt: number): UstalikDuzen {
  const pay = Math.max(150, Math.min(168, H * 0.19)), G = Math.min(W * 1.16, (H - ust - alt - pay) / 1.2, 640), h = G * 1.2;
  return { W, H, G, h, gx: Math.min(-1, (W - G) / 2 + W * 0.06), gy: ust + (H - ust - alt - pay - h) * 0.55, metin: H - alt - pay + 8 };
}
function katman(c: SkCanvas, im: SkImage, x: number, y: number, en: number, boy: number, a: number) {
  "worklet";
  if (a <= 0.004) return;
  const p = Skia.Paint(); p.setAlphaf(Math.min(1, a));
  c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(x, y, en, boy), FilterMode.Linear, MipmapMode.None, p);
}
/** Demirin ısısı 0..1: beklerken soğur, vuruş çekirdeği yeniden parlatır, iş bitince kararır. */
export function demirIsisi(ms: number, vur: number, son: number, f: number) { "worklet"; const t = 0.40 + 0.60 * Math.exp(-Math.max(0, ms - 600) / 6500) + (vur >= 0 ? 0.34 * son * Math.exp(-vur / 520) : 0); return Math.min(1.15, t) * (f < 0 ? 1 : 0.10 + 0.90 * Math.exp(-f / 1500)); }
/** Isının rengi: sarı-beyaz, turuncu, koyu kızıl, siyah. */
export function korRengi(t: number): [number, number, number] { "worklet"; const k = Math.max(0, Math.min(1, t)); return [Math.min(1, k * 1.9), Math.pow(k, 1.75), Math.pow(k, 2.9)]; }
function korKati(c: SkCanvas, im: SkImage, x: number, y: number, en: number, boy: number, t: number, a: number) {
  "worklet";
  if (a * t <= 0.01) return;
  const r = korRengi(t), p = Skia.Paint(); p.setBlendMode(BlendMode.Plus); p.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(r[0] * a, r[1] * a, r[2] * a, 1), BlendMode.Modulate));
  c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(x, y, en, boy), FilterMode.Linear, MipmapMode.None, p);
}
/** Vuruştan saçılan: örste kıvılcım, tahtada talaş, tezgâhta yün tozu, davulda toz. v: değdiğinden beri ms. */
function sacilan(c: SkCanvas, tur: ZanaatTuru, x: number, y: number, G: number, v: number, guc: number, iz: number) {
  "worklet";
  if (v <= 0 || v > 1300) return;
  const p = Skia.Paint(), kor = tur === "cekic", n = Math.round((kor ? 78 : tur === "tokmak" ? 15 : 26) * (0.3 + 0.7 * guc));
  if (kor) p.setBlendMode(BlendMode.Plus);
  for (let i = 0; i < n; i++) {
    const om = (kor ? 520 : 700) + (kor ? 760 : 560) * sac(i, 21 + iz), q = v / om; if (q >= 1) continue;
    const a = -Math.PI * (0.03 + 0.94 * sac(i, 22 + iz)), hiz = G * (kor ? 0.42 + 1.75 * sac(i, 23 + iz) * sac(i, 26 + iz) : 0.10 + 0.20 * sac(i, 23 + iz)), s = v / 1000, sol = (1 - q) * (1 - q);
    if (kor) {
      // Kıvılcım: atılır, yer çekimiyle düşer, örsün yüzüne değerse seker; yolu boyunca soğur (sarı, turuncu, kızıl).
      const g = 2.1 * G, vx = Math.cos(a) * hiz, vy = Math.sin(a) * hiz * 0.95, ta = G * (0.015 + 0.05 * sac(i, 27 + iz)), sur = 0.55;
      const yer = (u: number): [number, number] => { "worklet"; const kx = vx * (1 - Math.exp(-sur * u)) / sur, t1 = (-vy + Math.sqrt(vy * vy + 2 * g * ta)) / g, xt = vx * (1 - Math.exp(-sur * t1)) / sur; if (u < t1 || Math.abs(xt) > 0.30 * G) return [kx, vy * u + 0.5 * g * u * u]; const w = u - t1, v2 = -(vy + g * t1) * (0.30 + 0.22 * sac(i, 28 + iz)), t2 = -2 * v2 / g; return [xt + vx * 0.6 * w, w < t2 ? ta + v2 * w + 0.5 * g * w * w : ta]; };
      const p0 = yer(s), p1 = yer(Math.max(0, s - 0.046 * (1 - 0.6 * q))), r = korRengi(1.05 - 0.85 * q);
      p.setColor(Float32Array.of(r[0], r[1], r[2], Math.min(1, sol * 1.7))); p.setStrokeWidth((1.2 + 1.7 * sac(i, 24 + iz)) * (1 - 0.6 * q)); c.drawLine(x + p0[0], y + p0[1], x + p1[0], y + p1[1], p);
      continue;
    }
    const yol = hiz * (1 - Math.exp(-4.5 * s)) / 1.1, px = x + Math.cos(a) * yol, py = y + Math.sin(a) * yol * 0.72 + G * (tur === "tokmak" ? 0.62 : 0.05) * s * s;
    if (tur === "tokmak") {
      p.setColor(Float32Array.of(0.66, 0.44, 0.22, 0.9 * Math.min(1, sol * 2.2))); const r = 1.6 + 2.2 * sac(i, 24 + iz);
      c.save(); c.translate(px, py); c.rotate((i * 71 + v * (0.3 + sac(i, 25))) % 360, 0, 0); c.drawRect(Skia.XYWHRect(-r, -r * 0.4, r * 2, r * 0.8), p); c.restore();
    } else { p.setColor(Float32Array.of(0.80, 0.62, 0.42, 0.30 * sol)); c.drawCircle(px, py, 0.8 + 1.3 * sac(i, 24 + iz) + 2.2 * q, p); }
  }
}
/** Arkada, netlik dışında: örste ocağın korları ve alevi; öbür tezgâhlarda kandilin duvara vuran ışığı. */
function arka(c: SkCanvas, tur: ZanaatTuru, d: UstalikDuzen, t: number, a: number, vur: number) {
  "worklet";
  if (a <= 0.01) return;
  const kor = tur === "cekic", ox = d.W * (kor ? 0.70 : 0.10), oy = d.gy + d.h * (kor ? 0.13 : 0.10);
  hale(c, ox, oy, d.W * (kor ? 0.95 : 0.8), kor ? [1, 0.34, 0.09] : [1, 0.55, 0.24], (kor ? 0.17 : 0.10) * a * (1 + 0.16 * titre(t * 0.8, 2.7)));
  if (!kor) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus); p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 2.4, true));
  for (let i = 0; i < 3; i++) { const u = t * (0.9 + 0.3 * i) + i * 2.1; hale(c, ox + (i - 1) * d.W * 0.15 + 9 * Math.sin(u * 2.3), oy - d.h * (0.03 + 0.025 * Math.sin(u * 3.1)), d.W * (0.17 + 0.03 * Math.sin(u * 4.7)), [1, 0.50, 0.14], 0.17 * a); }
  for (let i = 0; i < 30; i++) { // körük: vuruştan sonra korlar bir nefes parlar
    const s = sac(i, 61), nef = 0.55 + 0.45 * Math.sin(t * (0.7 + 1.4 * sac(i, 62)) + i * 1.7), x = ox + (sac(i, 63) - 0.5) * d.W * 0.82, y = oy + d.h * (0.015 + 0.075 * sac(i, 64)) + Math.abs(x - ox) * 0.05, r = d.W * (0.011 + 0.026 * s);
    p.setColor(Float32Array.of(1, 0.28 + 0.34 * sac(i, 65) * nef, 0.05 + 0.08 * s, a * (0.07 + 0.20 * nef * (1 - 0.5 * s)) * (1 + 0.5 * vur))); c.drawCircle(x, y, r, p);
  }
}
/** Şaheserin finali: usta kandili esere yaklaştırır, parıltı yüzünden bir kez geçer. */
function eserIsigi(c: SkCanvas, z: SkImage, tur: ZanaatTuru, d: UstalikDuzen, f: number, isik: number) {
  "worklet";
  const x = d.gx + d.G * (YER[tur][0] + 0.04), y = d.gy + d.h * YER[tur][1], R = d.G * 0.62, ac = yum(500, 2100, f), par = Math.min(1, Math.max(0, (f - 1500) / 1500)), kt = Skia.Paint(), p = Skia.Paint(), r = Skia.XYWHRect(d.gx, d.gy, d.G, d.h);
  const kat = (a: number, sh: ReturnType<typeof Skia.Shader.MakeLinearGradient>) => {
    kt.setBlendMode(BlendMode.Plus); kt.setAlphaf(Math.min(1, a)); c.saveLayer(kt, r); isikKati(c, z, d.gx, d.gy, d.G, d.h, 1);
    p.setBlendMode(BlendMode.DstIn); p.setShader(sh); c.drawRect(r, p); c.restore();
  };
  const on = Float32Array.of(1, 1, 1, 1), yok = Float32Array.of(1, 1, 1, 0);
  if (ac > 0.01) kat((tur === "cekic" ? 0.30 : 0.95) * ac * isik, Skia.Shader.MakeRadialGradient({ x, y }, R, [on, yok], null, TileMode.Clamp));
  if (par > 0 && par < 1) { const px = x + (par * 2.2 - 1.1) * R, g = 0.13 * d.G; for (let i = 0; i < 2; i++) kat(isik * Math.sin(Math.PI * par), Skia.Shader.MakeLinearGradient({ x: px - g, y: y - g * 0.5 }, { x: px + g, y: y + g * 0.5 }, [yok, on, yok], [0, 0.5, 1], TileMode.Clamp)); }
}
/** n: başlayan vuruş (0..3) · v: son vuruşun başından beri ms (−1: henüz yok) · f: finalden beri ms (−1: henüz yok) · iyi: aşamaların sonucu · gecti: peştamal kuşanılır mı. */
export function ustalikKaresi(c: SkCanvas, im: UstalikResim, tur: ZanaatTuru, d: UstalikDuzen, ms: number, n: number, v: number, f: number, iyi: number[], gecti: boolean, eser: boolean) {
  "worklet";
  const t = ms / 1000, vur = v - U.dus, degdi = n > 0 && vur >= 0, hal = degdi ? n : Math.max(0, n - 1), son = n > 0 ? iyi[n - 1] : 1;
  const sarsi = degdi ? Math.exp(-vur / 85) * (son > 0 ? 1 : 0.45) : 0, isi = degdi ? Math.exp(-vur / 260) * (son > 0 ? 1 : 0.12) : 0;
  let kisik = 1; for (let i = 0; i < hal; i++) if (iyi[i] === 0) kisik *= 0.86; // kalan aşama ocağın ışığını kısar
  const kapan = f < 0 ? 0 : gecti && !eser ? yum(0, 520, f) : 0, sogu = f < 0 || gecti ? 0 : yum(0, 1500, f);
  const isik = yum(0, U.yan + 500, ms) * (1 + 0.05 * titre(t, 1.7)) * kisik * (1 - kapan) * (1 - 0.62 * sogu), ex = d.gx + d.G * YER[tur][0], ey = d.gy + d.h * YER[tur][1];
  zemin(c);
  if (isik > 0.01) {
    const yakin = 1 + (f >= 0 && eser ? 0.16 * yum(0, 3600, f) : 0) + 0.012 * sarsi, z = im.zemin[Math.min(im.zemin.length - 1, hal)];
    c.save(); c.translate(ex + Math.sin(vur * 0.09) * 3 * sarsi, ey + Math.cos(vur * 0.11) * 6 * sarsi); c.scale(yakin, yakin); c.translate(-ex, -ey);
    isikKati(c, z, d.gx, d.gy, d.G, d.h, isik * 0.94);
    if (!im.kor && isi > 0.01) isikKati(c, z, d.gx, d.gy, d.G, d.h, 0.50 * isi * isik); // vuruşta tezgâh bir an aydınlanır
    if (f >= 0 && eser && !im.kor) eserIsigi(c, z, tur, d, f, isik);
    if (!im.kor) cerceve(c, d.gx, d.gy, d.G, d.h);
    arka(c, tur, d, t, isik, vur >= 0 && degdi ? Math.exp(-vur / 700) : 0);
    if (im.kor) { // kızgın demir: ısısı düştükçe rengi ve odaya verdiği ışık değişir
      const T = f >= 0 && eser ? 0.70 + 0.05 * Math.sin(t * 2.1) + 0.18 * Math.exp(-f / 900) : demirIsisi(ms, degdi ? vur : -1, son, f), r = korRengi(T), k = im.kor[Math.min(im.kor.length - 1, hal)]; korKati(c, k, d.gx, d.gy, d.G, d.h, T, Math.min(1, isik * (0.92 + 0.05 * titre(t, 3.1)))); if (T > 0.9) korKati(c, k, d.gx, d.gy, d.G, d.h, T, Math.min(1, (T - 0.9) * 3 * isik));
      if (f >= 0 && eser) eserIsigi(c, k, tur, d, f, isik);
      hale(c, ex + d.G * 0.02, ey, d.G * (0.34 + 0.12 * T), [r[0], 0.25 + 0.3 * r[1], 0.06 + 0.2 * r[2]], (0.05 + 0.16 * T + 0.24 * isi) * isik);
    }
    if (tur === "davul" && degdi && vur < 620) { // derinin dalgası
      const p = Skia.Paint(); p.setStyle(1); p.setBlendMode(BlendMode.Plus);
      for (let i = 0; i < 3; i++) { const q = (vur - i * 90) / 430; if (q <= 0 || q >= 1) continue; const r = d.G * 0.46 * q; p.setStrokeWidth(3.2 * (1 - q) + 0.6); p.setColor(Float32Array.of(1, 0.78, 0.5, 0.26 * (1 - q) * (0.4 + 0.6 * son))); c.drawOval(Skia.XYWHRect(ex - r, ey - r * 0.63, r * 2, r * 1.26), p); }
    }
    sacilan(c, tur, ex, ey, d.G, degdi ? vur : -1, son, n * 5);
    // Alet: kalkık beklerken hafifçe tartar, dokununca iner, işe değer, geri kalkar. Finalde el sahneden çekilir.
    const N = im.alet.length - 1, D = 0.42, kv = v - U.dus - U.tut;
    const u = n === 0 ? D : v < U.hazir ? D * (1 - yum(0, U.hazir, v)) : v < U.dus ? (v - U.hazir) / (U.dus - U.hazir) : kv < 0 ? 1 : 1 - (1 - D) * yum(0, U.kalk * 0.7, kv) - 0.10 * Math.sin(Math.PI * yum(U.kalk * 0.45, U.kalk * 1.25, kv));
    const cek = f < 0 ? 0 : yum(0, 600, f), tart = n === 0 || kv > U.kalk ? 1 : 0;
    katman(c, im.alet[Math.max(0, Math.min(N, Math.round(u * N)))], d.gx + d.G * 0.14 * cek + tart * 1.5 * Math.sin(t * 1.3), d.gy - d.G * 0.10 * cek + tart * 3 * Math.sin(t * 1.9), d.G, d.h, Math.min(1, isik * 1.05) * (1 - cek));
    c.restore();
    suzulenKoz(c, ex, ey + d.h * 0.1, d.W * 0.7, d.h * 0.5, t, (tur === "cekic" ? 0.55 : 0.28) * isik + (f >= 0 && eser ? 0.6 * yum(0, 900, f) : 0), 12, 5);
  }
  if (f > U.pest - 200 && gecti && !eser) {
    const gel = yum(U.pest - 200, U.pest + 360, f), ac = Math.min(1, Math.max(0, (f - U.pest - 180) / U.acil)), k = Math.min(im.pest.length - 1.0001, ac * (im.pest.length - 1)), i = Math.floor(k), a = k - i > 0.5 ? 1 : 0, g = gel * (0.92 + 0.04 * titre(t, 2.2)), s = 1.07 - 0.07 * yum(U.pest, U.pest + 2600, f), ox = d.W / 2, oy = d.gy + d.h * 0.5;
    c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy);
    isikKati(c, im.pest[i], d.gx, d.gy, d.G, d.h, g * (1 - a)); isikKati(c, im.pest[i + 1], d.gx, d.gy, d.G, d.h, g * a);
    cerceve(c, d.gx, d.gy, d.G, d.h); c.restore();
    const par = Math.sin(Math.PI * yum(U.ad - 300, U.ad + 1500, f)); hale(c, ox, d.gy + d.h * 0.72, d.W * 0.6, [1, 0.58, 0.24], 0.16 * par);
    suzulenKoz(c, ox, d.gy + d.h * 0.95, d.W * 0.8, d.h * 0.7, t, 0.75 * yum(U.ad - 500, U.ad + 300, f), 16, 9);
  }
  if (f >= 0 && eser) hale(c, ex, ey, d.G * 0.55, [1, 0.62, 0.26], 0.22 * yum(300, 1200, f) * (1 - 0.5 * yum(1400, 3600, f)));
}
/** Vuruş yerinde nefes alan ışık: "vur". */
export function vurIzi(c: SkCanvas, tur: ZanaatTuru, d: UstalikDuzen, ms: number, g: number) {
  "worklet";
  if (g < 0.02) return;
  const q = (ms / 1100) % 1, x = d.gx + d.G * YER[tur][0], y = d.gy + d.h * YER[tur][1], r = d.G * (0.17 - 0.10 * q), p = Skia.Paint();
  p.setStyle(1); p.setBlendMode(BlendMode.Plus); p.setStrokeWidth(1.6); p.setColor(Float32Array.of(1, 0.72, 0.34, 0.42 * g * Math.sin(Math.PI * q))); c.drawOval(Skia.XYWHRect(x - r, y - r * 0.6, r * 2, r * 1.2), p);
}
