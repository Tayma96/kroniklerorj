// Yaşayan sahnelerin ortak elleri ve kesesi (assets/canli/yasayan/el-*.webp, mobile/scripts/gorsel/el-kese.py): hepsi aynı kameradan, kese aynı noktada; kareler üst üste oturur.
// Oyuncunun eli üç yaştandır (çocuk, yetişkin, yaşlı); karşıdaki avuç iki yaştan. Işık nötr işlendi: rengi sahne çarpanla verir.
import { Skia, BlendMode, BlurStyle, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { derle } from "../cizim";
import YER from "./el-yer.json";

const HUCRE = 900;
export type ElYasi = "cocuk" | "yetiskin" | "yasli";
export const elYasi = (yas?: number): ElYasi => (yas == null ? "yetiskin" : yas < 13 ? "cocuk" : yas >= 60 ? "yasli" : "yetiskin");
export const EL_RESIM: Record<ElYasi, number> = { cocuk: require("../../../assets/canli/yasayan/el-cocuk.webp"), yetiskin: require("../../../assets/canli/yasayan/el-yetiskin.webp"), yasli: require("../../../assets/canli/yasayan/el-yasli.webp") };
export const KARSI_RESIM: number = require("../../../assets/canli/yasayan/el-karsi.webp");
/** Bir kişinin atlası ve parça yerleri [atlas x, y, en, boy, hücredeki x, y]. */
export type ElYer = number[][];
export const elYer = (k: ElYasi | "karsi"): ElYer => (YER as Record<string, number[][]>)[k];
/** Oyuncunun eli: u0 açık, u1–u2 kapanan (kesenin ardında kalan parmak çizilmez), u4 keseyi tutan. Yen her karede aynıdır, bir kez saklanır (parça 0). */
export const EL = { u0: [0, 1], u1: [0, 2], u2: [0, 3], u4: [0, 4] };
/** Karşı atlası: k yerdeki kese; a0 açık avuç, a3 keseyi almış avuç ([yetişkin, yaşlı]). */
export const KARSI = { k: [0], a0: [[1, 2], [4, 5]], a3: [[1, 3], [4, 6]] };
/** Kesenin göbeği, hücrenin kesri: çizim buraya göre yerleştirilir. KESE_EN yerdeki kesenin eni, KESE_ALT göbekten tabana. */
const OX = 0.405, OY = 0.525;
export const KESE_EN = 0.322, KESE_ALT = 0.106;
// yen: karşıdaki kolun gri dokuması kişinin kendi kumaşına boyanır (ten doygundur, kumaş değil); son: kolun uzak ucu bedene doğru erir.
const YEN = `uniform shader im;uniform float2 hucre;uniform float3 renk;uniform float boya;uniform float son;uniform float3 isik;uniform float ac;
half4 main(float2 p){half4 s=im.eval(p+hucre);float a=s.a;if(a<=.004)return half4(0);float3 c=s.rgb/a;
 float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),l=dot(c,float3(.3,.59,.11));
 float k=smoothstep(.19,.10,(mx-mn)/max(mx,.02))*smoothstep(.62,.50,l)*smoothstep(250.,190.,p.x)*boya;c=mix(c,l*renk*2.4+.03*l,k)*isik;
 a*=mix(1.,smoothstep(4.,150.,p.x),son);return half4(half3(c*a*ac),a*ac);}`;
export const elKaynagi: () => { yen: SkRuntimeEffect } | null = derle({ yen: YEN });

/** `x, y` kesenin göbeği, `boy` hücrenin ekrandaki eni. Işık çarpandır (1 olduğu gibi). `sx, sy` keseyi boğazından esnetir. */
export function elCiz(c: SkCanvas, k: SkRuntimeEffect, im: SkImage, yer: ElYer, parca: number[], x: number, y: number, boy: number, don: number, isik: [number, number, number], ac: number, renk?: number[], son = 0, sx = 1, sy = 1) {
  "worklet";
  if (ac <= 0.01) return;
  const o = boy / HUCRE, sh = im.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None); c.save(); c.translate(x, y); c.rotate(don, 0, 0); c.scale(o * sx, o * sy); c.translate(-OX * HUCRE, -OY * HUCRE);
  for (const i of parca) {
    const p = Skia.Paint(), [ax, ay, w, h, x0, y0] = yer[i];
    p.setShader(k.makeShaderWithChildren([ax - x0, ay - y0, renk ? renk[0] : 0, renk ? renk[1] : 0, renk ? renk[2] : 0, renk ? 1 : 0, son, isik[0], isik[1], isik[2], ac], [sh])); c.drawRect(Skia.XYWHRect(x0, y0, w, h), p);
  }
  c.restore();
}
/** Boş el kapanırken/açılırken ara kareler: q 0 açık … 1 kapanmış. */
export function elKaresi(q: number): number[] { "worklet"; return q < 0.3 ? EL.u0 : q < 0.66 ? EL.u1 : EL.u2; }
/** Yere ya da avuca düşen yumuşak temas gölgesi. */
export function golge(c: SkCanvas, x: number, y: number, rx: number, ry: number, a: number) {
  "worklet";
  if (a <= 0.01) return;
  const p = Skia.Paint(); p.setColor(Float32Array.of(0.03, 0.014, 0.008, Math.min(1, a))); p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, ry * 0.55, true)); c.drawOval(Skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2), p);
}
export function hale(c: SkCanvas, x: number, y: number, r: number, renk: [number, number, number], a: number) {
  "worklet";
  if (a <= 0.004) return;
  const p = Skia.Paint(), z = (q: number) => Float32Array.of(renk[0] * q, renk[1] * q, renk[2] * q, 1); p.setBlendMode(BlendMode.Plus);
  p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [z(a), z(a * 0.36), z(a * 0.08), z(0)], [0, 0.32, 0.66, 1], TileMode.Clamp)); c.drawRect(Skia.XYWHRect(x - r, y - r, r * 2, r * 2), p);
}
