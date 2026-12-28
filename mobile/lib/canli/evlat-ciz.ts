// İlk evlat anının çizimi. Önce oda: asılı kandil, usulca sallanan beşik. Oyuncu elini uzatınca (`v` ≥ 0) yakın plan: bebeğin eli parmağı kavrar.
// Beşiğin 17 açısı scripts/gorsel/besik.py, elin 12 karesi scripts/gorsel/evlat-eli.py çıktısıdır (assets/canli/evlat). Saf kare: rastgelelik yok.
import { Skia, TileMode, type SkCanvas, type SkImage } from "@shopify/react-native-skia";
import { alevCiz, hale, isikKati, suzulenKoz, titre, yum, zemin, type Ates } from "./cizim";

/** Zaman çizelgesi (ms). `v`: elini uzattığından beri. kavra: parmaklar kapanır; ad: altın yazı. */
export const E = { yan: 350, hazir: 1500, yaklas: 1000, el: 520, kavra: 1700, tuttu: 2450, ad: 2750, enAz: 6400 } as const;
/** besik.py -> yer.json: kandil fitilinin resimdeki yeri. */
const KANDIL = [0.773, 0.2193];
export interface EvlatResim { besik: SkImage[]; el: SkImage[] }
export interface EvlatDuzen { W: number; H: number; G: number; h: number; gx: number; gy: number; metin: number }

export function evlatDuzeni(W: number, H: number, ust: number, alt: number): EvlatDuzen {
  const pay = Math.max(144, Math.min(156, H * 0.18)), G = Math.min(W * 1.22, (H - ust - alt - pay) / 1.2, 640), h = G * 1.2;
  return { W, H, G, h, gx: (W - G) / 2, gy: ust + (H - ust - alt - pay - h) * 0.5, metin: H - alt - pay + 6 };
}
/** Beşiğin açısı −1..1. */
export const salinim = (ms: number) => { "worklet"; return Math.sin(ms / 1000 * 1.75) * (0.78 + 0.16 * Math.sin(ms / 1000 * 0.31)); };

function ara(c: SkCanvas, l: SkImage[], u: number, x: number, y: number, en: number, boy: number, a: number) {
  "worklet";
  const f = Math.min(l.length - 1.0001, Math.max(0, u * (l.length - 1))), i = Math.floor(f), k = yum(0.15, 0.85, f - i);
  isikKati(c, l[i], x, y, en, boy, a * (1 - k)); isikKati(c, l[i + 1], x, y, en, boy, a * k);
}
/** Resmin dört kenarı karanlığa erir. */
export function cerceve(c: SkCanvas, x: number, y: number, en: number, boy: number) {
  "worklet";
  const p = Skia.Paint(), e = en * 0.16, on = Float32Array.of(0.0275, 0.0157, 0.0118, 1), yok = Float32Array.of(0.0275, 0.0157, 0.0118, 0);
  const serit = (x0: number, y0: number, x1: number, y1: number, r: [number, number, number, number]) => { p.setShader(Skia.Shader.MakeLinearGradient({ x: x0, y: y0 }, { x: x1, y: y1 }, [on, yok], null, TileMode.Clamp)); c.drawRect(Skia.XYWHRect(r[0], r[1], r[2], r[3]), p); };
  serit(x, 0, x + e, 0, [x - 1, y - 1, e + 1, boy + 2]); serit(x + en, 0, x + en - e, 0, [x + en - e, y - 1, e + 1, boy + 2]);
  serit(0, y, 0, y + e, [x - 1, y - 1, en + 2, e + 1]); serit(0, y + boy, 0, y + boy - e * 1.4, [x - 1, y + boy - e * 1.4, en + 2, e * 1.4 + 1]);
}
export function evlatKaresi(c: SkCanvas, k: Ates, im: EvlatResim, d: EvlatDuzen, ms: number, v: number) {
  "worklet";
  const t = ms / 1000, isik = yum(E.yan, E.yan + 900, ms) * (1 + 0.05 * titre(t, 0.8)), yak = v < 0 ? 0 : yum(0, E.yaklas, v);
  zemin(c);
  if (yak < 1) {
    const s = 1 + 1.5 * yak * yak, ox = d.W / 2, oy = d.gy + d.h * 0.60, g = isik * (1 - yum(0.35, 1, yak));
    c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy);
    ara(c, im.besik, (salinim(ms) + 1) / 2, d.gx, d.gy, d.G, d.h, g); ara(c, im.besik, (salinim(ms) + 1) / 2, d.gx, d.gy, d.G, d.h, 0.28 * g); cerceve(c, d.gx, d.gy, d.G, d.h);
    const kx = d.gx + d.G * KANDIL[0], ky = d.gy + d.h * KANDIL[1];
    alevCiz(c, k, d.G * 0.115, kx, ky, g, t, 0.02 * Math.sin(t * 1.3), 4.4); suzulenKoz(c, kx, ky - 20, d.W * 0.4, d.H * 0.16, t, 0.5 * g, 5);
    c.restore();
  }
  if (v > E.el) {
    // Kavrayış: önce hafif bir kıpırtı, sonra parmaklar kapanır; tutunca iki kez usulca sıkar.
    const gel = yum(E.el, E.el + 800, v), q = 0.10 * yum(E.el + 500, E.el + 900, v) * (1 - yum(E.el + 900, E.kavra, v)) + yum(E.kavra, E.tuttu, v) - 0.13 * Math.sin(Math.PI * yum(E.tuttu + 500, E.tuttu + 1150, v)) - 0.09 * Math.sin(Math.PI * yum(E.tuttu + 1500, E.tuttu + 2100, v));
    const sic = yum(E.kavra + 300, E.tuttu + 200, v) * (1 - 0.55 * yum(E.tuttu + 200, E.tuttu + 1800, v)), s = 1.10 - 0.10 * gel + 0.05 * yum(E.kavra, E.kavra + 5200, v), ox = d.W / 2, oy = d.gy + d.h * 0.5;
    c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy);
    ara(c, im.el, q, d.gx, d.gy, d.G, d.h, gel * (0.84 + 0.05 * titre(t, 0.8))); if (sic > 0) isikKati(c, im.el[im.el.length - 1], d.gx, d.gy, d.G, d.h, 0.1 * sic);
    cerceve(c, d.gx, d.gy, d.G, d.h); hale(c, ox, oy, d.W * 0.62, [1, 0.55, 0.22], 0.05 * gel + 0.13 * sic);
    suzulenKoz(c, ox, d.gy + d.h * 0.72, d.W * 0.8, d.h * 0.6, t, 0.25 * gel + 0.75 * sic, 12, 3);
    c.restore();
  }
}
/** Beşiğin üstünde nefes alan ışık: "dokun". */
export function dokunIzi(c: SkCanvas, d: EvlatDuzen, ms: number, g: number) {
  "worklet";
  if (g < 0.02) return;
  const n = 0.5 + 0.5 * Math.sin(ms / 1000 * 2.6); hale(c, d.W / 2, d.gy + d.h * 0.60, d.G * (0.20 + 0.05 * n), [1, 0.66, 0.30], g * (0.10 + 0.12 * n));
}
