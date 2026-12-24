// Devir töreninin çizimi: tek saatten (ms) okunan saf kare. Alev, duman ve yüz ışığı Skia gölgelendiricisi; masa ve
// mumlar üç ışık katı (assets/toren, scripts/gorsel/mumlar.py) olarak alevin titremesiyle toplanır. Rastgelelik yok:
// aynı ms hep aynı kareyi verir, bu yüzden önizleme ile telefon aynı görüntüyü çizer.
import { Skia, BlendMode, FilterMode, MipmapMode, PaintStyle, StrokeCap, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";

/** Tören zaman çizelgesi (ms). Ses, titreşim ve yazılar da buradan okur. */
export const Z = { kisilma: 1150, sonus: 1850, kul: 1700, kozKalk: 2600, tutusma: 3650, ad: 4150, soz: 4900, kapanis: 7350, toplam: 7750 } as const;
/** mumlar.py -> yer.json: fitil uçlarının resim içindeki oranı. Resim oranı 5:6. */
export const FITIL = { eski: [0.2736, 0.4316], yeni: [0.7291, 0.1923] } as const;
const ORAN = 1.2;

const GURULTU = `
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

export interface Kaynak { alev: SkRuntimeEffect; duman: SkRuntimeEffect; yuz: SkRuntimeEffect }
let kaynak: Kaynak | null | undefined;
/** Gölgelendiriciler bir kez derlenir; aygıt derleyemezse null döner ve tören iki durağan kareye iner. */
export function mumKaynagi(): Kaynak | null {
  if (kaynak !== undefined) return kaynak;
  try {
    const alev = Skia.RuntimeEffect.Make(ALEV), duman = Skia.RuntimeEffect.Make(DUMAN), yuz = Skia.RuntimeEffect.Make(YUZ);
    kaynak = alev && duman && yuz ? { alev, duman, yuz } : null;
  } catch { kaynak = null; }
  return kaynak;
}

export interface Yuz { resim: SkImage; sx: number; sy: number; boy: number } // kaynak karedeki kare yüz penceresi (piksel)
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

const yum = (a: number, b: number, x: number) => { "worklet"; const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const titre = (t: number, iz: number) => { "worklet"; return 0.5 * Math.sin(t * 8.7 + iz) + 0.3 * Math.sin(t * 19.3 + iz * 2.1) + 0.2 * Math.sin(t * 31.7 + iz * 0.7); };
const sac = (i: number, k: number) => { "worklet"; const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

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

function hale(c: SkCanvas, x: number, y: number, r: number, renk: [number, number, number], a: number) {
  "worklet";
  if (a <= 0.004 || r <= 0) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  const k = (m: number) => Float32Array.of(renk[0], renk[1], renk[2], Math.min(1, a * m));
  p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [k(1), k(0.42), k(0.12), k(0)], [0, 0.22, 0.55, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, p);
}
function alevCiz(c: SkCanvas, k: Kaynak, d: Duzen, x: number, y: number, guc: number, t: number, egim: number, iz: number) {
  "worklet";
  if (guc <= 0.02) return;
  const b = d.alev; hale(c, x, y - b * 0.45 * guc, b * (2.1 + 1.0 * guc), [1, 0.47, 0.15], 0.40 * Math.min(1.1, guc));
  const p = Skia.Paint(); p.setShader(k.alev.makeShader([x, y + b * 0.02, b, t, guc, egim, iz]));
  c.drawRect(Skia.XYWHRect(x - b * 0.9, y - b * 1.5, b * 1.8, b * 1.7), p);
}
function kat(c: SkCanvas, d: Duzen, im: SkImage, a: number) {
  "worklet";
  if (a <= 0.004) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus); p.setAlphaf(Math.min(1, a));
  c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(d.gx, d.gy, d.G, d.G * 1.2), FilterMode.Linear, MipmapMode.None, p);
}
function yuzCiz(c: SkCanvas, k: Kaynak, d: Duzen, y: Yuz, ix: number, iy: number, guc: number, kul: number, gece: number) {
  "worklet";
  const o = (d.pr * 2.06) / y.boy, m = Skia.Matrix();
  m.translate(d.px - (y.sx + y.boy / 2) * o, d.py - (y.sy + y.boy / 2) * o); m.scale(o, o);
  const p = Skia.Paint();
  p.setShader(k.yuz.makeShaderWithChildren([d.px, d.py, d.pr, ix, iy, guc, 1.16, 0.80, 0.50, kul, gece], [y.resim.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m)]));
  c.drawCircle(d.px, d.py, d.pr * 1.06, p);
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
  c.clear(Float32Array.of(0.0275, 0.0157, 0.0118, 1)); // ışık toplanarak çizilir, zemin opak olmalı
  c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy);
  const gece = 0.055 + 0.03 * yum(sonus, sonus + 500, ms) * (1 - y);

  // Yüzler: ölen, alevle birlikte söner ve küle döner; vâris yeni alevle karanlıktan çıkar.
  if (im.olen && (e > 0.01 || ms < sonus + 900)) yuzCiz(c, k, d, im.olen, d.ex, d.ey - d.alev * 0.5, e, 0.25 + 0.75 * yum(Z.kisilma, sonus + 200, bekle ? 0 : ms), gece * (bekle ? 1 : 1 - yum(sonus, sonus + 850, ms)));
  if (im.varis && y > 0) yuzCiz(c, k, d, im.varis, d.yx, d.yy - d.alev * 0.5, y * yum(0, 900, ms - Z.tutusma), 0, 0.05 * yum(0, 900, ms - Z.tutusma));

  kat(c, d, im.dolgu, 0.62); kat(c, d, im.eski, 0.86 * e); kat(c, d, im.yeni, 0.86 * y);

  // Duman: sönen fitilden; yeni ışık yanınca ısınır.
  const yas = (ms - sonus) / 1000;
  if (!bekle && yas > 0 && ms < Z.toplam) {
    const boy = Math.min(d.ey - 6, d.G * 0.95), b = 1 - yum(3.1, 5.2, yas), w = Math.min(1, y);
    if (b > 0.01) {
      const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
      p.setShader(k.duman.makeShader([d.ex, d.ey, boy, t, yas + 0.12, 0.40 + 0.42 * w, 0.44 + 0.22 * w, 0.52 + 0.04 * w, b * 0.55 * yum(0, 0.35, yas)]));
      c.drawRect(Skia.XYWHRect(d.ex - boy * 0.42, d.ey - boy, boy * 0.84, boy), p);
    }
  }

  alevCiz(c, k, d, d.ex, d.ey, e, t, bekle ? 0.02 * titre(t * 0.4, 1) : 0.34 * yum(Z.kisilma, Z.kisilma + 260, ms) * (1 - 0.5 * yum(Z.kisilma + 300, Z.sonus, ms)), 1.7);
  alevCiz(c, k, d, d.yx, d.yy, y, t, 0.03 * titre(t * 0.4, 3), 6.3);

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
      const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
      if (v > 0) for (let i = 0; i < 22; i++) {
        const om = 620 + 800 * sac(i, 3), q = v / om; if (q >= 1) continue;
        const a = -Math.PI / 2 + (sac(i, 4) - 0.5) * 2.3, h = d.G * (0.30 + 0.42 * sac(i, 5)), w = 1 - (1 - q) * (1 - q);
        p.setColor(Float32Array.of(1, 0.74 - 0.34 * q, 0.34 - 0.28 * q, (1 - q) * (1 - q)));
        c.drawCircle(d.yx + Math.cos(a) * h * w * 0.7, d.yy + Math.sin(a) * h * w * 0.72 + 95 * q * q, 1.7 * (1 - q * 0.6) * Math.min(1, 0.35 + v / 200), p);
      }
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

/** Adın külü: harfler dağılırken ad satırından sağa yukarı savrulan pullar. */
export function kulKaresi(c: SkCanvas, d: Duzen, en: number, ms: number) {
  "worklet";
  const v = ms - Z.kul; if (v <= 0 || v > 2600) return;
  const p = Skia.Paint(), w = Math.min(en, d.W - 40);
  for (let i = 0; i < 64; i++) {
    const f = sac(i, 11), bas = f * 950, om = 850 + 750 * sac(i, 12), q = (v - bas) / om; if (q <= 0 || q >= 1) continue;
    const x = d.W / 2 - w / 2 + f * w + q * (46 + 70 * sac(i, 13)) + Math.sin(q * 6 + i) * 6, y = d.ad + 18 + (sac(i, 14) - 0.5) * 16 - q * q * (70 + 90 * sac(i, 15)) - q * 12;
    const sicak = sac(i, 16) > 0.72 ? 1 - yum(0, 0.6, q) : 0, a = Math.min(1, q * 7) * (1 - q) * 0.85, r = (0.9 + 2.0 * sac(i, 17)) * (1 - q * 0.45);
    p.setColor(Float32Array.of(0.62 + 0.38 * sicak, 0.58 - 0.12 * sicak, 0.52 - 0.40 * sicak, a));
    c.save(); c.translate(x, y); c.rotate((i * 47 + q * 260) % 360, 0, 0); c.drawRect(Skia.XYWHRect(-r, -r * 0.45, r * 2, r * 0.9), p); c.restore();
  }
}
