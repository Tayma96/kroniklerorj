// lib/canli — "canlı an" çizim takımı (kül ve köz dili). KULLANIM:
// 1) Kare saf bir worklet'tir: (c, ms) => void. Yalnız `ms`ten okur; Math.random/Date yok (önizleme = telefon). Süreleri ms olarak sabitle.
// 2) `const k = atesKaynagi()` bileşende bir kez alınır (null: aygıt derleyemedi → durağan yedek göster); alevCiz/dumanCiz/isikliYuz ona muhtaçtır.
// 3) Kare opak zeminle (`zemin(c)`) başlar ya da saydam katman çizer; ışık toplanır (BlendMode.Plus), bu yüzden sıra önemsizdir.
// 4) Ekrana basma, saat ve atlama lib/canli/tuval.tsx'te (CanliTuval, useDonguSaati, TamEkranAn); harf harf yazı lib/canli/yazi.tsx'te.
// 5) Hesap burada yapılmaz: kayıt animasyondan ÖNCE yazılır, kare yalnız gösterir. Örnek: lib/sayfa/toren/mum-ciz.ts.
import { Skia, BlendMode, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";

/** Gölgelendirici başına eklenen gürültü: h (hücre), g (yumuşak), o (üç katlı). */
export const GURULTU = `
float h(float2 p){p=fract(p*float2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float g(float2 p){float2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+float2(1,0)),f.x),mix(h(i+float2(0,1)),h(i+float2(1,1)),f.x),f.y);}
float o(float2 p){return g(p)*.55+g(p*2.03+7.1)*.29+g(p*4.1+3.7)*.16;}`;

// Alev: fitilden yükselen damla; ucu gürültüyle salınır, dibi mavi, ortası sarı-beyaz, kenarı turuncu.
const ALEV = `uniform float2 uc;uniform float boy;uniform float t;uniform float guc;uniform float egim;uniform float iz;${GURULTU}
half4 main(float2 p){
 float2 q=(p-uc)/boy;float y=-q.y/max(guc,.08);
 float kaba=g(float2(iz+t*1.7,y*1.5-t*2.6))-.5, ince=g(float2(iz*3.+t*3.1,y*4.-t*6.5))-.5;
 float x=q.x-(kaba*.20+ince*.055)*clamp(y,0.,1.2)*clamp(y+.25,0.,1.)-egim*y*y;
 float u=clamp(y,-.09,1.);
 float en=.265*pow(max(u+.09,0.),.52)*pow(max(1.-u,0.),.86)*(.62+.38*guc);
 float d=abs(x)/max(en,.0008);
 float ic=smoothstep(1.06,.55,d)*smoothstep(-.09,.02,y)*smoothstep(1.03,.80,y);
 float3 dis=float3(1.,.36,.055), orta=float3(1.,.70,.25), oz=float3(1.,.94,.74);
 float sicak=smoothstep(1.,.12,d)*smoothstep(-.02,.30,y)*smoothstep(1.,.45,y);
 float3 c=mix(dis,orta,smoothstep(.95,.35,d));c=mix(c,oz,sicak);
 float dip=smoothstep(.24,.0,y);
 c=mix(c,float3(.16,.30,1.),dip*.72*smoothstep(.15,.9,d+.25));
 float fitil=smoothstep(.16,.0,length(float2(x*2.6,y-.07)));
 float a=ic*mix(1.,.42,dip)*(1.-.45*fitil);
 return half4(half3(c*a),a*.9);}`;

// Duman: iki ince kurdele birbirine dolanarak yükselir, yükseldikçe açılıp dağılır.
const DUMAN = `uniform float2 uc;uniform float boy;uniform float t;uniform float yas;uniform float3 renk;uniform float guc;${GURULTU}
half4 main(float2 p){
 float y=(uc.y-p.y)/boy;if(y<0.||y>1.)return half4(0);
 float x=(p.x-uc.x)/boy;
 float on=yas*.42;
 float s=t*.55;
 float k=pow(y,1.15);
 float c1=(g(float2(y*2.6-s*1.5,4.2))-.5)*.36*k+.020*sin(y*17.-s*7.)*smoothstep(0.,.25,y);
 float c2=(g(float2(y*2.9-s*1.35,9.7))-.5)*.44*k-.016*sin(y*13.-s*6.+1.)*smoothstep(0.,.3,y);
 float w=.0052+.040*k;
 float a1=(x-c1)/w,a2=(x-c2)/(w*1.4),a3=(x-(c1+c2)*.5)/(w*3.2);
 float a=exp(-a1*a1)+.75*exp(-a2*a2)+.30*k*exp(-a3*a3);
 a*=.42+.95*o(float2(x*9.+y*2.,y*6.5-s*3.2));
 a*=smoothstep(on,on*.55,y)*smoothstep(1.,.42,y)*smoothstep(0.,.02,y);
 a=clamp(a*guc,0.,1.);
 return half4(half3(renk*a),a*.55);}`;

// Yüz: portre karanlıktan mumun tarafından aydınlanır; kenarı erir, ışık kaynağına uzak yanı gölgede kalır.
const YUZ = `uniform shader resim;uniform float2 orta;uniform float r;uniform float2 isik;uniform float guc;uniform float3 renk;uniform float kul;uniform float gece;
half4 main(float2 p){
 float2 d=(p-orta)/r;
 float m=1.-smoothstep(.46,1.,length(d*float2(1.06,.96)));
 if(m<=0.)return half4(0);
 float3 c=resim.eval(p).rgb;
 float l=dot(c,float3(.3,.59,.11));
 float2 yon=normalize(isik-orta);
 float yan=clamp(.60+.62*dot(yon,d),.10,1.45);
 float uz=distance(p,isik)/r;
 float i=guc*yan*1.9/(1.+.34*uz*uz);
 float3 k=mix(c,float3(l)*float3(.86,.88,.92),kul);
 float3 s=k*renk*i+k*float3(.36,.48,.72)*gece;
 s=1.-exp(-s*1.55);
 return half4(half3(s*m),0);}` // alfa 0: ışık toplanır, karanlık yüz arkadaki haleyi kapatmaz;

export interface Ates { alev: SkRuntimeEffect; duman: SkRuntimeEffect; yuz: SkRuntimeEffect }
/** Verilen gölgelendiriciler bir kez derlenir; biri bile derlenemezse null (çağıran durağan yedeğe iner). */
export function derle<K extends string>(kod: Record<K, string>): () => Record<K, SkRuntimeEffect> | null {
  let son: Record<K, SkRuntimeEffect> | null | undefined;
  return () => {
    if (son !== undefined) return son;
    try {
      const cift = (Object.keys(kod) as K[]).map((a) => [a, Skia.RuntimeEffect.Make(kod[a])] as const);
      son = cift.every((x) => x[1]) ? Object.fromEntries(cift) as Record<K, SkRuntimeEffect> : null;
    } catch { son = null; }
    return son;
  };
}
export const atesKaynagi: () => Ates | null = derle({ alev: ALEV, duman: DUMAN, yuz: YUZ });
/** Kaynak karedeki kare yüz penceresi (piksel). */
export interface Yuz { resim: SkImage; sx: number; sy: number; boy: number }

/** Yumuşak eşik 0→1 (a..b arasında). */
export const yum = (a: number, b: number, x: number) => { "worklet"; const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Alev titremesi, −1..1. */
export const titre = (t: number, iz: number) => { "worklet"; return 0.5 * Math.sin(t * 8.7 + iz) + 0.3 * Math.sin(t * 19.3 + iz * 2.1) + 0.2 * Math.sin(t * 31.7 + iz * 0.7); };
/** Tohumlu saçılım 0..1: i. tanenin k. özelliği. */
export const sac = (i: number, k: number) => { "worklet"; const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

type Renk = [number, number, number];
export function zemin(c: SkCanvas) { "worklet"; c.clear(Float32Array.of(0.0275, 0.0157, 0.0118, 1)); }
/** Işık halesi. */
export function hale(c: SkCanvas, x: number, y: number, r: number, renk: Renk, a: number) {
  "worklet";
  if (a <= 0.004 || r <= 0) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  const k = (m: number) => Float32Array.of(renk[0], renk[1], renk[2], Math.min(1, a * m));
  p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [k(1), k(0.42), k(0.12), k(0)], [0, 0.22, 0.55, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, p);
}
/** Alev: (x, y) fitil ucu, b alevin boyu, guc 0..1.2, egim rüzgâr, iz tohum. Halesini de çizer. */
export function alevCiz(c: SkCanvas, k: Ates, b: number, x: number, y: number, guc: number, t: number, egim: number, iz: number) {
  "worklet";
  if (guc <= 0.02) return;
  hale(c, x, y - b * 0.45 * guc, b * (2.1 + 1.0 * guc), [1, 0.47, 0.15], 0.40 * Math.min(1.1, guc));
  const p = Skia.Paint(); p.setShader(k.alev.makeShader([x, y + b * 0.02, b, t, guc, egim, iz]));
  c.drawRect(Skia.XYWHRect(x - b * 0.9, y - b * 1.5, b * 1.8, b * 1.7), p);
}
/** Duman: (x, y)'den `boy` kadar yükselir. `yas` sn; guc 0..1. */
export function dumanCiz(c: SkCanvas, k: Ates, x: number, y: number, boy: number, t: number, yas: number, renk: Renk, guc: number) {
  "worklet";
  if (guc <= 0.004) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  p.setShader(k.duman.makeShader([x, y, boy, t, yas, renk[0], renk[1], renk[2], guc]));
  c.drawRect(Skia.XYWHRect(x - boy * 0.42, y - boy, boy * 0.84, boy), p);
}
/** Resim ışık katı: siyahı görünmez, alevin gücüyle (a) toplanır. */
export function isikKati(c: SkCanvas, im: SkImage, x: number, y: number, en: number, boy: number, a: number) {
  "worklet";
  if (a <= 0.004) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus); p.setAlphaf(Math.min(1, a));
  c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(x, y, en, boy), FilterMode.Linear, MipmapMode.None, p);
}
/** Karanlıktan (ix, iy) ışığıyla çıkan yüz; kul 1: renk küle döner, gece: ışıksızken kalan soğuk iz. */
export function isikliYuz(c: SkCanvas, k: Ates, px: number, py: number, pr: number, y: Yuz, ix: number, iy: number, guc: number, kul: number, gece: number) {
  "worklet";
  const o = (pr * 2.06) / y.boy, m = Skia.Matrix();
  m.translate(px - (y.sx + y.boy / 2) * o, py - (y.sy + y.boy / 2) * o); m.scale(o, o);
  const p = Skia.Paint();
  p.setShader(k.yuz.makeShaderWithChildren([px, py, pr, ix, iy, guc, 1.16, 0.80, 0.50, kul, gece], [y.resim.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m)]));
  c.drawCircle(px, py, pr * 1.06, p);
}
/** Tek kıvılcım patlaması: v ms önce (x, y)'den yukarı saçıldı; `yay` ulaşılan boy. */
export function kivilcim(c: SkCanvas, x: number, y: number, yay: number, v: number, n = 22, iz = 0) {
  "worklet";
  if (v <= 0 || v > 1500) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  for (let i = 0; i < n; i++) {
    const om = 620 + 800 * sac(i, 3 + iz), q = v / om; if (q >= 1) continue;
    const a = -Math.PI / 2 + (sac(i, 4 + iz) - 0.5) * 2.3, h = yay * (0.42 + 0.58 * sac(i, 5 + iz)), w = 1 - (1 - q) * (1 - q);
    p.setColor(Float32Array.of(1, 0.74 - 0.34 * q, 0.34 - 0.28 * q, (1 - q) * (1 - q)));
    c.drawCircle(x + Math.cos(a) * h * w * 0.7, y + Math.sin(a) * h * w * 0.72 + 95 * q * q, 1.7 * (1 - q * 0.6) * Math.min(1, 0.35 + v / 200), p);
  }
}
/** Alevden kopup havada süzülen közler (döngülü). en/boy: yayıldığı alan. */
export function suzulenKoz(c: SkCanvas, x: number, y: number, en: number, boy: number, t: number, guc: number, n = 9, iz = 0) {
  "worklet";
  if (guc < 0.05) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  for (let i = 0; i < n; i++) {
    const sure = 3.4 + 2.2 * sac(i, 6 + iz), z = t / sure + sac(i, 7 + iz), tur = Math.floor(z), q = z - tur;
    p.setColor(Float32Array.of(1, 0.55, 0.18, 0.62 * Math.sin(Math.PI * q) * Math.min(1, guc)));
    c.drawCircle(x + (sac(i + tur, 8 + iz) - 0.5) * en * q + Math.sin(q * 7 + i) * 7, y - q * boy * (0.58 + 0.42 * sac(i, 9 + iz)), 0.8 + 0.7 * sac(i, 10 + iz), p);
  }
}
/** Yazının külü: (x..x+w, y) satırından sağa yukarı savrulan pullar; v: başlangıçtan beri ms (toplam ~2600). */
export function kulPullari(c: SkCanvas, x0: number, y0: number, w: number, v: number, n = 64) {
  "worklet";
  if (v <= 0 || v > 2600) return;
  const p = Skia.Paint();
  for (let i = 0; i < n; i++) {
    const f = sac(i, 11), bas = f * 950, om = 850 + 750 * sac(i, 12), q = (v - bas) / om; if (q <= 0 || q >= 1) continue;
    const x = x0 + f * w + q * (46 + 70 * sac(i, 13)) + Math.sin(q * 6 + i) * 6, y = y0 + (sac(i, 14) - 0.5) * 16 - q * q * (70 + 90 * sac(i, 15)) - q * 12;
    const sicak = sac(i, 16) > 0.72 ? 1 - yum(0, 0.6, q) : 0, a = Math.min(1, q * 7) * (1 - q) * 0.85, r = (0.9 + 2.0 * sac(i, 17)) * (1 - q * 0.45);
    p.setColor(Float32Array.of(0.62 + 0.38 * sicak, 0.58 - 0.12 * sicak, 0.52 - 0.40 * sicak, a));
    c.save(); c.translate(x, y); c.rotate((i * 47 + q * 260) % 360, 0, 0); c.drawRect(Skia.XYWHRect(-r, -r * 0.45, r * 2, r * 0.9), p); c.restore();
  }
}
