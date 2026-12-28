// Yaşayan sahnelerin ortak elleri ve kesesi (assets/canli/yasayan/el.webp, scripts/gorsel/el-kese.py): hepsi aynı kameradan, kese aynı noktada; kareler üst üste oturur.
import { Skia, BlendMode, BlurStyle, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { derle } from "../cizim";
import YER from "./el-yer.json";

const HUCRE = 800;
/** Atlas sırası. u0–u3 kendi elin (açıktan kapanana), u4 keseyi tutan el, k yalnız kese, a0 karşıdaki açık avuç, a3 keseyi almış avuç. */
export const EL = { u0: 0, u1: 1, u2: 2, u3: 3, u4: 4, k: 5, a0: 6, a3: 7 } as const;
/** Kesenin göbeği, hücrenin kesri: çizim buraya göre yerleştirilir. */
const OX = 0.415, OY = 0.525;
// Karşıdaki kolun yeni kişinin kendi kumaşına boyanır; el ve kese olduğu gibi kalır.
const YEN = `uniform shader im;uniform float2 hucre;uniform float3 renk;uniform float boya;uniform float3 isik;uniform float ac;
half4 main(float2 p){half4 s=im.eval(p+hucre);float a=s.a;if(a<=.004)return half4(0);float3 c=s.rgb/a;
 float k=smoothstep(16.,-16.,dot(p-float2(210.,336.),normalize(float2(.52,.85))))*boya;
 float l=dot(c,float3(.3,.59,.11));c=mix(c,l*renk*2.6+.02*l,k)*isik;return half4(half3(c*a*ac),a*ac);}`;
export const elKaynagi: () => { yen: SkRuntimeEffect } | null = derle({ yen: YEN });

/** `x, y` kesenin göbeği, `boy` hücrenin ekrandaki eni. Işık çarpandır (1 olduğu gibi). */
export function elCiz(c: SkCanvas, k: SkRuntimeEffect, im: SkImage, kare: number, x: number, y: number, boy: number, don: number, isik: [number, number, number], ac: number, renk?: number[]) {
  "worklet";
  if (ac <= 0.01) return;
  const o = boy / HUCRE, p = Skia.Paint(), [ax, ay, w, h, x0, y0] = YER[kare];
  p.setShader(k.makeShaderWithChildren([ax - x0, ay - y0, renk ? renk[0] : 0, renk ? renk[1] : 0, renk ? renk[2] : 0, renk ? 1 : 0, isik[0], isik[1], isik[2], ac], [im.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None)]));
  c.save(); c.translate(x, y); c.rotate(don, 0, 0); c.scale(o, o); c.translate(-OX * HUCRE, -OY * HUCRE); c.drawRect(Skia.XYWHRect(x0, y0, w, h), p); c.restore();
}
/** El kapanırken/açılırken ara kareler: q 0 açık … 1 keseyi kavramış. */
export function elKaresi(q: number): number { "worklet"; return q < 0.12 ? EL.u0 : q < 0.38 ? EL.u1 : q < 0.66 ? EL.u2 : EL.u3; }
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
